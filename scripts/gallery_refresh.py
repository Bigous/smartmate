"""Refresh only attested gallery terminals after a demo's finite workers expire."""
import hashlib
import json
import os
import shutil
from pathlib import Path
import subprocess
import sys
import tempfile

state=json.loads(sys.argv[1]);root=Path(state["root"]);session=state["session"]
if not session.startswith("smartmate-gallery-") or root.parent!=Path(tempfile.gettempdir()) or not root.name.startswith("smartmate-gallery-") or (root/".smartmate-gallery-owner").read_text()!=session:raise ValueError("Gallery ownership mismatch")
env={key:value for key,value in os.environ.items() if key not in ("HC_SOCKET","HC_TERMINAL_SOCKET")};env["HC_SESSION"]=session
binary=str(Path.home()/".local/bin/hc")
if not Path(binary).is_file():binary=shutil.which("hc")
if not binary:raise ValueError("Existing Core launcher unavailable")
for address in state["terminals"]:
    result=subprocess.run([binary,"get",address,"--json"],env=env,capture_output=True,text=True)
    if result.returncode:continue
    record=json.loads(result.stdout)
    if record.get("labels",{}).get("smartmate.gallery")!=session:raise ValueError("Unowned terminal refused")
    subprocess.run([binary,"kill",address],env=env,capture_output=True)
    subprocess.run([binary,"rm",address],env=env,capture_output=True)
home=Path(state["home"]);tag="firstmate-"+hashlib.sha256(str(home).encode()).hexdigest()[:8]
worker=root/"demo_worker.py";text=worker.read_text().replace("range(900)","range(3600)")
if "CHANGE PREVIEW" not in text:
    text=text.replace('else:\n print({"review"', ' print("\\x1b[36mCHANGE PREVIEW\\x1b[0m",flush=True)\n print(subprocess.run(["git","-c","color.ui=always","diff","--","src/session.ts"],capture_output=True,text=True).stdout,flush=True)\nelse:\n print({"review"')
worker.write_text(text)
snapshot=json.loads((home/"snapshot.json").read_text());terminals=[]
for task in snapshot["tasks"]:
    identity=task["id"];repository=task["project"];space={"customer-portal":"portal","reporting-api":"reporting","documentation":"docs"}[repository]
    role={"portal-login":"implementation","accessibility-review":"review","api-pagination":"api","release-notes":"docs"}[identity]
    status={"portal-login":"working","accessibility-review":"blocked","api-pagination":"working","release-notes":"idle"}[identity]
    title=next(record["title"] for record in snapshot["backlog"]["records"] if record["id"]==identity)
    args=[binary,"run","--json","--bg","--no-parent","--outlive-parent","--no-notify","--cwd",state["worktrees"][repository]]
    for label in ["herdr.space="+space,"herdr.tab="+identity,"firstmate.home="+tag,"firstmate.task=fm-"+identity,"smartmate.gallery="+session]:args.extend(["--label",label])
    args.extend(["--",sys.executable,str(worker),status,title,role])
    address=json.loads(subprocess.run(args,env=env,capture_output=True,text=True,check=True).stdout)["address"];terminals.append(address)
    (home/"state"/(identity+".meta")).write_text(f"backend=hc\nhc_session={session}\nhc_terminal={address}\nworktree={state['worktrees'][repository]}\nkind=ship\nspawn_gen=gallery-v1\n")
state["terminals"]=terminals;(root/"receipt.json").write_text(json.dumps(state));print(json.dumps(state))
