import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec=importlib.util.spec_from_file_location("actions",Path(__file__).resolve().parents[1]/"src/firstmate_actions.py")
actions=importlib.util.module_from_spec(spec);spec.loader.exec_module(actions)


class ActionTests(unittest.TestCase):
    def test_pr_checks_distinguish_failure_pending_unknown_and_revision_changes(self):
        data={"headRefOid":"a"*40,"statusCheckRollup":[
            {"name":"unit","status":"COMPLETED","conclusion":"SUCCESS"},
            {"name":"lint","status":"COMPLETED","conclusion":"FAILURE"},
            {"name":"build","status":"IN_PROGRESS"},
            {"context":"external","state":"PENDING"},
            {"name":"unreadable"}]}
        result=actions.summarize_pr(data,"b"*40)
        self.assertFalse(result["revision_matches"])
        self.assertEqual(result["counts"],{"passed":1,"failed":1,"pending":2,"unknown":1})
        self.assertIsNone(actions.summarize_pr({"headRefOid":"a"*40},None)["revision_matches"])
        self.assertEqual(actions.summarize_pr({"headRefOid":"a"*40},None)["checks"],[])
        with self.assertRaises(ValueError):actions.summarize_pr({},None)

    def test_review_read_is_bound_to_recorded_task_pr_and_uses_only_gh_view(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);url="https://github.com/example/fixture/pull/1";calls=[]
            task={"id":"work","spawn_gen":"g1","pr":{"url":url,"head":"a"*40},"current_state":{"state":"working","source":"run-step","detail":"CI running"}}
            snapshot={"schema":"fm-fleet-snapshot.v1","fm_home":name,"tasks":[task],"backlog":{"records":[]}}
            def fake_run(*args,**kwargs):return 0,json.dumps(snapshot),""
            def fake_program(h,args,*other,**kwargs):
                calls.append(args);self.assertEqual(args[:3],["gh","pr","view"])
                return 0,json.dumps({"url":url,"headRefOid":"a"*40,"statusCheckRollup":[]}),""
            request={"home":name,"action":"review_evidence","task":"work","generation":"g1","url":url,"recorded_head":"a"*40}
            with patch.object(actions,"run",fake_run),patch.object(actions,"program",fake_program):
                for change in [{"url":"https://github.com/other/repo/pull/2"},{"generation":"old"},{"recorded_head":"b"*40}]:
                    with self.assertRaises(ValueError):actions.execute(home,{**request,**change})
                self.assertEqual(calls,[])
                value=actions.execute(home,request)
                self.assertTrue(value["review"]["pr"]["revision_matches"])
                self.assertEqual(value["review"]["validation"]["source"],"run-step")
            for candidate in ["https://evil.example/a/b/pull/1","https://user:password@github.com/a/b/pull/1","https://github.com/a/b/pull/1?token=secret","file:///tmp/pr"]:
                with self.assertRaises(ValueError):actions.github_url(home,candidate)

    def test_decision_requires_current_hold_and_explicit_mode_then_records_exact_words(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);submitted=[]
            row={"id":"question","structured":True,"title":"Question","hold_kind":"captain","hold_reason":"Choose A or B","state":"in_flight"}
            def fake_run(h,script,args,body=None,timeout=15):
                if script=="fm-fleet-snapshot.sh":return 0,json.dumps({"schema":"fm-fleet-snapshot.v1","fm_home":name,"backlog":{"records":[row]}}),""
                if args[0]=="open":return (1,"","") if submitted else (0,"#4\n","")
                if args[0]=="answer":
                    submitted.append({"args":args,"text":Path(args[args.index("--decision-file")+1]).read_text()})
                    return 0,"recorded", ""
                raise AssertionError(args)
            with patch.object(actions,"run",fake_run):
                preview=actions.execute(home,{"home":name,"action":"decision_preview","task":"question"})["preview"]
                self.assertEqual(preview["identity"],"#4")
                base={"home":name,"action":"decision_answer","task":"question","token":preview["token"],"mode":"release","text":"Choose A. Resume the fictional work."}
                for change in [{"token":"old"},{"mode":"unknown"},{"text":"reconcile"},{"text":"é"*4097}]:
                    with self.assertRaises(ValueError):actions.execute(home,{**base,**change})
                self.assertEqual(submitted,[])
                result=actions.execute(home,base)
                self.assertTrue(result["decision"]["recorded"])
                self.assertIn("--release",submitted[0]["args"]);self.assertEqual(submitted[0]["text"],base["text"])
                with self.assertRaises(ValueError):actions.execute(home,base)

    def test_invalid_request_never_executes_a_command(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name)
            for request in [dict(action="inbox_note",text="hello",request_id="invalid"),
                            dict(action="inbox_note",text="",request_id="smartmate-fixture123"),
                            dict(action="inbox_note",text="é"*4001,request_id="smartmate-fixture123"),
                            dict(action="shell",text="touch /tmp/unsafe")]:
                with self.assertRaises(ValueError):actions.execute(home,dict(request,home=name))
            with self.assertRaises(ValueError):actions.execute(home,{"home":"/different","action":"inbox_status"})

    def test_stdin_preserves_literal_request_and_saved_unannounced_receipt(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);(home/"bin").mkdir()
            (home/"bin/fm-inbox.sh").write_text('''#!/bin/bash
test "$1" = note || exit 7
test "$2" = --request-id || exit 8
cat > "$FM_HOME/body.txt"
python3 - "$3" <<'PY'
import json,sys
print(json.dumps({"schema":"fm-inbox-note.v1","saved":True,"request_id":sys.argv[1],"id":"fixture-note","announced":False}))
PY
exit 3
''')
            text="ação $HOME `touch unsafe` $(echo nope)\n--flags stay text"
            result=actions.execute(home,{"home":name,"action":"inbox_note","request_id":"smartmate-fixture123","text":text})
            self.assertEqual((home/"body.txt").read_text(),text)
            self.assertTrue(result["note"]["saved"]);self.assertIn("not woken",result["warning"])

    @unittest.skipUnless(os.environ.get("SMARTMATE_FIRSTMATE_SOURCE"),"Supply an upstream checkout for isolated contract E2E")
    def test_real_upstream_inbox_saves_and_replays_one_note(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);(home/"bin").symlink_to(Path(os.environ["SMARTMATE_FIRSTMATE_SOURCE"])/"bin",target_is_directory=True)
            for child in ("config","state","data"):(home/child).mkdir()
            request={"home":name,"action":"inbox_note","request_id":"smartmate-upstream123","text":"Fictional request: ação $HOME\nDo not contact anyone."}
            first=actions.execute(home,request);second=actions.execute(home,request)
            self.assertTrue(first["note"]["saved"])
            self.assertEqual(first["note"]["id"],second["note"]["id"])
            self.assertEqual(len(list((home/"state/inbox").glob("*.note"))),1)
            status=actions.execute(home,{"home":name,"action":"inbox_status"})
            self.assertEqual(status["receipts"]["schema"],"fm-inbox-receipts.v1")
            self.assertEqual(status["ready"]["schema"],"fm-primary-ready.v1")


if __name__=="__main__":unittest.main()
