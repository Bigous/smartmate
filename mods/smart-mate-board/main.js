import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, theme, run, shared, nextCommand, checking, spaces, focused } from "herdr";
import { usableSnapshot, taskAddress, taskSource, needsAttention } from "./model.js";
import { statusLabel, statusColor } from "./sprites.js";

export default class SmartMateBoard extends View {
  showAll = false;
  source() {
    const config=props()??{};
    const machine=spaces().find(item=>item.id===focused()?.space)?.machine;
    return taskSource(config,machine);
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
    const pending=(tasks??[]).filter(task=>needsAttention(task,config));
    const visible=this.showAll?tasks:pending;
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
          .tooltip(config?.home??"No Firstmate home configured for the selected machine")
          .child(config?`Firstmate · ${config.label??config.machine}`:"Selected machine has no task source")))
      .child(h_flex().px(12).pb(8).gap(6).flex_none().children([
        [false,`Pending (${pending.length})`],[true,`All (${tasks?.length??0})`]
      ].map(([all,label])=>div().id(all?"smartmate-tasks-all":"smartmate-tasks-pending").px(9).py(5).rounded(4)
        .bg(this.showAll===all?t.selected:t.chrome).text_size(11).text_color(t.foreground)
        .tooltip(all?"All recorded tasks in this source":"Needs attention or has no verified Core worker; not an inferred hold status")
        .on_click((_event,cx)=>{this.showAll=all;cx.notify();}).child(label))))
      .when(Boolean(config)&&!fresh,el=>el.child(div().mx(12).mb(8).p(8).rounded(4).bg(t.chrome).text_size(11).text_color(t.blocked)
        .child(reading?"Refreshing…":snapshot?.error??"Task snapshot is stale. Refresh to continue.")))
      .child(v_flex().id("smartmate-task-list").px(10).py(4).gap(6).flex_1().min_h(0).overflow_y_scrollbar()
        .children((visible??[]).map((task,index)=>{
          const address=config?taskAddress(task,snapshot,config):null;
          return v_flex().id("task-"+task.id).p(10).gap(6).flex_none().rounded(5).border_1().border_color(t.border).bg(t.chrome)
            .child(h_flex().gap(9).items_center()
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
        .when(!visible?.length,el=>el.child(div().p(16).text_size(12).text_color(t.muted)
          .child(!config?"Select a remote workspace with a configured Firstmate source.":reading?"Reading tasks…":!this.showAll&&tasks?.length?"No pending tasks. Active workers are available under Agents; use All for task history.":"No tasks in this source."))))
      .child(div().h(24).px(12).flex_none().border_t(1).border_color(t.border).text_size(10).text_color(t.muted)
        .child(!config?"No source for selected machine":String(visible?.length??0)+" shown / "+String(tasks?.length??0)+" tasks · "+(fresh?"live snapshot":"read-only until refreshed")));
  }
}
