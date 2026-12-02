import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, lstatSync,
  realpathSync, renameSync, unlinkSync } from "node:fs";
import { resolve, dirname, join, relative, isAbsolute } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { configuredLayout } from "./configure-layout.mjs";

const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const manifestName = ".smartmate-install.json";

function destination(home, name) {
  const path = resolve(home, name);
  const rel = relative(home, path);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) throw new Error("Unsafe installation path");
  let current = path;
  while (current !== home) {
    if (existsSync(current) && lstatSync(current).isSymbolicLink()) throw new Error("Symbolic installation paths are refused");
    current = dirname(current);
  }
  return path;
}

function packageFiles(config, sourceRoot) {
  const files = new Map();
  const layout = configuredLayout(config, sourceRoot);
  files.set("layouts/smart-mate.json", Buffer.from(JSON.stringify(layout, null, 2) + "\n"));
  files.set("layouts/smart-mate.svg", readFileSync(join(sourceRoot, "layouts/smart-mate.svg")));
  function collect(directory,prefix) {
    for(const entry of readdirSync(directory,{withFileTypes:true})) {
      if(entry.isSymbolicLink()) throw new Error("Symbolic source files are refused");
      if(entry.isDirectory()) collect(join(directory,entry.name),`${prefix}/${entry.name}`);
      else if(([".js",".mjs",".json",".py",".svg"].some(extension=>entry.name.endsWith(extension))||["NOTICE.md","LICENSE-APACHE-2.0.txt","LICENSE-LUCIDE-FEATHER.txt"].includes(entry.name))&&entry.name!=="jsconfig.json") {
        files.set(`${prefix}/${entry.name}`,readFileSync(join(directory,entry.name)));
      }
    }
  }
  for (const entry of readdirSync(join(sourceRoot,"mods"), {withFileTypes:true})) {
    if (!/^smart-mate-[a-z0-9-]+$/.test(entry.name)) continue;
    if (!entry.isDirectory()) throw new Error("Invalid owned package module");
    collect(join(sourceRoot,"mods",entry.name), `mods/${entry.name}`);
  }
  return files;
}

function atomicWrite(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = path + ".smartmate-" + randomUUID();
  writeFileSync(temporary, data, { flag: "wx" });
  try { renameSync(temporary, path); }
  finally { if (existsSync(temporary)) unlinkSync(temporary); }
}

export function install(homePath, config, options) {
  const requested=resolve(homePath);
  const dailyHome = resolve(process.env.USERPROFILE ?? process.env.HOME ?? "", ".config/herdr-app");
  if(requested.toLowerCase()===dailyHome.toLowerCase()&&!options.allowDaily)throw new Error("Daily app installation requires --allow-daily");
  mkdirSync(requested, { recursive: true });
  const home = realpathSync(requested);
  if(home.toLowerCase()===dailyHome.toLowerCase()&&!options.allowDaily)throw new Error("Daily app installation requires --allow-daily");
  return withInstallLock(home, () => applyPackage(home, config, options));
}

function withInstallLock(home, action) {
  const lock = destination(home, ".smartmate-install.lock");
  writeFileSync(lock, String(process.pid), {flag:"wx"});
  try { return action(); }
  finally { unlinkSync(lock); }
}

export function readManifest(home) {
  const manifest = JSON.parse(readFileSync(destination(home, manifestName), "utf8"));
  if (manifest.name !== "smart-mate" || manifest.schema_version !== 1 || !manifest.files) throw new Error("Unmanaged SmartMate installation");
  return manifest;
}

function applyPackage(home, config, options) {
  const manifestPath = destination(home, manifestName);
  const prior = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : { files: {} };
  if (prior.name && prior.name !== "smart-mate") throw new Error("Unexpected installation owner");
  if (options.expectedRevision && prior.revision?.commit !== options.expectedRevision) throw new Error("The installed version changed. Check again.");
  if (config === null) {
    const name = "layouts/smart-mate.json";
    const bytes = readFileSync(destination(home,name));
    if (hash(bytes) !== prior.files[name]) throw new Error("Local modification or name conflict: " + name);
    config = JSON.parse(bytes).children.find(child => child.content?.mod === "smart-mate-chrome")?.content.props;
    if (!config || typeof config !== "object" || Array.isArray(config)) throw new Error("Cannot recover the installed SmartMate configuration");
  }
  const files = packageFiles(config, options.sourceRoot);
  for (const [name] of files) {
    const path = destination(home, name);
    if (existsSync(path)) {
      const actual = hash(readFileSync(path));
      if (prior.files[name] ? actual !== prior.files[name] : actual !== hash(files.get(name))) {
        throw new Error(`Local modification or name conflict: ${name}`);
      }
    }
  }
  // Removed package files are owned as well; never delete a user's later edits.
  const obsolete = Object.keys(prior.files).filter(name => !files.has(name));
  for (const name of obsolete) {
    const path = destination(home, name);
    if (existsSync(path) && hash(readFileSync(path)) !== prior.files[name]) throw new Error(`Modified obsolete file: ${name}`);
  }
  const originals = new Map();
  const updates = [...files].filter(([name,bytes]) => {
    const path = destination(home,name);
    return !existsSync(path) || hash(readFileSync(path)) !== hash(bytes);
  });
  const changes = [...updates.map(([name])=>name), ...obsolete];
  for (const name of changes) {
    const path = destination(home, name);
    originals.set(path, existsSync(path) ? readFileSync(path) : null);
  }
  try {
    for (const [name, bytes] of updates) atomicWrite(destination(home, name), bytes);
    for (const name of obsolete) { const path = destination(home, name); if (existsSync(path)) unlinkSync(path); }
    atomicWrite(manifestPath, JSON.stringify({ name: "smart-mate", schema_version: 1, revision: options.revision ?? null,
      files: Object.fromEntries([...files].map(([name, bytes]) => [name, hash(bytes)])) }, null, 2) + "\n");
  } catch (error) {
    for (const [path, bytes] of originals) {
      if (bytes) atomicWrite(path, bytes); else if (existsSync(path)) unlinkSync(path);
    }
    throw error;
  }
  return { home, files: files.size };
}

export function uninstall(homePath) {
  const home = realpathSync(resolve(homePath));
  return withInstallLock(home, () => removePackage(home));
}

function removePackage(home) {
  const manifestPath = join(home, manifestName);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (manifest.name !== "smart-mate") throw new Error("Unexpected installation owner");
  for (const [name, expected] of Object.entries(manifest.files)) {
    const path = destination(home, name);
    if (existsSync(path) && hash(readFileSync(path)) !== expected) throw new Error(`Preserving modified file: ${name}`);
  }
  for (const name of Object.keys(manifest.files)) {
    const path = destination(home, name); if (existsSync(path)) unlinkSync(path);
  }
  unlinkSync(manifestPath);
  return { home, removed: Object.keys(manifest.files).length };
}
