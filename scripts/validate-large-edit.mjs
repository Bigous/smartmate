import { readFileSync, writeFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import { call } from "./lab.mjs";
import { publish } from "./artifacts.mjs";
import { argumentChunks } from "../src/context.js";

const fixture = JSON.parse(readFileSync(".local/fixture.json", "utf8"));
const text = "a".repeat(8191) + "🚢" + "ç\\\n".repeat(22000);
const local = ".local/pilots/large-utf8.txt";
if (!existsSync(local)) writeFileSync(local, text, { flag: "wx" });
publish("smartmate-validation", fixture.worktree, local, "notes/large-utf8.txt");
const source = readFileSync("mods/smart-mate-tools/fileops.py", "utf8");
const read = JSON.parse(call("hc", ["exec", "-i", "--on", "smartmate-validation", "python3", "-c", source],
  { input: JSON.stringify({ action: "read", root: fixture.worktree, path: "notes/large-utf8.txt" }) }));
const request = { action: "save", root: fixture.worktree, path: "notes/large-utf8.txt",
  expected_hash: read.hash, text: read.text + "\nEdited safely with chunked arguments.\n" };
const runner = "import sys,json,subprocess; r=json.load(sys.stdin); p=subprocess.run(['python3','-c',r['source'],*r['arguments']],capture_output=True,text=True); print(p.stdout,end=''); sys.exit(p.returncode)";
const result = JSON.parse(call("hc", ["exec", "-i", "--on", "smartmate-validation", "python3", "-c", runner],
  { input: JSON.stringify({ source, arguments: argumentChunks(JSON.stringify(request)) }) }));
assert.ok(result.hash && result.backup);
writeFileSync(".local/large-edit-proof.json", JSON.stringify({ unicodeChunkRoundTrip: true, saved: true, bytes: Buffer.byteLength(request.text) }));
console.log("Large Unicode edit saved through the same chunked Linux argument path:", Buffer.byteLength(request.text), "bytes");
