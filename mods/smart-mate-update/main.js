import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { appHome, closeOverlay, exec, props, readTextFile, setShared, shared, theme } from "herdr";

const versionLabel = version => version.tag ?? (version.local ? "Local build · " : "") + version.commit.slice(0, 8);

export default class SmartMateUpdate extends View {
  init(_props, cx) {
    this.candidate = props()?.candidate;
    if (this.candidate) cx.timer.every(650, pollCx => pollCx.spawn(taskCx => this.poll(taskCx)));
  }

  replaceOffer(replacement) {
    this.finished = replacement.id;
    this.candidate = replacement.candidate;
    this.message = replacement.message;
    this.refreshed = true;
  }

  async poll(cx) {
    const replacement = shared("smartmate.updateReplacement");
    if (replacement && replacement.id !== this.finished && replacement.previous === this.candidate?.latest.commit) {
      this.replaceOffer(replacement);
      cx.notify();
      return;
    }
    const pending = shared("smartmate.updateRequest");
    if (!pending || pending.id === this.finished) return;
    if (this.polling) return;
    this.polling = true;
    try {
      const bytes = await readTextFile(appHome() + "/.smartmate-update.json");
      const receipt = bytes ? JSON.parse(bytes) : null;
      if (shared("smartmate.updateRequest")?.id !== pending.id) return;
      if (receipt?.request === pending.id && ["done","failed","superseded"].includes(receipt.stage)) {
        this.finished = pending.id;
        this.message = receipt.message;
        this.done = receipt.stage === "done";
        this.refreshed = receipt.stage === "superseded";
        if (this.refreshed) {
          const replacement = {id:pending.id,previous:pending.head,candidate:receipt.candidate ?? null,message:receipt.message};
          this.replaceOffer(replacement);
          setShared("smartmate.updateReplacement", replacement);
        }
        if (this.done) setShared("smartmate.updateApplied", pending.head);
        setShared("smartmate.updateRequest", null);
      } else if (Date.now() - pending.at > 180000) {
        this.finished = pending.id;
        this.message = "The update result is unavailable. Check again before retrying.";
        setShared("smartmate.updateRequest", null);
      }
    } catch {
      // A missing receipt is normal while the detached installer starts.
    } finally {
      this.polling = false;
      cx.notify();
    }
  }

  async apply(candidate, cx) {
    if (!candidate || candidate !== this.candidate || shared("smartmate.updateRequest") || this.done) return;
    const id = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    setShared("smartmate.updateRequest", {id, head:candidate.latest.commit, at:Date.now()});
    this.message = null;
    this.refreshed = false;
    cx.notify();
    try {
      const result = await exec("node", [appHome()+"/mods/smart-mate-update/update.mjs",
        "apply",candidate.installed.commit,candidate.latest.commit,id], {timeout:15000});
      if (result.code !== 0) throw new Error(result.stderr?.trim() || "Could not start the updater.");
    } catch (error) {
      const pending = shared("smartmate.updateRequest");
      if (pending?.id === id) setShared("smartmate.updateRequest", null);
      this.message = error.message;
      cx.notify();
    }
  }

  render() {
    const t = theme(), data = props(), candidate = this.candidate;
    const panel = v_flex().size_full().min_h(0).p(16).gap(12).text_color(t.foreground);
    if (!data?.candidate) return panel.child("SmartMate updates");
    const busy = Boolean(shared("smartmate.updateRequest"));
    const button = (id, label, action, available, accent = false) => div().id(id).px(12).h(32).flex().items_center()
      .rounded(6).bg(accent && available ? t.solid : t.raised).text_color(accent && available ? t.solid_foreground : available ? t.foreground : t.dim)
      .accessibility_label(label).when(available, node => node.cursor_pointer().on_click(action)).child(label);
    return panel
      .child(div().font_semibold().text_size(16).child("SmartMate update"))
      .child(div().whitespace_normal().child("Installed · " + versionLabel((candidate ?? data.candidate).installed)))
      .when(Boolean(candidate), node => node
        .child(div().whitespace_normal().child("Latest published · " + versionLabel(candidate.latest)))
        .child(div().text_size(11).font_semibold().text_color(t.muted).child(candidate.total + " incoming commit(s)"))
        .child(v_flex().id("smartmate-update-commits").flex_1().min_h(0).gap(4).overflow_y_scrollbar().rounded(6).bg(t.chrome).p(8)
        .children(candidate.commits.map(entry => h_flex().gap(8).flex_none()
          .child(div().flex_none().text_color(t.accent).child(entry.commit))
          .child(div().min_w(0).whitespace_normal().child(entry.subject))))
        .when(candidate.commits.length < candidate.total, node => node.child(div().text_color(t.accent).cursor_pointer()
          .on_click((_e,cx)=>cx.open_url("https://github.com/Bigous/smartmate/compare/"+candidate.installed.commit+"..."+candidate.latest.commit))
          .child("Open full comparison on GitHub")))))
      .when(busy || Boolean(this.message), node => node.child(div().text_size(11).whitespace_normal()
        .text_color(this.message && !this.done && !this.refreshed ? t.blocked : t.muted).child(busy ? "Checking and applying update…" : this.message)))
      .child(h_flex().gap(8).flex_none().justify_end()
        .child(button("smartmate-update-close","Close",() => closeOverlay(data.overlay),true))
        .child(button("smartmate-update-apply","Apply latest version",(_e,cx) => cx.spawn(taskCx => this.apply(candidate,taskCx)),Boolean(candidate)&&!busy&&!this.done,true)));
  }
}
