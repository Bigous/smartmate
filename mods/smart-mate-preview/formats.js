export function fileFormat(path) {
  const ext = /\.([a-z0-9]+)$/i.exec(path)?.[1].toLowerCase() ?? "";
  if (["png", "jpg", "jpeg", "webp"].includes(ext)) return { kind: "image", ext };
  if (["docx", "xlsx"].includes(ext)) return { kind: "office", ext };
  if (["csv", "tsv"].includes(ext)) return { kind: "table", ext };
  if (["md", "markdown"].includes(ext)) return { kind: "markdown", ext };
  if (ext === "json") return { kind: "json", ext };
  if (ext === "log") return { kind: "log", ext };
  return { kind: "text", ext };
}

export function indentJson(text) {
  let depth = 0, output = "", previous = "";
  const tokens = text.match(/"(?:[^"\\]|\\.)*"|[^\s{}\[\],:]+|[{}\[\],:]/g) ?? [];
  for (const token of tokens) {
    if (token === "}" || token === "]") {
      depth--;
      if (previous !== "{" && previous !== "[") output += "\n" + "  ".repeat(depth);
    } else if (previous === "{" || previous === "[" || previous === ",") {
      if (depth > 60 || output.length > 768 * 1024) return text;
      output += "\n" + "  ".repeat(depth);
    }
    output += token + (token === ":" ? " " : "");
    if (token === "{" || token === "[") depth++;
    previous = token;
  }
  return output;
}

export function delimitedRows(text, separator) {
  const rows = [];
  let row = [], field = "", quoted = false, clipped = false;
  const add = () => {
    if (row.length < 60) row.push(field); else clipped = true;
    field = "";
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && !field) quoted = true;
    else if (char === separator) add();
    else if (char === "\r" || char === "\n") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      add(); rows.push(row); row = [];
      if (rows.length === 5001 && i + 1 < text.length) return { rows, clipped: true };
    } else field += char;
  }
  if (field || row.length) { add(); rows.push(row); }
  return { rows, clipped: clipped || quoted };
}

export function jsonRows(data, collapsed, query) {
  const rows = [];
  const needle = query.toLowerCase().trim();
  function visit(value, key, id, depth) {
    if (rows.length >= 2000 || depth > 60) return;
    const container = value !== null && typeof value === "object";
    const array = Array.isArray(value);
    const label = (depth ? JSON.stringify(key) + ": " : "") +
      (container ? (array ? "[" + value.length + "]" : "{…}") : JSON.stringify(value));
    if (!needle || key.toLowerCase().includes(needle)) rows.push({ id, depth, label, container, value });
    if (container && (needle || !collapsed.has(id))) {
      for (const [name, child] of Object.entries(value)) {
        visit(child, name, id + "/" + name.replaceAll("~", "~0").replaceAll("/", "~1"), depth + 1);
        if (rows.length >= 2000) break;
      }
    }
  }
  visit(data, "root", "", 0);
  return rows;
}
