import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest

spec=importlib.util.spec_from_file_location("actions",Path(__file__).resolve().parents[1]/"src/firstmate_actions.py")
actions=importlib.util.module_from_spec(spec);spec.loader.exec_module(actions)


class ActionTests(unittest.TestCase):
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
