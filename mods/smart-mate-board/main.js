import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, theme, run, shared, nextCommand, checking, spaces, focused } from "herdr";
import { usableSnapshot, taskAddress } from "./model.js";
import { crewSprite, statusLabel, statusColor } from "./sprites.js";

export default class SmartMateBoard extends View {
  source() {
    const config=props()??{};
    const machine=spaces().find(item=>item.id===focused()?.space)?.machine;
    return [config.firstmate,...(config.firstmateHomes??[])].find(item=>item?.machine===machine)??config.firstmate;
  }
  init(_props,cx) {
    if(checking())return;
    run("smart-mate-context.refresh");
    cx.spawn(async taskCx=>{for(;;){const command=await nextCommand();if(command==="refresh")run("smart-mate-context.refresh");taskCx.notify();}});
  }
  render() {
    const t=theme(),config=this.source(),snapshot=shared("smartmate.snapshot");
    const fresh=config&&usableSnapshot(snapshot,config.machine,config.home);
    const tasks=snapshot&&config&&snapshot.machine===config.machine&&snapshot.home===config.home?snapshot.tasks:[];
    const reduced=Boolean(shared("smartmate.reducedMotion")??props()?.reducedMotion);
    const reading=config&&shared("smartmate.snapshotReading")===config.machine+":"+config.home;
    return v_flex().size_full().min_h(0).bg(t.surface).text_color(t.foreground)
      .child(h_flex().h(40).flex_none().px(12).gap(8).items_center().border_b(1).border_color(t.border)
        .child(div().text_size(13).font_semibold().child("Tasks"))
        .child(div().flex_1())
        .child(div().id("smartmate-task-refresh").size(26).rounded(4).p(6).text_color(t.muted).hover(el=>el.bg(t.hover))
          .tooltip("Refresh remote tasks").on_click(()=>run("smart-mate-context.refresh"))
          .child(svg("mods/smart-mate-chrome/changes.svg").size(14)))
        .child(div().id("smartmate-task-close").size(26).rounded(4).text_size(18).text_color(t.muted)
          .tooltip("Close Tasks").on_click(()=>run("smart-mate-chrome.tasks")).child("×")))
      .child(h_flex().px(12).h(32).flex_none().gap(6).items_center()
        .child(div().size(5).rounded(3).bg(fresh?t.idle:t.blocked))
        .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.muted)
          .tooltip(config?.home??"No home configured").child(config?.label??config?.machine??"No task source")))
      .when(!fresh,el=>el.child(div().mx(12).mb(8).p(8).rounded(4).bg(t.chrome).text_size(11).text_color(t.blocked)
        .child(reading?"Refreshing…":snapshot?.error??"Task snapshot is stale. Refresh to continue.")))
      .child(v_flex().id("smartmate-task-list").px(10).py(4).gap(6).flex_1().min_h(0).overflow_y_scrollbar()
        .children((tasks??[]).map((task,index)=>{
          const address=config?taskAddress(task,snapshot,config):null;
          return v_flex().id("task-"+task.id).p(10).gap(6).flex_none().rounded(7).border_1().border_color(t.border).bg(t.chrome)
            .child(h_flex().gap(9).items_center()
              .child(crewSprite((config?.home??"")+":"+task.id,fresh?task.status:null,reduced,40))
              .child(v_flex().flex_1().min_w(0).gap(5)
                .child(div().text_size(12).font_semibold().truncate().tooltip(task.id).child(task.id))
                .child(h_flex().gap(5).items_center()
                  .child(div().size(5).rounded(3).bg(fresh?statusColor(t,task.status):t.blocked))
                  .child(div().text_size(10).text_color(t.muted).child(fresh?statusLabel(task.status):"Stale")))))
            .when(Boolean(task.branch),el=>el.child(div().text_size(10).text_color(t.muted).truncate().tooltip(task.branch).child(task.branch)))
            .when(Boolean(address),el=>el.child(div().id("focus-"+task.id).h(28).px(8).self_start().flex_none().rounded(4).bg(t.selected).text_size(11).text_color(t.accent)
              .on_click(()=>{
                const latest=shared("smartmate.snapshot"),current=latest?.tasks?.find(item=>item.id===task.id);
                const next=taskAddress(current,latest,config);
                if(next)run("pane.focus",{terminal:next});
              }).child("Focus worker")))
            .when(Boolean(task.reason),el=>el.child(div().text_size(10).text_color(t.muted).child(task.backend!=="hc"?"Legacy runtime · view only":task.reason)));
        }))
        .when(!tasks?.length,el=>el.child(div().p(16).text_size(12).text_color(t.muted).child(reading?"Reading tasks…":"No tasks in this source."))))
      .child(div().h(24).px(12).flex_none().border_t(1).border_color(t.border).text_size(10).text_color(t.muted)
        .child(String(tasks?.length??0)+((tasks?.length??0)===1?" task · ":" tasks · ")+(fresh?"live snapshot":"read-only until refreshed")));
  }
}
