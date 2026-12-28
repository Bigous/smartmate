import { constants } from "node:fs";
import { spawnSync } from "node:child_process";
import { copyFile, cp, lstat, mkdir, mkdtemp, open, readdir, realpath, rename, rm, rmdir, stat, unlink } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, sep } from "node:path";

const [action, path, ...args] = process.argv.slice(2);

async function kind() {
  const info = await lstat(path);
  if (info.isDirectory()) return (await readdir(path)).length ? "nonempty" : "empty";
  if (info.isSymbolicLink() || info.isFile()) return "file";
  throw new Error("Unsupported filesystem entry.");
}

async function copyEntries(destinationFolder, sources) {
  if (!(await stat(destinationFolder)).isDirectory()) throw new Error("The destination is not a folder.");
  const parent = await realpath(destinationFolder);
  const entries = [];
  const names = new Set();
  for (const source of sources) {
    const name = basename(source);
    if (!name || !isAbsolute(source)) throw new Error("Drop files or folders to copy them.");
    const resolved = await realpath(source);
    const info = await stat(resolved);
    if (!info.isFile() && !info.isDirectory()) throw new Error(`${name}: Unsupported filesystem entry.`);
    const key = process.platform === "linux" ? name : name.toLowerCase();
    if (names.has(key)) throw new Error(`Duplicate name: ${name}`);
    names.add(key);
    if (info.isDirectory()) {
      const offset = relative(resolved, parent);
      if (!offset || (!isAbsolute(offset) && offset !== ".." && !offset.startsWith(".." + sep))) {
        throw new Error(`Cannot copy ${name} into itself or one of its subfolders.`);
      }
    }
    entries.push({ name, source: resolved, directory: info.isDirectory() });
  }
  const failures = [];
  for (const { name, source, directory } of entries) {
    const destination = join(parent, name);
    let created = false;
    try {
      if (directory) {
        await mkdir(destination);
        created = true;
        for (const child of await readdir(source)) {
          await cp(join(source, child), join(destination, child), {
            recursive: true, force: false, errorOnExist: true, verbatimSymlinks: true,
          });
        }
      } else {
        await copyFile(source, destination, constants.COPYFILE_EXCL);
      }
    } catch (error) {
      if (created) failures.push(`${name}: Folder copy incomplete (${error.code ?? error.message}).`);
      else failures.push(error.code === "EEXIST" ? `${name} already exists.` : `${name}: ${error.code ?? error.message}`);
    }
  }
  if (failures.length) throw new Error(failures.join("\n"));
}

async function checkUpload(source) {
  const name = basename(source);
  if (!name || /[\u0000-\u001f]/.test(name)) throw new Error("Unsupported name in upload.");
  const info = await lstat(source);
  if (info.isFile()) return;
  if (!info.isDirectory() || info.isSymbolicLink()) {
    throw new Error(`${name}: SCP uploads support regular files and folders without symbolic links.`);
  }
  for (const child of await readdir(source)) await checkUpload(join(source, child));
}

const validAlias = alias => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(alias ?? "");

function scp(source, destination, cwd) {
  const result = spawnSync("scp", ["-B", "-o", "StrictHostKeyChecking=yes", "-r", "--", source, destination], {
    cwd, encoding: "utf8", windowsHide: true, timeout: 540000,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr?.trim() || "SCP transfer failed.");
}

async function uploadEntries() {
  const [alias, ...sources] = args;
  if (!validAlias(alias) ||
      !path.startsWith("/") || !/\/\.smartmate-upload\.[A-Za-z0-9]{10}$/.test(path)) {
    throw new Error("Invalid SCP destination.");
  }
  const names = new Set();
  for (const source of sources) {
    if (!isAbsolute(source)) throw new Error("An absolute upload path is required.");
    const name = basename(source);
    if (names.has(name)) throw new Error(`Duplicate name: ${name}`);
    names.add(name);
    await checkUpload(source);
  }
  for (const source of sources) {
    scp("./" + basename(source), `${alias}:${path}/`, dirname(source));
  }
}

async function downloadEntry() {
  const [alias, remote, name] = args;
  if (!validAlias(alias) || !/^\/tmp\/smartmate-download\.[A-Za-z0-9]{10}\/entry$/.test(remote ?? "")) {
    throw new Error("Invalid SCP source.");
  }
  if (!name || basename(name) !== name || name === "." || name === ".." || /[\u0000-\u001f]/.test(name)
      || (process.platform === "win32" && /[<>:"|?*]|[ .]$/.test(name))) {
    throw new Error("The remote name cannot be used in the local folder.");
  }
  const stage = await mkdtemp(join(await realpath(path), ".smartmate-download."));
  try {
    scp(`${alias}:${remote}`, "./", stage);
    const entry = join(stage, name);
    if (name !== "entry") await rename(join(stage, "entry"), entry);
    await copyEntries(path, [entry]);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

try {
  if (action === "upload") {
    if (!path) throw new Error("An upload destination is required.");
    await uploadEntries();
  } else if (!path || !isAbsolute(path)) {
    throw new Error("An absolute target path is required.");
  } else if (action === "inspect") {
    console.log(await kind());
  } else if (action === "mkdir" || action === "touch") {
    const [name] = args;
    if (!name || basename(name) !== name || name === "." || name === "..") throw new Error("Invalid folder name.");
    if (action === "mkdir") await mkdir(join(path, name));
    else await (await open(join(path, name), "wx")).close();
  } else if (action === "delete") {
    const [expected] = args;
    const actual = await kind();
    if (actual !== expected) throw new Error("The entry changed. Reopen the menu to confirm again.");
    if (actual === "nonempty") await rm(path, { recursive: true });
    else if (actual === "empty") await rmdir(path);
    else await unlink(path);
  } else if (action === "copy") {
    await copyEntries(path, args);
  } else if (action === "download") {
    await downloadEntry();
  } else {
    throw new Error("Unsupported filesystem action.");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
