export function referencePath(link) {
  if (link.kind !== "file") return null;
  let path = link.path;
  if (!path && /^file:/i.test(link.raw)) {
    const uri = /^file:\/\/(?:localhost)?(\/[^?#]*)$/i.exec(link.raw);
    if (!uri) return null;
    try { path = decodeURIComponent(uri[1]); } catch { return null; }
  } else if (!path) {
    path = link.line
      ? link.raw.replace(/(?::\d+(?::\d+|-\d+)?|#L\d+(?:-L?\d+)?)$/, "")
      : link.raw;
  }
  if (!path || /[\x00-\x1f\x7f]/.test(path) || path.split(/[\\/]/).includes("..")) return null;
  return path;
}

export function sourcePane(source, spaces, panes) {
  const space = spaces.find(item => item.id === source.space && item.machine === source.machine);
  const pane = panes.find(item => item.pane === source.pane && item.terminal === source.terminal
    && item.tab === source.tab && item.cwd === source.cwd);
  if (!space?.tabs.some(tab => tab.id === source.tab) || !pane || !source.cwd) {
    throw new Error("The clicked terminal changed. Click the file reference again.");
  }
  return pane;
}
