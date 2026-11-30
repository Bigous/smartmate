"""Actual Git inventory and confinement tests for file search."""
import importlib.util, pathlib, subprocess, tempfile, unittest
spec=importlib.util.spec_from_file_location("fileops",pathlib.Path(__file__).resolve().parents[1]/"mods/smart-mate-tools/fileops.py")
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class FileSearchTests(unittest.TestCase):
 def test_git_ignored_files_and_external_symlinks_are_not_returned(self):
  with tempfile.TemporaryDirectory() as directory, tempfile.TemporaryDirectory() as outside:
   root=pathlib.Path(directory);subprocess.run(["git","init","-q",directory],check=True)
   (root/".gitignore").write_text("secret*\n");(root/"secret.txt").write_text("private");(root/"café.txt").write_text("demo")
   (pathlib.Path(outside)/"external.txt").write_text("outside");(root/"external.txt").symlink_to(pathlib.Path(outside)/"external.txt")
   search=lambda query:module.operate({"action":"search","root":directory,"query":query})
   self.assertEqual(search("cafe")["paths"],["café.txt"]);self.assertEqual(search("secret")["paths"],[]);self.assertEqual(search("external")["paths"],[])
 def test_search_is_bounded_and_does_not_modify_files(self):
  with tempfile.TemporaryDirectory() as directory:
   subprocess.run(["git","init","-q",directory],check=True);root=pathlib.Path(directory)
   for i in range(110):(root/(str(i)+".txt")).write_text("demo")
   result=module.operate({"action":"search","root":directory,"query":"txt"})
   self.assertEqual(len(result["paths"]),100);self.assertTrue(result["truncated"]);self.assertEqual(len(list(root.glob("*.txt"))),110)
if __name__=="__main__":unittest.main()
