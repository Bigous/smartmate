import { View, div, image } from "gpui-kit";
import { Editor, EditorState, Input, InputState, TextView, h_flex, v_flex, v_virtual_list } from "gpui-base";
import { appHome, checking, closeOverlay, exec, panes, props, run, settings, shared, theme } from "herdr";
import { delimitedRows, fileFormat, indentJson, jsonRows } from "./formats.js";
import { client, readPreview } from "./io.js";
import { previewRequests } from "./preview-dock.js";

let pinnedSnapshot;
const language = { ts: "js", tsx: "js", jsx: "js", mjs: "js", mts: "js", md: "markdown", yml: "yaml", log: "txt" };

function button(id, label, action, disabled = false) {
  const t = theme();
  return div().id(id).px(8).py(4).rounded(4).text_size(12).bg(t.raised)
    .text_color(disabled ? t.dim : t.foreground).disabled(disabled)
    .hover(style => style.bg(t.hover)).on_mouse_down("left", (_event, cx) => cx.stop_propagation())
    .on_click((_event, cx) => action(cx)).child(label);
}

function editor(text, ext, line) {
  const t = theme();
  const state = EditorState.new({ value: text, language: language[ext] ?? ext, readonly: true, soft_wrap: Boolean(line),
    syntax: { keyword: t.ansi5, string: t.ansi2, comment: t.dim, function: t.ansi4,
      type: t.ansi3, number: t.ansi1, constant: t.ansi6 } });
  if (line && line > 0) {
    const lines = text.split("\n");
    const index = Math.min(line, lines.length) - 1;
    const start = lines.slice(0, index).reduce((offset, value) => offset + value.length + 1, 0);
    state.set_selected_range({ start, end: start + lines[index].length });
  }
  return state;
}

export default class FilePreview extends View {
  init(_request, cx) {
    this.initial = props() ?? {};
    this.request = this.initial;
    this.format = fileFormat(this.initial.path ?? "");
    if (checking()) return;
    if (pinnedSnapshot) this.pinned = this.prepare(pinnedSnapshot);
    this.load(this.latestRequest(), cx);
  }

  latestRequest() {
    return (this.initial.dockTab && shared(previewRequests)?.[this.initial.dockTab]) || this.initial;
  }

  load(request, cx) {
    const format = fileFormat(request.path ?? "");
    this.release(this.current);
    Object.assign(this, { request, format, current: null, ready: false, error: null, status: null, busy: false, windows: false });
    if (!request.path) { this.error = "Choose a file from Files or the terminal."; this.ready = true; return; }
    cx.spawn(async cx => {
      try {
        if (format.kind === "office") {
          const platform = await client("platform");
          if (this.request !== request) return;
          this.windows = platform.windows;
        } else {
          const data = request.snapshot ?? await readPreview(request, format);
          if (this.request !== request) return;
          this.current = this.prepare({ request, format, data });
        }
      } catch (error) {
        if (this.request !== request) return;
        this.error = error.message;
      }
      this.ready = true;
      cx.notify();
    });
  }

  prepare(snapshot) {
    const { request, format, data } = snapshot;
    const pane = { snapshot, collapsed: new Set(), zoom: null };
    if (data.text !== undefined) {
      let text = data.text;
      if (format.kind === "json") {
        try { pane.json = JSON.parse(text); if (!request.line) text = indentJson(text); }
        catch { pane.notice = "Invalid JSON · showing source"; }
      } else if (format.kind === "table") {
        const { rows, clipped } = delimitedRows(text, format.ext === "tsv" ? "\t" : ",");
        pane.table = rows;
        pane.columns = rows.reduce((n, row) => Math.max(n, row.length), 0);
        if (clipped) pane.notice = "Table limited to 5,000 rows and 60 columns.";
      } else if (format.kind === "log") {
        pane.log = text.split("\n");
      } else if (format.kind === "markdown") {
        // Render fenced code with the same native syntax palette as source files.
        // Turn off embedded images so opening a report does not fetch outside content.
        pane.markdown = text.split(/^ {0,3}```([^\n]*)\n([\s\S]*?)^ {0,3}```[ \t]*(?:\n|$)/gm)
          .reduce((blocks, part, index, all) => {
            if (index % 3 === 0 && part) blocks.push({ prose: part.replaceAll("![", "&#33;[") });
            if (index % 3 === 1) blocks.push({ code: editor(all[index + 1], part.trim().split(/\s+/)[0] || "txt"),
              height: Math.min(240, Math.max(38, all[index + 1].split("\n").length * 19 + 8)) });
            return blocks;
          }, []);
      }
      pane.editor = editor(text, format.ext, request.line);
      pane.source = Boolean(request.line);
      if (format.kind === "table" || format.kind === "json") {
        pane.search = InputState.new({ placeholder: format.kind === "json" ? "Search keys…" : "Search rows…" });
        pane.search.on("change", (_event, cx) => cx.notify());
      }
    }
    return pane;
  }

  release(pane) {
    pane?.editor?.release();
    pane?.search?.release();
    for (const block of pane?.markdown ?? []) block.code?.release();
  }

  async openOffice(cx) {
    if (this.busy || !this.windows) return;
    const { request, format } = this;
    this.busy = true; this.error = null; cx.notify();
    try {
      if (request.machine) {
        const copy = await readPreview(request, format);
        if (this.request !== request) return;
        await client("open-cache", copy.path.split("/").at(-1));
        if (this.request !== request) return;
        this.status = "Requested opening a local copy.";
      } else {
        await client("open-local", request.root, request.path);
        if (this.request !== request) return;
        this.status = "Sent to the associated Windows app.";
      }
    } catch (error) {
      if (this.request !== request) return;
      this.error = error.message;
    }
    this.busy = false; cx.notify();
  }

  async openCode(cx) {
    const action = this.request.code;
    try {
      const output = await exec("node", [
        appHome() + "/mods/smart-mate-preview/launch-code.mjs", action.command, ...action.args,
      ], { timeout: 15000 });
      if (output.code !== 0) throw Error("VS Code launch failed. Check the SmartMate launcher configuration.");
    } catch (error) { this.error = error.message; cx.notify(); }
  }

  dismiss() {
    const overlay = props()?.overlay;
    if (overlay) return closeOverlay(overlay);
    if (!this.request.dockTab) return;
    const matches = panes().filter(pane => pane.tab === this.request.dockTab && pane.mod === "smart-mate-preview");
    if (matches.length === 1) run("pane.close", { pane: matches[0].pane });
  }

  table(pane, id, t) {
    const [head = [], ...body] = pane.table;
    const query = pane.search.value().toLowerCase().trim();
    const rows = query ? body.filter(row => row.some(value => value.toLowerCase().includes(query))) : body;
    const row = (cells, header) => h_flex().h(29).flex_none()
      .children(Array.from({ length: pane.columns }, (_, i) => {
        const value = cells[i] ?? "";
        return div().w(168).flex_none().px(7).truncate().tooltip(value).text_size(12)
          .border_r(1).border_color(t.border).child(header ? value || "Column " + (i + 1) : value.replaceAll("\n", " ↵ "));
      }));
    return v_flex().flex_1().min_h(0).gap(4)
      .child(Input.new(pane.search).h(30))
      .child(div().text_size(11).text_color(t.muted).child(rows.length + " rows"))
      .child(div().id(id + "-table-x").flex_1().min_h(0).overflow_x_scrollbar()
        .child(v_flex().h_full().w(Math.max(168, pane.columns * 168)).flex_none()
          .child(row(head, true).font_semibold().bg(t.raised))
          .child(v_virtual_list(id + "-table", rows.length, 29, index => String(index),
            range => rows.slice(range.start, range.end).map((cells, offset) =>
              row(cells, false).bg((range.start + offset) % 2 ? t.surface : t.background))).flex_1().min_h(0))));
  }

  tree(pane, id, t) {
    const rows = jsonRows(pane.json, pane.collapsed, pane.search.value());
    return v_flex().flex_1().min_h(0).gap(4).child(Input.new(pane.search).h(30))
      .child(v_flex().id(id + "-tree").w_full().flex_1().min_h(0).overflow_y_scrollbar()
        .children(rows.map(row => div().id(id + "-node-" + row.id)
          .w_full().h(25).flex_none().pl(8 + row.depth * 13).truncate().tooltip(row.label).font_family(settings().font_family)
          .text_size(12).text_color(row.container ? t.ansi4 : typeof row.value === "string" ? t.ansi2 : t.ansi1)
          .when(row.container, element => element.cursor_pointer().on_click((_e, cx) => {
            if (!pane.collapsed.delete(row.id)) pane.collapsed.add(row.id);
            cx.notify();
          })).child((row.container ? (pane.collapsed.has(row.id) ? "▸ " : "▾ ") : "") + row.label))));
  }

  body(pane, id, t) {
    const { data } = pane.snapshot;
    if (data.path) {
      const fit = Math.min((pane.width ?? 400) / data.width, (pane.height ?? 300) / data.height, 1);
      const scale = pane.zoom ?? fit;
      return v_flex().flex_1().min_h(0)
        .child(h_flex().gap(4).child(button(id + "-fit", "Fit", cx => { pane.zoom = null; cx.notify(); }))
          .child(button(id + "-actual", "100%", cx => { pane.zoom = 1; cx.notify(); }))
          .child(button(id + "-minus", "−", cx => { pane.zoom = Math.max(0.02, scale / 1.25); cx.notify(); }))
          .child(button(id + "-plus", "+", cx => { pane.zoom = Math.min(8, scale * 1.25); cx.notify(); })))
        .child(div().id(id + "-image-scroll").flex_1().min_h(0).overflow_scroll()
          .on_size_change(({ width, height }, cx) => {
            if (pane.width !== width || pane.height !== height) { pane.width = width; pane.height = height; cx.notify(); }
          }).child(image(data.path).w(Math.max(1, data.width * scale)).h(Math.max(1, data.height * scale)).flex_none()));
    }
    if (!pane.source && pane.table) return this.table(pane, id, t);
    if (!pane.source && pane.json !== undefined) return this.tree(pane, id, t);
    if (!pane.source && pane.log) return div().w_full().flex_1().min_h(0).child(v_virtual_list(id + "-log", pane.log.length, 22, index => String(index),
      range => pane.log.slice(range.start, range.end).map((value, offset) => {
        const line = range.start + offset + 1;
        const color = /\b(?:ERROR|FATAL|PANIC)\b/i.test(value) ? t.ansi1
          : /\bWARN(?:ING)?\b/i.test(value) ? t.ansi3 : /\bDEBUG\b/i.test(value) ? t.dim : t.foreground;
        return h_flex().h(22).gap(8).px(4).items_center().text_size(12).font_family(settings().font_family)
          .bg(line === pane.snapshot.request.line ? t.selection : t.background)
          .child(div().w(45).text_right().text_color(t.muted).child(String(line)))
          .child(div().flex_1().min_w(0).truncate().tooltip(value).text_color(color).child(value));
      })).size_full());
    if (!pane.source && pane.markdown) return v_flex().id(id + "-markdown").flex_1().min_h(0).overflow_y_scrollbar().gap(7)
      .children(pane.markdown.map((block, index) => block.code
        ? Editor.new(block.code).h(block.height).flex_none().font_family(settings().font_family)
        : TextView.markdown(id + "-prose-" + index, block.prose).raw_html(false).selectable(true).on_link_click(() => {})));
    return Editor.new(pane.editor).flex_1().min_h(0).font_family(settings().font_family).text_size(settings().font_size);
  }

  card(pane, id, t) {
    const { request } = pane.snapshot;
    const formatted = pane.table || pane.json !== undefined || pane.markdown || pane.log;
    return v_flex().flex_1().min_w(0).min_h(0).gap(5).p(7).rounded(4).border_1().border_color(t.border)
      .child(div().truncate().tooltip(request.path).text_size(12).font_semibold()
        .child((id === "pinned" ? "Pinned · " : "") + request.path.split(/[\\/]/).at(-1)))
      .child(h_flex().gap(4).flex_wrap()
        .when(Boolean(formatted), el => el.child(button(id + "-source", pane.source ? "Formatted" : "Source", cx => { pane.source = !pane.source; cx.notify(); })))
        .when(id === "current", el => el.child(button("preview-pin", this.pinned ? "Replace pinned" : "Pin", cx => {
          this.release(this.pinned); pinnedSnapshot = pane.snapshot; this.pinned = this.prepare(pinnedSnapshot); cx.notify();
        })))
        .when(id === "pinned", el => el.child(button("preview-unpin", "Unpin", cx => {
          this.release(this.pinned); this.pinned = null; pinnedSnapshot = null; cx.notify();
        }))))
      .when(Boolean(pane.notice), el => el.child(div().text_size(11).text_color(t.muted).child(pane.notice)))
      .child(this.body(pane, id, t));
  }

  render(cx) {
    const latest = this.latestRequest();
    if (!checking() && latest.id !== this.request.id) this.load(latest, cx);
    const t = theme();
    return v_flex().id("smartmate-file-preview").size_full().p(10).gap(7).bg(t.surface).text_color(t.foreground)
      .child(h_flex().gap(6).items_center()
        .child(div().flex_1().min_w(0).truncate().tooltip(this.request.path ?? "").child(this.request.path ?? "File preview"))
        .when(Boolean(this.request.code), el => el.child(button("preview-code", "Open in VS Code", cx => cx.spawn(cx => this.openCode(cx)))))
        .when(Boolean(props()?.overlay || this.request.dockTab), el => el.child(button("preview-close", "Close", () => this.dismiss()))))
      .when(!this.ready, el => el.child(div().text_size(12).child("Loading preview…")))
      .when(Boolean(this.error || this.status), el => el.child(div().text_size(12).whitespace_normal()
        .text_color(this.error ? t.blocked : t.muted).child(this.error || this.status)))
      .when(this.ready && this.format.kind === "office", el => el.child(v_flex().gap(7)
        .child(div().text_size(12).child(this.request.machine ? "Windows opens a local copy of this remote document." : "Open this document in the associated Windows app."))
        .child(button("preview-office", this.busy ? "Opening…" : "Open in Windows", cx => cx.spawn(cx => this.openOffice(cx)), this.busy || !this.windows))))
      .when(Boolean(this.current || this.pinned), el => el.child(h_flex().flex_1().min_h(0).gap(8).items_stretch()
        .when(Boolean(this.pinned), row => row.child(this.card(this.pinned, "pinned", t)))
        .when(Boolean(this.current), row => row.child(this.card(this.current, "current", t)))));
  }

  close() { this.release(this.current); this.release(this.pinned); }
}
