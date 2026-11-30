"""Create a fictional Firstmate metadata home for an existing test terminal."""
import hashlib
import json
from pathlib import Path
import sys

request = json.loads(sys.stdin.read())
root = Path(request["root"]).resolve(strict=True)
home = root / "firstmate-fixture"
(home / "state").mkdir(parents=True, exist_ok=False)
terminal = request["terminal"].split("/")[-1]
(home / "state/continuity.meta").write_text(
    "backend=hc\nhc_session=smart-mate-validation\nhc_terminal=" + terminal
    + "\nworktree=" + request["worktree"] + "\nkind=validation-fixture\n")
print(json.dumps({"home": str(home), "home_tag": "firstmate-" + hashlib.sha256(str(home).encode()).hexdigest()[:8]}))
