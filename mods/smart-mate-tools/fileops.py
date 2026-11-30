"""Small-file editing with optimistic conflict checks and preserved backups."""
import fcntl
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import unicodedata
import sys
import tempfile
import uuid


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_limited(path):
    with path.open("rb") as source:
        data = source.read(262145)
    if len(data) > 262144:
        raise ValueError("File exceeds the 256 KiB editing limit")
    return data


def operate(request):
    root = Path(request["root"]).resolve(strict=True)
    if request["action"] == "search":
        query = request.get("query", "").strip()
        if not query or len(query) > 200:
            raise ValueError("Enter 1 to 200 characters to search")
        result = subprocess.run(["git", "-C", str(root), "ls-files", "--cached", "--others", "--exclude-standard", "-z"], capture_output=True, timeout=5)
        if result.returncode:
            raise ValueError("File search requires a readable Git worktree")
        # Bound decoding and UI results, including very large repositories.
        raw = result.stdout[:2097152]
        bounded = len(result.stdout) > len(raw)
        if bounded:
            raw = raw.rsplit(b"\0", 1)[0] + b"\0"
        normalize = lambda text: "".join(c for c in unicodedata.normalize("NFD", text.casefold()) if not unicodedata.combining(c))
        terms = normalize(query).split()
        paths = []
        for name in sorted(set(raw.decode("utf8", errors="replace").split("\0"))):
            if not name or any(ord(c) < 32 or ord(c) == 127 for c in name):
                continue
            if not all(term in normalize(name) for term in terms):
                continue
            candidate = root / name
            if candidate.is_file() and root in candidate.resolve().parents:
                paths.append(name)
            if len(paths) > 100:
                break
        return {"root": str(root), "paths": paths[:100], "truncated": bounded or len(paths) > 100}
    name = Path(request["path"])
    target = (root / name).resolve(strict=True)
    if root not in target.parents or not target.is_file():
        raise ValueError("File must be inside the selected worktree")
    if any(part == ".git" for part in target.relative_to(root).parts):
        raise ValueError("Git internals are not editable")
    before = read_limited(target)
    if len(before) > 262144 or b"\0" in before:
        raise ValueError("Only UTF-8 text files up to 256 KiB are supported")
    text = before.decode("utf8")
    if request["action"] == "read":
        return {"path": str(target), "text": text, "hash": digest(before)}
    if request["action"] != "save":
        raise ValueError("Unknown file operation")
    next_data = request["text"].encode("utf8")
    if len(next_data) > 262144 or b"\0" in next_data:
        raise ValueError("Edited text exceeds the supported limit")
    storage = root / ".smartmate" / "edits"
    if root not in storage.resolve().parents:
        raise ValueError("Unsafe edit storage path")
    storage.mkdir(parents=True, exist_ok=True)
    if root not in storage.resolve().parents:
        raise ValueError("Unsafe edit storage path")
    # The lock serializes SmartMate writers. External editors are detected by
    # the hash/inode checks; immutable backups also preserve the prior content.
    lock = storage / (hashlib.sha256(str(target).encode()).hexdigest() + ".lock")
    if lock.is_symlink():
        raise ValueError("Unsafe edit lock path")
    with lock.open("a") as handle:
        fcntl.flock(handle, fcntl.LOCK_EX)
        current = read_limited(target)
        if digest(current) != request["expected_hash"]:
            return {"conflict": True, "hash": digest(current)}
        identity = target.stat()
        backup = storage / (uuid.uuid4().hex + ".backup")
        with backup.open("xb") as saved:
            saved.write(current)
        fd, temporary = tempfile.mkstemp(prefix=".smartmate-save-", dir=target.parent)
        try:
            with os.fdopen(fd, "wb") as output:
                output.write(next_data)
                output.flush()
                os.fsync(output.fileno())
                os.fchmod(output.fileno(), stat.S_IMODE(identity.st_mode))
            latest = target.stat()
            if (latest.st_ino, latest.st_mtime_ns, latest.st_size) != (identity.st_ino, identity.st_mtime_ns, identity.st_size):
                return {"conflict": True, "hash": digest(read_limited(target))}
            os.replace(temporary, target)
            return {"path": str(target), "hash": digest(next_data), "backup": str(backup)}
        finally:
            if os.path.exists(temporary):
                os.unlink(temporary)


if __name__ == "__main__":
    try:
        payload = "".join(sys.argv[1:]) if len(sys.argv) > 1 else sys.stdin.read()
        print(json.dumps(operate(json.loads(payload))))
    except (OSError, ValueError, KeyError) as error:
        print(json.dumps({"error": str(error)}))
        sys.exit(1)
