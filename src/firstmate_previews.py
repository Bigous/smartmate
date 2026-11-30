"""Compiled with task resource guards; verifies an existing service, never starts it."""
from urllib.parse import urlparse


def service_identity(profile,root,data_root,rows=None):
    url=profile.get("url");parsed=urlparse(url or "")
    if parsed.scheme not in ("http","https") or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:raise ValueError("Configure a credential-free HTTP(S) preview URL")
    port=profile.get("port")
    if not isinstance(port,int) or isinstance(port,bool) or not 0<port<65536 or port!=(parsed.port or (443 if parsed.scheme=="https" else 80)):raise ValueError("Preview port does not match its URL")
    service=Path(profile.get("serviceRoot","")).resolve()
    if not service.is_dir() or not (service==root or service.is_relative_to(root) or service.is_relative_to(data_root)):raise ValueError("Preview service directory does not belong to this task")
    if rows is None:
        result=subprocess.run(["ss","-ltnpH"],capture_output=True,text=True,timeout=4)
        if result.returncode:raise ValueError("Listener identity unavailable")
        rows=[]
        for line in result.stdout.splitlines():
            fields=line.split()
            if len(fields)<4 or not fields[3].endswith(":"+str(port)):continue
            address=fields[3].rsplit(":",1)[0].strip("[]")
            if address not in ("0.0.0.0","*","::",parsed.hostname):continue
            for pid in re.findall(r"pid=([0-9]+)",line):
                try:
                    cwd=Path(os.readlink(Path("/proc")/pid/"cwd")).resolve()
                    start=Path("/proc",pid,"stat").read_text().rsplit(")",1)[1].split()[19]
                    rows.append({"pid":pid,"cwd":str(cwd),"start":start})
                except OSError:pass
    selected=next((row for row in rows if Path(row["cwd"]).resolve()==service),None)
    if not selected:raise ValueError("No listener for this port belongs to the configured task service directory")
    proof={"url":url,"port":port,"service_root":str(service),"pid":selected["pid"],"start":selected["start"],"observed_at":time.time()}
    proof["identity"]=hashlib.sha256(json.dumps({key:value for key,value in proof.items() if key!="observed_at"},sort_keys=True).encode()).hexdigest()
    return proof


def preview_execute(home,request):
    task,backlog,root=task_context(home,request);profile=request.get("profile") or {}
    if not root or profile.get("home")!=str(home) or profile.get("machine")!=request.get("machine") or profile.get("worktree")!=str(root) or profile.get("taskId") not in (None,request["task"]):raise ValueError("Preview mapping does not match this task")
    data_root=(home/"data"/request["task"]).resolve()
    if not data_root.is_relative_to(home.resolve()):raise ValueError("Task data directory escapes its home")
    return {"service":service_identity(profile,root,data_root)}


if __name__=="__main__":
    try:
        home=Path(sys.argv[1]);request=json.loads("".join(sys.argv[2:]));print(json.dumps({"ok":True,"home":str(home),**preview_execute(home,request)}))
    except (OSError,ValueError,TypeError,KeyError,subprocess.SubprocessError) as error:print(json.dumps({"ok":False,"error":str(error)}))
