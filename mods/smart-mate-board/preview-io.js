// Generated from mods/smart-mate-preview/io.js by scripts/build.mjs.
import { appHome, exec, readTextFile, writeTextFile } from "herdr";

const modulePath = () => appHome() + "/mods/smart-mate-preview";

function result(output) {
  let data;
  try { data = JSON.parse(output.stdout); } catch { throw Error("Preview program returned an invalid response."); }
  if (output.code !== 0 || data.error) throw Error(data.error ?? "Preview program failed.");
  return data;
}

export async function client(mode, ...args) {
  return result(await exec("node", [modulePath() + "/client.mjs", appHome(), mode, ...args], { timeout: 15000 }));
}

export async function readPreview(request, format) {
  const { root, path, machine } = request;
  const binary = ["image", "office", "pdf", "html"].includes(format.kind);
  if (!machine) return client(binary ? "binary" : "text", root, path, format.ext);
  const program = await readTextFile(modulePath() + "/read.py");
  if (!program) throw Error("Remote preview reader is unavailable.");
  const data = result(await exec("python3", ["-c", program, root, path, binary ? "binary" : "text"],
    { on: machine, timeout: 15000 }));
  if (!binary) return data;
  return cachePreviewBytes(data, format.ext);
}

export async function cachePreviewBytes(data, ext) {
  const { ticket } = await client("begin");
  try {
    let count = 0;
    for (let offset = 0; offset < data.base64.length; offset += 200000) {
      await writeTextFile(appHome() + "/data/smartmate/file-previews/" + ticket + "/" + count++,
        data.base64.slice(offset, offset + 200000), null);
    }
    return await client("finish", ticket, String(count), data.sha, ext);
  } catch (error) {
    await client("abort", ticket).catch(() => {});
    throw error;
  }
}
