const remote = `
set -eu
action=$1 path=$2 value=\${3-}
case "$path" in /*) ;; *) exit 1 ;; esac
kind() {
  if [ -L "$path" ] || [ -f "$path" ]; then
    printf file
  elif [ -d "$path" ]; then
    entries=$(ls -Ab -- "$path") || return 1
    if [ -n "$entries" ]; then printf nonempty; else printf empty; fi
  else
    printf 'The entry is missing or unsupported.\\n' >&2
    return 1
  fi
}
case "$action" in
  inspect) kind ;;
  mkdir) mkdir -- "\${path%/}/$value" ;;
  touch) (set -C; : > "\${path%/}/$value") ;;
  delete)
    actual=$(kind)
    if [ "$actual" != "$value" ]; then
      printf 'The entry changed. Reopen the menu to confirm again.\\n' >&2
      exit 1
    fi
    case "$actual" in
      file) rm -- "$path" ;;
      empty) rmdir -- "$path" ;;
      nonempty) rm -r -- "$path" ;;
    esac ;;
  *) exit 1 ;;
esac
`;

export function entryName(value, windows) {
  const name = value.trim();
  if (!name || name === "." || name === ".." || name.toLowerCase() === ".git" || /[/\\\u0000-\u001f]/.test(name)
    || (windows && (/[<>:"|?*]|[.]$/.test(name) || /^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(name)))) {
    throw new Error("Enter a valid name.");
  }
  return name;
}

export async function filesystem(action, target, value, { exec, appHome }) {
  const { machine, path } = target;
  if (machine && !path.startsWith("/")) throw new Error("Filesystem commands require a Linux path on remote machines.");
  const args = [action, path, ...(value === undefined ? [] : [value])];
  const result = machine
    ? await exec("sh", ["-c", remote, "smartmate-files", ...args], { on: machine, timeout: 120000 })
    : await exec("node", [`${appHome()}/mods/smart-mate-file-menu/filesystem.mjs`, ...args], { timeout: 120000 });
  if (result.code !== 0) throw new Error(result.stderr?.trim() || "Filesystem command failed.");
  return result.stdout.trim();
}

const prepareDownload = `
set -eu
source=$1
unsupported=$(find "$source" ! -type f ! -type d -print -quit)
if [ -n "$unsupported" ]; then
  printf 'Downloads support regular files and folders without symbolic links.\\n' >&2
  exit 1
fi
stage=$(mktemp -d /tmp/smartmate-download.XXXXXXXXXX)
if ! cp -R -- "$source" "$stage/entry"; then
  rm -rf -- "$stage"
  exit 1
fi
printf '%s\\n' "$stage"
`;

export async function downloadRemote(target, destination, { exec, appHome }) {
  const alias = target.sshHosts?.[target.machine] ?? target.machine;
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(alias ?? "") || !target.full.startsWith("/")) {
    throw new Error("Configure an SSH alias and use a Linux path.");
  }
  const options = { on: target.machine, timeout: 600000 };
  const prepared = await exec("sh", ["-c", prepareDownload, "smartmate-download", target.full], options);
  if (prepared.code !== 0) throw new Error(prepared.stderr?.trim() || "Could not prepare the download.");
  const stage = prepared.stdout.trim();
  if (!/^\/tmp\/smartmate-download\.[A-Za-z0-9]{10}$/.test(stage)) throw new Error("Invalid remote download folder.");
  try {
    const name = target.full.slice(target.full.lastIndexOf("/") + 1);
    const result = await exec("node", [appHome() + "/mods/smart-mate-file-menu/filesystem.mjs",
      "download", destination, alias, stage + "/entry", name], { timeout: 600000 });
    if (result.code !== 0) throw new Error(result.stderr?.trim() || "Download failed.");
  } finally {
    await exec("rm", ["-rf", "--", stage], options).catch(() => {});
  }
}
