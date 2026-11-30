"""Save a local review draft only for the revision actually inspected."""
import datetime
import json
from pathlib import Path
import re
import subprocess
import sys
import uuid


def prepare(request):
    root = Path(request["root"]).resolve(strict=True)
    revision = request["revision"]
    if not re.fullmatch(r"[a-f0-9]{40,64}", revision):
        raise ValueError("Invalid reviewed revision")
    current = subprocess.run(["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-C", str(root),
                              "rev-parse", "HEAD"], capture_output=True, text=True, check=True, timeout=5).stdout.strip()
    if current != revision:
        raise ValueError("Branch advanced; refresh Git before saving feedback")
    note = request["note"].strip()
    if not note or len(note) > 8000:
        raise ValueError("Review note must contain 1 to 8000 characters")
    file = request.get("file")
    if file:
        path = (root / file).resolve(strict=True)
        if root not in path.parents:
            raise ValueError("Review file escapes its worktree")
        file = str(path.relative_to(root))
    folder = root / ".smartmate/reviews"
    if root not in folder.resolve().parents:
        raise ValueError("Unsafe review storage path")
    folder.mkdir(parents=True, exist_ok=True)
    destination = folder / (uuid.uuid4().hex + ".json")
    record = {"schema_version": 1, "revision": revision, "file": file,
              "line": request.get("line"), "note": note, "publication": "local-draft",
              "created_at": datetime.datetime.now(datetime.timezone.utc).isoformat()}
    with destination.open("x") as output:
        json.dump(record, output, indent=2)
    return {"revision": revision, "path": str(destination), "publication": "local-draft"}


if __name__ == "__main__":
    try:
        print(json.dumps(prepare(json.loads(sys.argv[1]))))
    except (OSError, ValueError, KeyError, subprocess.SubprocessError) as error:
        print(json.dumps({"error": str(error)}))
        sys.exit(1)
