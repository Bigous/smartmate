# Generated from src/firstmate_snapshot.py.
"""Bounded, read-only Firstmate hc metadata adapter. JSON output excludes task bodies."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import socket
import subprocess
import time


def hometag(home):
    marker = home / ".fm-secondmate-home"
    suffix = "".join(marker.read_text().split()) if marker.is_file() else ""
    prefix = "2ndmate-" + suffix if suffix else "firstmate"
    return prefix + "-" + hashlib.sha256(str(home.resolve()).encode()).hexdigest()[:8]


def snapshot(home):
    if not home.is_absolute() or not home.is_dir():
        raise ValueError("Firstmate home must be an existing absolute directory")
    tag = hometag(home)
    tasks = []
    files = sorted((home / "state").glob("*.meta"))
    deadline = time.monotonic() + 8
    for path in files[:100]:
        if path.stat().st_size > 131072:
            continue
        fields = dict(line.split("=", 1) for line in path.read_text().splitlines() if "=" in line)
        task = {"id": path.stem, "backend": fields.get("backend", "unknown"),
                "worktree": fields.get("worktree"), "branch": fields.get("branch"),
                "kind": fields.get("kind"), "spawn_gen": fields.get("spawn_gen"),
                "verified": False, "status": "unknown"}
        tasks.append(task)
        if task["backend"] != "hc":
            task["reason"] = "Legacy runtime; hc navigation unavailable"
            continue
        session, terminal = fields.get("hc_session", ""), fields.get("hc_terminal", "")
        if not re.fullmatch(r"[A-Za-z0-9_-]+", session) or not re.fullmatch(r"t[0-9a-z]+", terminal):
            task["reason"] = "Invalid recorded Core identity"
            continue
        task.update(session=session, terminal=terminal)
        if time.monotonic() >= deadline:
            task["reason"] = "Refresh budget reached"
            continue
        runtime = Path(os.environ.get("XDG_RUNTIME_DIR", "/run/user/" + str(os.getuid())))
        sock = runtime / "herdr-core" / (session + ".sock")
        if not sock.exists():
            sock = Path(os.environ.get("XDG_STATE_HOME", str(Path.home()/".local/state"))) / "herdr-core" / session / (session + ".sock")
        try:
            # A missing endpoint is never queried through hc, which could start it.
            with socket.socket(socket.AF_UNIX) as connection:
                connection.settimeout(1)
                connection.connect(str(sock))
            env = dict(os.environ, HC_SESSION=session, HC_SOCKET=str(sock))
            result = subprocess.run([str(Path.home()/".local/bin/hc"), "get", terminal, "--json"],
                                    env=env, capture_output=True, text=True, timeout=3)
            if result.returncode:
                task["reason"] = "Recorded terminal unavailable"
                continue
            data = json.loads(result.stdout)
            labels = data.get("labels") or {}
            if labels.get("firstmate.home") != tag or labels.get("firstmate.task") != "fm-" + path.stem:
                task["reason"] = "Task/home labels do not match"
                continue
            task["verified"] = data.get("state") == "live"
            status = data.get("status") or {}
            state = status.get("state") if isinstance(status, dict) else status
            task["status"] = state if state in ("working", "blocked", "idle", "done", "error") else "unknown"
            task["reason"] = None if task["verified"] else "Terminal has finished"
            task["worktree_exists"] = bool(task["worktree"] and Path(task["worktree"]).is_dir())
        except (OSError, ValueError, subprocess.TimeoutExpired):
            task["reason"] = "Core metadata unavailable"
    return {"schema_version": 1, "home": str(home), "home_tag": tag,
            "observed_at": time.time(), "tasks": tasks, "truncated": len(files) > 100}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--home", required=True)
    args = parser.parse_args()
    print(json.dumps(snapshot(Path(args.home))))
