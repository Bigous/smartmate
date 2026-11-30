import tempfile,unittest
from pathlib import Path
from unittest.mock import patch
root=Path(__file__).resolve().parents[1];scope={"__name__":"previews"}
exec(compile((root/"src/firstmate_resources.py").read_text().split('if __name__=="__main__":')[0]+(root/"src/firstmate_previews.py").read_text(),"<previews>","exec"),scope)

class PreviewTests(unittest.TestCase):
    def test_listener_is_bound_to_task_service_root_and_process_generation(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);work=home/"work";work.mkdir();lab=home/"data/task/lab";lab.mkdir(parents=True)
            profile={"url":"http://127.0.0.1:4200/","port":4200,"serviceRoot":str(lab)}
            rows=[{"pid":"12","cwd":str(lab),"start":"100"}]
            result=scope["service_identity"](profile,work,home/"data/task",rows)
            self.assertEqual(result["pid"],"12")
            changed=scope["service_identity"](profile,work,home/"data/task",[{**rows[0],"start":"200"}])
            self.assertNotEqual(result["identity"],changed["identity"])
            with self.assertRaises(ValueError):scope["service_identity"](profile,work,home/"data/task",[{**rows[0],"cwd":str(home)}])
            for url in ["http://user:password@127.0.0.1:4200/","http://127.0.0.1:4200/?token=x","file:///tmp/app","http://127.0.0.1:4201/"]:
                with self.assertRaises(ValueError):scope["service_identity"]({**profile,"url":url},work,home/"data/task",rows)
    def test_other_task_mapping_is_refused_before_network_or_listener_probe(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);work=home/"work";work.mkdir()
            request={"home":name,"task":"task","machine":"dev","profile":{"home":name,"machine":"dev","worktree":str(work),"taskId":"other"}}
            with patch.dict(scope,{"task_context":lambda h,r:({}, {},work)}):
                with self.assertRaises(ValueError):scope["preview_execute"](home,request)

if __name__=="__main__":unittest.main()
