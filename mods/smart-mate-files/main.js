// Derived from Herdr Files v0.1.18 (9a9ae13d998e6ed74c76e8eb13bdeb2e1420f50c).
// Modified by SmartMate: file-type icons, Git status colors, clicked-entry menus, and file previews.
// Upstream terms and attribution: LICENSE-APACHE-2.0.txt and NOTICE.md in this module.
// A lazy file browser for the focused pane's folder, with bounded read-only previews.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { appHome, spaces, panes, focused, exec, watchFolder, theme, window, openOverlay, props, run, shared, setShared } from "herdr";
import { uploadFiles } from "./upload.js";
import { filePaths } from "./paths.js";
import { openDockedPreview, previewRequests } from "./preview-dock.js";

// The panels share data in one VM, but their host tasks belong to separate copies.
const scans = globalThis[Symbol.for("herdr.repoStatus.v2")] ??= new Map();

async function repoStatus(root, on, { after, visiting, urgent, allowInactive }, cx, current) {
  const repo = JSON.stringify([on, root]), now = Date.now();
  for (const [key, scan] of scans) {
    if (scan.pollAt <= now || (!scan.pollAt && scan.task.is_done())) scans.delete(key);
  }
  while (current()) {
    let scan = scans.get(repo);
    const pending = scan && !scan.pollAt && !scan.task.is_done();
    const reusable = scan?.status?.code === 0 && Date.now() < scan.pollAt
      && (scan.started >= after || (!urgent && Date.now() < scan.watchAt));
    if (!reusable && (!pending || (visiting && scan.started !== undefined && scan.started < after))) {
      if (!allowInactive && window()?.active === false) return null;
      const next = {};
      next.task = cx.spawn(async cx => {
        await cx.sleep(25); // Let both listeners for a watch batch join before starting Git.
        if (!allowInactive && window()?.active === false) return;
        next.started = Date.now();
        try {
          next.status = await exec("git", ["--no-optional-locks", "-c", "core.fsmonitor=false", "status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all"], { cwd: root, on });
        } catch (error) {
          next.error = error;
        } finally {
          const finished = Date.now(), duration = finished - next.started;
          const delay = duration < 500 ? 0 : Math.min(60000, 5 * duration);
          next.watchAt = finished + delay;
          next.pollAt = finished + Math.max(10000, delay);
          if (next.status?.code !== 0 && scans.get(repo) === next) scans.delete(repo);
        }
      });
      scans.set(repo, next);
      scan = next;
    }
    // Resume through our own host task, so another copy's close cannot cancel our follow-up work.
    while (current() && !scan.pollAt && !scan.task.is_done()) await cx.sleep(50);
    if (!current()) return null;
    if (!scan.pollAt) continue; // The scanning copy closed or reloaded.
    return scan;
  }
  return null;
}

function location() {
  const space = spaces().find(s => s.active), f = focused();
  const allPanes = panes();
  let pane = f?.pane ? allPanes.find(p => p.pane === f.pane) : null;
  if (pane?.mod === "smart-mate-preview") {
    const source = shared(previewRequests)?.[pane.tab]?.sourcePane;
    pane = allPanes.find(item => item.pane === source && item.tab === pane.tab && item.terminal) ?? pane;
  }
  const on = f?.pane === null ? (f.terminal?.includes("/") ? f.terminal.split("/")[0] : null) : space?.machine ?? null;
  const request = shared("smartmate.filesFolder");
  const browse = request?.pane === pane?.pane && request?.space === space?.id
    && request?.machine === on && typeof request?.path === "string";
  return { cwd: browse ? request.path : pane?.cwd || f?.cwd || space?.folder, on, space: space?.id, browse };
}
const key = () => JSON.stringify(location());
const PER_FOLDER = 500, TOTAL = 5000;
const blankDropRow = Symbol("Files background");
const iconByType = new Map([
  ...["js", "ts", "jsx", "tsx", "py", "go", "rs", "css", "html", "sh"].map(ext => [ext, "code"]),
  ...["json", "yaml", "yml", "toml", "csv", "sql"].map(ext => [ext, "data"]),
  ...["png", "jpg", "svg", "gif", "webp"].map(ext => [ext, "image"]),
]);
const gitPath = (path, windows) => windows ? path.replaceAll("\\", "/").replace(/^[A-Z]:/, drive => drive.toLowerCase()) : path;

async function directory(path, on) {
  const windowsDirectory = async () => {
    // Windows PowerShell otherwise uses the console code page; exec decodes UTF-8.
    // Links keep directory attributes even when dangling; check their target.
    // Other reparse points (OneDrive's folders) have no LinkType and are folders.
    // PowerShell reads curly single quotes as quotes too, so they're doubled like '.
    const r = await exec("powershell", ["-NoProfile", "-Command", "[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false); & { param($p) @(Get-ChildItem -LiteralPath $p -Force -ErrorAction Stop | Where-Object Name -ne '.git' | Select-Object -First 501 | ForEach-Object { @{ name=$_.Name; dir=($_.PSIsContainer -and (-not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint) -or -not $_.LinkType -or ($_.Target -and [IO.Directory]::Exists(([IO.Path]::Combine([IO.Path]::GetDirectoryName($_.FullName), $_.Target[0])))))) } }) | ConvertTo-Json -Compress } '" + path.replace(/['‘’‚‛]/g, "$&$&") + "'"], { on });
    if (r.code !== 0) throw new Error(r.stderr || "Cannot list this folder");
    const result = JSON.parse(r.stdout || "[]");
    return Array.isArray(result) ? result : [result];
  };
  if (!on && window()?.platform === "windows") return windowsDirectory();
  const script = 'n=0; for p in "$1"/* "$1"/.[!.]* "$1"/..?*; do [ -e "$p" ] || [ -L "$p" ] || continue; name=${p##*/}; [ "$name" = .git ] && continue; if [ -d "$p" ]; then kind=d; else kind=f; fi; printf "%s\\0%s\\0" "$kind" "$name"; n=$((n+1)); [ "$n" -gt 500 ] && break; done; test -d "$1"';
  let r;
  try { r = await exec("sh", ["-c", script, "files", path], { on }); }
  catch (e) {
    if (on && String(e).includes("cannot start sh: program not found")) return windowsDirectory();
    throw e;
  }
  if (r.code !== 0) throw new Error(r.stderr || "Cannot list this folder");
  const fields = r.stdout.split("\0"), out = [];
  for (let i = 0; i + 1 < fields.length; i += 2) out.push({ name: fields[i + 1], dir: fields[i] === "d" });
  return out;
}

export default class Files extends View {
  init(_props, cx) {
    this.saved = new Map();
    this.entries = new Map(); this.folders = new Set(); this.pending = new Set(); this.marks = {};
    this.refresh(cx);
    cx.timer.every(500, cx => this.refreshIfDue(cx));
  }

  refreshIfDue(cx) {
    const active = window()?.active !== false, context = this.context;
    const refocused = active && this.windowActive === false;
    this.windowActive = active;
    if (!context) return;
    const request = shared("smartmate.filesAction");
    if (request && request.context === context.key) {
      setShared("smartmate.filesAction", null);
      if (request.open) this.show(request.open);
      else {
        if (request.removed) for (const path of this.folders) {
          if (path === request.removed || path.startsWith(request.removed + "/")) {
            this.folders.delete(path);
            this.entries.delete(path);
          }
        }
        context.catchUp = true;
      }
    }
    if (refocused && (context.dirtyAt || !context.watch)) context.catchUp = true;
    if (!active || this.loading) return;
    const now = Date.now();
    if (context.catchUp || (context.dirtyAt && now >= context.watchAt) || now >= context.pollAt) this.refresh(cx);
  }

  watch(root, context, cx) {
    if (context.on || context.watch?.root === root) return;
    context.watch?.pending?.cancel();
    const watch = { root };
    context.watch = watch;
    cx.spawn(async cx => {
      try {
        while (this.context === context && context.watch === watch) {
          watch.pending = watchFolder(root);
          const paths = await watch.pending;
          if (paths.length && context.watch === watch && this.current(context)) {
            context.dirtyAt = Date.now() + 1;
            this.refreshIfDue(cx);
          }
        }
      } catch {
        if (context.watch === watch) context.watch = null;
      }
    });
  }

  current(context) {
    return this.context === context && key() === context.key;
  }

  async loadFolder(path, context) {
    const { on, cwd: root } = context;
    const entries = await directory(path ? `${root}/${path}` : root, on);
    if (!this.current(context) || (path && !this.folders.has(path))) return;
    const used = [...this.entries.entries()].filter(([p]) => p !== path).reduce((n, [, e]) => n + e.length, 0);
    this.entries.set(path, entries.slice(0, Math.max(0, Math.min(PER_FOLDER, TOTAL - used))).sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name)));
    if (entries.length > PER_FOLDER || used + entries.length > TOTAL) this.limited = true;
  }

  refresh(cx) {
    const { cwd, on } = location(), next = key();
    const visiting = next !== this.context?.key;
    if (visiting) {
      this.highlightDrop(null, cx);
      this.dropStatus = null;
      if (this.context) {
        this.saved.set(this.context.key, { folders: this.folders });
        this.context.watch?.pending?.cancel();
      }
      const saved = this.saved.get(next);
      this.context = { key: next, cwd, on, dirtyAt: 0 }; this.root = cwd; this.on = on; this.entries = new Map(); this.folders = new Set(saved?.folders);
      this.pending = new Set(); this.marks = {}; this.deleted = new Map(); this.error = null; this.limited = false;
      this.loading = false;
    }
    const context = this.context;
    const now = Date.now();
    if (!cwd) {
      context.catchUp = false;
      context.dirtyAt = 0;
      context.pollAt = now + 10000;
      return;
    }
    if (this.loading) return;
    const afterDrop = Boolean(context.refreshAfterDrop);
    context.refreshAfterDrop = false;
    if (context.catchUp && !context.dirtyAt) context.dirtyAt = now + 1;
    const request = {
      after: visiting ? now + 1 : context.dirtyAt || (context.lastStatus ?? -1) + 1,
      visiting,
      urgent: visiting || context.catchUp,
      allowInactive: visiting || afterDrop,
    };
    context.catchUp = false;
    context.pollAt = context.watchAt = now + 10000;
    this.loading = true;
    this.limited = false;
    cx.spawn(async cx => {
      try {
        this.watch(cwd, context, cx);
        const dirtyAtListing = context.dirtyAt;
        for (const path of ["", ...this.folders]) {
          if (!this.current(context)) return;
          await this.loadFolder(path, context);
        }
        cx.notify();
        const top = await exec("git", ["rev-parse", "--show-toplevel"], { cwd, on }).catch(() => null);
        if (!this.current(context)) return;
        const marks = {}, deleted = new Map();
        let covered = dirtyAtListing;
        if (top?.code === 0) {
          const root = top.stdout.trim();
          const scan = await repoStatus(root, on, request, cx, () => this.context === context);
          if (!scan || !this.current(context)) return;
          const { status, started, pollAt, watchAt } = scan;
          context.lastStatus = started;
          context.pollAt = pollAt;
          context.watchAt = watchAt;
          covered = Math.min(dirtyAtListing, started);
          if (request.urgent && request.after > started) context.catchUp = true;
          if (status?.code === 0) for (const entry of status.stdout.split("\0").filter(Boolean).slice(0, TOTAL)) {
            const xy = entry.slice(0, 2);
            const conflict = xy.includes("U") || xy === "AA" || xy === "DD";
            const windows = /^[a-z]:[\\/]/i.test(root);
            const path = gitPath(`${root}/${entry.slice(3)}`, windows);
            const mark = conflict ? "U" : xy.includes("D") ? "D" : xy === "??" || xy.includes("A") ? "A" : "M";
            marks[path] = mark;
            const tree = gitPath(cwd, windows).replace(/\/$/, "") + "/";
            if (mark === "D" && path.startsWith(tree)) {
              const relative = path.slice(tree.length), slash = relative.lastIndexOf("/");
              const folder = slash < 0 ? "" : relative.slice(0, slash);
              if (!deleted.has(folder)) deleted.set(folder, []);
              deleted.get(folder).push({name: relative.slice(slash + 1), missing: true});
            }
          }
        } else {
          context.watchAt = Date.now();
        }
        if (!this.current(context)) return;
        if (context.dirtyAt <= covered) context.dirtyAt = 0;
        this.marks = marks; this.deleted = deleted; this.error = null;
      } catch (e) { if (this.current(context)) this.error = String(e); }
      finally {
        if (this.context === context) {
          this.loading = false;
          if (context.refreshAfterDrop && this.current(context)) this.refresh(cx);
        }
        cx.notify();
      }
    });
  }

  toggle(path, cx) {
    if (this.folders.has(path)) {
      for (const folder of [...this.folders]) if (folder === path || folder.startsWith(path + "/")) {
        this.folders.delete(folder);
        this.entries.delete(folder);
      }
    } else {
      this.folders.add(path);
      if (!this.entries.has(path) && !this.pending.has(path)) {
        const context = this.context;
        this.pending.add(path);
        cx.spawn(async cx => {
          try { await this.loadFolder(path, context); }
          catch (e) { if (this.current(context)) this.error = String(e); }
          finally { if (this.context === context) this.pending.delete(path); cx.notify(); }
        });
      }
    }
    cx.notify();
  }

  show(path) {
    if (!this.root || !this.current(this.context)) return;
    const focus = focused();
    const space = spaces().find(item => item.id === focus?.space);
    const tab = space?.tabs.find(item => item.id === focus?.tab) ?? space?.tabs.find(item => item.active);
    const candidates = tab ? panes().filter(pane => pane.tab === tab.id && pane.terminal) : [];
    const source = candidates.find(pane => pane.pane === focus?.pane)
      ?? candidates.find(pane => pane.pane === shared(previewRequests)?.[tab.id]?.sourcePane) ?? candidates[0];
    if (!source) return;
    const { full } = filePaths(this.root, path);
    const config = props() ?? {};
    const alias = this.on && config.sshHosts?.[this.on];
    const code = !this.on || (typeof alias === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(alias))
      ? { command: config.launcher ?? "code", args: ["--reuse-window",
        ...(alias ? ["--remote", "ssh-remote+" + alias] : []), full] } : null;
    openDockedPreview(source, { root: this.root, path: full, machine: this.on ?? null, code },
      { panes, run, shared, setShared });
  }

  menu(path, directory, cx) {
    cx.stop_propagation();
    const target = path ? filePaths(this.root, path) : { full: this.root };
    openOverlay({ mod: "smart-mate-file-menu", kind: "popup", width: 224,
      props: { ...target, path, directory, root: this.root, machine: this.on ?? null,
        context: this.context.key, space: spaces().find(space => space.active)?.id,
        pane: focused()?.pane, launcher: props()?.launcher ?? "code", sshHosts: props()?.sshHosts ?? {} } });
  }

  drop(path, paths, cx) {
    this.highlightDrop(null, cx);
    if (!paths?.length) return;
    cx.stop_propagation();
    const context = this.context;
    const machine = context.on;
    const alias = machine ? props()?.sshHosts?.[machine] ?? machine : null;
    const destination = path ? filePaths(this.root, path).full : this.root;
    const count = paths.length;
    const status = { text: machine ? "Uploading via SCP…" : "Copying…" };
    this.dropStatus = status;
    cx.notify();
    cx.spawn(async cx => {
      try {
        if (machine) {
          await uploadFiles({ machine, destination, alias, paths }, { exec, appHome });
        } else {
          const result = await exec("node", [appHome() + "/mods/smart-mate-file-menu/filesystem.mjs",
            "copy", destination, ...paths], { timeout: 120000 });
          if (result.code !== 0) throw new Error(result.stderr?.trim() || "Copy failed.");
        }
        status.text = count === 1 ? "Copied 1 item." : `Copied ${count} items.`;
      } catch (error) {
        status.text = error.message;
        status.error = true;
      } finally {
        if (this.current(context)) {
          context.catchUp = true;
          context.refreshAfterDrop = true;
          this.refresh(cx);
        }
        cx.notify();
      }
    });
  }

  highlightDrop(path, cx) {
    if (this.dropTarget === path) return;
    this.dropExpansion?.cancel();
    this.dropExpansion = null;
    this.dropPoint = null;
    this.dropRow = null;
    this.dropTarget = path;
    cx.notify();
  }

  hoverDrop(row, path, event, cx) {
    if (event.pressed_button !== "left") return;
    this.highlightDrop(path, cx);
    if (this.dropRow !== row) {
      this.dropRow = row;
      cx.notify();
    }
    if (!path || row !== path || this.folders.has(path)) return;
    const { x, y } = event.position;
    if (this.dropPoint?.x === x && this.dropPoint?.y === y) return;
    this.dropPoint = { x, y };
    this.dropExpansion?.cancel();
    const context = this.context;
    this.dropExpansion = cx.spawn(async cx => {
      await cx.sleep(1000);
      this.dropExpansion = null;
      if (this.current(context) && this.dropTarget === path && !this.folders.has(path)) {
        const slash = path.lastIndexOf("/");
        const parent = slash < 0 ? "" : path.slice(0, slash);
        const name = path.slice(slash + 1);
        if (this.entries.get(parent)?.some(entry => entry.name === name && entry.dir)) this.toggle(path, cx);
      }
    });
  }

  dropZone(element, row, path, t) {
    return element.on_drop((event, cx) => this.drop(path, event.paths, cx))
      .when(!this.on || this.root?.startsWith("/"), zone => zone
        // GPUI reports external file movement as a mouse move with Left held.
        .on_mouse_move((event, cx) => this.hoverDrop(row, path, event, cx))
        .when(this.dropTarget === row, el => el.bg(t.selected).border_1().border_color(t.accent))
        .when(this.dropRow === row, active => active
          .on_window_mouse_up("left", (_event, cx) => {
            const point = this.dropPoint;
            cx.spawn(async cx => {
              await cx.sleep(0);
              if (this.dropRow === row && this.dropPoint === point) this.highlightDrop(null, cx);
            });
          })
          .on_window_mouse_move((event, cx) => {
            const { x, y } = event.local_position;
            if (this.dropRow === row && (event.pressed_button !== "left" ||
                x < 0 || y < 0 || x >= event.bounds.width || y >= event.bounds.height)) {
              this.highlightDrop(null, cx);
            }
          })));
  }

  rows(prefix, depth, out, t) {
    if (out.length >= TOTAL || depth > 40) return out;
    const entries = this.entries.get(prefix);
    if (!entries) return out;
    const names = new Set(entries.map(entry => entry.name));
    const deleted = (this.deleted?.get(prefix) ?? []).filter(entry => !names.has(entry.name));
    for (const entry of [...entries, ...deleted]) {
      if (out.length >= TOTAL) break;
      const path = prefix ? `${prefix}/${entry.name}` : entry.name, open = this.folders.has(path);
      const mark = entry.missing ? "D" : this.marks[gitPath(`${this.root}/${path}`, /^[a-z]:[\\/]/i.test(this.root))];
      const type = iconByType.get(entry.name.split(".").pop().toLowerCase());
      const icon = entry.dir ? "folder" : type ?? "file";
      const iconColor = entry.dir ? t.muted : { code: t.ansi4, data: t.ansi3, image: t.ansi5 }[type] ?? t.muted;
      const statusColor = { A: t.ansi2, D: t.ansi1, U: t.ansi5, M: t.ansi3 }[mark] ?? t.foreground;
      out.push(h_flex().id(`file-${path}`).h(28).flex_none().pl(8 + depth * 18).pr(8).gap(7).items_center().rounded(7)
        .when(!entry.missing, el => this.dropZone(
          el.cursor_pointer().when(this.dropTarget !== path, row => row.hover(s => s.bg(t.hover)))
            .on_click((_e, cx) => entry.dir ? this.toggle(path, cx) : this.show(path))
            .on_mouse_down("right", (_e, cx) => this.menu(path, Boolean(entry.dir), cx)),
          path, entry.dir ? path : prefix, t))
        .child(entry.dir ? svg(`mods/smart-mate-files/chevron-${open ? "down" : "right"}.svg`).size(12).flex_none().text_color(t.dim) : div().w(12).flex_none())
        .child(svg(`mods/smart-mate-files/${icon}.svg`).size(14).flex_none().text_color(iconColor))
        .child(div().flex_1().min_w(0).truncate().text_color(statusColor).child(entry.name))
        .when(Boolean(mark), el => el.child(div().text_size(11).text_color(statusColor).font_semibold().child(mark))));
      if (entry.dir && open) this.rows(path, depth + 1, out, t);
    }
    return out;
  }

  render(cx) {
    if (key() !== this.context?.key) this.refresh(cx);
    else this.refreshIfDue(cx);
    const t = theme();
    return v_flex().id("files").size_full().min_h(0).rounded(10).overflow_hidden().bg(t.background).border_1().border_color(t.border).text_color(t.foreground).text_size(13)
      .child(h_flex().h(42).flex_none().px(14).gap(8).items_center().border_b(1).border_color(t.border)
        .when(Boolean(this.root), el => this.dropZone(el.id("files-header")
          .on_mouse_down("right", (_event, cx) => this.menu("", true, cx)), "", "", t))
        .when(location().browse, el => el.child(div().id("files-back-to-terminal").cursor_pointer()
          .tooltip("Back to terminal folder").on_click(() => setShared("smartmate.filesFolder", null)).child("←")))
        .child(div().font_semibold().child("Files"))
        .child(div().flex_1().min_w(0).truncate().text_right().text_size(12).text_color(t.dim).child(this.root?.split(/[\\/]/).pop() ?? "")))
      .child(v_flex().id("files-tree").flex_1().min_h(0).overflow_y_scrollbar().p(6).children(this.rows("", 0, [], t))
        .when(this.limited, el => el.child(div().p(8).text_size(11).text_color(t.dim).child("File list limited to 500 entries per folder and 5,000 total")))
        .child(v_flex().id("files-background").flex_1().min_h(24)
          .when(Boolean(this.root), el => this.dropZone(el, blankDropRow, "", t))
          .when(Boolean(this.error) || (!this.entries.get("")?.length && !this.deleted?.get("")?.length), el => el
            .child(div().p(8).text_size(12).text_color(t.dim).child(this.error || (this.loading ? "Loading files…" : this.root ? "No files" : "No folder"))))))
      .when(Boolean(this.dropStatus), el => el.child(div().flex_none().px(8).py(6).text_size(11)
        .text_color(this.dropStatus.error ? t.blocked : t.dim).whitespace_normal().child(this.dropStatus.text)));
  }
}
