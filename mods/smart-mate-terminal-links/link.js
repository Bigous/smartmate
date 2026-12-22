import { exec, layout, machines, openOverlay, panes, shared, spaces, terminals } from "herdr";
import { fileAction, resolveEditorTarget } from "./target.js";
import { referencePath, sourcePane } from "./reference.js";

const remoteCheck = `
import pathlib, sys
root, cwd, reference = map(pathlib.Path, sys.argv[1:])
try:
    file = (cwd / reference).resolve(strict=True)
    if not file.is_file() or root.resolve(strict=True) not in file.parents:
        sys.exit(1)
    relative = file.relative_to(root.resolve(strict=True))
    print(root / relative)
except (OSError, RuntimeError, ValueError):
    sys.exit(1)
`;

export async function handleLink({ link, source }) {
  const reference = referencePath(link);
  const toolbar = layout()?.children?.find(node => node.id === "smart-mate-toolbar");
  if (!reference || !toolbar) return "pass";

  const config = toolbar.content?.props ?? {};
  const model = () => ({
    focus: source, spaces: spaces(), panes: panes(), machines: machines(),
    terminals: terminals(), snapshot: shared("smartmate.snapshot"),
  });
  const resolve = () => {
    const current = model();
    sourcePane(source, current.spaces, current.panes);
    return resolveEditorTarget(current, config);
  };
  const target = resolve();
  const line = link.line ?? 1;
  const column = link.column ?? 1;
  if (![line, column].every(value => Number.isSafeInteger(value) && value > 0 && value <= 10000000)) return "pass";

  let action, path;
  if (target.machine) {
    const result = await exec("python3", ["-c", remoteCheck, target.folder, source.cwd, reference],
      { on: target.machine, timeout: 8000 });
    if (result.code !== 0) throw new Error("File is unavailable inside the clicked worktree.");
    const latest = resolve();
    if (JSON.stringify(target) !== JSON.stringify(latest)) {
      throw new Error("The clicked worktree changed. Click the file reference again.");
    }
    path = result.stdout.replace(/\r?\n$/, "");
    action = fileAction(latest, path, line, column);
  } else {
    if (!link.path) return "pass";
    path = link.path;
    action = { command: target.command, args: ["--reuse-window", "--goto", `${link.path}:${line}:${column}`] };
  }
  openOverlay({ mod: "smart-mate-preview", kind: "window", key: "smartmate-file-preview",
    width: 0.88, height: 0.81, props: { root: target.folder, path, machine: target.machine, line: link.line, code: action } });
  return "handled";
}
