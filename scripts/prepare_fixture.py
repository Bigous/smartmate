"""Create an isolated fictional Linux fixture; refuse to overwrite a prior run."""
import datetime
import json
from pathlib import Path
import subprocess


root = Path.home() / ".local/share/smart-mate" / ("validation-" + datetime.datetime.now().strftime("%Y%m%d-%H%M%S"))
root.mkdir(parents=True, exist_ok=False)
worktree = root / "worktree"
(worktree / "notes").mkdir(parents=True)
(worktree / "README.md").write_text("# SmartMate validation fixture\n\nFictional data only.\n")
(worktree / "notes/ação sample.txt").write_text("First line\nSecond line: fictional sample\nThird line\n")
agent = root / "worker.py"
agent.write_text('''import json, time
from pathlib import Path
root = Path(__file__).parent
for tick in range(900):
    progress = {"tick": tick, "fixture": "smartmate-continuity"}
    (root / "progress.json").write_text(json.dumps(progress))
    print("SmartMate fixture progress", tick, flush=True)
    time.sleep(1)
print("Fixture completed", flush=True)
''')
for args in (["init", "-q"], ["add", "."], ["-c", "user.name=SmartMate Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "test: initialize fictional workspace"]):
    subprocess.run(["git", "-C", str(worktree), *args], check=True, capture_output=True)
print(json.dumps({"root": str(root), "worktree": str(worktree), "worker": str(agent)}))
