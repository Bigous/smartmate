export function referencePage(link) {
  const page = Number(/\.pdf#page=([1-9]\d*)$/i.exec(link.raw)?.[1]);
  return Number.isSafeInteger(page) && page <= 10000 ? page : null;
}

export function referencePath(link) {
  const page = referencePage(link);
  if (link.kind !== "file" && !(page && /^file:/i.test(link.raw))) return null;
  const raw = page ? link.raw.replace(/#page=\d+$/i, "") : link.raw;
  let path = link.path;
  if (!path && /^file:/i.test(raw)) {
    const uri = /^file:\/\/(?:localhost)?(\/[^?#]*)$/i.exec(raw);
    if (!uri) return null;
    try { path = decodeURIComponent(uri[1]); } catch { return null; }
    if (/^\/[a-z]:\//i.test(path)) path = path.slice(1);
  } else if (!path) {
    path = link.line
      ? raw.replace(/(?::\d+(?::\d+|-\d+)?|#L\d+(?:-L?\d+)?)$/, "")
      : raw;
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
