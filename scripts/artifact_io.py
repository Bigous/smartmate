"""Transfer revisioned artifact files without replacing existing different content."""
import base64
import hashlib
import json
import os
from pathlib import Path
import sys
import tempfile


def operate(request):
    root = Path(request["root"]).resolve(strict=True)
    relative = Path(request["path"])
    if relative.is_absolute() or ".git" in relative.parts:
        raise ValueError("Artifact path must be relative and outside Git internals")
    target = (root / relative).resolve()
    if root not in target.parents:
        raise ValueError("Artifact path escapes its root")
    if request["action"] == "read":
        if target.stat().st_size > 4 * 1024 * 1024:
            raise ValueError("Artifact exceeds 4 MiB transfer limit")
        with target.open("rb") as source:
            data = source.read(4 * 1024 * 1024 + 1)
        if len(data) > 4 * 1024 * 1024:
            raise ValueError("Artifact exceeds 4 MiB transfer limit")
        return {"sha256": hashlib.sha256(data).hexdigest(), "data": base64.b64encode(data).decode()}
    if request["action"] != "publish":
        raise ValueError("Unknown artifact operation")
    data = base64.b64decode(request["data"], validate=True)
    sha = hashlib.sha256(data).hexdigest()
    if len(data) > 4 * 1024 * 1024 or sha != request["sha256"]:
        raise ValueError("Artifact content/size verification failed")
    target.parent.mkdir(parents=True, exist_ok=True)
    if root not in target.parent.resolve().parents and target.parent != root:
        raise ValueError("Unsafe artifact destination")
    descriptor, temporary = tempfile.mkstemp(prefix=".smartmate-artifact-", dir=target.parent)
    try:
        with os.fdopen(descriptor, "wb") as output:
            output.write(data)
            output.flush()
            os.fsync(output.fileno())
        try:
            os.link(temporary, target)  # Atomic create; an existing version is never replaced.
        except FileExistsError:
            if target.stat().st_size != len(data):
                return {"conflict": True}
            with target.open("rb") as source:
                existing = source.read(len(data) + 1)
            if hashlib.sha256(existing).hexdigest() != sha:
                return {"conflict": True}
        return {"sha256": sha, "bytes": len(data)}
    finally:
        os.unlink(temporary)


if __name__ == "__main__":
    print(json.dumps(operate(json.loads(sys.stdin.read()))))
