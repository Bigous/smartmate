# Generated from src/firstmate_actions.py.
"""Explicit, bounded Firstmate actions. Never infer or submit an answer."""
import json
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
    return dict(os.environ, FM_HOME=str(home), FM_ROOT_OVERRIDE=str(home),
                FM_STATE_OVERRIDE=str(home/"state"), FM_DATA_OVERRIDE=str(home/"data"),
                FM_CONFIG_OVERRIDE=str(home/"config"), FM_PROJECTS_OVERRIDE=str(home/"projects"))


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
