# Generated from task resource guards and src/firstmate_previews.py.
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
