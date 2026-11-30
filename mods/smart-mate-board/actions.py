# Generated from src/firstmate_actions.py.
"""Explicit, bounded Firstmate actions. Never infer or submit an answer."""
import json
import hashlib
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import tempfile
import time


def environment(home):
    if not home.is_absolute() or not home.is_dir():
        raise ValueError("An existing absolute Firstmate home is required")
    local_bin=Path.home()/".local/bin"
    path=(str(local_bin)+os.pathsep if local_bin.is_dir() else "")+os.environ.get("PATH","")
    return dict(os.environ, PATH=path, FM_HOME=str(home), FM_ROOT_OVERRIDE=str(home),
                FM_STATE_OVERRIDE=str(home/"state"), FM_DATA_OVERRIDE=str(home/"data"),
                FM_CONFIG_OVERRIDE=str(home/"config"), FM_PROJECTS_OVERRIDE=str(home/"projects"),
                FM_CREW_STATE_NO_FORGE="1",FM_SNAPSHOT_CREW_STATE_TIMEOUT="3",FM_SNAPSHOT_BUDGET="2")


def decision_preview(home,task):
    if not isinstance(task,str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,199}",task):raise ValueError("Invalid held task ID")
    code,identity,_=run(home,"fm-captain-hold.sh",["open",task,"--identity"])
    if code or not identity.strip() or len(identity)>500:raise ValueError("Task has no open, identifiable captain hold")
    code,out,_=run(home,"fm-fleet-snapshot.sh",["--json"])
    if code:raise ValueError("Cannot re-read the held task")
    snapshot=json.loads(out)
    if snapshot.get("schema")!="fm-fleet-snapshot.v1" or snapshot.get("fm_home")!=str(home):raise ValueError("Decision snapshot home mismatch")
    row=next((row for row in snapshot.get("backlog",{}).get("records",[]) if row.get("id")==task and row.get("structured")),None)
    if not row or row.get("hold_kind")!="captain" or row.get("state")=="done":raise ValueError("Task is no longer held for the captain")
    question=row.get("hold_reason")
    if not isinstance(question,str) or not question or len(question)>8000:raise ValueError("Question is missing or exceeds the display limit; answer through Firstmate")
    value={"task":task,"identity":identity.strip(),"title":row.get("title"),"question":question,"until":row.get("hold_until")}
    value["token"]=hashlib.sha256(json.dumps(value,sort_keys=True).encode()).hexdigest()
    return value


def run(home, script, args, body=None, timeout=15):
    command=home/"bin"/script
    if not command.is_file():
        raise ValueError("Required Firstmate capability is unavailable: "+script)
    with tempfile.TemporaryFile() as output, tempfile.TemporaryFile() as errors, tempfile.TemporaryFile() as stdin:
        if body is not None:
            stdin.write(body.encode("utf-8")); stdin.seek(0)
        process=subprocess.Popen(["bash",str(command),*args],cwd=home,env=environment(home),
                                 stdin=stdin,stdout=output,stderr=errors,start_new_session=True)
        deadline=time.monotonic()+timeout
        try:
            while process.poll() is None:
                if time.monotonic()>deadline: raise TimeoutError("Command outcome is uncertain; inspect receipts before retrying")
                if max(os.fstat(output.fileno()).st_size,os.fstat(errors.fileno()).st_size)>1024*1024:
                    raise ValueError("Command output exceeded its limit")
                time.sleep(0.05)
            output.seek(0);errors.seek(0)
            stdout=output.read(1024*1024+1);stderr=errors.read(4096).decode("utf-8",errors="replace")
            if len(stdout)>1024*1024:raise ValueError("Command output exceeded its limit")
            return process.returncode,stdout.decode("utf-8"),stderr
        finally:
            try:os.killpg(process.pid,signal.SIGKILL)
            except ProcessLookupError:pass
            process.wait()


def execute(home, request):
    environment(home)
    if request.get("home")!=str(home):raise ValueError("Request home changed")
    action=request.get("action")
    if action=="decision_preview":return {"preview":decision_preview(home,request.get("task"))}
    if action=="decision_answer":
        text=request.get("text");mode=request.get("mode")
        if not isinstance(text,str) or not text.strip() or len(text.encode())>8192 or "\x00" in text:raise ValueError("Enter an answer of 1 to 8,192 UTF-8 bytes")
        if text.strip().lower()=="reconcile":raise ValueError("Reconcile is not a decision answer; ask Firstmate to recheck reality")
        if mode not in ("close","release"):raise ValueError("Choose close question or resume work explicitly")
        preview=decision_preview(home,request.get("task"))
        if request.get("token")!=preview["token"]:raise ValueError("Hold changed since preview. Read the new question before answering")
        with tempfile.TemporaryDirectory(prefix="smartmate-answer-") as directory:
            decision=Path(directory)/"answer.txt";decision.write_text(text,encoding="utf-8");decision.chmod(0o600)
            args=["answer",preview["task"],"--decision-file",str(decision)]+(["--release"] if mode=="release" else [])
            code,out,err=run(home,"fm-captain-hold.sh",args,timeout=20)
        if code:raise ValueError("Firstmate refused or could not confirm the answer: "+err[:700])
        code,identity,_=run(home,"fm-captain-hold.sh",["open",preview["task"],"--identity"])
        if code!=1:raise ValueError("Answer command finished but hold closure is unconfirmed; inspect Firstmate before retrying")
        return {"decision":{"task":preview["task"],"mode":mode,"recorded":True}}
    if action=="inbox_status":
        result={}
        for name,args,schema in [("ready",["ready"],"fm-primary-ready.v1"),("receipts",["receipts"],"fm-inbox-receipts.v1")]:
            code,out,err=run(home,"fm-inbox.sh",args)
            if code:raise ValueError("Inbox "+name+" unavailable: "+err[:300])
            value=json.loads(out)
            if value.get("schema")!=schema:raise ValueError("Unsupported Inbox "+name+" schema")
            result[name]=value
        return result
    if action=="inbox_note":
        body=request.get("text","");identity=request.get("request_id","")
        if not isinstance(body,str) or not body.strip() or len(body.encode())>8000 or "\x00" in body:
            raise ValueError("Enter a request of 1 to 8,000 UTF-8 bytes")
        if not re.fullmatch(r"smartmate-[A-Za-z0-9_-]{8,100}",identity):raise ValueError("Invalid request identity")
        code,out,err=run(home,"fm-inbox.sh",["note","--request-id",identity,"--json","-"],body)
        try:value=json.loads(out)
        except ValueError:raise ValueError("Request outcome unconfirmed; inspect Inbox receipts before retrying")
        if value.get("schema")!="fm-inbox-note.v1" or value.get("request_id")!=identity:
            raise ValueError("Unexpected Inbox receipt identity")
        if code not in (0,3) or not value.get("saved"):raise ValueError("Request not confirmed saved: "+err[:300])
        return {"note":value,"warning":None if code==0 else "Saved, but Firstmate was not woken. Inspect receipt before retrying."}
    raise ValueError("Unsupported action")


if __name__=="__main__":
    try:
        home=Path(sys.argv[1]);request=json.loads("".join(sys.argv[2:]));result=execute(home,request)
        print(json.dumps({"ok":True,"home":str(home),**result}))
    except (OSError,ValueError,TimeoutError,TypeError) as error:
        print(json.dumps({"ok":False,"error":str(error),"uncertain":isinstance(error,TimeoutError)}))
