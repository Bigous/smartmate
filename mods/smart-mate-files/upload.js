const prepare = 'set -eu; mktemp -d -- "$1.smartmate-upload.XXXXXXXXXX"';
const finish = `
set -u
stage=$1
destination=$2
failed=0
for source in "$stage"/* "$stage"/.[!.]* "$stage"/..?*; do
  [ -e "$source" ] || continue
  name=$(basename -- "$source")
  if ! mv -nT -- "$source" "$destination/$name"; then
    failed=1
  elif [ -e "$source" ]; then
    printf '%s already exists.\\n' "$name" >&2
    failed=1
  fi
done
exit "$failed"
`;

async function checked(result, message) {
  const output = await result;
  if (output.code !== 0) throw new Error(output.stderr?.trim() || message);
  return output.stdout.trimEnd();
}

export async function uploadFiles({ machine, destination, alias, paths }, { exec, appHome }) {
  if (typeof alias !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(alias)) {
    throw new Error("Configure an SSH alias for this machine.");
  }
  if (!destination.startsWith("/") || /[\u0000-\u001f]/.test(destination)) {
    throw new Error("Remote drops require an absolute Linux folder path.");
  }
  const root = destination.replace(/\/+$/, "") + "/";
  const options = { on: machine, timeout: 30000 };
  const stage = await checked(exec("sh", ["-c", prepare, "smartmate-upload", root], options),
    "Could not prepare the remote destination.");
  const prefix = root + ".smartmate-upload.";
  if (!stage.startsWith(prefix) || !/^[A-Za-z0-9]{10}$/.test(stage.slice(prefix.length))) {
    throw new Error("The remote machine returned an invalid upload folder.");
  }
  try {
    await checked(exec("node", [appHome() + "/mods/smart-mate-file-menu/filesystem.mjs",
      "upload", stage, alias, ...paths], { timeout: 600000 }), "SCP upload failed.");
    await checked(exec("sh", ["-c", finish, "smartmate-upload", stage, destination], options),
      "Could not place the uploaded entries in the destination.");
  } finally {
    await exec("rm", ["-rf", "--", stage], options).catch(() => {});
  }
}
