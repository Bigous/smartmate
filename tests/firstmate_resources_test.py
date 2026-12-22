import base64,hashlib,importlib.util,json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
spec=importlib.util.spec_from_file_location("resources",Path(__file__).resolve().parents[1]/"src/firstmate_resources.py")
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)

class ResourceTests(unittest.TestCase):
    def test_native_preview_report_and_data_are_task_bound_and_hash_checked(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);root=home/"work";root.mkdir();(root/".smartmate").mkdir()
            report=home/"data/task";report.mkdir(parents=True);(report/"report.md").write_text("Fictional report")
            png=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jfS8AAAAASUVORK5CYII=")
            (root/"preview.png").write_bytes(png);(root/"source.txt").write_text("Fictional Craft source")
            manifest={"schema_version":1,"machine":"dev","worktree":str(root),"taskId":"task",
              "data":{"engine":"SQLite","outcome":"Fixture verified","password":"must not cross transport"},
              "artifacts":[{"name":"Fixture","app":"Craft","native":"source.txt","sha256":hashlib.sha256((root/"source.txt").read_bytes()).hexdigest(),"preview":"preview.png","previewSha256":hashlib.sha256(png).hexdigest()}]}
            (root/".smartmate/context.json").write_text(json.dumps(manifest))
            request={"home":name,"machine":"dev","task":"task","root":str(root),"action":"resources"}
            with patch.object(module,"task_context",return_value=({}, {},root)):
                result=module.execute(home,request)["resources"]
                self.assertEqual(len(result["items"]),3);self.assertNotIn("password",result["data"])
                item=next(item for item in result["items"] if item["kind"]=="preview")
                preview=module.execute(home,{**request,"action":"resource_preview","key":item["key"],"sha256":item["sha256"]})["preview"]
                self.assertEqual(preview["kind"],"png");self.assertEqual(preview["width"],1)
                reference={"key":item["key"],"sha256":item["sha256"]}
                images=module.execute(home,{**request,"action":"resource_gallery","items":[reference]})["gallery"]
                self.assertEqual(base64.b64decode(images[0]["base64"]),png)
                self.assertEqual(images[0]["ext"],"png")
                (root/"preview.png").write_bytes(b"changed")
                images=module.execute(home,{**request,"action":"resource_gallery","items":[reference]})["gallery"]
                self.assertIn("revision changed",images[0]["error"])
                with self.assertRaises(ValueError):module.execute(home,{**request,"action":"resource_preview","key":item["key"],"sha256":item["sha256"]})
                manifest["taskId"]="other";(root/".smartmate/context.json").write_text(json.dumps(manifest))
                with self.assertRaises(ValueError):module.execute(home,request)

    def test_symlink_and_escape_paths_are_rejected(self):
        with tempfile.TemporaryDirectory() as name,tempfile.TemporaryDirectory() as other:
            home=Path(name);(home/"data").mkdir();(home/"data/task").symlink_to(other,target_is_directory=True)
            with self.assertRaises(ValueError):module.inventory(home,{"task":"task"},({}, {},None))
            with self.assertRaises(ValueError):module.confined(home,"../outside")

    def test_official_task_generation_and_worktree_are_revalidated(self):
        with tempfile.TemporaryDirectory() as name:
            home=Path(name);(home/"bin").mkdir();root=home/"work";root.mkdir()
            data={"schema":"fm-fleet-snapshot.v1","fm_home":name,"tasks":[{"id":"task","spawn_gen":"g1","paths":{"worktree":{"path":str(root)}}}],"backlog":{"records":[]}}
            (home/"bin/fm-fleet-snapshot.sh").write_text("#!/bin/sh\nprintf '%s' '"+json.dumps(data)+"'\n")
            request={"home":name,"task":"task","generation":"g1","root":str(root)}
            self.assertEqual(module.task_context(home,request)[2],root)
            for change in [{"generation":"old"},{"root":"/other"},{"home":"/other"}]:
                with self.assertRaises(ValueError):module.task_context(home,{**request,**change})

if __name__=="__main__":unittest.main()
