"""Explicit animation-test fixture: emit real OSC 7501 reports, never run product work."""
from pathlib import Path
import sys
import time

path=Path(sys.argv[1])
print("SmartMate animation fixture — synthetic status reports only",flush=True)
previous=None
for _ in range(600):
    state=path.read_text().strip()
    if state in ("working","blocked","idle","done") and state!=previous:
        print("\x1b]7501;state="+state+":app=smartmate-preview\x1b\\",end="",flush=True)
        print("Preview state: "+state,flush=True)
        previous=state
    time.sleep(0.5)
