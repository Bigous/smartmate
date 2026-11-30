"""Run an isolated, root-confined VectorCraft MCP session on a Linux executor."""
import json
import os
from pathlib import Path
import select
import subprocess
import sys
import time


def run(request):
    root = Path(request["root"]).resolve(strict=True)
    process = subprocess.Popen([
        "/usr/bin/vectorcraft-cli", "--safe-mode", "mcp", "--headless",
        "--automation-read-root", str(root), "--automation-write-root", str(root),
    ], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
       text=True, bufsize=1, cwd=str(root), env=dict(os.environ, VECTORCRAFT_NO_PREFS="1"))
    counter = 0
    def rpc(method, params):
        nonlocal counter
        counter += 1
        process.stdin.write(json.dumps({"jsonrpc": "2.0", "id": counter, "method": method, "params": params}) + "\n")
        process.stdin.flush()
        deadline = time.monotonic() + 20
        while time.monotonic() < deadline:
            ready, _, _ = select.select([process.stdout], [], [], max(0, deadline-time.monotonic()))
            if not ready:
                break
            line = process.stdout.readline()
            if not line:
                raise RuntimeError("Craft MCP closed its output")
            response = json.loads(line)
            if response.get("id") == counter:
                if "error" in response:
                    raise RuntimeError(str(response["error"]))
                return response["result"]
        raise TimeoutError("Craft MCP did not respond within 20 seconds")
    try:
        server = rpc("initialize", {"protocolVersion": "2025-11-25", "capabilities": {},
            "clientInfo": {"name": "smartmate-validation", "version": "0.1.0"}})
        process.stdin.write(json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}) + "\n")
        process.stdin.flush()
        tools = rpc("tools/list", {}).get("tools", [])
        results = []
        names = {tool["name"] for tool in tools}
        for operation in request.get("calls", []):
            if operation["name"] not in names:
                raise ValueError("Requested Craft tool was not discovered")
            result = rpc("tools/call", operation)
            if result.get("isError"):
                raise RuntimeError(str(result))
            results.append(result)
        return {"server": server.get("serverInfo"), "tools": tools if not results else sorted(names), "results": results}
    finally:
        process.terminate()
        try:
            process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


if __name__ == "__main__":
    print(json.dumps(run(json.loads(sys.stdin.read()))))
