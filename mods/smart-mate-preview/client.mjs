import { createHash, randomUUID } from "node:crypto";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, lstat, stat, realpath, open, readFile, writeFile, readdir, unlink, rmdir } from "node:fs/promises";
import { resolve, join, relative, isAbsolute, extname } from "node:path";
import { pathToFileURL } from "node:url";
import windowsPdfScript from "./pdf-winrt.mjs";

const TEXT_LIMIT = 384 * 1024;
const BINARY_LIMIT = 5 * 1024 * 1024;
const IMAGE = new Set(["png", "jpg", "jpeg", "webp"]);
const OFFICE = new Set(["docx", "xlsx"]);
const run = promisify(execFile);
const browserPolicy = "<!doctype html><meta charset=utf-8><meta http-equiv=Content-Security-Policy " +
  "content=\"default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'\">\n";

export function imageSize(data, ext) {
  let width, height;
  if (ext === "png" && data.length >= 24 && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      && data.toString("ascii", 12, 16) === "IHDR") {
    width = data.readUInt32BE(16); height = data.readUInt32BE(20);
  } else if (ext === "webp" && data.length >= 30 && data.toString("ascii", 0, 4) === "RIFF"
      && data.toString("ascii", 8, 12) === "WEBP") {
    const codec = data.toString("ascii", 12, 16);
    if (codec === "VP8X") {
      width = 1 + data.readUIntLE(24, 3); height = 1 + data.readUIntLE(27, 3);
    } else if (codec === "VP8L" && data[20] === 0x2f) {
      const bits = data.readUInt32LE(21);
      width = 1 + (bits & 0x3fff); height = 1 + ((bits >>> 14) & 0x3fff);
    } else if (codec === "VP8 " && data.subarray(23, 26).equals(Buffer.from([0x9d, 1, 0x2a]))) {
      width = data.readUInt16LE(26) & 0x3fff; height = data.readUInt16LE(28) & 0x3fff;
    }
  } else if (["jpg", "jpeg"].includes(ext) && data[0] === 0xff && data[1] === 0xd8) {
    for (let i = 2; i + 8 < data.length && data[i] === 0xff;) {
      const marker = data[++i];
      if (marker === 0xff) continue;
      if (marker === 0xda || marker === 0xd9) break;
      const length = data.readUInt16BE(++i);
      if (length < 2 || i + length > data.length) break;
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker) && length >= 8) {
        height = data.readUInt16BE(i + 3); width = data.readUInt16BE(i + 5); break;
      }
      i += length;
    }
  }
  if (!width || !height || width * height > 40_000_000) throw Error("Unsupported image or image dimensions exceed the preview limit.");
  return { width, height };
}

async function workspaceFile(root, path) {
  const [base, file] = await Promise.all([realpath(root), realpath(path)]);
  const name = relative(base, file);
  if (!name || name === ".." || /^\.\.[\\/]/.test(name) || isAbsolute(name) || !(await stat(file)).isFile()) {
    throw Error("File is unavailable inside the preview folder.");
  }
  return file;
}

async function readBounded(path, limit) {
  const file = await open(path, "r");
  try {
    const meta = await file.stat();
    if (!meta.isFile() || meta.size > limit) throw Error("File exceeds the preview limit.");
    const bytes = Buffer.alloc(meta.size + 1);
    let length = 0;
    while (length < bytes.length) {
      const { bytesRead } = await file.read(bytes, length, bytes.length - length, length);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length !== meta.size) throw Error("File changed while it was being read.");
    return bytes.subarray(0, length);
  } finally { await file.close(); }
}

async function cacheDir(appHome) {
  let directory = resolve(appHome);
  for (const name of ["data", "smartmate", "file-previews"]) {
    directory = join(directory, name);
    await mkdir(directory).catch(error => { if (error.code !== "EEXIST") throw error; });
    const info = await lstat(directory);
    if (!info.isDirectory() || info.isSymbolicLink()) throw Error("Preview cache is unavailable.");
  }
  return directory;
}

async function cacheBinary(appHome, bytes, ext, expected) {
  const sha = createHash("sha256").update(bytes).digest("hex");
  if (bytes.length > BINARY_LIMIT || (expected && sha !== expected)) throw Error("Preview transfer did not match the source file.");
  const dimensions = IMAGE.has(ext) ? imageSize(bytes, ext) : null;
  if (ext === "pdf" && !bytes.subarray(0, 1024).includes("%PDF-")) throw Error("Expected a PDF document.");
  if (!dimensions && !["pdf", "html"].includes(ext) && (!OFFICE.has(ext) || !bytes.subarray(0, 4).equals(Buffer.from([80, 75, 3, 4])))) {
    throw Error("Expected a DOCX or XLSX package.");
  }
  const directory = await cacheDir(appHome);
  const path = join(directory, sha + (OFFICE.has(ext) ? "-" + randomUUID() : "") + "." + ext);
  try { await writeFile(path, bytes, { flag: "wx", mode: 0o600 }); }
  catch (error) {
    if (error.code !== "EEXIST" || (await lstat(path)).isSymbolicLink() || !(await readBounded(path, BINARY_LIMIT)).equals(bytes)) {
      throw Error("Existing preview copy has changed.");
    }
  }
  return { path: relative(appHome, path).replaceAll("\\", "/"), ...dimensions };
}

async function renderPdf(appHome, name, pageValue, widthValue) {
  const page = Number(pageValue), width = Number(widthValue);
  if (!/^[a-f0-9]{64}\.pdf$/.test(name) || !Number.isInteger(page) || page < 1 || page > 10000
      || !Number.isInteger(width) || width < 350 || width > 2200) throw Error("Invalid PDF page request.");
  const directory = await cacheDir(appHome);
  const input = await workspaceFile(directory, join(directory, name));
  const stem = join(directory, randomUUID()), output = stem + ".png";
  const options = { timeout: 11000, windowsHide: true, env: { ...process.env, LC_ALL: "C" } };
  let pages;
  try {
    if (process.platform === "win32") {
      const command = "& {\n" + windowsPdfScript + "\n} $env:SMARTMATE_PDF_INPUT $env:SMARTMATE_PDF_OUTPUT " + page + " " + width;
      const result = await run(join(process.env.SystemRoot ?? "C:\\Windows", "System32/WindowsPowerShell/v1.0/powershell.exe"),
        ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(command,"utf16le").toString("base64")],
        { ...options, env: { ...options.env, SMARTMATE_PDF_INPUT: input, SMARTMATE_PDF_OUTPUT: output } });
      pages = Number(result.stdout.trim());
    } else {
      try {
        const info = await run("pdfinfo", [input], options);
        pages = Number(/^Pages:\s+(\d+)$/m.exec(info.stdout)?.[1]);
      } catch (error) {
        if (error.code === "ENOENT") throw Error("Inline PDF requires Poppler (pdfinfo and pdftoppm) on this client.");
        throw error;
      }
      if (page > pages) throw Error("Requested page is outside this PDF.");
      await run("pdftoppm", ["-png", "-singlefile", "-f", String(page), "-l", String(page), "-scale-to", String(width), input, stem], options);
    }
    if (!Number.isInteger(pages) || pages < page) throw Error("PDF page count is unavailable.");
    return { ...(await cacheBinary(appHome, await readBounded(output, BINARY_LIMIT), "png")), page, pages };
  } catch (error) {
    if (error.stderr) throw Error("Cannot render this PDF page. Check the page number and whether the document is password protected.");
    throw error;
  } finally { await unlink(output).catch(() => {}); }
}

async function openReport(appHome, text) {
  if (typeof text !== "string" || Buffer.byteLength(text) > TEXT_LIMIT) throw Error("HTML report exceeds the preview limit.");
  const directory = await cacheDir(appHome);
  const output = join(directory, randomUUID() + ".html");
  const escape = value => value.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const shell = "<!doctype html><meta charset=utf-8><title>SmartMate HTML report</title>" +
    "<meta http-equiv=Content-Security-Policy content=\"default-src 'none'; frame-src about:; style-src 'unsafe-inline'\">" +
    "<style>html,body,iframe{margin:0;width:100%;height:100%;border:0}</style>";
  await writeFile(output, shell + '<iframe title="HTML report" sandbox srcdoc="' + escape(browserPolicy + text) + '"></iframe>',
    {flag: "wx", mode: 0o600});
  return { url: pathToFileURL(output).href };
}

async function openOffice(path) {
  if (process.platform !== "win32") throw Error("Opening in the associated app is available on Windows.");
  const ext = extname(path).slice(1).toLowerCase();
  if (!OFFICE.has(ext) || !(await stat(path)).isFile()) throw Error("Expected a DOCX or XLSX file.");
  const child = spawn(join(process.env.SystemRoot ?? "C:\\Windows", "explorer.exe"), [path],
    { detached: true, stdio: "ignore" });
  await new Promise((accept, reject) => { child.once("spawn", accept); child.once("error", reject); });
  child.unref();
  return { requested: true };
}

async function transfer(appHome, mode, ticket, count, sha, ext) {
  const directory = await cacheDir(appHome);
  if (mode === "begin") {
    const id = randomUUID();
    await mkdir(join(directory, id), { mode: 0o700 });
    return { ticket: id };
  }
  if (!/^[a-f0-9-]{36}$/.test(ticket ?? "")) throw Error("Invalid preview transfer.");
  const folder = join(directory, ticket);
  if (!(await lstat(folder)).isDirectory()) throw Error("Invalid preview transfer folder.");
  try {
    if (mode === "abort") return {};
    const parts = Number(count);
    if (!Number.isInteger(parts) || parts < 1 || parts > 40 || !/^[a-f0-9]{64}$/.test(sha)) throw Error("Invalid preview transfer metadata.");
    const chunks = [];
    for (let i = 0; i < parts; i++) {
      const path = join(folder, String(i));
      if (!(await lstat(path)).isFile()) throw Error("Invalid preview transfer chunk.");
      chunks.push(await readBounded(path, 200000));
    }
    return await cacheBinary(appHome, Buffer.from(Buffer.concat(chunks).toString("ascii"), "base64"), ext, sha);
  } finally {
    for (const name of await readdir(folder)) if (/^\d+$/.test(name)) await unlink(join(folder, name));
    await rmdir(folder);
  }
}

async function main([appHome, mode, ...args]) {
  if (["begin", "finish", "abort"].includes(mode)) return transfer(appHome, mode, ...args);
  if (mode === "platform") return { windows: process.platform === "win32" };
  if (mode === "pdf-page") return renderPdf(appHome, ...args);
  if (mode === "html-report") {
    const [name] = args;
    if (!/^[a-f0-9]{64}\.html$/.test(name)) throw Error("Invalid report copy.");
    const directory = await cacheDir(appHome);
    const source = await workspaceFile(directory, join(directory, name));
    const text = new TextDecoder("utf-8", {fatal:true}).decode(await readBounded(source, TEXT_LIMIT));
    return openReport(appHome, text);
  }
  if (mode === "open-cache") {
    const [name] = args;
    if (!/^[a-f0-9]{64}-[a-f0-9-]{36}\.(docx|xlsx)$/.test(name)) throw Error("Invalid document copy.");
    const directory = await cacheDir(appHome);
    return openOffice(await workspaceFile(directory, join(directory, name)));
  }
  const [root, path, ext] = args;
  const file = await workspaceFile(root, path);
  if (mode === "open-local") return openOffice(file);
  if (mode === "binary" && (IMAGE.has(ext) || ["pdf", "html"].includes(ext))) return cacheBinary(appHome, await readBounded(file, BINARY_LIMIT), ext);
  if (mode !== "text") throw Error("Unsupported preview request.");
  const text = new TextDecoder("utf-8", { fatal: true }).decode(await readBounded(file, TEXT_LIMIT));
  if (text.includes("\0")) throw Error("This file does not contain UTF-8 text.");
  return { text };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { console.log(JSON.stringify(await main(process.argv.slice(2)))); }
  catch (error) { console.log(JSON.stringify({ error: error.message })); process.exitCode = 1; }
}
