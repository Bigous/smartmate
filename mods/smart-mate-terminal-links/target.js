// Generated from src/context.js by scripts/build.mjs.
// Pure context resolution: never execute a command or guess a remote host.
function editorLauncher(config) {
  const launcher = config.launcher ?? "code";
  if (typeof launcher !== "string" || !launcher.trim() || /[\x00-\x1f\x7f]/.test(launcher)) {
    throw new Error("Configure a local VS Code executable.");
  }
  return launcher;
}

export function resolveEditorTarget(model, config = {}) {
  const focus = model.focus;
  const space = model.spaces.find(item => item.id === focus?.space);
  if (!space) throw new Error("Select a space.");
  if (space.machine !== null) return resolveTarget(model, config);
  const pane = focus.pane && focus.terminal
    ? model.panes.find(item => item.pane === focus.pane && item.terminal === focus.terminal && item.tab === focus.tab)
    : null;
  // Spaces keep a startup folder even after the running terminal changes directory.
  const folder = pane?.cwd || focus.cwd || (space.folder === "" ? model.localHome?.() : space.folder);
  if (typeof folder !== "string" || /[\x00-\x1f\x7f]/.test(folder) ||
      !/^(?:\/|[A-Za-z]:[\\/]|\\\\[^\\]+\\[^\\]+)/.test(folder)) {
    throw new Error("The local space has no absolute folder.");
  }
  return { machine: null, space: space.id, folder, command: editorLauncher(config), args: ["--new-window", folder] };
}

export function resolveTarget({ focus, spaces, panes, machines, terminals = [], snapshot }, config = {}) {
  if (!focus?.terminal || !focus.pane) throw new Error("Select a worker terminal.");
  const space = spaces.find(item => item.id === focus.space);
  if (!space?.machine) throw new Error("Select a remote Core workspace.");
  const machine = machines.find(item => item.name === space.machine);
  if (machine?.layout !== "ready") throw new Error("Executor unavailable; reconnect before opening.");
  const pane = panes.find(item => item.pane === focus.pane
    && item.terminal === focus.terminal && item.tab === focus.tab);
  if (!space.tabs.some(item => item.id === focus.tab) || !pane) {
    throw new Error("Worker selection changed; select it again.");
  }
  let folder = pane.cwd;
  const terminal = terminals.find(item => item.address === focus.terminal);
  const taskLabel = terminal?.labels?.["firstmate.task"];
  let taskId = null;
  let home = null;
  if (taskLabel) {
    const source = [config.firstmate, ...(config.firstmateHomes ?? [])].find(item => item?.machine === space.machine&&item.home===snapshot?.home);
    if (!source || source.machine !== space.machine || snapshot?.machine !== source.machine
        || snapshot.home !== source.home || snapshot.error || !snapshot.receivedAt
        || Date.now() - snapshot.receivedAt < 0 || Date.now() - snapshot.receivedAt >= 20000) {
      throw new Error("Refresh the Firstmate task identity before opening.");
    }
    const task = snapshot.tasks.find(item => `fm-${item.id}` === taskLabel
      && `${source.machine}/${item.terminal}` === focus.terminal);
    if (!task?.verified || task.session !== source.session || !task.worktree_exists
        || terminal.labels["firstmate.home"] !== snapshot.home_tag) {
      throw new Error("Firstmate task/home/terminal identity does not match.");
    }
    if (pane.cwd !== task.worktree && !pane.cwd?.startsWith(task.worktree + "/")) {
      throw new Error("Worker folder differs from its recorded worktree.");
    }
    folder = task.worktree;
    taskId = task.id;
    home = source.home;
  }
  if (typeof folder !== "string" || !folder.startsWith("/") || /[\x00-\x1f\x7f]/.test(folder)) {
    throw new Error("A current absolute Linux worker folder is required.");
  }
  const alias = Object.hasOwn(config.sshHosts ?? {}, space.machine)
    ? config.sshHosts[space.machine] : null;
  if (typeof alias !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(alias)) {
    throw new Error("Configure an SSH alias for this executor.");
  }
  const launcher = editorLauncher(config);
  return {
    machine: space.machine, terminal: focus.terminal, folder, alias, taskId, home,
    command: launcher,
    args: ["--new-window", "--remote", `ssh-remote+${alias}`, folder],
  };
}

export function sameTarget(left, right) {
  return left.machine === right.machine && left.space === right.space && left.terminal === right.terminal
    && left.folder === right.folder && left.alias === right.alias
    && left.command === right.command && left.taskId === right.taskId && left.home === right.home;
}

export function fileAction(target, file, line = 1, column = 1) {
  if (typeof file !== "string" || !file.startsWith(target.folder + "/")
      || file.split("/").includes("..") || /[\x00-\x1f\x7f]/.test(file)
      || !Number.isSafeInteger(line) || line < 1 || line > 10000000
      || !Number.isSafeInteger(column) || column < 1 || column > 10000000) {
    throw new Error("File location must be inside the selected worktree with a valid line and column.");
  }
  return { command: target.command, args: ["--reuse-window", "--remote", `ssh-remote+${target.alias}`,
    "--goto", `${file}:${line}:${column}`] };
}

export function argumentChunks(text) {
  const chunks = [];
  let chunk = "";
  // Keep every OS argument small without splitting a Unicode code point.
  for (const character of text) {
    chunk += character;
    if (chunk.length >= 8192) { chunks.push(chunk); chunk = ""; }
  }
  if (chunk) chunks.push(chunk);
  return chunks;
}
