// Capture the clicked tree entry, relative to the displayed folder.
// Remote paths stay on their executor; copying never translates to a client path.
export function filePaths(root, relative) {
  const windows = /^[A-Za-z]:[\\/]/.test(root) || root.startsWith("\\\\");
  const separator = windows ? "\\" : "/";
  const base = windows ? root.replace(/[\\/]+$/, "") : root.replace(/\/+$/, "");
  return {
    relative: windows ? relative.replace(/\//g, separator) : relative,
    full: base + separator + (windows ? relative.replace(/\//g, separator) : relative),
  };
}
