import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { publish, retrieve } from "./artifacts.mjs";

const fixture = JSON.parse(readFileSync(".local/fixture.json", "utf8"));
const proof = JSON.parse(readFileSync(".local/artifact-proof-r2.json", "utf8"));
const path = ".smartmate/artifacts/fleet-pilot-r2.vectorcraft";
assert.equal(publish("smartmate-validation", fixture.worktree, ".local/pilots/fleet-pilot-r2.vectorcraft", path).sha256, proof.native.sha256);
writeFileSync(".local/pilots/conflict.txt", "Fictional conflicting revision");
assert.throws(() => publish("smartmate-validation", fixture.worktree, ".local/pilots/conflict.txt", path), /differs/);
retrieve("smartmate-validation", fixture.worktree, path, proof.native.sha256, ".local/pilots/verified-native-copy.vectorcraft");
assert.throws(() => retrieve("smartmate-validation", fixture.worktree, path, proof.native.sha256, ".local/pilots/conflict.txt"), /Local artifact differs/);
writeFileSync(".local/artifact-conflict-proof.json", JSON.stringify({ idempotentPublish: true, remoteConflictPreserved: true,
  localConflictPreserved: true, retrievedHashVerified: true }, null, 2));
console.log("Artifact idempotence, remote/local conflict preservation and hash verification passed.");
