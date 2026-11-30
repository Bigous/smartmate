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
