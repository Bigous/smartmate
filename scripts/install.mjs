import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { build } from "./build.mjs";
import { install as apply, uninstall } from "../mods/smart-mate-update/install-core.mjs";

const sourceRoot = fileURLToPath(new URL("../", import.meta.url));
const git = (...args) => {
  const result = spawnSync("git", args, {cwd:sourceRoot, encoding:"utf8", windowsHide:true, timeout:5000});
  return result.status === 0 ? result.stdout.trim() : null;
};

function sourceRevision() {
  if (!git("rev-parse", "--show-prefix")?.length && git("rev-parse", "--is-inside-work-tree") === "true") {
    const commit = git("rev-parse", "HEAD");
    const state = git("status", "--porcelain", "--untracked-files=normal");
    if (commit && state !== null) return {commit, tag: state ? null : git("describe", "--tags", "--exact-match", commit), local: Boolean(state)};
  }
  return null;
}

export function install(home, config = {}, options = {}) {
  const revision = sourceRevision();
  build();
  return apply(home, config, {...options, sourceRoot, revision});
}

export { uninstall };

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [action, home, ...args] = process.argv.slice(2);
  const allowDaily = args.includes("--allow-daily");
  if (!home || args.some(arg => arg.startsWith("--") && arg !== "--allow-daily")) {
    throw new Error("Usage: node scripts/install.mjs install|remove APP_HOME [PERSONAL_CONFIG_JSON] [--allow-daily]");
  }
  const configFile = args.find(arg => !arg.startsWith("--"));
  if (action === "install") console.log(install(home, configFile ? JSON.parse(readFileSync(configFile,"utf8")) : {}, {allowDaily}));
  else if (action === "remove") console.log(uninstall(home));
  else throw new Error("Choose install or remove");
}
