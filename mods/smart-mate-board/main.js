import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex, Input, InputState } from "gpui-base";
import { props, theme, run, shared, nextCommand, checking, spaces, focused, openOverlay } from "herdr";
import { taskSource, taskGroups, taskBoard, fleetFresh, boardAddress, safePrUrl, filterTasks } from "./model.js";

const labels = { working:"Working", parked:"Validation gate", paused:"Paused", done:"Done reported",
  blocked:"Blocked", failed:"Failed", idle:"Idle", unknown:"Unknown" };
const holdLabels = { live:"Waiting for you", blocked:"Waiting on dependencies", dated:"Deferred", aged:"Older hold" };
const rowLabel = row => holdLabels[row.holdBucket] ?? (row.backlogState==="done"?"Recorded complete"
  :row.group==="queued"?"Queued":labels[row.status]??"Unknown");

export default class SmartMateBoard extends View {
  filter = "attention";
  selected = null;
  sourceKey = "";

  source() {
    const machine=spaces().find(item=>item.id===focused()?.space)?.machine;
    return taskSource(props()??{},machine);
  }

  init(_props,cx) {
    this.search=InputState.new({placeholder:"Search title, ID, branch or project"});
    this.search.on("change",(_event,cx)=>cx.notify());
    if(checking())return;
    run("smart-mate-context.refresh");
    cx.spawn(async taskCx=>{for(;;){
      const command=await nextCommand();
      if(command==="refresh")run("smart-mate-context.refresh");
      if(taskGroups.some(([id])=>id===command)){this.filter=command;this.selected=null;}
      if(command==="back")this.selected=null;
      if(command==="inspect"){
        const board=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source());
        this.selected=board.rows.find(row=>row.group===this.filter)?.id??null;
      }
      taskCx.notify();
    }});
  }

  button(id,label,action,t,active=false) {
    return h_flex().id(id).h(28).px(8).gap(5).flex_none().items_center().rounded(4)
      .bg(active?t.selected:t.chrome).text_size(11).text_color(active?t.accent:t.muted)
      .hover(el=>el.bg(t.hover).text_color(t.foreground)).cursor_pointer()
      .accessibility_label(label).on_click(action).child(label);
  }

  worker(row,config,t) {
    const address=boardAddress(row,shared("smartmate.snapshot"),config);
    return this.button("focus-"+row.id,"Focus worker",()=>{
      const source=this.source();
      if(source?.machine!==config.machine||source.home!==config.home||source.session!==config.session)return;
      const latest=boardAddress(row,shared("smartmate.snapshot"),source);
      if(latest)run("pane.focus",{terminal:latest});
    },t).disabled(!address).tooltip(address?"Focus this task's freshly verified Core worker":"No matching live Core worker verified");
  }

  detail(row,board,config,t) {
    const field=(label,value)=>v_flex().gap(3).flex_none().min_w(0)
      .child(div().text_size(10).text_color(t.dim).child(label))
      .child(div().text_size(11.5).whitespace_normal().child(String(value)));
    const section=(label,content)=>v_flex().gap(5).p(10).rounded(5).bg(t.chrome).flex_none().min_w(0)
      .child(div().text_size(10).font_semibold().text_color(t.muted).child(label)).child(content);
    return v_flex().id("smartmate-task-detail").px(12).pb(12).gap(10).flex_1().min_h(0).overflow_y_scrollbar()
      .child(this.button("smartmate-task-back","← Back to tasks",(_event,cx)=>{this.selected=null;cx.notify();},t))
      .child(div().text_size(14).font_semibold().whitespace_normal().child(row.title))
      .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(row.id))
      .child(h_flex().gap(6).flex_wrap().children([
        this.worker(row,config,t),
        this.button("smartmate-copy-task","Copy task ID",(_event,cx)=>cx.write_to_clipboard(row.id),t),
      ]).when(Boolean(safePrUrl(row.pr)),el=>el.child(this.button("smartmate-task-pr","Open PR",(_event,cx)=>cx.open_url(safePrUrl(row.pr)),t))))
      .when(Boolean(row.reason),el=>el.child(div().text_size(11).text_color(t.blocked).whitespace_normal().child(row.reason)))
      .child(section("CURRENT OBSERVATION",v_flex().gap(7)
        .child(field("Task state",labels[row.status]??row.status??"Unknown"))
        .child(field("Source",row.stateSource==="none"?"No current worker observation":row.stateSource))
        .when(Boolean(row.activity),el=>el.child(field("Core activity (separate observation)",labels[row.activity]??row.activity)))
        .when(Boolean(row.stateDetail),el=>el.child(field("Detail",row.stateDetail)))
        .when(Boolean(row.backlogState),el=>el.child(field("Backlog",row.backlogState.replaceAll("_"," "))))
        .when(Boolean(row.completion),el=>el.child(div().text_size(11).text_color(t.muted).whitespace_normal().child(row.completion)))))
      .when(Boolean(row.holdReason||row.decisions?.length),el=>el.child(section("DECISIONS / HOLDS · VIEW ONLY",v_flex().gap(8)
        .when(Boolean(row.holdReason),content=>content.child(field("Recorded question / reason (up to 8,000 characters)",row.holdReason)))
        .when(Boolean(row.holdKind),content=>content.child(field("Hold kind",row.holdKind)))
        .when(Boolean(row.holdBucket),content=>content.child(field("Hold classification",holdLabels[row.holdBucket]??row.holdBucket)))
        .when(Boolean(row.holdUntil),content=>content.child(field("Deferred until",row.holdUntil)))
        .children((row.decisions??[]).map(decision=>field(decision.key||decision.verb||"Open decision",decision.summary||"No question text recorded")))
        .child(div().text_size(10).text_color(t.muted).whitespace_normal().child("Reply through Firstmate. This panel does not resolve or release holds.")))))
      .when(Boolean(row.dependencies?.length),el=>el.child(section("DEPENDENCIES",v_flex().gap(6)
        .children(row.dependencies.map(id=>{
          const dependency=board.rows.find(item=>item.id===id);
          const blocked=row.blockers.includes(id);
          return this.button("dependency-"+id,(blocked?"Waiting · ":"Recorded · ")+(dependency?.title??id),(_event,cx)=>{
            if(dependency){this.selected=id;cx.notify();}
          },t).disabled(!dependency).tooltip(id+(dependency?"":" · not included in this snapshot"));
        })))))
      .child(section("TASK CONTEXT",v_flex().gap(7)
        .children([["Project",row.project],["Kind",row.kind],["Branch",row.branch],["Worktree",row.worktree],
          ["Runtime",row.backend],["PR revision",row.prHead],["Report",row.report]]
          .filter(([,value])=>Boolean(value)).map(([label,value])=>field(label,value)))
        .when(Boolean(row.report),el=>el.child(this.button("smartmate-copy-report","Copy report path",(_event,cx)=>cx.write_to_clipboard(row.report),t)))))
      .when(Boolean(row.context),el=>el.child(section("RECORDED CONTEXT (EXCERPT)",div().text_size(11).whitespace_normal().child(row.context))));
  }

  render() {
    const t=theme(),config=this.source(),fleet=shared("smartmate.fleetSnapshot"),runtime=shared("smartmate.snapshot");
    const key=config?`${config.machine}:${config.home}`:"";
    if(key!==this.sourceKey){this.sourceKey=key;this.selected=null;this.filter="attention";this.search.set_value("");}
    const board=taskBoard(fleet,runtime,config),fresh=fleetFresh(fleet,config);
    const sourceMatches=Boolean(config&&fleet?.machine===config.machine&&fleet.home===config.home);
    const reading=Boolean(config&&shared("smartmate.fleetReading")===key);
    const selected=board.rows.find(row=>row.id===this.selected);
    const selection=shared("smartmate.taskProjectSelection");
    const project=selection?.source===key?selection.project:"";
    const matching=filterTasks(board.rows,this.search.value(),project);
    const visible=matching.filter(row=>row.group===this.filter);
    const statusColor=row=>row.group==="attention"?t.blocked:row.group==="completed"?t.done:row.group==="in_progress"?t.working:t.muted;
    return v_flex().size_full().min_h(0).bg(t.surface).text_color(t.foreground)
      .child(h_flex().h(40).flex_none().px(12).gap(8).items_center().border_b(1).border_color(t.border)
        .child(div().text_size(13).font_semibold().child("Tasks"))
        .child(div().flex_1())
        .child(div().id("smartmate-task-refresh").size(26).rounded(4).p(6).text_color(t.muted).hover(el=>el.bg(t.hover))
          .tooltip(reading?"Reading official snapshot…":"Refresh tasks and backlog")
          .on_click(()=>run("smart-mate-context.refresh")).child(svg("mods/smart-mate-chrome/changes.svg").size(14)))
        .child(div().id("smartmate-task-close").size(26).rounded(4).text_size(18).text_color(t.muted)
          .tooltip("Close Tasks").on_click(()=>run("smart-mate-chrome.tasks")).child("×")))
      .child(h_flex().px(12).h(32).flex_none().gap(6).items_center()
        .child(div().size(5).rounded(3).bg(fresh?t.idle:t.dim))
        .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.muted)
          .tooltip(config?.home??"No Firstmate home configured for this machine")
          .child(config?`Firstmate · ${config.label??config.machine}`:"Select a configured remote workspace")))
      .when(Boolean(config)&&(!fresh||reading),el=>el.child(div().mx(12).mb(8).p(8).rounded(4).bg(t.chrome)
        .text_size(10.5).text_color(t.muted).whitespace_normal()
        .child(reading?"Refreshing official backlog… Last observation remains visible."
          :sourceMatches&&fleet.error?fleet.error:"Official backlog is stale or unavailable. Refresh to retry.")))
      .when(Boolean(config)&&board.warnings.length>0,el=>el.child(div().mx(12).mb(8).text_size(10).text_color(t.blocked)
        .whitespace_normal().child(board.warnings.join(" "))))
      .when(!selected,el=>el.child(v_flex().px(12).pb(10).gap(5).flex_none()
        .child(Input.new(this.search).h(30).px(8).rounded(4).bg(t.background).border_1().border_color(t.input).text_size(11).text_color(t.foreground))
        .child(this.button("smartmate-project-filter",`Project: ${project||"All"} ▾`,()=>openOverlay({mod:"smart-mate-project-menu",kind:"popup",width:260,
          props:{source:key,projects:[...new Set(board.rows.map(row=>row.project).filter(Boolean))].sort()}}),t))
        .children([taskGroups.slice(0,2),taskGroups.slice(2)].map(group=>h_flex().gap(5).children(group.map(([id,label])=>
          this.button("smartmate-tasks-"+id,`${label} (${matching.filter(row=>row.group===id).length})`,(_event,cx)=>{
            this.filter=id;this.selected=null;cx.notify();
          },t,this.filter===id).flex_1().min_w(0)))))))
      .when(Boolean(selected),el=>el.child(this.detail(selected,board,config,t)))
      .when(!selected,el=>el.child(v_flex().id("smartmate-task-list").px(12).pb(10).gap(6).flex_1().min_h(0).overflow_y_scrollbar()
        .children(visible.map(row=>v_flex().id("task-"+row.id).p(10).gap(6).flex_none().rounded(5).border_1().border_color(t.border).bg(t.chrome)
          .hover(item=>item.bg(t.hover)).cursor_pointer().accessibility_label("Task details: "+row.title)
          .on_click((_event,cx)=>{this.selected=row.id;cx.notify();})
          .child(div().text_size(12).font_semibold().whitespace_normal().child(row.title))
          .child(h_flex().gap(6).items_center().child(div().size(5).rounded(3).bg(statusColor(row)))
            .child(div().flex_1().min_w(0).truncate().text_size(10).text_color(t.muted)
              .child(rowLabel(row))))
          .when(Boolean(row.project),item=>item.child(div().text_size(10).text_color(t.dim).truncate().child(row.project)))
          .when(Boolean(row.blockers?.length),item=>item.child(div().text_size(10).text_color(t.blocked).child(`${row.blockers.length} unresolved dependencies`)))
          .when(Boolean(row.decisions?.length),item=>item.child(div().text_size(10).text_color(t.blocked).child(`${row.decisions.length} open decisions`)))))
        .when(!visible.length,item=>item.child(div().p(12).text_size(12).text_color(t.muted).whitespace_normal()
          .child(!config?"Select a remote workspace with a configured Firstmate source.":reading?"Reading tasks…":"No tasks in this group.")))))
      .child(div().h(24).px(12).flex_none().border_t(1).border_color(t.border).text_size(10).text_color(t.muted)
        .tooltip(board.generated?`Official observation: ${board.generated}`:"")
        .child(!config?"No source for selected machine":`${board.rows.length} records · ${board.official?(fresh?"official snapshot":"cached official snapshot"):"metadata fallback"}`));
  }
}
