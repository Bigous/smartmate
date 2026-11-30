import json,subprocess,sys,unittest
from pathlib import Path
root=Path(__file__).resolve().parents[1]

class GallerySafetyTests(unittest.TestCase):
    def test_default_session_cannot_be_used_as_gallery_namespace(self):
        result=subprocess.run([sys.executable,str(root/"scripts/gallery_fixture.py"),"default"],capture_output=True,text=True)
        self.assertNotEqual(result.returncode,0);self.assertIn("isolated gallery namespace",result.stderr)
    def test_refresh_refuses_an_unattested_root_before_contacting_core(self):
        request={"root":"/","session":"default","terminals":[]}
        result=subprocess.run([sys.executable,str(root/"scripts/gallery_refresh.py"),json.dumps(request)],capture_output=True,text=True)
        self.assertNotEqual(result.returncode,0);self.assertIn("ownership mismatch",result.stderr)

if __name__=="__main__":unittest.main()
