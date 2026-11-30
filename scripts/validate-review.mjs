import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { call } from "./lab.mjs";

const fixture = JSON.parse(readFileSync(".local/fixture.json", "utf8"));
const source = readFileSync("mods/smart-mate-tools/review.py", "utf8");
const revision = call("hc", ["exec", "--on", "smartmate-validation", "--cwd", fixture.worktree, "git", "rev-parse", "HEAD"]);
const request = { root: fixture.worktree, revision, note: "Fictional validation feedback", file: "README.md", line: 1 };
const draft = JSON.parse(call("hc", ["exec", "--on", "smartmate-validation", "python3", "-c", source, JSON.stringify(request)]));
assert.equal(draft.publication, "local-draft");
call("hc", ["exec", "--on", "smartmate-validation", "--cwd", fixture.worktree, "git",
  "-c", "user.name=SmartMate Fixture", "-c", "user.email=fixture@example.invalid",
  "commit", "-am", "test: advance fictional worker revision"]);
let refused = false;
try { call("hc", ["exec", "--on", "smartmate-validation", "python3", "-c", source, JSON.stringify(request)]); }
catch (error) { refused = error.message.includes("Branch advanced"); }
assert.equal(refused, true);
writeFileSync(".local/review-proof.json", JSON.stringify({ revisionBoundDraftSaved: true, advancedBranchRejected: true,
  published: false }, null, 2));
console.log("Revision-bound local review draft passed; advanced branch was refused.");
