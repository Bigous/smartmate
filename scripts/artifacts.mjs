import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { call, root } from "./lab.mjs";

const hash = data => createHash("sha256").update(data).digest("hex");
export function transfer(machine, remoteRoot, request) {
  const source = readFileSync(resolve(root, "scripts/artifact_io.py"), "utf8");
  return JSON.parse(call("hc", ["exec", "-i", "--on", machine, "python3", "-c", source],
    { input: JSON.stringify({ ...request, root: remoteRoot }), timeout: 30000 }));
}
export function publish(machine, remoteRoot, localFile, remotePath) {
  if (statSync(localFile).size > 4 * 1024 * 1024) throw new Error("Artifact exceeds 4 MiB transfer limit");
  const data = readFileSync(localFile);
  const result = transfer(machine, remoteRoot, { action: "publish", path: remotePath,
    data: data.toString("base64"), sha256: hash(data) });
  if (result.conflict) throw new Error("Remote artifact differs; publish a new revision name");
  return result;
}
export function retrieve(machine, remoteRoot, remotePath, expected, localFile) {
  const result = transfer(machine, remoteRoot, { action: "read", path: remotePath });
  const data = Buffer.from(result.data, "base64");
  if (hash(data) !== expected || result.sha256 !== expected) throw new Error("Retrieved artifact hash does not match its manifest");
  if (existsSync(localFile)) {
    if (hash(readFileSync(localFile)) !== expected) throw new Error("Local artifact differs; choose a working-copy name");
  } else {
    mkdirSync(dirname(resolve(localFile)), { recursive: true });
    writeFileSync(localFile, data, { flag: "wx" });
  }
  return { sha256: expected, bytes: data.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [action, machine, remoteRoot, file, destination, expected] = process.argv.slice(2);
  if (action === "publish") console.log(publish(machine, remoteRoot, file, destination));
  else if (action === "fetch") console.log(retrieve(machine, remoteRoot, file, expected, destination));
  else throw new Error("Use publish MACHINE REMOTE_ROOT LOCAL_FILE RELATIVE_REMOTE_PATH, or fetch MACHINE REMOTE_ROOT RELATIVE_REMOTE_PATH LOCAL_FILE SHA256");
}
