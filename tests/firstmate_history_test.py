import importlib.util,json,tempfile,unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("history",Path(__file__).resolve().parents[1]/"src/firstmate_history.py")
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)

class HistoryTests(unittest.TestCase):
    def test_completed_task_events_survive_without_worker_and_duplicates_are_folded(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);(home/"state").mkdir();(home/"config").mkdir();(home/"config/fleet-ledger").touch()
            row={"v":1,"ts":1790000000,"task":"gone","event":"task.merged","pr":"https://github.com/a/b/pull/1"}
            data=[row,row,{**row,"event":"future-event"},{**row,"task":"other"}]
            (home/"state/fleet-ledger.jsonl").write_text("".join(json.dumps(item)+"\n" for item in data)+"{incomplete")
            value=module.history(home,{"home":name,"task":"gone"})
            self.assertTrue(value["enabled"]);self.assertEqual(len(value["events"]),1)
            self.assertEqual(value["events"][0]["event"],"task.merged")
    def test_disabled_empty_and_wrong_source(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name)
            self.assertFalse(module.history(home,{"home":name,"task":"a"})["enabled"])
            for request in [{"home":"/other","task":"a"},{"home":name,"task":"../a"}]:
                with self.assertRaises(ValueError):module.history(home,request)
    def test_tail_and_row_bounds_are_disclosed(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);(home/"state").mkdir()
            rows=[{"v":1,"ts":1790000000+i,"task":"a","event":"task.status","text":str(i)} for i in range(20)]
            (home/"state/fleet-ledger.jsonl").write_text("".join(json.dumps(row)+"\n" for row in rows))
            value=module.history(home,{"home":name,"task":"a"},byte_limit=600,row_limit=2)
            self.assertTrue(value["truncated"]);self.assertEqual(len(value["events"]),2)

if __name__=="__main__":unittest.main()
