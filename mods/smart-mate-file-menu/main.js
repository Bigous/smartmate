import { View, div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { props, theme, closeOverlay, spaces, panes, appHome, exec, shared } from "herdr";
import { fileLaunch } from "./launch-target.js";

const choices = [["Copy Relative Path", "relative"], ["Copy Full Path", "full"], ["Open in VSCode", "vscode"]];

export default class FileMenu extends View {
  init(_props, cx) {
    this.at = 0;
    this.handle = cx.focus_handle();
    this.handle.focus();
  }

  choose(index, cx) {
    if(index===2){
      if(this.busy)return;this.busy=true;
      cx.spawn(async cx=>{try{
        const action=fileLaunch(props(),spaces(),panes(),shared("smartmate.filesFolder"));
        const result=await exec("node",[`${appHome()}/mods/smart-mate-file-menu/launch-code.mjs`,action.command,...action.args],{timeout:15000});
        if(result.code!==0)throw new Error("VS Code launch failed");closeOverlay(props().overlay);
      }catch(error){this.message=error.message;}finally{this.busy=false;cx.notify();}});return;
    }
    const key = choices[index]?.[1], value = key && props()?.[key];
    if (typeof value !== "string" || !value) return;
    cx.write_to_clipboard(value);
    closeOverlay(props().overlay);
  }

  render() {
    const t = theme();
    return v_flex().id("smartmate-file-menu").track_focus(this.handle)
      .w_full().p(5).bg(t.popover).text_size(12.8).text_color(t.foreground)
      .on_key_down((event, cx) => {
        if (event.key === "down" || event.key === "up") this.at = (this.at + 1) % choices.length;
        else if (event.key === "enter") this.choose(this.at, cx);
        else if (event.key === "escape") closeOverlay(props().overlay);
        else return;
        cx.stop_propagation();
        cx.notify();
      })
      .children(choices.map(([label, key], index) => div().id(`copy-${key}`)
        .h(31).px(8).rounded(7).flex().items_center().cursor_pointer()
        .when(index === this.at, el => el.bg(t.selected))
        .hover(el => el.bg(t.hover)).tooltip(props()?.[key] ?? "")
        .on_click((_event, cx) => this.choose(index, cx)).child(label)))
      .when(Boolean(this.message),el=>el.child(div().p(8).text_size(11).text_color(t.blocked).whitespace_normal().child(this.message)));
  }
}
