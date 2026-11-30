import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { call } from "./lab.mjs";

const fixture = JSON.parse(readFileSync(".local/fixture.json", "utf8"));
const source = readFileSync("mods/smart-mate-tools/fileops.py", "utf8");
const request = args => JSON.parse(call("hc", ["exec", "--on", "smartmate-validation", "python3", "-c", source,
  JSON.stringify({ root: fixture.worktree, path: "notes/ação sample.txt", ...args })]));
const before = request({ action: "read" });
const saved = request({ action: "save", expected_hash: before.hash, text: `First line\nSmartMate saved this fictional file at ${Date.now()}.\n` });
assert.ok(saved.hash && saved.backup);
assert.equal(request({ action: "read" }).hash, saved.hash);
const conflict = request({ action: "save", expected_hash: before.hash, text: "Stale editor must not replace newer content" });
assert.equal(conflict.conflict, true);
assert.equal(request({ action: "read" }).hash, saved.hash);
let traversalRejected = false;
try { request({ action: "read", path: "../../worker.py" }); } catch { traversalRejected = true; }
assert.equal(traversalRejected, true);
writeFileSync(".local/fileops-proof.json", JSON.stringify({ saved: true, backupCreated: true, staleWriteRejected: true,
  newerContentPreserved: true, traversalRejected: true }, null, 2));
console.log("Remote save/read, backup, stale-write rejection and path confinement passed.");
