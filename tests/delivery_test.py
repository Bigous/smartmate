"""Real Git read with fixture-only task identity."""
import importlib.util,pathlib,subprocess,tempfile,unittest
spec=importlib.util.spec_from_file_location("delivery",pathlib.Path(__file__).resolve().parents[1]/"mods/smart-mate-board/delivery.py")
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class DeliveryTests(unittest.TestCase):
 def test_git_changes_are_read_without_writing_or_claiming_delivery(self):
  with tempfile.TemporaryDirectory() as directory:
   root=pathlib.Path(directory);subprocess.run(["git","init","-q",directory],check=True)
   (root/"demo.txt").write_text("before")
   for args in (["add","demo.txt"],["-c","user.name=Fixture","-c","user.email=fixture@example.invalid","commit","-qm","fixture"]):subprocess.run(["git","-C",directory,*args],check=True)
   (root/"demo.txt").write_text("after")
   module.task_context=lambda home,request: ({},{},root)
   data=module.delivery_execute(root,{})["git"]
   self.assertEqual(data["changed"],1);self.assertIn("demo.txt",data["paths"][0]);self.assertEqual((root/"demo.txt").read_text(),"after");self.assertEqual(len(data["head"]),40)
   for args in (["add","demo.txt"],["-c","user.name=Fixture","-c","user.email=fixture@example.invalid","commit","-qm","next revision"]):subprocess.run(["git","-C",directory,*args],check=True)
   delta=module.delivery_execute(root,{"base":data["head"]})["git"]
   self.assertEqual(delta["base"],data["head"]);self.assertEqual(len(delta["commits"]),1)
   self.assertTrue(delta["commits"][0].endswith(" next revision"))
   self.assertIsNone(module.delivery_execute(root,{"base":"0"*40})["git"]["commits"])
 def test_missing_task_worktree_is_explicit(self):
  module.task_context=lambda home,request: ({},{},None)
  with self.assertRaisesRegex(ValueError,"No current worktree"):module.delivery_execute(pathlib.Path('/'),{})
if __name__=="__main__":unittest.main()
