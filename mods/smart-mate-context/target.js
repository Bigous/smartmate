// Pure context resolution: never execute a command or guess a remote host.
export function resolveTarget({ focus, spaces, panes, machines }, config = {}) {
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
  const folder = pane.cwd;
  if (typeof folder !== "string" || !folder.startsWith("/") || /[\x00-\x1f\x7f]/.test(folder)) {
    throw new Error("A current absolute Linux worker folder is required.");
  }
  const alias = Object.hasOwn(config.sshHosts ?? {}, space.machine)
    ? config.sshHosts[space.machine] : null;
  if (typeof alias !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(alias)) {
    throw new Error("Configure an SSH alias for this executor.");
  }
  const launcher = config.launcher ?? "code";
  if (typeof launcher !== "string" || !launcher.trim() || /[\x00-\x1f\x7f]/.test(launcher)) {
    throw new Error("Configure a local VS Code executable.");
  }
  return {
    machine: space.machine, terminal: focus.terminal, folder, alias,
    command: launcher,
    args: ["--new-window", "--remote", `ssh-remote+${alias}`, folder],
  };
}

export function sameTarget(left, right) {
  return left.machine === right.machine && left.terminal === right.terminal
    && left.folder === right.folder && left.alias === right.alias
    && left.command === right.command;
}
