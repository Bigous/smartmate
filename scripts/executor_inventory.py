"""Read Linux executor metadata without starting runtimes or reading task bodies.

Output contains personal paths and process IDs. Keep it outside public Git.
Requires Python 3.9+ and Linux /proc; no third-party dependencies.
"""

import collections
import datetime
import json
import os
from pathlib import Path
import platform
import subprocess


ENV_KEYS = {
    b"FM_HOME", b"FM_BACKEND", b"HC_SESSION", b"HC_TERMINAL_ID",
    b"HC_TERMINAL_SOCKET", b"HC_SOCKET", b"XDG_RUNTIME_DIR",
}
RUNTIME_NAMES = {"herdr", "herdr-core", "claude", "codex", "node"}


def command(argv):
    """Run a fixed metadata command with a bounded wait and no shell."""
    try:
        result = subprocess.run(argv, capture_output=True, text=True, timeout=10)
        return {"exit_code": result.returncode, "stdout": result.stdout.strip()}
    except (OSError, subprocess.TimeoutExpired) as error:
        return {"error": type(error).__name__}


def inventory():
    if platform.system() != "Linux" or not Path("/proc").is_dir():
        raise SystemExit("Run this probe on the Linux executor, not the client.")

    processes = []
    counts = collections.Counter()
    homes = set()
    skipped = 0
    for entry in Path("/proc").iterdir():
        if not entry.name.isdigit():
            continue
        try:
            if entry.stat().st_uid != os.getuid():
                continue
            executable = os.readlink(entry / "exe")
            name = Path(executable.removesuffix(" (deleted)")).name
            comm = (entry / "comm").read_text().strip()
            if comm in RUNTIME_NAMES:
                name = comm
            if name not in RUNTIME_NAMES and "craft" not in name and "dbx" not in name.lower():
                continue
            counts[name] += 1
            values = dict(
                item.split(b"=", 1)
                for item in (entry / "environ").read_bytes().split(b"\0")
                if b"=" in item
            )
            context = {
                key.decode(): value.decode(errors="replace")
                for key, value in values.items() if key in ENV_KEYS
            }
            if context.get("FM_HOME"):
                homes.add(context["FM_HOME"])
            processes.append({
                "pid": int(entry.name), "executable": executable, "context": context,
            })
        except OSError:
            # Processes may exit or deny access while the snapshot is collected.
            skipped += 1

    home_records = []
    for value in sorted(homes):
        home = Path(value)
        backend = home / "config/backend"
        record = {"path": value, "exists": home.is_dir()}
        try:
            # Only accept a backend identifier; never print arbitrary file content.
            lines = backend.read_text().splitlines() if backend.is_file() else []
            candidate = next((line.strip() for line in lines if line.strip()), "")
            record["configured_backend"] = candidate if candidate in {
                "tmux", "herdr", "zellij", "orca", "cmux", "paseo", "rex",
                "t3code", "tern", "hc",
            } else None
            record["secondmate_home_marker"] = (home / ".fm-secondmate-home").exists()
            record["secondmate_parent_marker"] = (home / ".fm-secondmate-parent").exists()
            record["revision"] = command([
                "git", "--no-optional-locks", "-c", "core.fsmonitor=false",
                "-C", str(home), "rev-parse", "HEAD",
            ])
        except OSError as error:
            record["error"] = type(error).__name__
        home_records.append(record)

    versions = {}
    for name in ("hc", "herdr"):
        executable = Path.home() / ".local/bin" / name
        if executable.is_file() and os.access(executable, os.X_OK):
            versions[name] = command([str(executable), "--version"])

    return {
        "schema_version": 1,
        "observed_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "platform": {"system": platform.system(), "release": platform.release(),
                     "machine": platform.machine()},
        "versions_at_standard_location": versions,
        "process_counts": dict(sorted(counts.items())),
        "processes": sorted(processes, key=lambda item: item["pid"]),
        "firstmate_homes_from_process_environment": home_records,
        "unreadable_or_exited_processes": skipped,
        "limitations": [
            "Same-user process snapshot only; absence is not proof of non-installation.",
            "Configured backend is not proof of an individual worker's backend.",
            "Missing HC_SESSION is not proof of the selected client's session.",
            "No Core API, task contents, terminal output, DBX connections or queries read.",
            "No worker spawn, application launch, service change or continuity test.",
        ],
    }


if __name__ == "__main__":
    print(json.dumps(inventory(), indent=2))
