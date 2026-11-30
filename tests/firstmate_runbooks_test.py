import hashlib,json,tempfile,time,unittest,sys,os
from pathlib import Path
from unittest.mock import patch

root=Path(__file__).resolve().parents[1]
scope={"__name__":"runbooks"}
exec(compile((root/"src/firstmate_resources.py").read_text().split('if __name__=="__main__":')[0]+(root/"src/firstmate_runbooks.py").read_text(),"<runbooks>","exec"),scope)

def fixture_launcher(home,directory,request):
    with (directory/"worker.log").open("wb") as output:
        os.posix_spawn(sys.executable,[sys.executable,"-c",scope["WORKER"],str(directory)],dict(os.environ),setsid=True,
          file_actions=[(os.POSIX_SPAWN_DUP2,output.fileno(),1),(os.POSIX_SPAWN_DUP2,output.fileno(),2)])

class RunbookTests(unittest.TestCase):
    def test_durable_job_replay_and_hash_guard(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);work=home/"work";work.mkdir();anchor=work/"README.md";anchor.write_text("Verified fixture recipe")
            profile={"id":"fixture","label":"Fixture","home":name,"machine":"dev","worktree":str(work),"cwd":".","timeout":5,
              "argv":[sys.executable,"-c","from pathlib import Path; p=Path('count'); p.write_text(str(int(p.read_text())+1) if p.exists() else '1'); print('fixture passed')"],
              "anchors":[{"path":"README.md","sha256":hashlib.sha256(anchor.read_bytes()).hexdigest()}]}
            request={"home":name,"machine":"dev","task":"fixture-task","job":"run-fixture","action":"runbook_start","profile":profile}
            with patch.dict(scope,{"task_context":lambda home,request:({}, {},work),"launch_worker":fixture_launcher}):
                first=scope["runbook_execute"](home,request);replay=scope["runbook_execute"](home,request)
                self.assertTrue(replay["replay"])
                for _ in range(50):
                    job=scope["job_status"](home,"fixture-task","run-fixture")
                    if job["state"]["stage"] in ("completed","failed"):break
                    time.sleep(.05)
                self.assertEqual(job["state"]["stage"],"completed");self.assertEqual(job["state"]["exit_code"],0)
                self.assertEqual((work/"count").read_text(),"1");self.assertIn("fixture passed",job["output"])
                anchor.write_text("Changed recipe")
                with self.assertRaises(ValueError):scope["runbook_execute"](home,{**request,"job":"another-run"})
            listed=scope["runbook_execute"](home,{"home":name,"task":"fixture-task","action":"runbook_list"})
            self.assertEqual(len(listed["jobs"]),1)
    def test_runbook_scope_and_unknown_outcomes_do_not_execute_a_fallback(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);work=home/"work";work.mkdir()
            with patch.dict(scope,{"task_context":lambda h,r:({}, {},work)}):
                with self.assertRaises(ValueError):scope["runbook_execute"](home,{"home":name,"task":"a","job":"b","action":"runbook_start","machine":"dev","profile":{"worktree":"/other"}})
            with self.assertRaises(ValueError):scope["job_directory"](home,"../escape","run")
    def test_nonzero_missing_program_and_timeout_leave_honest_durable_results(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);work=home/"work";work.mkdir();anchor=work/"recipe";anchor.write_text("fixture")
            for index,(argv,timeout) in enumerate([([sys.executable,"-c","raise SystemExit(7)"],3),(["smartmate-no-such-fixture-program"],3),([sys.executable,"-c","import time;time.sleep(5)"],1)]):
                profile={"id":"fixture","home":name,"machine":"dev","worktree":str(work),"argv":argv,"timeout":timeout,"anchors":[{"path":"recipe","sha256":hashlib.sha256(anchor.read_bytes()).hexdigest()}]}
                with patch.dict(scope,{"task_context":lambda h,r:({}, {},work),"launch_worker":fixture_launcher}):scope["runbook_execute"](home,{"home":name,"machine":"dev","task":"a","job":"run-"+str(index),"action":"runbook_start","profile":profile})
                for _ in range(60):
                    job=scope["job_status"](home,"a","run-"+str(index))
                    if job["state"]["stage"]=="failed":break
                    time.sleep(.05)
                self.assertEqual(job["state"]["stage"],"failed")

if __name__=="__main__":unittest.main()
