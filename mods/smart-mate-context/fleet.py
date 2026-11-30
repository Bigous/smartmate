# Generated from src/firstmate_fleet.py.
"""Bounded reader for the installed Firstmate fleet snapshot contract.

The upstream command can refresh its observational remote-summary cache.
No coordination command, backlog mutation, wake or worker input is issued.
"""
import argparse
import json
import os
from pathlib import Path
import signal
import subprocess
import tempfile
import time


MAX_BYTES = 4 * 1024 * 1024
MAX_ROWS = 500


def text(value, limit=4000):
    return value[:limit] if isinstance(value, str) else None


def record(row):
    fields = ("id", "title", "state", "current_role", "kind", "repo", "priority",
              "hold_kind", "hold_reason", "hold_until", "hold_bucket", "hold_age_days",
              "captain_actionable", "requires_child_metadata", "blocked_reason",
              "since", "done", "pr_url", "report_path", "body_excerpt", "structured")
    out = {key: text(row[key], 8000 if key == "hold_reason" else 4000)
           if isinstance(row.get(key), str) else row.get(key) for key in fields}
    for key in ("blocked_by_ids", "unresolved_blocker_ids"):
        out[key] = [v[:200] for v in (row.get(key) or [])[:200] if isinstance(v, str)]
    return out


def project(data, home):
    if data.get("schema") != "fm-fleet-snapshot.v1" or data.get("fm_home") != str(home):
        raise ValueError("Official snapshot schema or home does not match")
    if not isinstance(data.get("tasks"), list) or not isinstance(data.get("backlog"), dict):
        raise ValueError("Official snapshot inventory is malformed")
    backlog = data["backlog"].get("records")
    if not isinstance(backlog, list):
        raise ValueError("Official backlog inventory is malformed")
    tasks = []
    for task in data["tasks"][:MAX_ROWS]:
        current = task.get("current_state") or {}
        hints = task.get("hints") or {}
        paths = task.get("paths") or {}
        decisions = hints.get("open_decisions") or []
        tasks.append({
            "id": text(task.get("id"), 200), "kind": text(task.get("kind"), 80),
            "project": text(task.get("project"), 500), "branch": text(task.get("branch"), 500),
            "backend": text(task.get("backend"), 80), "spawn_gen": text(task.get("spawn_gen"), 200),
            "current_state": {key: text(current.get(key)) for key in ("state", "source", "detail", "observed_at")},
            "pr": {key: text((task.get("pr") or {}).get(key), 2000) for key in ("url", "head")},
            "paths": {key: {"path": text((paths.get(key) or {}).get("path")),
                            "present": (paths.get(key) or {}).get("present")}
                      for key in ("worktree", "report")},
            "hints": {"pending_decision": hints.get("pending_decision") is True,
                      "open_decisions": [{key: text(item.get(key), 8000) for key in ("key", "summary", "verb")}
                                         for item in decisions[:40] if isinstance(item, dict)]},
        })
    inventory = data.get("main_inventory") or {}
    children = data.get("secondmate_current") or {}
    return {"schema": data["schema"], "generated": text(data.get("generated"), 100),
            "fm_home": str(home), "tasks": tasks,
            "backlog": {"present": data["backlog"].get("present") is True,
                        "records": [record(row) for row in backlog[:MAX_ROWS] if isinstance(row, dict)]},
            "inventory": {"valid": inventory.get("valid"), "reason": text(inventory.get("reason")),
                          "unstructured": inventory.get("unstructured_current_count", 0)},
            "secondmate_count": children.get("total_registered", 0),
            "truncated": len(backlog) > MAX_ROWS or len(data["tasks"]) > MAX_ROWS
            or any(len((task.get("hints") or {}).get("open_decisions") or []) > 40 for task in data["tasks"][:MAX_ROWS])
            or any(len(row.get(key) or []) > 200 for row in backlog[:MAX_ROWS]
                   for key in ("blocked_by_ids", "unresolved_blocker_ids"))}


def snapshot(home, timeout=18):
    if not home.is_absolute() or not home.is_dir():
        raise ValueError("Firstmate home must be an existing absolute directory")
    command = home / "bin/fm-fleet-snapshot.sh"
    if not command.is_file():
        raise ValueError("Official fleet snapshot is not available in this Firstmate home")
    env = dict(os.environ, FM_HOME=str(home), FM_ROOT_OVERRIDE=str(home),
               FM_STATE_OVERRIDE=str(home / "state"), FM_DATA_OVERRIDE=str(home / "data"),
               FM_CONFIG_OVERRIDE=str(home / "config"), FM_PROJECTS_OVERRIDE=str(home / "projects"),
               FM_CREW_STATE_NO_FORGE="1", FM_SNAPSHOT_CREW_STATE_TIMEOUT="3",
               FM_SNAPSHOT_BUDGET="2", FM_SNAPSHOT_LOCAL_READ_CONCURRENCY="4")
    # The full upstream result stays on its execution host; only whitelisted fields travel.
    with tempfile.TemporaryFile() as output, tempfile.TemporaryFile() as errors:
        process = subprocess.Popen([str(command), "--json"], cwd=home, env=env,
                                   stdout=output, stderr=errors, start_new_session=True)
        deadline = time.monotonic() + timeout
        try:
            while process.poll() is None:
                if time.monotonic() >= deadline:
                    raise TimeoutError("Official snapshot exceeded the 18-second budget")
                if os.fstat(output.fileno()).st_size > MAX_BYTES or os.fstat(errors.fileno()).st_size > MAX_BYTES:
                    raise ValueError("Official snapshot exceeded the output budget")
                time.sleep(0.05)
            if process.returncode:
                raise ValueError("Official snapshot command failed")
            output.seek(0)
            raw = output.read(MAX_BYTES + 1)
            if len(raw) > MAX_BYTES:
                raise ValueError("Official snapshot exceeded the output budget")
            return project(json.loads(raw), home)
        finally:
            # This process group contains only this adapter's own observation command.
            # Reap descendants on timeout as well as helpers that outlive normal completion.
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            process.wait()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--home", required=True)
    args = parser.parse_args()
    result = {"schema_version": 1, "home": args.home}
    try:
        result["fleet"] = snapshot(Path(args.home))
        result["observed_at"] = time.time()
    except (OSError, ValueError, TimeoutError, TypeError, AttributeError) as error:
        result["error"] = str(error)
    print(json.dumps(result))
