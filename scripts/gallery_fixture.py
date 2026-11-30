"""Create an owned, finite fictional gallery session, never a real coordinator."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile


namespace=sys.argv[1]
if not re.fullmatch(r"smartmate-gallery-[a-z0-9-]+",namespace):raise ValueError("An isolated gallery namespace is required")
binary=str(Path.home()/".local/bin/hc")
if not Path(binary).is_file():binary=shutil.which("hc")
if not binary:raise ValueError("Existing Core installation required; no automatic installation")
version=subprocess.run([binary,"--version"],capture_output=True,text=True,check=True).stdout.strip()
env={key:value for key,value in os.environ.items() if key not in ("HC_SOCKET","HC_TERMINAL_SOCKET")};env["HC_SESSION"]=namespace
root=Path(tempfile.mkdtemp(prefix="smartmate-gallery-"))
(root/".smartmate-gallery-owner").write_text(namespace)
home=root/"firstmate-demo"
for child in ("state","data","config","bin"):(home/child).mkdir(parents=True)
tag="firstmate-"+hashlib.sha256(str(home).encode()).hexdigest()[:8]
worker=root/"demo_worker.py"
worker.write_text('''import subprocess,sys,time
from pathlib import Path
state,title,role=sys.argv[1:4]
print("\\x1b]0;"+title+"\\x07",end="",flush=True)
print("\\x1b]7501;state="+state+":app=codex\\x1b\\\\",end="",flush=True)
print("\\x1b[36mSMARTMATE  /  FICTIONAL DEMONSTRATION\\x1b[0m\\n",flush=True)
print(title+"\\n"+"─"*58+"\\n",flush=True)
print("Task files and status reports below are synthetic.\\nNo model, database or production service is being called.\\n",flush=True)
if role=="implementation":
 print("\\x1b[36mWORKTREE CHANGES\\x1b[0m",flush=True)
 result=subprocess.run(["git","diff","--stat"],capture_output=True,text=True)
 print(result.stdout,flush=True)
 print("\\x1b[36mNEXT CHECKPOINT\\x1b[0m\\nReview the sign-in flow and keyboard navigation.\\nThe remote task remains available when this client closes.\\n",flush=True)
 print("Use Tasks for decisions and dependencies.\\nUse Artifacts for reports and verified previews.\\n",flush=True)
 print("\\x1b[36mCHANGE PREVIEW\\x1b[0m",flush=True)
 print(subprocess.run(["git","-c","color.ui=always","diff","--","src/session.ts"],capture_output=True,text=True).stdout,flush=True)
else:
 print({"review":"Waiting for a fictional product decision.","docs":"Documentation changes are ready to inspect.","api":"Preparing pagination examples."}[role],flush=True)
for _ in range(3600):time.sleep(1)
''',encoding="utf-8")
specs=[("portal-login","customer-portal","portal","implementation","working","Implement customer portal sign-in"),
       ("accessibility-review","customer-portal","portal","review","blocked","Review keyboard navigation"),
       ("api-pagination","reporting-api","reporting","api","working","Add cursor pagination"),
       ("release-notes","documentation","docs","docs","idle","Prepare release notes")]
worktrees={}
for name in {spec[1] for spec in specs}:
    path=root/name;(path/"src").mkdir(parents=True);(path/"tests").mkdir()
    (path/"README.md").write_text("# "+name+"\n\nFictional SmartMate gallery fixture.\n")
    (path/"src/session.ts").write_text("export const session = { authenticated: false };\n")
    (path/"tests/session.test.ts").write_text("// Fictional gallery example; no test execution is claimed.\n")
    for args in (["init","-q"],["add","."],["-c","user.name=SmartMate Demo","-c","user.email=demo@example.invalid","commit","-qm","test: initialize fictional gallery files"],["checkout","-qb","feature/sign-in" if name=="customer-portal" else "feature/documentation"]):
        subprocess.run(["git","-C",str(path),*args],check=True,capture_output=True)
    (path/"src/session.ts").write_text("export const session = {\n  authenticated: false,\n  expiresAt: null,\n};\n")
    (path/"tests/session.test.ts").write_text("// Fictional gallery fixture.\n// Keyboard navigation and session expiry are the next review checks.\n")
    (path/"README.md").write_text("# "+name+"\n\nFictional SmartMate gallery fixture.\n\nSee task details for the recorded context and review notes.\n")
    worktrees[name]=str(path)
tasks=[];records=[];terminals=[]
for identity,repository,space,role,state,title in specs:
    labels=["herdr.space="+space,"herdr.tab="+identity,"firstmate.home="+tag,"firstmate.task=fm-"+identity,"smartmate.gallery="+namespace]
    args=[binary,"run","--json","--bg","--no-parent","--outlive-parent","--no-notify","--cwd",worktrees[repository]]
    for label in labels:args.extend(["--label",label])
    args.extend(["--",sys.executable,str(worker),state,title,role])
    terminal=json.loads(subprocess.run(args,env=env,capture_output=True,text=True,check=True).stdout)["address"]
    terminals.append(terminal)
    (home/"state"/(identity+".meta")).write_text(f"backend=hc\nhc_session={namespace}\nhc_terminal={terminal}\nworktree={worktrees[repository]}\nkind=ship\nspawn_gen=gallery-v1\n")
    record={"id":identity,"structured":True,"title":title,"state":"in_flight","current_role":"worker","kind":"ship","repo":repository,"blocked_by_ids":[],"unresolved_blocker_ids":[]}
    if state=="blocked":record.update(current_role="held",hold_kind="captain",hold_bucket="live",captain_actionable=True,hold_reason="Should keyboard navigation be included in the first release, or delivered as a separate follow-up?")
    records.append(record)
    tasks.append({"id":identity,"kind":"ship","project":repository,"backend":"hc","spawn_gen":"gallery-v1","branch":"feature/sign-in",
      "current_state":{"state":state if state!="idle" else "paused","source":"pane","detail":"Fictional gallery status report"},
      "paths":{"worktree":{"path":worktrees[repository],"present":True}},"hints":{"open_decisions":[]}})
records.extend([{"id":"email-preferences","structured":True,"title":"Add email preference controls","state":"queued","current_role":"queued","kind":"ship","repo":"customer-portal","blocked_by_ids":["portal-login"],"unresolved_blocker_ids":["portal-login"]},
 {"id":"session-audit","structured":True,"title":"Review session expiry policy","state":"in_flight","current_role":"held","kind":"captain","repo":"customer-portal","hold_kind":"captain","hold_bucket":"live","captain_actionable":True,"hold_reason":"Choose the session expiry policy for this fictional demonstration."},
 {"id":"api-schema","structured":True,"title":"Publish the API schema report","state":"done","current_role":"done","kind":"scout","repo":"reporting-api"}])
snapshot={"schema":"fm-fleet-snapshot.v1","fm_home":str(home),"backlog":{"present":True,"records":records},"tasks":tasks,"main_inventory":{"valid":True},"secondmate_current":{"total_registered":0,"records":[]}}
(home/"snapshot.json").write_text(json.dumps(snapshot))
(home/"bin/fm-fleet-snapshot.py").write_text('''#!/usr/bin/env python3
import datetime,json,pathlib
d=json.loads((pathlib.Path(__file__).resolve().parents[1]/"snapshot.json").read_text())
d["generated"]=datetime.datetime.now(datetime.timezone.utc).isoformat()
print(json.dumps(d))
''')
producer=home/"bin/fm-fleet-snapshot.sh"
producer.write_text('#!/usr/bin/env bash\nexec python3 "$(dirname "$0")/fm-fleet-snapshot.py" "$@"\n')
producer.chmod(0o700)
receipt={"namespace":namespace,"session":namespace,"root":str(root),"home":str(home),"terminals":terminals,"worktrees":worktrees,"core_version":version}
(root/"receipt.json").write_text(json.dumps(receipt))
print(json.dumps(receipt))
