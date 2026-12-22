# Generated from task resource guards and src/firstmate_runbooks.py.
"""Task-bound resources. Remote manifests never supply executable commands."""
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import signal
import struct
import subprocess
import sys
import tempfile
import time


def task_context(home,request):
    if not home.is_absolute() or not home.is_dir() or request.get("home")!=str(home):raise ValueError("Resource home mismatch")
    identity=request.get("task")
    if not isinstance(identity,str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,199}",identity):raise ValueError("Invalid task ID")
    env=dict(os.environ,FM_HOME=str(home),FM_ROOT_OVERRIDE=str(home),FM_STATE_OVERRIDE=str(home/"state"),
             FM_DATA_OVERRIDE=str(home/"data"),FM_CONFIG_OVERRIDE=str(home/"config"),FM_PROJECTS_OVERRIDE=str(home/"projects"),
             FM_CREW_STATE_NO_FORGE="1",FM_SNAPSHOT_CREW_STATE_TIMEOUT="3",FM_SNAPSHOT_BUDGET="2")
    with tempfile.TemporaryFile() as out,tempfile.TemporaryFile() as err:
        process=subprocess.Popen(["bash",str(home/"bin/fm-fleet-snapshot.sh"),"--json"],cwd=home,env=env,stdout=out,stderr=err,start_new_session=True)
        deadline=time.monotonic()+18
        try:
            while process.poll() is None:
                if time.monotonic()>deadline:raise TimeoutError("Task observation timed out")
                if max(os.fstat(out.fileno()).st_size,os.fstat(err.fileno()).st_size)>4*1024*1024:raise ValueError("Task observation exceeded size limit")
                time.sleep(0.05)
            if process.returncode:raise ValueError("Task observation failed")
            out.seek(0);raw=out.read(4*1024*1024+1)
            if len(raw)>4*1024*1024:raise ValueError("Task observation exceeded size limit")
            data=json.loads(raw)
        finally:
            try:os.killpg(process.pid,signal.SIGKILL)
            except ProcessLookupError:pass
            process.wait()
    if data.get("schema")!="fm-fleet-snapshot.v1" or data.get("fm_home")!=str(home):raise ValueError("Task source mismatch")
    task=next((row for row in data.get("tasks",[]) if row.get("id")==identity),{})
    backlog=next((row for row in data.get("backlog",{}).get("records",[]) if row.get("id")==identity and row.get("structured")),{})
    if not task and not backlog:raise ValueError("Task no longer present in this home")
    if request.get("generation") and request["generation"]!=task.get("spawn_gen"):raise ValueError("Task generation changed")
    root=(task.get("paths",{}).get("worktree") or {}).get("path")
    if request.get("root") and request["root"]!=root:raise ValueError("Task worktree changed")
    return task,backlog,Path(root).resolve() if root and Path(root).is_dir() else None


def confined(root,path):
    candidate=(root/path).resolve()
    if not candidate.is_relative_to(root.resolve()) or candidate==root.resolve():raise ValueError("Resource escapes task root")
    return candidate


def inventory(home,request,context):
    task,backlog,root=context;items=[];warnings=[];data=None;budget={"bytes":0,"until":time.monotonic()+8}
    def add(name,path,kind,expected=None,app=None):
        try:
            if not path.is_file():raise ValueError("File unavailable")
            size=path.stat().st_size
            if size>4*1024*1024:raise ValueError("File exceeds 4 MiB resource limit")
            if budget["bytes"]+size>16*1024*1024 or time.monotonic()>budget["until"]:raise ValueError("Attachment read budget reached")
            budget["bytes"]+=size
            digest=hashlib.sha256(path.read_bytes()).hexdigest()
            if expected and expected!=digest:raise ValueError("File differs from its recorded hash")
            items.append({"key":hashlib.sha256((kind+str(path)).encode()).hexdigest(),"name":str(name)[:300],"path":str(path),
                          "kind":kind,"app":app,"sha256":digest,"size":size})
        except (OSError,ValueError) as error:warnings.append(str(name)+": "+str(error))
    report_dir=home/"data"/request["task"]
    if not report_dir.resolve().is_relative_to(home.resolve()):raise ValueError("Report directory escapes Firstmate home")
    for name in ("report.md","visual-review.md"):
        path=report_dir/name
        if path.is_file():add(name,confined(report_dir,path),"report")
    if root:
        manifest=confined(root,".smartmate/context.json")
        if manifest.is_file():
            if manifest.stat().st_size>262144:raise ValueError("Attachment manifest too large")
            record=json.loads(manifest.read_text())
            if record.get("schema_version")!=1 or record.get("worktree")!=str(root) or record.get("machine")!=request.get("machine") or record.get("taskId") not in (None,request["task"]):raise ValueError("Attachment manifest identity mismatch")
            original=record.get("data") or {}
            data={key:str(original[key])[:2000] for key in ("engine","profile","executor","scope","executedSqlSha256","outcome","verification") if key in original}
            for artifact in (record.get("artifacts") or [])[:100]:
                for field,digest_field,kind in (("native","sha256","native"),("preview","previewSha256","preview")):
                    if not artifact.get(field):continue
                    digest=artifact.get(digest_field)
                    if not isinstance(digest,str) or not re.fullmatch(r"[a-f0-9]{64}",digest):warnings.append(str(artifact.get("name","Artifact"))+": recorded hash missing");continue
                    add(artifact.get("name","Artifact"),confined(root,artifact[field]),kind,digest,artifact.get("app"))
    return {"items":items,"data":data,"warnings":warnings,"root":str(root) if root else None}


def execute(home,request):
    context=task_context(home,request);resources=inventory(home,request,context)
    if request.get("action")=="resources":return {"resources":resources}
    if request.get("action") in ("resource_gallery","resource_document"):
        by_key={item["key"]:item for item in resources["items"]}
        def read(reference,extensions,limit):
            item=by_key.get(reference.get("key"))
            if not item or item["sha256"]!=reference.get("sha256"):
                raise ValueError("Resource revision changed; refresh attachments")
            path=Path(item["path"])
            ext=path.suffix.lower().lstrip(".")
            if ext not in extensions or item["size"]>limit:
                raise ValueError("Unsupported resource format or size")
            with path.open("rb") as stream:
                data=stream.read(limit+1)
            if len(data)>limit or hashlib.sha256(data).hexdigest()!=item["sha256"]:
                raise ValueError("Resource changed while reading")
            return {"key":item["key"],"sha":item["sha256"],"ext":"html" if ext=="htm" else ext,
                    "base64":base64.b64encode(data).decode("ascii")}
        if request["action"]=="resource_document":
            return {"document":read(request,{"pdf","htm","html"},4*1024*1024)}
        selected=request.get("items")
        if not isinstance(selected,list) or len(selected)>8 or not all(isinstance(item,dict) for item in selected):
            raise ValueError("Choose up to eight thumbnails")
        images=[]
        budget=5*1024*1024
        for reference in selected:
            try:
                item=read(reference,{"png","jpg","jpeg","webp"},min(4*1024*1024,budget))
                budget-=by_key[item["key"]]["size"]
                images.append(item)
            except (OSError,ValueError) as error:
                images.append({"key":reference.get("key"),"error":str(error)})
        return {"gallery":images}
    if request.get("action")=="resource_preview":
        item=next((item for item in resources["items"] if item["key"]==request.get("key")),None)
        if not item or item["sha256"]!=request.get("sha256"):raise ValueError("Resource revision changed; refresh attachments")
        if item["size"]>512*1024:raise ValueError("Inline preview limit is 512 KiB; use the native file")
        raw=Path(item["path"]).read_bytes()
        if hashlib.sha256(raw).hexdigest()!=item["sha256"]:raise ValueError("Resource changed while reading")
        if raw.startswith(b"\x89PNG\r\n\x1a\n") and len(raw)>=24:
            width,height=struct.unpack(">II",raw[16:24])
            if not 0<width<=16384 or not 0<height<=16384 or width*height>16000000:raise ValueError("Image dimensions exceed preview limit")
            return {"preview":{"kind":"png","base64":base64.b64encode(raw).decode(),"sha256":item["sha256"],"width":width,"height":height}}
        if b"\x00" in raw:raise ValueError("Binary native file; use a recorded PNG preview")
        return {"preview":{"kind":"text","text":raw.decode("utf-8"),"sha256":item["sha256"]}}
    raise ValueError("Unsupported resource action")


"""Compiled with firstmate_resources.py to retain task and worktree guards."""
import uuid
import socket
import shutil

WORKER=r'''
import json,os,pathlib,signal,subprocess,sys,time
directory=pathlib.Path(sys.argv[1]);request=json.loads((directory/'request.json').read_text());profile=request['profile']
def save(value):
 temporary=directory/'state.json.tmp';temporary.write_text(json.dumps(value));os.replace(temporary,directory/'state.json')
def ticks(pid):
 try:return pathlib.Path('/proc',str(pid),'stat').read_text().rsplit(')',1)[1].split()[19]
 except OSError:return None
state={'stage':'running','worker_pid':os.getpid(),'worker_start':ticks(os.getpid()),'started_at':time.time()};save(state)
with (directory/'output.log').open('wb') as output:
 try:process=subprocess.Popen(profile['argv'],cwd=request['cwd'],stdout=output,stderr=subprocess.STDOUT,start_new_session=True,env=dict(os.environ,GIT_TERMINAL_PROMPT='0'))
 except OSError as error:
  state.update(stage='failed',exit_code=None,error=str(error),finished_at=time.time());save(state);sys.exit(0)
 deadline=time.monotonic()+profile['timeout'];failure=None
 try:
  while process.poll() is None:
   if time.monotonic()>deadline:failure='Runbook time limit reached';break
   if output.tell()>4*1024*1024 or (directory/'output.log').stat().st_size>4*1024*1024:failure='Runbook output limit reached';break
   time.sleep(.1)
 finally:
  if failure:
   try:os.killpg(process.pid,signal.SIGKILL)
   except ProcessLookupError:pass
  code=process.wait()
state.update(stage='failed' if failure or code else 'completed',exit_code=code,error=failure,finished_at=time.time());save(state)
'''


def launch_worker(home,directory,request):
    session=request.get("session")
    if not isinstance(session,str) or not re.fullmatch(r"[A-Za-z0-9_-]+",session):raise ValueError("An explicit Core session is required")
    runtime=Path(os.environ.get("XDG_RUNTIME_DIR","/run/user/"+str(os.getuid())))
    candidates=[runtime/"herdr-core"/(session+".sock"),Path(os.environ.get("XDG_STATE_HOME",str(Path.home()/".local/state")))/"herdr-core"/session/(session+".sock")]
    endpoint=next((path for path in candidates if path.is_socket()),None)
    if endpoint is None:raise ValueError("Expected Core session is not running")
    with socket.socket(socket.AF_UNIX) as connection:connection.settimeout(1);connection.connect(str(endpoint))
    executable=Path.home()/".local/bin/hc"
    binary=str(executable) if executable.is_file() else shutil.which("hc")
    if not binary:raise ValueError("Core launcher unavailable")
    env={key:value for key,value in os.environ.items() if key not in ("HC_SOCKET","HC_TERMINAL_SOCKET")};env["HC_SESSION"]=session
    args=[binary,"run","--json","--bg","--no-parent","--outlive-parent","--no-notify","--rm","--cwd",str(home),
          "--label","smartmate.job="+directory.name,"--",sys.executable,"-c",WORKER,str(directory)]
    result=subprocess.run(args,env=env,capture_output=True,text=True,timeout=8)
    if result.returncode:raise ValueError("Core could not confirm the runbook launch")


def job_directory(home,task,identity):
    for value in (task,identity):
        if not isinstance(value,str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,199}",value):raise ValueError("Invalid job identity")
    return confined(home,"state/smartmate-runs/"+task+"/"+identity)


def job_status(home,task,identity):
    directory=job_directory(home,task,identity)
    if not (directory/"request.json").is_file():raise ValueError("Runbook job not found")
    request=json.loads((directory/"request.json").read_text())
    if request.get("home")!=str(home) or request.get("task")!=task:raise ValueError("Job source identity mismatch")
    state=json.loads((directory/"state.json").read_text()) if (directory/"state.json").is_file() else {"stage":"unknown"}
    if state.get("stage")=="starting" and time.time()-state.get("created_at",0)>10:state={**state,"stage":"unknown","error":"Worker startup not confirmed"}
    if state.get("stage")=="running":
        try:alive=Path("/proc",str(state["worker_pid"]),"stat").read_text().rsplit(")",1)[1].split()[19]==state.get("worker_start")
        except (OSError,KeyError):alive=False
        if not alive:state={**state,"stage":"unknown","error":"Worker no longer observed; inspect output before retrying"}
    output="";path=directory/"output.log"
    if path.is_file():
        with path.open("rb") as stream:stream.seek(max(0,path.stat().st_size-16000));output=stream.read(16000).decode("utf-8",errors="replace")
    return {"id":identity,"task":task,"root":request["root"],"profile_id":request["profile"]["id"],"label":request["profile"].get("label"),"cwd":request["cwd"],"argv":request["profile"]["argv"],"state":state,"output":output}


def runbook_execute(home,request):
    if request.get("home")!=str(home):raise ValueError("Runbook home mismatch")
    action=request.get("action")
    if action=="runbook_status":return {"job":job_status(home,request.get("task"),request.get("job"))}
    if action=="runbook_list":
        parent=job_directory(home,request.get("task"),"placeholder").parent
        directories=sorted((p for p in parent.iterdir() if p.is_dir()),key=lambda p:p.stat().st_mtime,reverse=True)[:20] if parent.is_dir() else []
        return {"jobs":[job_status(home,request["task"],p.name) for p in directories if (p/"request.json").is_file()]}
    if action!="runbook_start":raise ValueError("Unsupported runbook action")
    task,backlog,root=task_context(home,request);profile=request.get("profile") or {}
    if not root or profile.get("worktree")!=str(root) or profile.get("machine")!=request.get("machine") or profile.get("home")!=str(home):raise ValueError("Runbook profile does not match this task/worktree")
    argv=profile.get("argv")
    if not isinstance(argv,list) or not argv or len(argv)>40 or not all(isinstance(arg,str) and arg and "\x00" not in arg for arg in argv):raise ValueError("Invalid configured argv")
    if not profile.get("id") or not profile.get("anchors"):raise ValueError("Runbook needs a configured identity and source anchors")
    for anchor in profile["anchors"]:
        path=confined(root,anchor["path"])
        if not path.is_file() or path.stat().st_size>1024*1024 or hashlib.sha256(path.read_bytes()).hexdigest()!=anchor.get("sha256"):raise ValueError("Runbook source changed; review its configuration before running")
    cwd=root if profile.get("cwd",".")=="." else confined(root,profile["cwd"])
    if not cwd.is_dir():raise ValueError("Runbook working directory unavailable")
    profile={**profile,"timeout":min(900,max(1,int(profile.get("timeout",300))))}
    identity=request.get("job");directory=job_directory(home,request["task"],identity)
    record={"home":str(home),"task":request["task"],"root":str(root),"cwd":str(cwd),"profile":profile,"generation":request.get("generation")}
    if directory.exists():
        if not (directory/"request.json").is_file() or json.loads((directory/"request.json").read_text())!=record:raise ValueError("Job ID already belongs to another request")
        return {"job":job_status(home,request["task"],identity),"replay":True}
    directory.mkdir(parents=True,mode=0o700);path=directory/"request.json";path.write_text(json.dumps(record));path.chmod(0o600)
    (directory/"state.json").write_text(json.dumps({"stage":"starting","created_at":time.time()}))
    # Core owns the helper, independent of the short observation RPC and client.
    launch_worker(home,directory,request)
    return {"job":job_status(home,request["task"],identity),"replay":False}


if __name__=="__main__":
    try:
        home=Path(sys.argv[1]);request=json.loads("".join(sys.argv[2:]));print(json.dumps({"ok":True,"home":str(home),**runbook_execute(home,request)}))
    except (OSError,ValueError,TypeError,KeyError) as error:print(json.dumps({"ok":False,"error":str(error)}))
