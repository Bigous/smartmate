import { View, div } from "gpui-kit";
import { h_flex, v_flex, Input, InputState } from "gpui-base";
import { props, theme, closeOverlay, openOverlay, spaces, panes, appHome, exec, shared, setShared, window, pickFolder } from "herdr";
import { fileLaunch } from "./launch-target.js";
import { downloadRemote, entryName, filesystem } from "./operations.js";

function choices(target) {
  const create = [["New File", "touch"], ["New Folder", "mkdir"]];
  if (!target.path) return create;
  return [
    ["Open", "open"], ...create, ["Delete…", "delete"],
    ["Copy Relative Path", "relative"], ["Copy Full Path", "full"], ["Open in VSCode", "vscode"],
    ...(target.machine ? [["Download…", "download"]] : []),
  ];
}

function publish(target, action = {}) {
  setShared("smartmate.filesAction", { context: target.context, ...action });
}

const names = { mkdir: "New Folder", touch: "New File" };

export default class FileMenu extends View {
  init(_props, cx) {
    const target = props();
    this.at = 0;
    this.handle = cx.focus_handle();
    this.handle.focus();
    if (target && names[target.mode]) {
      this.name = InputState.new({ placeholder: target.mode === "mkdir" ? "Folder name" : "File name" });
      this.name.on("submit", (_event, cx) => this.submit(cx));
      this.name.focus();
    }
    if (target?.mode === "delete") {
      this.perform(cx, async () => {
        this.kind = await filesystem("inspect", { machine: target.machine, path: target.full }, undefined, { exec, appHome });
      });
    }
  }

  perform(cx, action) {
    if (this.busy) return;
    this.busy = true;
    this.message = null;
    cx.spawn(async cx => {
      try { await action(); }
      catch (error) { this.message = error.message; }
      finally { this.busy = false; cx.notify(); }
    });
    cx.notify();
  }

  choose(key, cx) {
    const target = props();
    if (key === "delete" || key === "download" || names[key]) {
      const { overlay, ...data } = target;
      const windows = /^[A-Za-z]:[\\/]|^\\\\/.test(target.full);
      const separator = windows ? "\\" : "/";
      const parent = target.full.slice(0, target.full.lastIndexOf(separator) + 1);
      openOverlay({ mod: "smart-mate-file-menu", kind: "dialog", modal: true, width: 440, height: 260,
        props: { ...data, mode: key, windows, destination: target.directory ? target.full : parent } });
    } else if (key === "open") {
      if (target.directory) {
        setShared("smartmate.filesFolder", { path: target.full, pane: target.pane, space: target.space, machine: target.machine });
      } else {
        publish(target, { open: target.path });
      }
    } else if (key === "vscode") {
      this.perform(cx, async () => {
        const action = fileLaunch(target, spaces(), panes(), shared("smartmate.filesFolder"));
        const result = await exec("node", [appHome() + "/mods/smart-mate-file-menu/launch-code.mjs", action.command, ...action.args], { timeout: 15000 });
        if (result.code !== 0) throw new Error("VS Code launch failed");
        closeOverlay(target.overlay);
      });
      return;
    } else {
      const value = target[key];
      if (typeof value === "string" && value) cx.write_to_clipboard(value);
    }
    closeOverlay(target.overlay);
  }

  submit(cx) {
    const target = props();
    if (target.mode === "delete" && !this.kind) return;
    this.perform(cx, async () => {
      const creating = Boolean(names[target.mode]);
      const value = creating ? entryName(this.name.value(), target.windows || (!target.machine && window()?.platform === "windows")) : this.kind;
      await filesystem(target.mode, { machine: target.machine, path: creating ? target.destination : target.full }, value, { exec, appHome });
      publish(target, creating ? {} : { removed: target.path });
      closeOverlay(target.overlay);
    });
  }

  download(target, cx) {
    this.perform(cx, async () => {
      const destination = await pickFolder({ prompt: "Download here" });
      if (!destination) return;
      await downloadRemote(target, destination, { exec, appHome });
      closeOverlay(target.overlay);
    });
  }

  dialog(target, t) {
    const creating = Boolean(names[target.mode]), downloading = target.mode === "download";
    const button = (label, action) => div().id(label).px(12).h(32).rounded(6).flex().items_center()
      .bg(t.raised).hover(el => el.bg(t.hover)).cursor_pointer().on_click(action).child(label);
    return v_flex().id("files-operation").track_focus(this.handle).size_full().p(16).gap(10)
      .bg(t.popover).text_color(t.foreground)
      .on_key_down((event, cx) => {
        if (event.key === "escape" && !this.busy) {
          cx.stop_propagation();
          closeOverlay(target.overlay);
        }
      })
      .child(div().font_semibold().child(names[target.mode] ?? (downloading ? "Download" : "Delete permanently?")))
      .child(div().truncate().tooltip(creating ? target.destination : target.full).child(creating ? target.destination : target.full))
      .when(creating, el => el.child(Input.new(this.name).w_full()))
      .when(this.kind === "nonempty", el => el.child(div().whitespace_normal().text_color(t.blocked)
        .child("This folder is not empty. All files and subfolders inside it will be deleted.")))
      .when(this.busy, el => el.child(div().child("Working…")))
      .when(Boolean(this.message), el => el.child(div().whitespace_normal().text_color(t.blocked).child(this.message)))
      .when(!this.busy, el => el.child(h_flex().gap(8)
        .child(button("Cancel", () => closeOverlay(target.overlay)))
        .when(downloading, row => row.child(button("Choose Folder…", (_event, cx) => this.download(target, cx))))
        .when(creating || Boolean(this.kind), row => row.child(button(creating ? "Create" : "Delete", (_event, cx) => this.submit(cx))))));
  }

  render() {
    const t = theme(), target = props() ?? {};
    if (target.mode) return this.dialog(target, t);
    const items = choices(target);
    return v_flex().id("smartmate-file-menu").track_focus(this.handle)
      .w_full().p(5).bg(t.popover).text_size(12.8).text_color(t.foreground)
      .on_key_down((event, cx) => {
        if (event.key === "down" || event.key === "up") {
          this.at = (this.at + (event.key === "down" ? 1 : items.length - 1)) % items.length;
        } else if (event.key === "enter") this.choose(items[this.at][1], cx);
        else if (event.key === "escape") closeOverlay(target.overlay);
        else return;
        cx.stop_propagation();
        cx.notify();
      })
      .children(items.flatMap(([label, key], index) => {
        const item = div().id(key).h(31).px(8).rounded(7).flex().items_center().cursor_pointer()
          .when(index === this.at, el => el.bg(t.selected))
          .hover(el => el.bg(t.hover)).on_click((_event, cx) => this.choose(key, cx)).child(label);
        return key === "relative" ? [div().h(1).my(4).bg(t.border), item] : [item];
      }))
      .when(Boolean(this.message), el => el.child(div().p(8).text_size(11).text_color(t.blocked).whitespace_normal().child(this.message)));
  }
}
