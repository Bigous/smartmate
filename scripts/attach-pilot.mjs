import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { configuration } from "./lab.mjs";
import { publish } from "./artifacts.mjs";

const config = configuration();
const artifact = JSON.parse(readFileSync(".local/artifact-proof-r2.json", "utf8"));
const task = config.taskContext;
task.schema_version = 1;
task.taskId = "continuity";
task.data.executor = "Windows client";
task.data.executedSqlSha256 = createHash("sha256").update(readFileSync("examples/sql/complete-mission.sql", "utf8").trimEnd()).digest("hex");
task.artifacts = [{ app: "VectorCraft", name: "Fleet pilot r2",
  native: ".smartmate/artifacts/fleet-pilot-r2.vectorcraft", preview: ".smartmate/artifacts/fleet-pilot-r2.png",
  sha256: artifact.native.sha256, previewSha256: artifact.preview.sha256,
  verification: "Native reopened on Windows and Debian; PNG bytes identical; no font warnings in r2" }];
task.runbooks = [{ label: "Run Git status", argv: ["git", "status", "--short", "--untracked-files=no"] }];
config.dbxLauncher = process.env.LOCALAPPDATA ? process.env.LOCALAPPDATA + "/DBX/dbx.exe" : config.dbxLauncher;
writeFileSync("config.local.json", JSON.stringify(config, null, 2));
const receipt = { ...task };
delete receipt.runbooks;
writeFileSync(".local/context-receipt.json", JSON.stringify(receipt, null, 2));
publish("smartmate-validation", task.worktree, ".local/context-receipt.json", ".smartmate/context.json");
console.log("Published task-bound data/artifact receipt to the executor.");
