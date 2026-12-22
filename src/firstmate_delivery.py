
# Combined with task resource identity guards by the build.
def delivery_execute(home,request):
    task,backlog,root=task_context(home,request)
    if not root:raise ValueError("No current worktree recorded for this task")
    def git(args,strip=True):
        result=subprocess.run(["git","--no-optional-locks","-C",str(root),*args],capture_output=True,timeout=6)
        if result.returncode:raise ValueError("Cannot read Git delivery evidence")
        if len(result.stdout)>262144:raise ValueError("Git evidence exceeds display budget")
        output=result.stdout.decode("utf8",errors="replace")
        return output.strip() if strip else output
    head=git(["rev-parse","HEAD"])
    branch=git(["branch","--show-current"]) or "Detached HEAD"
    status=git(["status","--porcelain=v1","--untracked-files=normal"])
    commits=None
    base=request.get("base")
    if isinstance(base,str) and len(base)==len(head) and all(c in "0123456789abcdef" for c in base):
        ancestor=subprocess.run(["git","-C",str(root),"merge-base","--is-ancestor",base,head],capture_output=True,timeout=6)
        if ancestor.returncode==0:
            commits=git(["log","--max-count=31","--format=%h %s",base+".."+head]).splitlines()
    comparison=(base if commits is not None else head)
    diff=["--literal-pathspecs","diff","--no-ext-diff","--no-textconv","--no-color","--no-renames"]
    if request.get("action")=="delivery_diff":
        if request.get("head")!=head or request.get("base")!=(base if commits is not None else None):
            raise ValueError("Delivery revision changed; refresh delivery evidence")
        path=request.get("path")
        if not isinstance(path,str) or not path or path.startswith("/") or any(part in ("",".","..") for part in path.split("/")) or any(ord(c)<32 or ord(c)==127 for c in path):
            raise ValueError("Invalid diff path")
        patch=git([*diff,comparison,"--",path],strip=False)
        if head!=git(["rev-parse","HEAD"]):raise ValueError("Revision changed during diff read; refresh")
        return {"diff":{"path":path,"head":head,"base":comparison,"text":patch}}
    diff_paths=git([*diff,"--name-only","-z",comparison,"--"],strip=False).split("\0")
    diff_paths=[path for path in diff_paths if path and all(ord(c)>=32 and c not in "\x7f\ufffd" for c in path)]
    if head!=git(["rev-parse","HEAD"]):raise ValueError("Revision changed during delivery read; refresh")
    lines=status.splitlines()
    return {"git":{"root":str(root),"head":head,"branch":branch,"changed":len(lines),"paths":lines[:80],"diff_paths":diff_paths[:80],"truncated":len(lines)>80 or len(diff_paths)>80,"observed_at":time.time(),
                   "base":base if commits is not None else None,"commits":commits[:30] if commits is not None else None,
                   "commits_truncated":commits is not None and len(commits)>30}}

if __name__=="__main__":
    try:
        home=Path(sys.argv[1]);request=json.loads("".join(sys.argv[2:]));print(json.dumps({"ok":True,"home":str(home),**delivery_execute(home,request)}))
    except (OSError,ValueError,TypeError,TimeoutError,subprocess.TimeoutExpired) as error:print(json.dumps({"ok":False,"error":str(error)}))
