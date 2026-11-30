import { spawn, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.mjs";
import { configuredLayout } from "./configure-layout.mjs";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export function configuration() {
  const config = JSON.parse(readFileSync(resolve(root, process.env.SMART_MATE_CONFIG ?? "config.local.json"), "utf8"));
  return { ...config, appHome: resolve(root, config.appHome ?? ".local/herdr-app-lab") };
}
export function call(command, args = [], { lab = true, timeout = 30000, input } = {}) {
  const config = configuration();
  const result = spawnSync(command, args, {
    cwd: root, encoding: "utf8", windowsHide: true, timeout, input,
    maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, ...(lab ? { HERDR_APP_HOME: config.appHome, HC_SESSION: config.session } : {}) },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} exited ${result.status}: ${result.stderr || result.stdout}`);
  return result.stdout.trim();
}
export function sync() {
  build();
  const config = configuration();
  const layout = configuredLayout(config);
  mkdirSync(join(config.appHome, "layouts"), { recursive: true });
  writeFileSync(join(config.appHome, "layouts/smart-mate.json"), JSON.stringify(layout, null, 2) + "\n");
  copyFileSync(join(root, "layouts/smart-mate.svg"), join(config.appHome, "layouts/smart-mate.svg"));
  for (const mod of readdirSync(join(root, "mods"))) {
    const destination = join(config.appHome, "mods", mod);
    mkdirSync(destination, { recursive: true });
    function copyDirectory(source, target) {
      mkdirSync(target,{recursive:true});
      for(const entry of readdirSync(source,{withFileTypes:true})) {
        if(entry.name==="gpui-kit.d.ts"||entry.name==="jsconfig.json") continue;
        if(entry.isDirectory()) copyDirectory(join(source,entry.name),join(target,entry.name));
        else copyFileSync(join(source,entry.name),join(target,entry.name));
      }
    }
    copyDirectory(join(root,"mods",mod),destination);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [action, ...args] = process.argv.slice(2);
  if (action === "sync") { sync(); console.log("Laboratory files synchronized."); }
  else if (action === "app") console.log(call("herdr-app", args));
  else if (action === "core") console.log(call("hc", args, { timeout: 60000 }));
  else if (action === "open") {
    const config = configuration();
    const child = spawn("herdr-app", [], { detached: true, stdio: "ignore", windowsHide: false,
      env: { ...process.env, HERDR_APP_HOME: config.appHome, HC_SESSION: config.session } });
    child.unref(); console.log("Laboratory window requested.");
  } else throw new Error("Use sync, open, app <arguments>, or core <arguments>.");
}
