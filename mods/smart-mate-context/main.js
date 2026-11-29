import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { focused, spaces, panes, machines, props, theme, exec, checking } from "herdr";
import { resolveTarget, sameTarget } from "./target.js";

function currentTarget() {
  return resolveTarget({ focus: focused(), spaces: spaces(), panes: panes(), machines: machines() }, props());
}

export default class SmartMateContext extends View {
  busy = false;
  message = "";

  async open(displayed, cx) {
    if (checking() || this.busy) return;
    this.busy = true;
    this.message = "Starting VS Code…";
    cx.notify();
    try {
      const latest = currentTarget();
      if (!sameTarget(displayed, latest)) throw new Error("Worker context changed; review the folder and try again.");
      // Omit 'on': the editor runs on the client, its folder stays remote.
      const result = await exec(latest.command, latest.args, { timeout: 15000 });
      this.message = result.code === 0
        ? "VS Code launch requested; verify the host and folder in the editor."
        : `VS Code launcher exited with code ${result.code}.`;
    } catch (error) {
      this.message = String(error.message ?? error);
    } finally {
      this.busy = false;
      cx.notify();
    }
  }

  render() {
    const t = theme();
    let target;
    let unavailable;
    try { target = currentTarget(); } catch (error) { unavailable = error.message; }
    return div().size_full().p(12).bg(t.chrome).text_color(t.foreground)
      .child(h_flex().gap(12).items_center()
        .child(div().text_size(15).child("Smart Mate"))
        .child(div().text_size(12).text_color(t.muted).child(target
          ? `${target.machine} · ${target.terminal}` : "Remote worker context"))
        .child(div().flex_1())
        .when(Boolean(target) && !this.busy, el => el.child(
          div().id("smart-mate-open-code").px(12).py(6).rounded(5)
            .bg(t.solid).text_color(t.solid_foreground)
            .on_click((_event, cx) => { cx.spawn(async taskCx => this.open(target, taskCx)); })
            .child("Open folder in VS Code"))))
      .child(div().mt(6).text_size(12).text_color(t.muted)
        .child(target ? `${target.alias}: ${target.folder}` : unavailable))
      .child(div().mt(4).text_size(11).text_color(t.muted).child(this.message
        || "Core / hc · editor opens on this client through Remote SSH"));
  }
}
