import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { install, readManifest } from "./install-core.mjs";
import { findUpdate, repository, validCommit } from "./releases.mjs";

const script = fileURLToPath(import.meta.url);
const home = realpathSync(resolve(dirname(script), "../.."));
const receipt = join(home, ".smartmate-update.json");

function git(cwd, ...args) {
  const env = {...process.env};
  for (const key of Object.keys(env)) if (/^GIT_/i.test(key)) delete env[key];
  env.GIT_CONFIG_NOSYSTEM = "1";
  env.GIT_CONFIG_GLOBAL = process.platform === "win32" ? "NUL" : "/dev/null";
  env.GIT_TERMINAL_PROMPT = "0";
  const result = spawnSync("git", ["-c","core.autocrlf=false","-c","protocol.allow=never",
    "-c","protocol.https.allow=always",...args], {cwd, env, encoding:"utf8", windowsHide:true, timeout:60000});
  if (result.error || result.status !== 0) throw new Error("Unable to fetch or verify the release with Git.");
  return result.stdout.trim();
}

function status(request, stage, message) {
  const path = receipt + "." + process.pid;
  writeFileSync(path, JSON.stringify({request, stage, message, at:Date.now()}));
  renameSync(path, receipt);
}

async function apply(base, head, request) {
  status(request, "applying", "Checking the release...");
  try {
    const installed = readManifest(home).revision;
    if (installed?.commit !== base) throw new Error("The installed version changed. Check again.");
    const available = await findUpdate(installed, undefined, {log:false});
    if (available?.latest.commit !== head) throw new Error("The latest published release changed. Check again.");
    const work = mkdtempSync(join(tmpdir(), "smartmate-release-"));
    try {
      git(work, "init", "--quiet", "--template=");
      git(work, "fetch", "--quiet", "--depth=1", "--no-tags", repository, "refs/tags/" + available.latest.tag);
      if (git(work, "rev-parse", "FETCH_HEAD^{commit}") !== head) throw new Error("The release tag no longer matches the reviewed commit.");
      const tree = git(work, "ls-tree", "-r", head, "--", "layouts", "mods");
      if (tree.split("\n").some(line => /^(120000|160000) /.test(line))) throw new Error("Unsupported link in release files.");
      git(work, "checkout", "--quiet", "--detach", head);
      install(home, null, {sourceRoot:work, allowDaily:true, expectedRevision:base, revision:{...available.latest, local:false}});
    } finally { rmSync(work, {recursive:true, force:true, maxRetries:3, retryDelay:100}); }
    status(request, "done", "Installed " + available.latest.tag + ".");
  } catch (error) {
    status(request, "failed", error.message);
  }
}

async function main() {
  const [action, base, head, request] = process.argv.slice(2);
  if (action === "check") return findUpdate(readManifest(home).revision);
  if (!validCommit(base) || !validCommit(head) || !/^[a-z0-9-]{1,64}$/.test(request ?? "")) throw new Error("Invalid release request.");
  const lock = receipt + ".lock";
  if (action === "apply") {
    try { writeFileSync(lock, request, {flag:"wx"}); }
    catch (error) {
      if (error.code === "EEXIST") throw new Error("A SmartMate update is already in progress.");
      throw error;
    }
    try {
      const child = spawn(process.execPath, [script,"worker",base,head,request], {detached:true, stdio:"ignore", windowsHide:true});
      await new Promise((accept,reject) => { child.once("spawn",accept); child.once("error",reject); });
      child.unref();
      return {started:true};
    } catch (error) { unlinkSync(lock); throw error; }
  }
  if (action === "worker") {
    if (readFileSync(lock,"utf8") !== request) throw new Error("The update request is no longer active.");
    try { return await apply(base,head,request); }
    finally { unlinkSync(lock); }
  }
  throw new Error("Unknown update operation.");
}

try {
  const result = await main();
  if (result !== undefined) console.log(JSON.stringify(result));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
