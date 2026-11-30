# Generated from src/firstmate_history.py.
"""Read bounded historical ledger events, including tasks without live workers."""
import hashlib
import json
import math
from pathlib import Path
import re
import sys

EVENTS={"task.dispatched","task.status","task.pr_ready","task.merged","task.cleaned_up"}


def history(home,request,byte_limit=2*1024*1024,row_limit=200):
    if not home.is_absolute() or not home.is_dir() or request.get("home")!=str(home):raise ValueError("History home mismatch")
    task=request.get("task")
    if not isinstance(task,str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,199}",task):raise ValueError("Enter a valid task ID")
    flag=home/"config/fleet-ledger";ledger=home/"state/fleet-ledger.jsonl"
    result={"task":task,"enabled":flag.exists(),"events":[],"truncated":False,"malformed":0,
            "enabled_at":flag.stat().st_mtime if flag.exists() else None}
    if not ledger.is_file():return result
    if ledger.is_symlink():raise ValueError("History ledger must not be a symbolic link")
    size=ledger.stat().st_size;start=max(0,size-byte_limit)
    with ledger.open("rb") as stream:
        stream.seek(start);data=stream.read(byte_limit)
    if start:
        data=data.split(b"\n",1)[-1];result["truncated"]=True
    seen=set();events=[]
    for line in data.splitlines(keepends=True):
        if not line.endswith(b"\n"):continue
        if len(line)>131072:result["malformed"]+=1;continue
        try:
            row=json.loads(line)
            if row.get("v")!=1 or row.get("event") not in EVENTS or row.get("task")!=task:continue
            ts=row.get("ts")
            if isinstance(ts,bool) or not isinstance(ts,(float,int)) or not math.isfinite(ts) or not 0<=ts<=1e11:raise ValueError("Invalid event time")
            event={key:row.get(key) for key in ("v","ts","event","task")}
            for key in ("kind","project","harness","model","state","key","text","pr","via"):
                if isinstance(row.get(key),str):event[key]=row[key][:2000]
            fingerprint=hashlib.sha256(json.dumps(event,sort_keys=True).encode()).hexdigest()
            if fingerprint in seen:continue
            seen.add(fingerprint);events.append(event)
        except (ValueError,TypeError,AttributeError):result["malformed"]+=1
    result["truncated"]|=len(events)>row_limit
    result["events"]=events[-row_limit:]
    return result


if __name__=="__main__":
    try:
        home=Path(sys.argv[1]);request=json.loads("".join(sys.argv[2:]));result=history(home,request)
        print(json.dumps({"ok":True,"home":str(home),"history":result}))
    except (OSError,ValueError,TypeError) as error:print(json.dumps({"ok":False,"error":str(error)}))
