import { readFileSync, writeFileSync } from "node:fs";
import { call } from "./lab.mjs";
import { transfer, retrieve } from "./artifacts.mjs";

const fixture = JSON.parse(readFileSync(".local/fixture.json", "utf8"));
const revision = process.argv[2] ?? "r1";
if (!/^r[0-9]+$/.test(revision)) throw new Error("Invalid artifact revision");
const program = readFileSync("scripts/craft_stdio.py", "utf8");
function session(calls) {
  return JSON.parse(call("hc", ["exec", "-i", "--on", "smartmate-validation", "python3", "-c", program],
    { input: JSON.stringify({ root: fixture.worktree, calls }), timeout: 60000 }));
}
const discovery = session([
  { name: "command_list", arguments: { filter: "document.open" } },
  { name: "command_list", arguments: { filter: "document.export" } },
]);
const commands = discovery.results.flatMap(result => JSON.parse(result.content.find(item => item.type === "text").text));
for (const id of ["document.open", "document.export"]) {
  if (!commands.some(command => command.id === id)) throw new Error("Remote command was not discovered: " + id);
}
const output = `.smartmate/artifacts/fleet-pilot-linux-${revision}.png`;
const result = session([
  { name: "command_run", arguments: { id: "document.open", params: { path: `.smartmate/artifacts/fleet-pilot-${revision}.vectorcraft` } } },
  { name: "doc_inspect", arguments: { depth: 0 } },
  { name: "command_run", arguments: { id: "document.export", params: { path: output, format: "png", scale: 2 } } },
]);
writeFileSync(`.local/remote-craft-pilot-${revision}.json`, JSON.stringify(result, null, 2));
const artifact = transfer("smartmate-validation", fixture.worktree, { action: "read", path: output });
retrieve("smartmate-validation", fixture.worktree, output, artifact.sha256, `.local/pilots/fleet-pilot-linux-${revision}.png`);
console.log("Remote VectorCraft MCP native-file open, inspect and export completed:", result.server);
console.log(result.results.map(item => JSON.parse(item.content.find(c => c.type === "text").text)).map(item => ({
  format: item.format, objects: item.objects, warnings: item.warnings,
})));
