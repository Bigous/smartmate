"""Run on Linux: python3 tests/firstmate_fleet_test.py."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
import json
import time

spec = importlib.util.spec_from_file_location("fleet", Path(__file__).resolve().parents[1] / "src/firstmate_fleet.py")
fleet = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fleet)


class FleetTests(unittest.TestCase):
    def test_projection_keeps_decisions_and_rejects_cross_home(self):
        home = Path("/srv/fixture")
        raw = {"schema": "fm-fleet-snapshot.v1", "fm_home": str(home),
               "backlog": {"records": [{"id": "a", "structured": True, "hold_reason": "Choose A\nor B", "body_excerpt": "x"*5000}]},
               "tasks": [{"id": "a", "actions": {"steer": "must not cross transport"},
                          "hints": {"open_decisions": [{"key": "choice", "verb": "needs-decision", "summary": "Choose A or B"}]}}]}
        result = fleet.project(raw, home)
        self.assertNotIn("actions", result["tasks"][0])
        self.assertEqual(result["tasks"][0]["hints"]["open_decisions"][0]["summary"], "Choose A or B")
        self.assertEqual(result["backlog"]["records"][0]["hold_reason"], "Choose A\nor B")
        self.assertEqual(len(result["backlog"]["records"][0]["body_excerpt"]), 4000)
        with self.assertRaises(ValueError):
            fleet.project(raw, Path("/srv/other"))
        with self.assertRaises(ValueError):
            fleet.project({**raw, "schema": "unsupported"}, home)

    def test_installed_command_is_home_bound_and_failure_does_not_guess_backlog(self):
        with tempfile.TemporaryDirectory() as name:
            home = Path(name)
            (home / "bin").mkdir()
            command = home / "bin/fm-fleet-snapshot.sh"
            data = {"schema": "fm-fleet-snapshot.v1", "fm_home": name, "tasks": [], "backlog": {"records": []}}
            command.write_text("#!/bin/sh\n[ \"$FM_HOME\" = \"$PWD\" ] || exit 8\n[ \"$FM_CREW_STATE_NO_FORGE\" = 1 ] || exit 9\nprintf '%s' '" + json.dumps(data) + "'\n")
            command.chmod(0o700)
            self.assertEqual(fleet.snapshot(home)["schema"], "fm-fleet-snapshot.v1")
            command.write_text("#!/bin/sh\nexit 7\n")
            with self.assertRaises(ValueError):
                fleet.snapshot(home)

    def test_observation_process_is_bounded_by_time_and_bytes(self):
        with tempfile.TemporaryDirectory() as name:
            home = Path(name)
            (home / "bin").mkdir()
            command = home / "bin/fm-fleet-snapshot.sh"
            command.write_text("#!/bin/sh\nsleep 30\n")
            command.chmod(0o700)
            start = time.monotonic()
            with self.assertRaises(TimeoutError):
                fleet.snapshot(home, timeout=0.1)
            self.assertLess(time.monotonic()-start, 3)
            command.write_text("#!/bin/sh\nprintf '%s' '" + "x"*2048 + "'\n")
            previous = fleet.MAX_BYTES
            try:
                fleet.MAX_BYTES = 1024
                with self.assertRaises(ValueError):
                    fleet.snapshot(home)
            finally:
                fleet.MAX_BYTES = previous
            command.unlink()
            with self.assertRaises(ValueError):
                fleet.snapshot(home)


if __name__ == "__main__":
    unittest.main()
