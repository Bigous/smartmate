import { exec, layout, machines, panes, run, setShared, shared, spaces, terminals } from "herdr";
import { fileAction, resolveEditorTarget } from "./target.js";
import { referencePage, referencePath, sourcePane } from "./reference.js";
import { openDockedPreview } from "./preview-dock.js";

const remoteCheck = `
import json, pathlib, sys
root, cwd, reference = map(pathlib.Path, sys.argv[1:])
try:
    file = (cwd / reference).resolve(strict=True)
    resolved_root = root.resolve(strict=True)
    if not pathlib.Path(reference).is_absolute() and file != resolved_root and resolved_root not in file.parents:
        sys.exit(1)
    kind = "directory" if file.is_dir() else "file" if file.is_file() else None
    if not kind:
        sys.exit(1)
    path = file if pathlib.Path(reference).is_absolute() else root / file.relative_to(resolved_root)
    print(json.dumps({"kind": kind, "path": str(path)}))
except (OSError, RuntimeError, ValueError):
    sys.exit(1)
`;
const localCheck = `
const fs = require("node:fs");
const path = require("node:path");
const [cwd, reference] = process.argv.slice(1);
const file = path.resolve(cwd, reference);
const stat = fs.statSync(file);
const kind = stat.isDirectory() ? "directory" : stat.isFile() ? "file" : null;
if (!kind) process.exit(1);
console.log(JSON.stringify({ kind, path: file }));
`;

export async function handleLink({ link, source }) {
  const reference = referencePath(link);
  const toolbar = layout()?.children?.find(node => node.id === "smart-mate-toolbar");
  if (!reference || !toolbar) return "pass";

  const config = toolbar.content?.props ?? {};
  const absolute = reference.startsWith("/") || (!source.machine && /^(?:[A-Za-z]:[\\/]|\\\\)/.test(reference));
  const model = () => ({
    focus: source, spaces: spaces(), panes: panes(), machines: machines(),
    terminals: terminals(), snapshot: shared("smartmate.snapshot"),
  });
  const resolve = () => {
    const current = model();
    sourcePane(source, current.spaces, current.panes);
    if (absolute && source.machine) {
      if (current.machines.find(machine => machine.name === source.machine)?.layout !== "ready") {
        throw new Error("Executor unavailable; reconnect before opening.");
      }
      return { machine: source.machine, folder: source.cwd };
    }
    return resolveEditorTarget(current, config);
  };
  const target = resolve();
  const line = link.line ?? 1;
  const column = link.column ?? 1;
  if (![line, column].every(value => Number.isSafeInteger(value) && value > 0 && value <= 10000000)) return "pass";

  const result = target.machine
    ? await exec("python3", ["-c", remoteCheck, target.folder, source.cwd, reference], { on: target.machine, timeout: 8000 })
    : await exec("node", ["-e", localCheck, source.cwd, reference], { timeout: 8000 });
  if (result.code !== 0) throw new Error("The clicked file or folder is unavailable.");
  const latest = resolve();
  if (JSON.stringify(target) !== JSON.stringify(latest)) {
    throw new Error("The clicked worktree changed. Click the reference again.");
  }
  const { kind, path } = JSON.parse(result.stdout);
  if (typeof path !== "string" || /[\x00-\x1f\x7f]/.test(path)) throw new Error("Invalid clicked path.");
  if (kind === "directory") {
    run("pane.focus", { pane: source.pane });
    setShared("smartmate.filesFolder", { path, pane: source.pane, space: source.space, machine: source.machine });
    run("layout.select", { stack: "panel-body", child: "files" });
    run("layout.show", { id: "panel" });
    return "handled";
  }
  if (kind !== "file") return "pass";
  const separator = !target.machine && /^(?:[A-Za-z]:[\\/]|\\\\)/.test(path) ? "\\" : "/";
  const index = path.lastIndexOf(separator);
  const root = absolute ? path.slice(0, index === 0 || (separator === "\\" && index === 2) ? index + 1 : index) : target.folder;
  let action = null;
  if (target.machine && !absolute) {
    action = fileAction(latest, path, line, column);
  } else {
    const alias = config.sshHosts?.[target.machine];
    const command = target.command ?? config.launcher ?? "code";
    if (!target.machine || (typeof alias === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(alias))) {
      action = { command, args: ["--reuse-window", ...(target.machine ? ["--remote", `ssh-remote+${alias}`] : []),
        "--goto", `${path}:${line}:${column}`] };
    }
  }
  openDockedPreview(source, { root, path, machine: target.machine,
    page: referencePage(link), line: link.line ?? null, code: action },
    { panes, run, shared, setShared });
  return "handled";
}
