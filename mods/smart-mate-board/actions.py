# Generated from src/firstmate_actions.py.
"""Explicit, bounded Firstmate actions; answers must contain the user's words."""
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
from urllib.parse import urlparse


def environment(home):
    if not home.is_absolute() or not home.is_dir():
        raise ValueError("An existing absolute Firstmate home is required")
    local_bin=Path.home()/".local/bin"
    path=(str(local_bin)+os.pathsep if local_bin.is_dir() else "")+os.environ.get("PATH","")
    return dict(os.environ, PATH=path, FM_HOME=str(home), FM_ROOT_OVERRIDE=str(home),
                FM_STATE_OVERRIDE=str(home/"state"), FM_DATA_OVERRIDE=str(home/"data"),
                FM_CONFIG_OVERRIDE=str(home/"config"), FM_PROJECTS_OVERRIDE=str(home/"projects"),
                FM_CREW_STATE_NO_FORGE="1",FM_SNAPSHOT_CREW_STATE_TIMEOUT="3",FM_SNAPSHOT_BUDGET="2")


def github_url(home,value):
    if not isinstance(value,str):raise ValueError("No recorded GitHub PR URL")
    parsed=urlparse(value);allowed={"github.com"}
    config=home/"config/github-hosts"
    if config.is_file():
        allowed.update(line.split("#",1)[0].strip().lower() for line in config.read_text().splitlines() if line.split("#",1)[0].strip())
    if parsed.scheme!="https" or parsed.netloc.lower() not in allowed or parsed.username or parsed.password or parsed.query or not re.fullmatch(r"/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/pull/[0-9]+/?",parsed.path):
        raise ValueError("PR must belong to GitHub or an explicitly configured GitHub host")
    return f"https://{parsed.netloc}{parsed.path.rstrip('/')}"


def summarize_pr(data,recorded_head):
    head=data.get("headRefOid")
    if not isinstance(head,str) or not re.fullmatch(r"[a-f0-9]{40}|[a-f0-9]{64}",head):raise ValueError("GitHub did not return a valid PR revision")
    checks=[]
    for item in (data.get("statusCheckRollup") or [])[:100]:
        status=item.get("status") or item.get("state") or "UNKNOWN"
        result=item.get("conclusion") or item.get("state") or "UNKNOWN"
        if status not in ("COMPLETED","SUCCESS","FAILURE","ERROR"):bucket="pending" if status in ("IN_PROGRESS","QUEUED","PENDING","WAITING","REQUESTED") else "unknown"
        elif result in ("SUCCESS","NEUTRAL","SKIPPED"):bucket="passed"
        elif result in ("FAILURE","ERROR","TIMED_OUT","CANCELLED","ACTION_REQUIRED","STARTUP_FAILURE","STALE"):bucket="failed"
        else:bucket="unknown"
        checks.append({"name":str(item.get("name") or item.get("context") or "Unnamed check")[:300],
                       "status":status,"result":result,"bucket":bucket,
                       "url":item.get("detailsUrl") or item.get("targetUrl")})
    return {"url":data.get("url"),"title":data.get("title"),"state":data.get("state"),"draft":data.get("isDraft"),
            "head":head,"recorded_head":recorded_head,"revision_matches":head==recorded_head if recorded_head else None,
            "review":data.get("reviewDecision") or "UNKNOWN","mergeable":data.get("mergeable") or "UNKNOWN",
            "checks":checks,"checks_omitted":len(data.get("statusCheckRollup") or [])>100,
            "counts":{bucket:sum(check["bucket"]==bucket for check in checks) for bucket in ("passed","failed","pending","unknown")},
            "observed_at":time.time()}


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
    return program(home,["bash",str(command),*args],body,timeout)


def program(home,argv,body=None,timeout=15):
    with tempfile.TemporaryFile() as output, tempfile.TemporaryFile() as errors, tempfile.TemporaryFile() as stdin:
        if body is not None:
            stdin.write(body.encode("utf-8")); stdin.seek(0)
        process=subprocess.Popen(argv,cwd=home,env=dict(environment(home),GH_PROMPT_DISABLED="1",GIT_TERMINAL_PROMPT="0"),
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
    if action=="review_evidence":
        task_id=request.get("task")
        if not isinstance(task_id,str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,199}",task_id):raise ValueError("Invalid task identity")
        code,out,_=run(home,"fm-fleet-snapshot.sh",["--json"])
        if code:raise ValueError("Cannot re-read task evidence")
        snapshot=json.loads(out)
        if snapshot.get("schema")!="fm-fleet-snapshot.v1" or snapshot.get("fm_home")!=str(home):raise ValueError("Review source home mismatch")
        task=next((row for row in snapshot.get("tasks",[]) if row.get("id")==task_id),{})
        backlog=next((row for row in snapshot.get("backlog",{}).get("records",[]) if row.get("id")==task_id and row.get("structured")),{})
        if not task and not backlog:raise ValueError("Task no longer present in this home")
        if request.get("generation") and request["generation"]!=task.get("spawn_gen"):raise ValueError("Task generation changed")
        pr=task.get("pr") or {};url=pr.get("url") or backlog.get("pr_url");head=pr.get("head")
        if url!=request.get("url") or head!=request.get("recorded_head"):raise ValueError("Recorded PR identity changed; refresh Tasks first")
        current=task.get("current_state") or {}
        validation={key:current.get(key) for key in ("state","source","detail","observed_at")}
        review={"task":task_id,"validation":validation,"pr":None}
        if url:
            canonical=github_url(home,url)
            fields="url,title,state,isDraft,headRefOid,reviewDecision,mergeable,statusCheckRollup"
            code,out,err=program(home,["gh","pr","view",canonical,"--json",fields])
            if code:raise ValueError("GitHub PR read failed: "+err[:500])
            data=json.loads(out)
            if github_url(home,data.get("url")).lower()!=canonical.lower():raise ValueError("GitHub response belongs to another PR")
            review["pr"]=summarize_pr(data,head)
        return {"review":review}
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
