import { View, div, svg, image } from "gpui-kit";
import { h_flex, v_flex, Input, InputState, Editor, EditorState, ScrollHandle } from "gpui-base";
import { props, theme, run, shared, setShared, nextCommand, checking, spaces, panes, terminals, focused, machines, openOverlay, exec, appHome, layout, window } from "herdr";
import { taskSource, taskGroups, taskBoard, fleetFresh, boardAddress, safePrUrl, filterTasks, sourceIdentity, reviewBaseline, catchupChanges, consolidatedHomes, artifactTaskFor, attentionItems, rememberEntry, connectionHealth } from "./model.js";
import { firstmateAction } from "./operations.js";
import { deliveryObservation, deliveryDifferences } from "./delivery-delta.js";
import { resolveTarget } from "./target.js";
import { cachePreviewBytes } from "./preview-io.js";

const labels = { working:"Working", parked:"Validation gate", paused:"Paused", done:"Done reported",
  blocked:"Blocked", failed:"Failed", idle:"Idle", unknown:"Unknown" };
const holdLabels = { live:"Waiting for you", blocked:"Waiting on dependencies", dated:"Deferred", aged:"Older hold" };
const rowLabel = row => holdLabels[row.holdBucket] ?? (row.backlogState==="done"?"Recorded complete"
  :row.group==="queued"?"Queued":labels[row.status]??"Unknown");

export default class SmartMateBoard extends View {
  filter = "attention";
  selected = null;
  sourceKey = "";
  mode="tasks";
  actionBusy=false;
  actionMessage="";
  decisionMessage="";
  reviewMessage="";
  inbox=null;

  source() {
    const machine=spaces().find(item=>item.id===focused()?.space)?.machine;
    return taskSource(props()??{},machine,shared("smartmate.activeTaskHomes")??{});
  }

  init(_props,cx) {
    this.handle=cx.focus_handle();this.listScroll=ScrollHandle.new();
    this.search=InputState.new({placeholder:"Search title, ID, branch or project"});
    this.search.on("submit",(_event,cx)=>{this.selected=null;this.mode="tasks";this.cursor=0;this.handle.focus();cx.notify();});
    this.search.on("change",(_event,cx)=>cx.notify());
    this.requestEditor=EditorState.new({language:"md",value:""});
    this.requestEditor.on("change",(_event,cx)=>{this.saveInboxDraft();cx.notify();});
    this.decisionEditor=EditorState.new({language:"md",value:""});
    this.decisionEditor.on("change",(_event,cx)=>{this.saveDecisionDraft();cx.notify();});
    this.historyId=InputState.new({placeholder:"Task ID, including archived tasks"});
    this.historyId.on("submit",(_e,cx)=>cx.spawn(taskCx=>this.loadHistory({id:this.historyId.value()},taskCx)));
    if(checking())return;
    cx.timer.every(500,timerCx=>this.refreshArtifactSelection(timerCx));
    run("smart-mate-context.refresh");
    cx.spawn(async taskCx=>{for(;;){
      const command=await nextCommand();
      if(["attention","saved","diagnostics","preferences","help","focus","search"].includes(command))setShared("smartmate.taskView","tasks");
      if(command==="focus")this.handle.focus();
      if(command==="search"){this.selected=null;this.mode="tasks";this.search.focus();}
      if(command==="preferences"){this.mode="preferences";this.selected=null;}
      if(command==="help"){this.mode="help";this.selected=null;}
      if(command==="refresh")run("smart-mate-context.refresh");
      if(taskGroups.some(([id])=>id===command)){this.filter=command;this.selected=null;}
      if(command==="back"){this.selected=null;this.mode="tasks";}
      if(command==="diagnostics"){this.mode="diagnostics";this.selected=null;}
      if(command==="saved"){this.mode="saved";this.selected=null;}
      if(command==="attention"){this.mode="attention";this.selected=null;}
      if(command==="catchup"){this.mode="catchup";this.selected=null;}
      if(command==="homes"){this.mode="homes";this.selected=null;}
      if(command==="history"){
        const row=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source()).rows.find(row=>row.id===this.selected);
        this.mode="history";this.selected=null;if(row)await this.loadHistory(row,taskCx);
      }
      if(command==="preview-decision"){
        const row=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source()).rows.find(row=>row.id===this.selected);
        if(row?.holdKind==="captain")await this.previewDecision(row,taskCx);
      }
      if(this.mode==="decision"&&this.decisionPreview&&command==="decision-close")this.selectDecisionMode("close",taskCx);
      if(this.mode==="decision"&&this.decisionPreview&&command==="decision-release")this.selectDecisionMode("release",taskCx);
      if(command==="review-evidence"){
        const row=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source()).rows.find(row=>row.id===this.selected);
        if(row)await this.refreshReview(row,taskCx);
      }
      if(command==="resources"){
        const id=shared("smartmate.taskView")==="artifacts"?this.artifactTaskId:this.selected;
        const row=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source()).rows.find(row=>row.id===id);
        if(row)await this.loadResources(row,taskCx);
      }
      if(command==="preview-resource"){
        const id=shared("smartmate.taskView")==="artifacts"?this.artifactTaskId:this.selected;
        const row=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source()).rows.find(row=>row.id===id);
        const item=row&&this.taskResources?.key===this.resourceKey(row,this.source())?this.taskResources.items.find(item=>item.size<=512*1024):null;
        if(row&&item)await this.previewResource(row,item,taskCx);
      }
      if(command==="artifacts"){
        setShared("smartmate.taskView","artifacts");setShared("smartmate.artifactIntent",{id:Date.now()+"-command",preferTask:true});
        this.refreshArtifactSelection(taskCx);
      }
      if(command==="runs"||command==="previews"){
        const row=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source()).rows.find(row=>row.id===this.selected);
        if(row&&command==="runs")await this.loadRuns(row,taskCx);
        if(row&&command==="previews"){const profile=this.configuredPreviews(row)[0];if(profile)await this.checkPreview(row,profile,taskCx);}
      }
      if(command==="inbox"){this.mode="inbox";this.selected=null;this.loadInbox(taskCx);}
      if(command==="delivery"||command==="delivery-refresh"){
        const row=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source()).rows.find(row=>row.id===this.selected);
        if(row){this.mode="delivery";if(command==="delivery-refresh")await this.refreshDelivery(row,taskCx);}
      }
      if(command==="inspect"){this.mode="tasks";
        const board=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source());
        this.selected=board.rows.find(row=>row.group===this.filter)?.id??null;
      }
      taskCx.notify();
    }});
  }

  isPinned(row,profile=null){
    const scope=JSON.stringify([this.source()?.machine,this.source()?.home,this.source()?.session]),id=profile?JSON.stringify([row.id,profile.id,profile.url]):row.id;
    return Boolean((shared("smartmate.savedEntries")??[]).find(item=>item.kind===(profile?"application":"task")&&item.scope===scope&&item.id===id)?.pinned);
  }
  remember(row,kind="task",profile=null,pin=false){
    const scope=JSON.stringify([this.source()?.machine,this.source()?.home,this.source()?.session]);
    const entry={kind,scope,id:profile?JSON.stringify([row.id,profile.id,profile.url]):row.id,task:row.id,label:profile?.label??row.title,profile:profile?.id,url:profile?.url};
    setShared("smartmate.savedEntries",rememberEntry(shared("smartmate.savedEntries")??[],entry,pin));
  }
  keyDown(event,cx){
    if(event.keystroke==="cmd-f"&&this.mode==="tasks"&&!this.selected){this.search.focus();cx.stop_propagation();return;}
    // Only the list's own focus consumes navigation. Never intercept editor/input keys.
    if(!this.handle?.is_focused())return;
    const rows=this.listRows??[];
    if(event.key==="escape"){
      if(this.selected){this.selected=null;this.mode="tasks";}
      else if(this.mode!=="tasks")this.mode="tasks";
      else{run("pane.go",{direction:"left"});}
    }else if(!this.selected&&this.mode==="tasks"&&["up","down"].includes(event.key)){
      this.cursor=Math.max(0,Math.min(rows.length-1,(this.cursor??0)+(event.key==="down"?1:-1)));this.listScroll?.scroll_to_item(this.cursor);
    }else if(!this.selected&&this.mode==="tasks"&&event.key==="enter"&&rows[this.cursor??0]){
      this.selected=rows[this.cursor??0].id;
    }else return;
    cx.stop_propagation();cx.notify();
  }
  keyboardHelp(t){
    return v_flex().px(12).pb(12).gap(9).flex_1().min_h(0).overflow_y_scrollbar()
      .child(this.button("help-back","← Back to tasks",(_e,cx)=>{this.mode="tasks";cx.notify();},t))
      .child(div().text_size(14).font_semibold().child("Keyboard and navigation"))
      .children(["Use native pane navigation to focus Tasks, or the SmartMate: Focus Tasks list command.","With the task list focused: Up / Down selects a row, Enter opens it, Escape returns or leaves the panel.","Ctrl+F (Command+F on macOS) focuses task search from the task list. Enter in search returns focus to results.","Command palette entries open Attention center, Favorites / Recent, Connection diagnostics and View preferences while the board is shown.","Typing, arrow keys and Escape inside answer/draft editors retain their editor behavior. No keyboard shortcut sends an answer or starts a job.","On narrow windows toolbar actions scroll horizontally, labels collapse to icons with tooltips, and the sidebar can collapse. All workflow pages scroll vertically."].map(text=>div().text_size(11).whitespace_normal().child(text)));
  }
  preferenceKeyFor(config){return JSON.stringify([focused()?.space,config?.machine,config?.home,config?.session]);}
  saveBoardPreferences(config,project){
    const key=this.preferenceKeyFor(config),all=shared("smartmate.boardViews")??{};
    const value={filter:this.filter,selected:this.selected,query:this.search.value(),project};
    if(JSON.stringify(all[key])!==JSON.stringify(value))setShared("smartmate.boardViews",{...all,[key]:value});
  }
  preferencesView(t){
    const key=focused()?.space,compact=Boolean((shared("smartmate.compactViews")??{})[key]);
    const resize=(id,delta)=>{const find=node=>node?.id===id?node:(node?.children??[]).map(find).find(Boolean);const node=find(layout());run("layout.resize",{id,px:Math.max(id==="panel"?280:200,Math.min(id==="panel"?600:480,(node?.size?.px??(id==="panel"?344:268))+delta))});};
    return v_flex().px(12).pb(12).gap(9).flex_1().min_h(0).overflow_y_scrollbar()
      .child(this.button("preferences-back","← Back to tasks",(_e,cx)=>{this.mode="tasks";cx.notify();},t))
      .child(div().text_size(14).font_semibold().child("Workspace view preferences"))
      .child(this.button("density-toggle",compact?"Density: Compact · switch to comfortable":"Density: Comfortable · switch to compact",(_e,cx)=>{setShared("smartmate.compactViews",{...(shared("smartmate.compactViews")??{}),[key]:!compact});cx.notify();},t))
      .child(this.button("panel-narrower","Narrower panel",()=>resize("panel",-40),t))
      .child(this.button("panel-wider","Wider panel",()=>resize("panel",40),t))
      .child(this.button("sidebar-narrower","Narrower sidebar",()=>resize("sidebar",-40),t))
      .child(this.button("sidebar-wider","Wider sidebar",()=>resize("sidebar",40),t))
      .child(div().text_size(11).text_color(t.muted).whitespace_normal().child("Widths, visible panel, task filters and inspected task are remembered on this client per workspace. Task selection is also scoped to its Firstmate home/session. Draft forms are not reopened automatically."));
  }
  diagnosticsView(config,t){
    const health=connectionHealth(config,machines().find(machine=>machine.name===config?.machine),shared("smartmate.snapshot"),shared("smartmate.fleetSnapshot"));
    return v_flex().px(12).pb(12).gap(9).flex_1().min_h(0).overflow_y_scrollbar()
      .child(this.button("diagnostics-back","← Back to tasks",(_e,cx)=>{this.mode="tasks";cx.notify();},t))
      .child(div().text_size(14).font_semibold().child("Connection diagnostics"))
      .children([health.label,health.detail,"Machine: "+(config?.machine??"not selected"),"Firstmate home: "+(config?.home??"not configured"),"Expected Core session: "+(config?.session??"not configured"),"Identity last success: "+health.identityAt,"Official snapshot last success: "+health.fleetAt].map(text=>div().text_size(11).whitespace_normal().child(text)))
      .child(this.button("diagnostics-refresh","Retry observation",()=>run("smart-mate-context.refresh"),t))
      .child(div().text_size(10).text_color(t.muted).whitespace_normal().child("Retry only re-reads observations. It does not restart Core/Firstmate, reconnect a machine or change workers. Use native Settings > Machines for connection management."));
  }
  savedView(board,t){
    const scope=JSON.stringify([this.source()?.machine,this.source()?.home,this.source()?.session]);
    const entries=(shared("smartmate.savedEntries")??[]).filter(item=>item.scope===scope);
    return v_flex().px(12).pb(12).gap(8).flex_1().min_h(0).overflow_y_scrollbar()
      .child(this.button("saved-back","← Back to tasks",(_e,cx)=>{this.mode="tasks";cx.notify();},t))
      .child(div().text_size(14).font_semibold().child("Favorites and recent tasks / applications"))
      .child(div().text_size(11).text_color(t.muted).whitespace_normal().child("Saved on this client, scoped to this machine/home/session. Files are available in Editor. Missing tasks and changed application mappings cannot open."))
      .children(entries.map((entry,index)=>{
        const row=board.rows.find(row=>row.id===entry.task),profile=row&&this.configuredPreviews(row).find(p=>p.id===entry.profile&&p.url===entry.url);
        return h_flex().gap(5).min_w(0).flex_none()
          .child(this.button("saved-open-"+index,(entry.pinned?"★ ":"")+entry.label,(_e,cx)=>{this.selected=row.id;this.mode="tasks";if(entry.kind==="application")cx.spawn(taskCx=>this.openPreview(row,profile,taskCx));cx.notify();},t).flex_1().min_w(0).truncate().disabled(!row||entry.kind==="application"&&!profile))
          .child(this.button("saved-pin-"+index,entry.pinned?"Unpin":"Pin",(_e,cx)=>{setShared("smartmate.savedEntries",rememberEntry(shared("smartmate.savedEntries")??[],entry,true));cx.notify();},t));
      }))
      .when(!entries.length,el=>el.child(div().text_size(12).text_color(t.muted).child("Open a task or application to add a recent item.")));
  }
  observeTask(row,patch){
    const source=this.source(),all=shared("smartmate.taskObservations")??{},key=JSON.stringify([sourceIdentity(source),source?.session]);
    const previous=all[key]?.[row.id];
    const compatible=previous?.generation===row.generation&&previous?.worktree===row.worktree;
    setShared("smartmate.taskObservations",{...all,[key]:{...(all[key]??{}),[row.id]:{...(compatible?previous:{}),...patch,...(Object.hasOwn(patch,"validationFailed")?{validationAt:Date.now(),validationPr:JSON.stringify([row.pr,row.prHead])}:{}),...(Object.hasOwn(patch,"failedJobs")?{jobsAt:Date.now()}:{}),generation:row.generation,worktree:row.worktree,at:Date.now()}}});
  }
  attentionView(board,config,fresh,t){
    const items=attentionItems(board.rows,(shared("smartmate.taskObservations")??{})[JSON.stringify([sourceIdentity(config),config?.session])]);
    return v_flex().px(12).pb(12).gap(8).flex_1().min_h(0).overflow_y_scrollbar()
      .child(this.button("attention-back","← Back to tasks",(_e,cx)=>{this.mode="tasks";cx.notify();},t))
      .child(div().text_size(14).font_semibold().child("Attention center"))
      .child(div().text_size(11).text_color(t.muted).whitespace_normal().child(fresh?"Current task decisions and recently inspected failures. PR checks and runbooks are read on demand in task details; this is not a complete background monitor.":"Cached tasks only. Refresh before acting; failure observations expire after 90 seconds."))
      .children(items.map((row,index)=>this.button("attention-item-"+index,row.title+" · "+row.reasons.join(" / "),(_e,cx)=>{this.selected=row.id;this.mode="tasks";cx.notify();},t).h_auto().py(8).whitespace_normal()))
      .when(!items.length,el=>el.child(div().text_size(12).text_color(t.muted).child("No pending attention in the observed data.")));
  }
  draftKey(){return "inbox-draft:"+sourceIdentity(this.source());}
  homesView(t){
    const machine=spaces().find(space=>space.id===focused()?.space)?.machine;
    const homes=consolidatedHomes(shared("smartmate.fleetSnapshots"),props()??{},machine,shared("smartmate.snapshot"));
    return v_flex().px(12).pb(12).gap(10).flex_1().min_h(0).overflow_y_scrollbar()
      .child(this.button("homes-back","← Back to selected home",(_e,cx)=>{this.mode="tasks";cx.notify();},t))
      .child(div().text_size(14).font_semibold().child("All configured homes"))
      .children(homes.map(({source,fresh,error,rows,warnings},index)=>v_flex().p(10).gap(6).rounded(5).bg(t.chrome).flex_none()
        .child(div().text_size(12).font_semibold().tooltip(source.home).child(source.label??source.home.split("/").pop()))
        .child(div().text_size(10).text_color(fresh?t.muted:t.blocked).whitespace_normal().child(`${source.machine} · ${fresh?"fresh":"stale / unavailable"} · ${rows.length} tasks${error?" · "+error:""}`))
        .child(this.button("home-open-"+index,"Open this home",()=>this.openHome(source),t))
        .when(warnings.length>0,el=>el.child(div().text_size(10).text_color(t.muted).whitespace_normal().child(warnings.join(" "))))
        .children(filterTasks(rows,this.search.value()).filter(row=>row.group!=="completed").map((row,i)=>
          v_flex().id(`home-task-${index}-${i}`).gap(3).py(5).min_w(0).flex_none().cursor_pointer().tooltip(row.title)
            .on_click(()=>this.openHome(source,row.id))
            .child(div().text_size(11).truncate().child(row.title))
            .child(div().text_size(10).text_color(t.muted).child(row.group.replaceAll("_"," ")))))));
  }
  openHome(source,id){
    setShared("smartmate.activeTaskHomes",{...(shared("smartmate.activeTaskHomes")??{}),[source.machine]:source.home});
    if(id)setShared("smartmate.taskOpenRequest",{source:sourceIdentity(source),id});
    this.mode="tasks";run("smart-mate-context.refresh");
  }
  async loadHistory(row,cx){
    if(this.actionBusy||!this.source())return;
    const source=this.source();this.historyId.set_value(row.id);this.historyResult=null;this.historyMessage="Reading ledger events…";this.actionBusy=true;cx.notify();
    try{const value=await firstmateAction(source,{action:"history",task:row.id},()=>this.source());
      if(sourceIdentity(source)===sourceIdentity(this.source())){this.historyResult=value.history;this.historyMessage="";}
    }catch(error){this.historyMessage=error.message;}finally{this.actionBusy=false;cx.notify();}
  }
  historyView(t){
    const history=this.historyResult;
    return v_flex().px(12).pb(12).gap(8).flex_1().min_h(0).overflow_y_scrollbar()
      .child(this.button("history-back","← Back to tasks",(_e,cx)=>{this.mode="tasks";cx.notify();},t))
      .child(div().text_size(14).font_semibold().child("Task history"))
      .child(Input.new(this.historyId).h(30).px(8).bg(t.background).border_1().border_color(t.input).rounded(4).text_size(11))
      .child(this.button("history-load","Read history",(_e,cx)=>cx.spawn(taskCx=>this.loadHistory({id:this.historyId.value()},taskCx)),t).disabled(this.actionBusy))
      .child(div().text_size(11).text_color(t.muted).whitespace_normal().child(this.historyMessage??""))
      .when(Boolean(history),el=>el
        .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(history.enabled?"Historical events only. Recording does not reconstruct a complete past history.":"Fleet ledger recording is disabled for this home."))
        .when(history.truncated||history.malformed,content=>content.child(div().text_size(10).text_color(t.blocked).whitespace_normal().child("History is bounded; older or malformed records were omitted.")))
        .when(!history.events.length,content=>content.child(div().text_size(12).text_color(t.muted).child("No recorded events for this task yet.")))
        .children([...history.events].reverse().map((event,index)=>v_flex().id("history-event-"+index).p(10).gap(5).bg(t.chrome).rounded(5).flex_none()
          .child(div().text_size(11).font_semibold().child(event.event.replace("task.","").replaceAll("_"," ")))
          .child(div().text_size(10).text_color(t.dim).child(new Date(event.ts*1000).toISOString()))
          .child(div().text_size(11).whitespace_normal().child([event.state,event.text,event.pr,event.via].filter(Boolean).join(" · "))))));
  }
  saveInboxDraft(){if(this.source())localStorage.setItem(this.draftKey(),JSON.stringify({text:this.requestEditor.value(),attempt:this.inboxAttempt??null}));}
  async loadInbox(cx){
    if(this.actionBusy)return;
    const source=this.source();if(!source)return;
    this.actionBusy=true;this.actionMessage="Reading Inbox receipts…";cx.notify();
    try{const value=await firstmateAction(source,{action:"inbox_status"},()=>this.source());
      if(sourceIdentity(source)===sourceIdentity(this.source())){this.inbox=value;this.actionMessage="Inbox receipts refreshed.";}
    }catch(error){this.actionMessage=error.message;}finally{this.actionBusy=false;cx.notify();}
  }
  async sendRequest(cx){
    if(this.actionBusy)return;
    const source=this.source(),text=this.requestEditor.value();if(!source||!text.trim())return;
    if(this.inboxAttempt&&this.inboxAttempt.text!==text){this.actionMessage="Start a new request before changing a submitted draft.";cx.notify();return;}
    this.inboxAttempt??={id:"smartmate-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2),text};
    const attempt=this.inboxAttempt;this.saveInboxDraft();this.actionBusy=true;this.actionMessage="Submitting request…";cx.notify();
    try{const value=await firstmateAction(source,{action:"inbox_note",request_id:attempt.id,text:attempt.text},()=>this.source());
      if(sourceIdentity(source)===sourceIdentity(this.source())){
        attempt.saved=value.note.saved;attempt.note=value.note;
        this.actionMessage=value.warning??(value.note.acknowledged?"Request already acknowledged.":value.note.announced?"Request saved and announced to Firstmate.":"Request saved; announcement unconfirmed.");
        this.saveInboxDraft();
      }
    }catch(error){this.actionMessage=error.message+" Retry uses the same request ID.";}
    finally{this.actionBusy=false;cx.notify();}
  }
  inboxView(t){
    const receipts=this.inbox?.receipts,ready=this.inbox?.ready;
    const notes=[...(receipts?.pending??[]).map(note=>({...note,stage:"Pending"})),...(receipts?.handled??[]).map(note=>({...note,stage:"Acknowledged"}))];
    return v_flex().px(12).pb(12).gap(8).flex_1().min_h(0).overflow_y_scrollbar()
      .child(this.button("inbox-back","← Back to tasks",(_event,cx)=>{this.mode="tasks";cx.notify();},t))
      .child(div().text_size(13).font_semibold().child("New request"))
      .child(div().text_size(11).text_color(t.muted).whitespace_normal().child("Save a request for this Firstmate home. It will be picked up through the official Inbox."))
      .child(Editor.new(this.requestEditor).h(120).flex_none().text_size(12).bg(t.background).border_1().border_color(t.input).rounded(4))
      .child(h_flex().gap(5).flex_wrap()
        .child(this.button("inbox-send",this.inboxAttempt?"Retry same request":"Send to Firstmate",(_e,cx)=>cx.spawn(taskCx=>this.sendRequest(taskCx)),t)
          .disabled(this.actionBusy||!this.requestEditor.value().trim()||Boolean(this.inboxAttempt?.saved)))
        .child(this.button("inbox-new","New draft",(_e,cx)=>{if(this.actionBusy)return;this.inboxAttempt=null;this.requestEditor.set_value("");this.saveInboxDraft();this.actionMessage="New draft.";cx.notify();},t).disabled(this.actionBusy)))
      .child(this.button("inbox-refresh","Refresh receipts",(_e,cx)=>cx.spawn(taskCx=>this.loadInbox(taskCx)),t).disabled(this.actionBusy))
      .child(div().text_size(11).text_color(t.muted).whitespace_normal().child(this.actionMessage))
      .when(Boolean(ready),el=>el.child(div().text_size(11).text_color(t.muted).whitespace_normal()
        .child(`Coordinator readiness: ${ready?.can_receive===true?"can receive":ready?.can_receive===false?"not ready":"unknown"} · ${ready?.posture?.state??"unknown posture"}`)))
      .when(Boolean(receipts?.omitted?.length),el=>el.child(div().text_size(10).text_color(t.blocked).child("Receipt list is bounded; additional records were omitted.")))
      .children(notes.map(note=>v_flex().p(8).gap(4).rounded(4).bg(t.chrome).flex_none()
        .child(div().text_size(10).text_color(t.muted).child(`${note.stage} · ${note.id}`))
        .child(div().text_size(11).whitespace_normal().child(String(note.body??"").slice(0,2000)))
        .when(Boolean(receipts?.replies?.find(reply=>reply.id===note.id)),el=>el.child(div().text_size(11).whitespace_normal()
          .child("Reply: "+receipts.replies.find(reply=>reply.id===note.id).body)))));
  }

  catchupView(board,config,fresh,t){
    const baselines=shared("smartmate.reviewBaselines")??{},baseline=baselines[sourceIdentity(config)];
    const changes=catchupChanges(board,baseline);
    return v_flex().px(12).pb(12).gap(8).flex_1().min_h(0).overflow_y_scrollbar()
      .child(this.button("catchup-back","← Back to tasks",(_e,cx)=>{this.mode="tasks";cx.notify();},t))
      .child(div().text_size(14).font_semibold().child("Since last review"))
      .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(baseline?`Baseline: ${new Date(baseline.at).toISOString()}`:"The first successful observation starts your baseline."))
      .child(this.button("catchup-reviewed","Mark reviewed",()=>{
        if(!fleetFresh(shared("smartmate.fleetSnapshot"),this.source())||sourceIdentity(config)!==sourceIdentity(this.source()))return;
        const latest=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),config);
        setShared("smartmate.reviewBaselines",{...(shared("smartmate.reviewBaselines")??{}),[sourceIdentity(config)]:reviewBaseline(latest)});
      },t).disabled(!fresh||!board.official))
      .when(!changes.length,el=>el.child(div().text_size(12).text_color(t.muted).whitespace_normal().child("No observed changes since this baseline.")))
      .children(changes.map(change=>v_flex().p(10).gap(5).rounded(5).bg(t.chrome).flex_none()
        .cursor_pointer().on_click((_e,cx)=>{if(!change.removed){this.selected=change.id;this.mode="tasks";cx.notify();}})
        .child(div().text_size(10).text_color(t.accent).child(change.kind))
        .child(div().text_size(12).whitespace_normal().child(change.title))))
      .child(div().text_size(10).text_color(t.muted).whitespace_normal().child("Observation differences, not a complete event history. Removed records do not imply completion."));
  }

  async previewDecision(row,cx){
    if(this.actionBusy)return;
    const source=this.source();if(!source||!fleetFresh(shared("smartmate.fleetSnapshot"),source))return;
    this.decisionTask=row.id;this.actionBusy=true;this.decisionMessage="Re-reading the current captain hold…";this.decisionPreview=null;cx.notify();
    try{const value=await firstmateAction(source,{action:"decision_preview",task:row.id},()=>this.source());
      if(sourceIdentity(source)===sourceIdentity(this.source())&&this.selected===row.id){
        const draftKey="decision-draft:"+JSON.stringify([sourceIdentity(source),row.id]);
        const text=this.decisionDraftKey===draftKey?this.decisionEditor.value():localStorage.getItem(draftKey)??"";
        this.decisionDraftKey=draftKey;this.decisionPreview={...value.preview,source:sourceIdentity(source)};
        this.decisionMode=null;this.decisionEditor.set_value(text);this.mode="decision";
        this.decisionMessage="Choose an outcome below. Selecting an outcome does not send your answer.";
        this.decisionEditor.focus();
      }
    }catch(error){this.decisionMessage=error.message;}finally{this.actionBusy=false;cx.notify();}
  }
  async answerDecision(cx){
    if(this.actionBusy)return;
    const source=this.source(),preview=this.decisionPreview;
    if(!preview||preview.source!==sourceIdentity(source)||preview.task!==this.selected||!this.decisionMode)return;
    if(!this.decisionEditor.value().trim()){this.decisionMessage="Write your answer before sending.";cx.notify();return;}
    this.actionBusy=true;this.decisionMessage="Recording your answer through Firstmate…";cx.notify();
    try{const value=await firstmateAction(source,{action:"decision_answer",task:preview.task,token:preview.token,mode:this.decisionMode,text:this.decisionEditor.value()},()=>this.source());
      if(preview.source===sourceIdentity(this.source())){this.decisionMessage=value.decision.recorded?"Answer recorded; task refreshed. Check the new task state.":"Outcome unconfirmed.";
        if(value.decision.recorded&&this.decisionDraftKey){localStorage.removeItem(this.decisionDraftKey);this.decisionDraftKey=null;}
        this.decisionPreview=null;run("smart-mate-context.refresh");}
    }catch(error){this.decisionMessage=error.message+" No automatic retry was performed.";this.decisionPreview=null;}
    finally{this.actionBusy=false;cx.notify();}
  }
  saveDecisionDraft(){if(this.decisionDraftKey)localStorage.setItem(this.decisionDraftKey,this.decisionEditor.value());}
  selectDecisionMode(mode,cx){
    if(this.actionBusy||!["close","release"].includes(mode))return;
    this.decisionMode=mode;
    this.decisionMessage=mode==="close"?"Selected: close the held task as complete. Your answer has not been sent.":"Selected: remove the hold and resume work. Your answer has not been sent.";
    cx.notify();
  }
  decisionForm(row,config,t){
    return v_flex().gap(7).min_w(0)
      .child(this.button("decision-preview","Respond to captain hold",(_e,cx)=>cx.spawn(taskCx=>this.previewDecision(row,taskCx)),t)
        .disabled(this.actionBusy||!fleetFresh(shared("smartmate.fleetSnapshot"),config)))
      .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(this.decisionTask===row.id?this.decisionMessage:""));
  }
  decisionPage(row,config,t){
    const preview=this.decisionPreview,active=preview?.task===row.id&&preview.source===sourceIdentity(config);
    const hasAnswer=Boolean(this.decisionEditor.value().trim()),canSend=active&&hasAnswer&&Boolean(this.decisionMode)&&!this.actionBusy;
    const outcome=(mode,title,description)=>v_flex().id(mode==="close"?"decision-close":"decision-release")
      .p(9).gap(4).rounded(5).border_1().border_color(this.decisionMode===mode?t.accent:t.border)
      .bg(this.decisionMode===mode?t.selected:t.background).flex_none().cursor_pointer()
      .accessibility_label(title).on_click((_e,cx)=>this.selectDecisionMode(mode,cx))
      .child(div().text_size(12).font_semibold().child(`${this.decisionMode===mode?"●":"○"} ${title}`))
      .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(description));
    return v_flex().id("smartmate-decision-page").flex_1().min_h(0)
      .child(v_flex().px(12).pb(10).gap(9).flex_1().min_h(0).overflow_y_scrollbar()
        .child(this.button("decision-back","← Back to task",(_e,cx)=>{if(this.actionBusy)return;this.saveDecisionDraft();this.mode="tasks";cx.notify();},t).disabled(this.actionBusy))
        .child(div().text_size(14).font_semibold().child("Answer captain hold"))
        .child(div().text_size(11).text_color(t.muted).whitespace_normal().child(row.title))
        .when(active,el=>el
          .child(v_flex().max_h(150).min_h(45).flex_none().overflow_y_scrollbar().p(9).bg(t.chrome).rounded(4)
            .child(div().text_size(11).whitespace_normal().child(preview.question)))
          .child(div().text_size(11).font_semibold().child("1. Write your answer"))
          .child(Editor.new(this.decisionEditor).h(120).flex_none().text_size(12).bg(t.background).border_1().border_color(t.input).rounded(4))
          .child(div().text_size(11).font_semibold().child("2. Choose what happens to the task"))
          .child(outcome("close","Close question","Record your answer and mark this held task complete."))
          .child(outcome("release","Resume work","Record your answer and remove the hold without completing the task.")))
        .when(!active,el=>el.child(this.button("decision-reread","Read the current hold again",(_e,cx)=>cx.spawn(taskCx=>this.previewDecision(row,taskCx)),t)
          .disabled(this.actionBusy||row.holdKind!=="captain"||row.group==="completed"))))
      .child(v_flex().px(12).py(10).gap(7).flex_none().border_t(1).border_color(t.border).bg(t.chrome)
        .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(this.decisionMessage||"Selecting an outcome does not send your answer."))
        .when(active&&!hasAnswer,el=>el.child(div().text_size(10).text_color(t.muted).child("Enter an answer to enable sending.")))
        .when(active&&!this.decisionMode,el=>el.child(div().text_size(10).text_color(t.muted).child("Choose Close question or Resume work.")))
        .child(this.button("decision-confirm",this.actionBusy?"Sending…":this.decisionMode==="close"?"Send answer & close question":this.decisionMode==="release"?"Send answer & resume work":"Send answer",(_e,cx)=>cx.spawn(taskCx=>this.answerDecision(taskCx)),t,true)
          .h(34).w_full().justify_center().bg(canSend?t.accent:t.background).text_color(canSend?t.accent_foreground:t.dim).disabled(!canSend)));
  }

  reviewKey(row,config){return JSON.stringify([sourceIdentity(config),row.id,row.generation,row.pr,row.prHead]);}
  resourceKey(row,source){return JSON.stringify([sourceIdentity(source),row.id,row.generation,row.worktree]);}
  resourceTargetIsCurrent(row,source,key=this.resourceKey(row,source)){
    if(sourceIdentity(source)!==sourceIdentity(this.source()))return false;
    const id=shared("smartmate.taskView")==="artifacts"?this.artifactTaskId:this.selected;
    if(id!==row.id)return false;
    const current=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source()).rows.find(item=>item.id===id);
    return Boolean(current&&this.resourceKey(current,this.source())===key);
  }
  refreshArtifactSelection(cx){
    if(shared("smartmate.taskView")!=="artifacts"||window()?.visible===false)return;
    const find=(node,id)=>node?.id===id?node:(node?.children??[]).map(child=>find(child,id)).find(Boolean);
    const tree=layout();if(find(tree,"panel")?.hidden||find(tree,"panel-body")?.active!=="tasks")return;
    const source=this.source(),focus=focused(),board=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),source);
    const windowKey=JSON.stringify([sourceIdentity(source),focus?.space,focus?.tab]);
    const intent=shared("smartmate.artifactIntent");let changed=false;
    if(intent?.id!==this.artifactIntentId||windowKey!==this.artifactWindowKey){
      const preferred=intent?.preferTask&&this.sourceKey===`${source?.machine}:${source?.home}`?this.selected:intent?.resume&&windowKey===this.artifactWindowKey?this.artifactTaskId:null;
      const row=artifactTaskFor(board,shared("smartmate.snapshot"),source,focus,preferred);
      this.artifactTaskId=row?.id??null;this.artifactChoosing=false;this.artifactRequestedKey=null;
      this.artifactIntentId=intent?.id;this.artifactWindowKey=windowKey;this.artifactTerminal=focus?.terminal;changed=true;
    }else if(focus?.terminal&&focus.terminal!==this.artifactTerminal){
      this.artifactTerminal=focus.terminal;this.artifactTaskId=artifactTaskFor(board,shared("smartmate.snapshot"),source,focus)?.id??null;
      this.artifactChoosing=false;this.artifactRequestedKey=null;changed=true;
    }
    if(!this.artifactTaskId&&!this.artifactChoosing){const row=artifactTaskFor(board,shared("smartmate.snapshot"),source,focus);if(row){this.artifactTaskId=row.id;changed=true;}}
    const row=board.rows.find(item=>item.id===this.artifactTaskId);
    if(this.artifactTaskId&&!row){this.artifactTaskId=null;this.artifactChoosing=true;changed=true;}
    if(row&&!this.actionBusy){
      const key=this.resourceKey(row,source);
      if(this.artifactRequestedKey!==key){this.artifactRequestedKey=key;
        if(this.taskResources?.key!==key)cx.spawn(taskCx=>this.loadResources(row,taskCx));
      }
    }
    if(changed)cx.notify();
  }
  artifactsPage(board,config,fresh,t){
    const row=board.rows.find(item=>item.id===this.artifactTaskId);
    return v_flex().id("smartmate-artifacts-page").size_full().min_h(0).bg(t.surface).text_color(t.foreground)
      .child(h_flex().h(40).px(12).gap(8).items_center().flex_none().border_b(1).border_color(t.border)
        .child(div().text_size(13).font_semibold().child("Artifacts"))
        .child(div().flex_1())
        .child(div().id("artifacts-close").size(26).text_size(18).tooltip("Close Artifacts").on_click(()=>run("smart-mate-chrome.artifacts")).child("×")))
      .child(div().px(12).py(8).text_size(11).text_color(t.muted).truncate().tooltip(config?.home??"")
        .child(config?`Firstmate · ${config.label??config.machine}`:"Select a configured remote workspace"))
      .when(Boolean(config)&&!fresh,el=>el.child(div().px(12).pb(8).text_size(10).text_color(t.blocked).whitespace_normal()
        .child("Task inventory is stale or unavailable. Refresh before choosing another task.")))
      .child(v_flex().px(12).pb(12).gap(9).flex_1().min_h(0).overflow_y_scrollbar()
        .when(Boolean(row),el=>el
          .child(div().text_size(14).font_semibold().whitespace_normal().child(row.title))
          .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(row.id+(row.worktree?"\n"+row.worktree:"")))
          .child(h_flex().gap(5).flex_wrap()
            .child(this.button("artifacts-change-task","Choose another task",(_e,cx)=>{this.artifactTaskId=null;this.artifactChoosing=true;this.artifactRequestedKey=null;cx.notify();},t))
            .child(this.button("artifacts-task-details","Task details",()=>{this.selected=row.id;this.mode="tasks";setShared("smartmate.taskView","tasks");},t)))
          .child(this.resourcesView(row,config,t)))
        .when(!row,el=>el
          .child(div().text_size(12).whitespace_normal().child(config?"Choose a task to view its reports, native files, previews and data receipts.":"Select a remote workspace with a configured Firstmate source."))
          .when(Boolean(config),body=>body
            .child(Input.new(this.search).h(30).px(8).bg(t.background).border_1().border_color(t.input).rounded(4).text_size(11))
            .child(h_flex().gap(5).flex_wrap()
              .child(this.button("artifacts-refresh-tasks","Refresh tasks",()=>run("smart-mate-context.refresh"),t))
              .child(this.button("artifacts-switch-home","Choose home",()=>{this.mode="homes";this.selected=null;setShared("smartmate.taskView","tasks");},t)))
            .children(filterTasks(board.rows,this.search.value()).map((item,index)=>v_flex().id("artifact-task-"+index).p(9).gap(4).bg(t.chrome).rounded(4).flex_none().cursor_pointer()
              .on_click((_e,cx)=>{this.artifactTaskId=item.id;this.artifactChoosing=false;this.artifactRequestedKey=null;this.refreshArtifactSelection(cx);cx.notify();})
              .child(div().text_size(12).whitespace_normal().child(item.title))
              .child(div().text_size(10).text_color(t.muted).truncate().child(item.id+" · "+item.group.replaceAll("_"," ")))))
            .when(!filterTasks(board.rows,this.search.value()).length,body=>body.child(div().text_size(11).text_color(t.muted).whitespace_normal().child("No matching tasks. Refresh this inventory or choose another home."))))));
  }
  configuredRunbooks(row){const source=this.source();return (props()?.runbooks??[]).filter(entry=>entry.machine===source?.machine&&entry.home===source?.home&&entry.worktree===row.worktree&&(!entry.taskId||entry.taskId===row.id));}
  configuredPreviews(row){const source=this.source();return (props()?.previewProfiles??[]).filter(entry=>entry.machine===source?.machine&&entry.home===source?.home&&entry.worktree===row.worktree&&(!entry.taskId||entry.taskId===row.id));}
  previewStateKey(row,source,profile){return JSON.stringify([this.resourceKey(row,source),profile.id,profile.url,profile.port,profile.serviceRoot,profile.expectedStatus??[200]]);}
  previewIsCurrent(row,source,key){
    if(sourceIdentity(source)!==sourceIdentity(this.source())||this.selected!==row.id)return false;
    const latest=taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source()).rows.find(item=>item.id===row.id);
    return Boolean(latest&&this.resourceKey(latest,this.source())===key);
  }
  async checkPreview(row,profile,cx,openAfter=false){
    const source=this.source(),key=this.resourceKey(row,source),stateKey=this.previewStateKey(row,source,profile);
    this.previewStates??={};
    if(this.actionBusy){this.previewStates[stateKey]={phase:"error",message:"Another task action is running. Try again when it finishes."};cx.notify();return;}
    if(!this.configuredPreviews(row).includes(profile)){this.previewStates[stateKey]={phase:"error",message:"Preview mapping changed. Reopen this task."};cx.notify();return;}
    this.actionBusy=true;this.previewStates[stateKey]={phase:"checking",opening:openAfter,message:openAfter?"Checking this preview before opening it…":"Checking this service and the client route…"};cx.notify();
    try{
      const value=await firstmateAction(source,{action:"preview_check",task:row.id,generation:row.generation,root:row.worktree,profile},()=>this.source());
      const result=await exec("node",[`${appHome()}/mods/smart-mate-board/probe-preview.mjs`,profile.url],{timeout:7000});
      if(result.code!==0)throw new Error("Client preview probe failed");
      const route=JSON.parse(result.stdout);
      if(!route.reachable)throw new Error("This preview is unreachable from the client: "+route.error);
      if(!(profile.expectedStatus??[200]).includes(route.status))throw new Error("Preview returned HTTP "+route.status+" instead of its configured status.");
      if(!this.previewIsCurrent(row,source,key)){this.previewStates[stateKey]={phase:"error",message:"Task context changed. Check the current preview again."};return;}
      this.previewStates[stateKey]={phase:"ready",message:"Ready · HTTP "+route.status,service:value.service,route,at:Date.now()};
      if(openAfter){cx.open_url(profile.url);this.remember(row,"application",profile);this.previewStates[stateKey].message="Browser open requested for this preview.";}
    }catch(error){this.previewStates[stateKey]={phase:"error",message:error.message};}
    finally{this.actionBusy=false;cx.notify();}
  }
  async openPreview(row,profile,cx){
    const source=this.source(),key=this.resourceKey(row,source),stateKey=this.previewStateKey(row,source,profile);
    if(!this.configuredPreviews(row).includes(profile)){
      this.previewStates??={};this.previewStates[stateKey]={phase:"error",message:"Preview mapping changed. Reopen this task."};cx.notify();return;
    }
    const state=this.previewStates?.[stateKey];
    if(!this.actionBusy&&state?.phase==="ready"&&Date.now()-state.at<30000&&this.previewIsCurrent(row,source,key)){
      try{cx.open_url(profile.url);this.remember(row,"application",profile);state.message="Browser open requested for this preview.";}
      catch(error){this.previewStates[stateKey]={phase:"error",message:"Cannot open the browser: "+error.message};}
      cx.notify();return;
    }
    await this.checkPreview(row,profile,cx,true);
  }
  previewsView(row,config,t){
    const entries=this.configuredPreviews(row);
    return v_flex().gap(7).min_w(0)
      .when(!entries.length,el=>el.child(div().text_size(11).text_color(t.muted).child("No application preview mapped to this worktree.")))
      .children(entries.map((entry,index)=>{
        const state=this.previewStates?.[this.previewStateKey(row,config,entry)];
        const checking=state?.phase==="checking",ready=state?.phase==="ready"&&Date.now()-state.at<30000;
        const status=this.actionBusy&&!checking?"Another task action is finishing. Preview controls will be available shortly.":state?.phase==="ready"&&!ready?"Verification expired. Open application will check it again.":state?.message??"Not checked yet. Open application checks this preview before opening it.";
        return v_flex().gap(6).p(9).rounded(4).bg(t.background).flex_none()
          .child(div().text_size(12).font_semibold().child(entry.label))
          .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(entry.url))
          .child(h_flex().gap(5).flex_wrap()
            .child(this.button("preview-check-"+index,checking?"Checking…":"Check preview",(_e,cx)=>cx.spawn(taskCx=>this.checkPreview(row,entry,taskCx)),t).disabled(this.actionBusy))
            .child(this.button("preview-pin-"+index,this.isPinned(row,entry)?"Unpin application":"Pin application",(_e,cx)=>{this.remember(row,"application",entry,true);cx.notify();},t))
            .child(this.button("preview-open-"+index,checking&&state.opening?"Checking & opening…":"Open application",(_e,cx)=>cx.spawn(taskCx=>this.openPreview(row,entry,taskCx)),t,ready).disabled(this.actionBusy)))
          .child(div().id("preview-status-"+index).text_size(11).text_color(state?.phase==="error"?t.blocked:ready?t.accent:t.muted).whitespace_normal().child(status));
      }));
  }
  async loadRuns(row,cx){
    if(this.actionBusy)return;const source=this.source(),key=this.resourceKey(row,source);this.actionBusy=true;this.runsKey=key;this.runsMessage="Reading durable runbook results…";cx.notify();
    try{const value=await firstmateAction(source,{action:"runbook_list",task:row.id},()=>this.source());
      if(sourceIdentity(source)===sourceIdentity(this.source())&&this.selected===row.id){this.runbookJobs={key,jobs:value.jobs};this.observeTask(row,{failedJobs:value.jobs.filter(job=>job.state.stage==="failed").map(job=>job.id)});this.runsMessage="Runbook results refreshed.";}
    }catch(error){this.runsMessage=error.message;}finally{this.actionBusy=false;cx.notify();}
  }
  async startRunbook(row,profile,cx){
    if(this.actionBusy||!this.configuredRunbooks(row).includes(profile))return;
    const source=this.source(),key=this.resourceKey(row,source);
    const current=this.runbookJobs?.key===key?this.runbookJobs.jobs.find(job=>job.profile_id===profile.id):null;
    if(current&&!["completed","failed"].includes(current.state.stage)){this.runsMessage="Refresh and reconcile the existing run before starting another.";cx.notify();return;}
    const storage="runbook-attempt:"+key+":"+profile.id;
    let id=localStorage.getItem(storage);if(!id||current&&["completed","failed"].includes(current.state.stage))id="run-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
    localStorage.setItem(storage,id);this.actionBusy=true;this.runsKey=key;this.runsMessage="Starting configured runbook…";cx.notify();
    try{const value=await firstmateAction(source,{action:"runbook_start",task:row.id,generation:row.generation,root:row.worktree,job:id,profile},()=>this.source());
      if(sourceIdentity(source)===sourceIdentity(this.source())){this.runbookJobs={key,jobs:[value.job,...(this.runbookJobs?.key===key?this.runbookJobs.jobs:[]).filter(job=>job.id!==value.job.id)]};this.runsMessage=value.replay?"Existing run recovered; inspect its recorded state.":"Launch accepted by Core. Refresh results to follow it.";}
    }catch(error){this.runsMessage=error.message+" The attempt ID was retained; no automatic retry was performed.";}
    finally{this.actionBusy=false;cx.notify();}
  }
  runbooksView(row,config,t){
    const entries=this.configuredRunbooks(row),key=this.resourceKey(row,config),jobs=this.runbookJobs?.key===key?this.runbookJobs.jobs:[];
    return v_flex().gap(7).min_w(0)
      .when(!entries.length,el=>el.child(div().text_size(11).text_color(t.muted).child("No runbooks configured for this worktree.")))
      .children(entries.map((entry,index)=>v_flex().gap(4).p(8).rounded(4).bg(t.background).flex_none()
        .child(div().text_size(12).font_semibold().child(entry.label))
        .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(`Working directory: ${row.worktree}/${entry.cwd??"."}\n${entry.argv.join(" ")}`))
        .child(this.button("runbook-start-"+index,"Run on executor",(_e,cx)=>cx.spawn(taskCx=>this.startRunbook(row,entry,taskCx)),t).disabled(this.actionBusy))))
      .child(this.button("runbook-refresh","Refresh run results",(_e,cx)=>cx.spawn(taskCx=>this.loadRuns(row,taskCx)),t).disabled(this.actionBusy))
      .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(this.runsKey===key?this.runsMessage??"":""))
      .children(jobs.map((job,index)=>v_flex().gap(4).p(8).rounded(4).bg(t.background).flex_none()
        .child(div().text_size(11).whitespace_normal().child(`${job.label??job.profile_id} · ${job.state.stage} · exit ${job.state.exit_code??"unknown"}`))
        .when(Boolean(job.state.error),el=>el.child(div().text_size(10).text_color(t.blocked).whitespace_normal().child(job.state.error)))
        .child(div().text_size(10).text_color(t.dim).whitespace_normal().child(job.output||"No output recorded yet."))));
  }
  async loadResources(row,cx){
    if(this.actionBusy)return;
    const source=this.source(),key=this.resourceKey(row,source);this.actionBusy=true;this.resourcesMessage="Reading task attachments…";this.resourcesKey=key;this.resourcePreview=null;this.resourceGallery=null;cx.notify();
    try{const value=await firstmateAction(source,{action:"resources",task:row.id,generation:row.generation,root:row.worktree},()=>this.source());
      if(this.resourceTargetIsCurrent(row,source,key)){this.taskResources={key,...value.resources};this.resourcesMessage="Attachments refreshed.";}
    }catch(error){this.resourcesMessage=error.message;this.taskResources=null;}finally{this.actionBusy=false;cx.notify();}
  }
  async previewResource(row,item,cx){
    if(this.actionBusy)return;
    const source=this.source(),key=this.resourceKey(row,source);this.actionBusy=true;this.resourcesMessage="Verifying attachment revision…";cx.notify();
    try{const value=await firstmateAction(source,{action:"resource_preview",task:row.id,generation:row.generation,root:row.worktree,key:item.key,sha256:item.sha256},()=>this.source());
      if(!this.resourceTargetIsCurrent(row,source,key))return;
      if(value.preview.kind==="png"){
        const helper=`${appHome()}/mods/smart-mate-board/cache-preview.mjs`,sha=value.preview.sha256;
        const start=await exec("node",[helper,appHome(),sha,"begin"],{timeout:10000});
        if(start.code!==0)throw new Error("Cannot start preview cache transfer");
        const ticket=JSON.parse(start.stdout).ticket;
        let cached;
        try{
          for(let offset=0;offset<value.preview.base64.length;offset+=12000){
            const chunk=await exec("node",[helper,appHome(),sha,"append",ticket,String(offset/12000),value.preview.base64.slice(offset,offset+12000)],{timeout:10000});
            if(chunk.code!==0)throw new Error("Preview transfer failed");
          }
          cached=await exec("node",[helper,appHome(),sha,"finish",ticket],{timeout:10000});
        }catch(error){await exec("node",[helper,appHome(),sha,"abort",ticket],{timeout:10000}).catch(()=>{});throw error;}
        if(cached.code!==0)throw new Error("Cannot cache verified preview");
        if(!this.resourceTargetIsCurrent(row,source,key))return;
        this.resourcePreview={key,kind:"png",name:item.name,path:JSON.parse(cached.stdout).path,width:value.preview.width,height:value.preview.height};
      }else{this.resourceText?.release();this.resourceText=EditorState.new({language:"md",readonly:true,value:value.preview.text});this.resourcePreview={key,kind:"text",name:item.name};}
      this.resourcesMessage="Verified preview; native source remains separate.";
    }catch(error){this.resourcesMessage=error.message;this.resourcePreview=null;}finally{this.actionBusy=false;cx.notify();}
  }
  async openResourceDocument(row,item,cx){
    if(this.actionBusy)return;
    const source=this.source(),key=this.resourceKey(row,source);
    this.actionBusy=true;this.resourcesMessage="Verifying report…";cx.notify();
    try {
      const {document}=await firstmateAction(source,{action:"resource_document",task:row.id,generation:row.generation,
        root:row.worktree,key:item.key,sha256:item.sha256},()=>this.source());
      if(!this.resourceTargetIsCurrent(row,source,key))return;
      const copy=await cachePreviewBytes(document,document.ext);
      if(!this.resourceTargetIsCurrent(row,source,key))return;
      this.resourcesMessage="Report verified.";
      this.openAttachmentPreview(item,{documentPath:copy.path});
    }catch(error){if(this.resourceTargetIsCurrent(row,source,key))this.resourcesMessage=error.message;}
    finally{this.actionBusy=false;cx.notify();}
  }
  openAttachmentPreview(item,snapshot){
    openOverlay({mod:"smart-mate-preview",kind:"window",key:"smartmate-file-preview",width:0.88,height:0.81,
      props:{path:item.path,snapshot}});
  }
  async loadGallery(row,pages,page,cx){
    if(this.actionBusy)return;
    const source=this.source(),key=this.resourceKey(row,source);
    const cards=pages[page].map(item=>({item}));
    const gallery={key,cards,page};
    const current=()=>this.resourceGallery===gallery&&this.resourceTargetIsCurrent(row,source,key);
    this.resourceGallery=gallery;this.actionBusy=true;cx.notify();
    try {
      const response=await firstmateAction(source,{action:"resource_gallery",task:row.id,generation:row.generation,
        root:row.worktree,items:cards.map(({item})=>({key:item.key,sha256:item.sha256}))},()=>this.source());
      for(const card of cards){
        if(!current())return;
        const entry=response.gallery.find(entry=>entry.key===card.item.key);
        try {
          if(!entry||entry.error)throw Error(entry?.error??"Thumbnail unavailable.");
          const snapshot=await cachePreviewBytes(entry,entry.ext);
          if(!current())return;
          card.snapshot=snapshot;
        }catch(error){card.error=error.message;}
        cx.notify();
      }
    }catch(error){if(current())for(const card of cards)card.error=error.message;}
    finally{this.actionBusy=false;cx.notify();}
  }
  galleryView(row,resources,key,t){
    const items=resources.items.filter(item=>/\.(png|jpe?g|webp)$/i.test(item.path));
    const gallery=this.resourceGallery?.key===key?this.resourceGallery:null;
    if(!items.length)return div();
    const pages=[];
    let bytes=0;
    for(const item of items){
      if(!pages.length||pages.at(-1).length===8||bytes+item.size>5*1024*1024){pages.push([]);bytes=0;}
      pages.at(-1).push(item);bytes+=item.size;
    }
    const page=Math.min(gallery?.page??0,pages.length-1);
    const load=(index,cx)=>cx.spawn(taskCx=>this.loadGallery(row,pages,index,taskCx));
    return v_flex().gap(6)
      .child(h_flex().gap(4).flex_wrap()
        .child(this.button("open-contact-sheet",gallery?"Refresh thumbnails":"Load screenshot gallery",(_event,cx)=>load(page,cx),t).disabled(this.actionBusy))
        .when(Boolean(gallery)&&pages.length>1,el=>el
          .child(this.button("gallery-prev","Previous",(_event,cx)=>load(page-1,cx),t).disabled(this.actionBusy||page===0))
          .child(div().text_size(10).text_color(t.muted).child(String(page+1)+" / "+pages.length))
          .child(this.button("gallery-next","Next",(_event,cx)=>load(page+1,cx),t).disabled(this.actionBusy||page+1>=pages.length))))
      .when(Boolean(gallery),el=>el.child(h_flex().gap(5).flex_wrap().items_start().children(gallery.cards.map(({item,snapshot,error},index)=>{
        const scale=snapshot?Math.min(130/snapshot.width,85/snapshot.height):1;
        return v_flex().id("thumbnail-"+index).w(143).p(5).gap(4).bg(t.background).rounded(4)
          .child(div().truncate().text_size(11).tooltip(item.path).child(item.name))
          .when(Boolean(snapshot),card=>card.child(div().id("thumbnail-open-"+index).cursor_pointer()
            .on_click(()=>this.openAttachmentPreview(item,snapshot))
            .child(image(snapshot.path).w(snapshot.width*scale).h(snapshot.height*scale))))
          .when(!snapshot,card=>card.child(div().text_size(10).text_color(t.muted).whitespace_normal()
            .child(error??"Loading…")))
          .child(this.button("thumbnail-source-"+index,"Copy host path",(_event,cx)=>cx.write_to_clipboard(item.path),t));
      }))));
  }
  resourcesView(row,config,t){
    const key=this.resourceKey(row,config),resources=this.taskResources?.key===key?this.taskResources:null;
    const preview=this.resourcePreview?.key===key?this.resourcePreview:null;
    return v_flex().gap(7).min_w(0).flex_none()
      .child(this.button("task-resources","Refresh reports / artifacts",(_e,cx)=>cx.spawn(taskCx=>this.loadResources(row,taskCx)),t).disabled(this.actionBusy))
      .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(this.resourcesKey===key?this.resourcesMessage??"":""))
      .when(Boolean(resources),el=>el
        .when(Boolean(resources.data),content=>content.child(v_flex().gap(3).children(Object.entries(resources.data).map(([name,value])=>
          div().text_size(11).whitespace_normal().child(`${name}: ${value}`)))))
        .when(resources.warnings.length>0,content=>content.child(div().text_size(10).text_color(t.blocked).whitespace_normal().child(resources.warnings.join("\n"))))
        .when(!resources.items.length,content=>content.child(div().text_size(11).text_color(t.muted).child("No task-bound reports or artifacts available.")))
        .child(this.galleryView(row,resources,key,t))
        .children(resources.items.map((item,index)=>v_flex().gap(5).p(8).bg(t.background).rounded(4).flex_none()
          .child(div().text_size(12).whitespace_normal().child(item.name))
          .child(div().text_size(10).text_color(t.muted).child(`${item.kind}${item.app?" · "+item.app:""} · ${item.size} bytes`))
          .child(div().text_size(10).text_color(t.dim).tooltip(item.sha256).child("SHA-256 "+item.sha256.slice(0,12)))
          .child(h_flex().gap(5).flex_wrap()
            .child(/\.(pdf|html?)$/i.test(item.path)
              ?this.button("resource-preview-"+index,"Open report",(_e,cx)=>cx.spawn(taskCx=>this.openResourceDocument(row,item,taskCx)),t).disabled(this.actionBusy)
              :this.button("resource-preview-"+index,"Preview",(_e,cx)=>cx.spawn(taskCx=>this.previewResource(row,item,taskCx)),t).disabled(this.actionBusy||item.size>512*1024))
            .child(this.button("resource-copy-"+index,"Copy host path",(_e,cx)=>cx.write_to_clipboard(item.path),t))))))
      .when(preview?.kind==="text",el=>el.child(Editor.new(this.resourceText).h(220).flex_none().text_size(11)))
      .when(preview?.kind==="png",el=>{
        const scale=Math.min(280/preview.width,400/preview.height);
        return el.child(image(preview.path).w(preview.width*scale).h(preview.height*scale));
      })
      .when(Boolean(preview),el=>el.child(this.button("resource-expanded-preview","Open full preview",()=>{
        const snapshot=preview.kind==="png"?{path:preview.path,width:preview.width,height:preview.height}:{text:this.resourceText.value()};
        const label=preview.name??"Attachment";
        const extension=preview.kind==="png"?".png":".md";
        openOverlay({mod:"smart-mate-preview",kind:"window",key:"smartmate-file-preview",width:0.88,height:0.81,
          props:{path:label.endsWith(extension)?label:label+extension,snapshot}});
      },t)));
  }
  deliveryKey(row,source){return JSON.stringify([this.resourceKey(row,source),this.reviewKey(row,source),source?.session]);}
  deliveryReviewKey(row,source){return JSON.stringify([sourceIdentity(source),source?.session,row.id,row.generation,row.worktree]);}
  recentDeliveryFiles(){
    try{return JSON.parse(localStorage.getItem("delivery-recent-files")??"{}")??{};}
    catch{return {};}
  }
  async openDeliveryDiff(row,result,path,cx){
    if(this.actionBusy||!result?.git?.diff_paths?.includes(path))return;
    const source=this.source(),key=this.deliveryKey(row,source);
    const current=()=>this.mode==="delivery"&&this.delivery===result&&result.key===key&&
      this.selected===row.id&&this.resourceTargetIsCurrent(row,source)&&Date.now()-result.at<90000;
    if(!current()){this.deliveryMessage="Refresh delivery evidence before opening a diff.";cx.notify();return;}
    this.actionBusy=true;this.deliveryPatch=null;this.deliveryMessage="Reading file diff…";cx.notify();
    try{
      const {diff}=await firstmateAction(source,{action:"delivery_diff",task:row.id,generation:row.generation,
        root:row.worktree,head:result.git.head,base:result.git.base,path},()=>this.source());
      if(!current())return;
      if(diff?.head!==result.git.head||diff.path!==path||diff.base!==(result.git.base??result.git.head))throw new Error("Diff revision mismatch; refresh delivery evidence.");
      this.deliveryPatch={result,path,text:diff.text};
      const entries=this.recentDeliveryFiles(),recentKey=this.deliveryReviewKey(row,source);
      localStorage.setItem("delivery-recent-files",JSON.stringify(Object.fromEntries([...Object.entries(entries).filter(([id])=>id!==recentKey),[recentKey,path]].slice(-24))));
      this.deliveryMessage="Current worktree diff against "+diff.base.slice(0,12)+".";
    }catch(error){if(current())this.deliveryMessage=error.message;}finally{this.actionBusy=false;cx.notify();}
  }
  async refreshDelivery(row,cx){
    if(this.actionBusy)return;
    const source=this.source(),key=this.deliveryKey(row,source);this.actionBusy=true;
    const baseline=(shared("smartmate.deliveryReviews")??{})[this.deliveryReviewKey(row,source)];
    const result={key,errors:{},at:Date.now()};this.deliveryMessage="Reading Git, PR, validation, resources and jobs…";cx.notify();
    const current=()=>sourceIdentity(source)===sourceIdentity(this.source())&&this.selected===row.id&&taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),this.source()).rows.some(item=>this.deliveryKey(item,this.source())===key);
    try{
      for(const [section,request] of [["git",{action:"delivery_git",root:row.worktree,base:baseline?.head??null}], ["review",{action:"review_evidence",url:row.pr??null,recorded_head:row.prHead??null}], ["resources",{action:"resources",root:row.worktree}], ["jobs",{action:"runbook_list"}]]){
        if(!current())throw new Error("Task changed. Reopen the delivery summary.");
        try{const value=await firstmateAction(source,{...request,task:row.id,generation:row.generation},()=>this.source());result[section]=value[section];}
        catch(error){result.errors[section]=error.message;}
      }
      if(!current())throw new Error("Task changed during delivery read.");
      result.at=Date.now();this.delivery=result;this.deliveryMessage="Delivery evidence refreshed. Completion is not inferred.";
      this.observeTask(row,{...(result.review?{validationFailed:Boolean(result.review.pr?.counts?.failed||["failed","failure","error"].includes(result.review.validation?.state))}:{}),...(Array.isArray(result.jobs)?{failedJobs:result.jobs.filter(job=>job.root===row.worktree&&job.state.stage==="failed").map(job=>job.id)}:{})});
    }catch(error){this.deliveryMessage=error.message;}finally{this.actionBusy=false;cx.notify();}
  }
  deliveryView(row,config,t){
    const result=this.delivery?.key===this.deliveryKey(row,config)?this.delivery:null;
    const stale=!result||Date.now()-result.at>=90000,git=result?.git,pr=result?.review?.pr;
    const reviewKey=this.deliveryReviewKey(row,config);
    const baseline=(shared("smartmate.deliveryReviews")??{})[reviewKey];
    const observation=result?deliveryObservation(result):null;
    const recent=this.recentDeliveryFiles()[reviewKey];
    const patch=this.deliveryPatch?.result===result?this.deliveryPatch:null;
    const field=(label,value)=>v_flex().gap(3).flex_none().child(div().text_size(10).text_color(t.muted).child(label)).child(div().text_size(11).whitespace_normal().child(value));
    return v_flex().px(12).pb(12).gap(9).flex_1().min_h(0).overflow_y_scrollbar()
      .child(this.button("delivery-back","← Back to task",(_e,cx)=>{this.mode="tasks";cx.notify();},t))
      .child(div().text_size(14).font_semibold().whitespace_normal().child("Delivery summary · "+row.title))
      .child(this.button("delivery-refresh","Refresh delivery evidence",(_e,cx)=>cx.spawn(taskCx=>this.refreshDelivery(row,taskCx)),t).disabled(this.actionBusy))
      .child(div().text_size(11).text_color(t.muted).whitespace_normal().child(this.deliveryMessage??"Read the current evidence explicitly. No run, publication or merge is triggered."))
      .child(field("OBSERVATION",result?(stale?"Stale · ":"Recent · ")+new Date(result.at).toISOString():"Not read yet"))
      .when(Boolean(observation),el=>el
        .child(field("SINCE LAST DELIVERY REVIEW",deliveryDifferences(baseline,observation,git).join("\n")))
        .child(this.button("delivery-reviewed","Mark delivery reviewed",(_e,cx)=>{
          const source=this.source();
          if(this.delivery!==result||this.selected!==row.id||Date.now()-result.at>=90000||
            !taskBoard(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),source).rows.some(item=>this.deliveryKey(item,source)===result.key))return;
          const reviews=shared("smartmate.deliveryReviews")??{};
          const prior=reviews[reviewKey];
          const saved={...observation,head:observation.head??prior?.head??null,
            checks:observation.checks??prior?.checks??null,pr:observation.checks?observation.pr:prior?.pr??null,
            artifacts:observation.artifacts??prior?.artifacts??null};
          setShared("smartmate.deliveryReviews",Object.fromEntries([...Object.entries(reviews).filter(([id])=>id!==reviewKey),[reviewKey,saved]].slice(-24)));
          cx.notify();
        },t).disabled(stale||!(observation?.head||observation?.checks||observation?.artifacts))))
      .child(field("GIT",git?git.branch+" · "+git.head+" · "+git.changed+" changed path(s)":"Unknown / unavailable"))
      .when(Boolean(git),el=>el.child(field("WORKTREE CHANGES",git.paths.join("\n")||"No changed paths observed")))
      .when(Boolean(git?.diff_paths?.length),el=>el
        .child(field("FILE DIFFS",git.base?"Compared with the reviewed baseline":"Compared with the observed HEAD"))
        .when(git.diff_paths.includes(recent),view=>view.child(this.button("delivery-resume-diff","Resume diff · "+recent,(_e,cx)=>cx.spawn(taskCx=>this.openDeliveryDiff(row,result,recent,taskCx)),t).disabled(stale||this.actionBusy)))
        .children(git.diff_paths.map((path,index)=>this.button("delivery-file-"+index,path,(_e,cx)=>cx.spawn(taskCx=>this.openDeliveryDiff(row,result,path,taskCx)),t).disabled(stale||this.actionBusy))))
      .when(Boolean(patch)&&!stale,el=>el.child(field(patch.path,patch.text||"No diff available for this file.")))
      .when(Boolean(git?.truncated),el=>el.child(field("LIMIT","Only the first 80 changed paths are shown.")))
      .child(field("PR / REVISION",pr?pr.state+" · "+pr.title+" · "+(pr.revision_matches===true&&git?.head===pr.head?"PR, recorded task and observed worktree revisions match":"Revision match is not confirmed"):(row.pr?"Recorded link only · "+row.pr:"No PR recorded")))
      .child(field("CHECKS",pr?.checks?.length?pr.counts.passed+" passed · "+pr.counts.failed+" failed · "+pr.counts.pending+" pending · "+pr.counts.unknown+" unknown":"Unknown; no check verdict returned"))
      .child(field("VALIDATION",result?.review?.validation?.source==="run-step"?(result.review.validation.state??"unknown")+" · "+(result.review.validation.detail??""):"No current pipeline verdict"))
      .child(field("REPORTS / ARTIFACTS",result?.resources?result.resources.items.map(item=>item.name+" · "+item.kind).join("\n")||"No verified attachments":"Not read / unavailable"))
      .when(Boolean(result?.resources?.items.length),el=>el.child(this.button("delivery-artifacts","Open task reports / artifacts",(_e,cx)=>{
        setShared("smartmate.artifactIntent",{id:Date.now()+"-delivery",preferTask:true});
        setShared("smartmate.taskView","artifacts");cx.notify();
      },t)))
      .when(Boolean(result?.resources?.warnings?.length),el=>el.child(field("ATTACHMENT WARNINGS",result.resources.warnings.join("\n"))))
      .child(field("RUNBOOK JOBS",result?.jobs?result.jobs.filter(job=>job.root===row.worktree).map(job=>job.label+" · "+job.state.stage+" · exit "+(job.state.exit_code??"unknown")).join("\n")||"No jobs recorded for this worktree":"Not read / unavailable"))
      .children(Object.entries(result?.errors??{}).map(([name,error])=>field(name.toUpperCase()+" UNAVAILABLE",error)))
      .child(div().text_size(10).text_color(t.muted).whitespace_normal().child("This summary is evidence, not a readiness verdict. Cached data expires after 90 seconds; a green check does not establish deployment or delivery."));
  }
  async refreshReview(row,cx){
    if(this.actionBusy)return;
    const source=this.source();if(!source)return;
    const key=this.reviewKey(row,source);this.reviewTaskKey=key;this.actionBusy=true;this.reviewMessage="Reading task revision, PR and validation evidence…";cx.notify();
    try{const value=await firstmateAction(source,{action:"review_evidence",task:row.id,generation:row.generation,url:row.pr??null,recorded_head:row.prHead??null},()=>this.source());
      if(sourceIdentity(source)===sourceIdentity(this.source())&&this.selected===row.id){this.reviewEvidence={key,...value.review};this.observeTask(row,{validationFailed:Boolean(value.review.pr?.counts?.failed||["failed","failure","error"].includes(value.review.validation?.state))});this.reviewMessage="Review evidence refreshed.";}
    }catch(error){this.reviewMessage=error.message;this.reviewEvidence=null;}finally{this.actionBusy=false;cx.notify();}
  }
  reviewView(row,config,t){
    const evidence=this.reviewEvidence?.key===this.reviewKey(row,config)?this.reviewEvidence:null,pr=evidence?.pr;
    return v_flex().gap(7).min_w(0)
      .child(this.button("task-refresh-review","Refresh PR / validation",(_e,cx)=>cx.spawn(taskCx=>this.refreshReview(row,taskCx)),t).disabled(this.actionBusy))
      .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(this.reviewTaskKey===this.reviewKey(row,config)?this.reviewMessage:""))
      .when(Boolean(evidence),el=>el
        .child(div().text_size(11).text_color(t.muted).whitespace_normal().child(evidence.validation?.source==="run-step"
          ?`Validation: ${evidence.validation.state??"unknown"} · ${evidence.validation.detail??""}`
          :"No current pipeline verdict supplied by Firstmate. Agent activity does not prove tests passed."))
        .when(!pr,content=>content.child(div().text_size(11).text_color(t.muted).child("No PR recorded for this task."))))
      .when(Boolean(pr),el=>el
        .child(div().text_size(12).font_semibold().whitespace_normal().child(pr.title))
        .child(div().text_size(11).text_color(t.muted).whitespace_normal().child(`${pr.state} · ${pr.draft?"Draft":"Ready"} · Review: ${pr.review} · Mergeability: ${pr.mergeable}`))
        .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(`Live revision: ${pr.head}\nTask revision: ${pr.recorded_head??"not recorded"}`))
        .when(pr.revision_matches!==true,content=>content.child(div().text_size(11).text_color(t.blocked).whitespace_normal()
          .child(pr.revision_matches===false?"PR revision changed. These checks describe the live PR, not the task's recorded revision.":"No task revision recorded; checks cannot be attributed to a saved task revision.")))
        .child(div().text_size(11).text_color(t.muted).whitespace_normal().child(pr.checks.length
          ?`Checks: ${pr.counts.passed} passed · ${pr.counts.failed} failed · ${pr.counts.pending} pending · ${pr.counts.unknown} unknown`
          :"No checks returned; validation is unknown."))
        .child(div().text_size(10).text_color(t.dim).child(`Observed: ${new Date(pr.observed_at*1000).toISOString()}`))
        .when(pr.checks_omitted,content=>content.child(div().text_size(10).text_color(t.blocked).child("Additional checks omitted by the display limit.")))
        .children(pr.checks.map((check,index)=>v_flex().gap(3).py(4).border_b(1).border_color(t.border).flex_none()
          .child(div().text_size(11).whitespace_normal().child(check.name))
          .child(div().text_size(10).text_color(check.bucket==="failed"?t.blocked:t.muted).child(`${check.status} · ${check.result}`))
          .when(Boolean(safePrUrl(check.url)),content=>content.child(this.button("check-open-"+index,"Open check",(_e,cx)=>cx.open_url(safePrUrl(check.url)),t))))));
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

  async openTaskWorktree(row,config,cx) {
    this.worktreeLaunch=null;
    try {
      const source=this.source(),snapshot=shared("smartmate.snapshot");
      const board=taskBoard(shared("smartmate.fleetSnapshot"),snapshot,source);
      const current=board.rows.find(item=>item.id===row.id&&item.generation===row.generation&&item.worktree===row.worktree);
      if(sourceIdentity(source)!==sourceIdentity(config)||source?.session!==config.session||!current||this.selected!==row.id)
        throw new Error("Task selection changed.");
      const terminal=boardAddress(current,snapshot,source);
      const matches=terminal?panes().filter(item=>item.terminal===terminal):[];
      if(matches.length!==1)throw new Error("A unique live worker pane is required.");
      const pane=matches[0],allSpaces=spaces();
      const space=allSpaces.find(item=>item.machine===source.machine&&item.tabs.some(tab=>tab.id===pane.tab));
      const target=resolveTarget({focus:{space:space?.id,tab:pane.tab,pane:pane.pane,terminal},spaces:allSpaces,panes:matches,
        machines:machines(),terminals:terminals(),snapshot},props()??{});
      if(target.taskId!==row.id||target.folder!==row.worktree)throw new Error("Worker worktree identity changed.");
      const result=await exec("node",[`${appHome()}/mods/smart-mate-board/launch-code.mjs`,target.command,...target.args],{timeout:15000});
      if(result.code!==0)throw new Error("VS Code launcher failed.");
    }catch(error){this.worktreeLaunch={key:this.deliveryReviewKey(row,config),message:error.message};}
    finally{cx.notify();}
  }

  detail(row,board,config,t) {
    const field=(label,value)=>v_flex().gap(3).flex_none().min_w(0)
      .child(div().text_size(10).text_color(t.dim).child(label))
      .child(div().text_size(11.5).whitespace_normal().child(String(value)));
    const section=(label,content)=>v_flex().gap(5).p(10).rounded(5).bg(t.chrome).flex_none().min_w(0)
      .child(div().text_size(10).font_semibold().text_color(t.muted).child(label)).child(content);
    return v_flex().id("smartmate-task-detail").px(12).pb(12).gap(10).flex_1().min_h(0).overflow_y_scrollbar()
      .child(h_flex().gap(6).flex_wrap()
        .child(this.button("smartmate-task-back","← Back to tasks",(_event,cx)=>{this.selected=null;cx.notify();},t))
        .child(this.button("task-collapse","Collapse task panel",()=>run("smart-mate-chrome.tasks"),t)))
      .child(div().text_size(14).font_semibold().whitespace_normal().child(row.title))
      .child(div().text_size(10).text_color(t.muted).whitespace_normal().child(row.id))
      .child(h_flex().gap(6).flex_wrap().children([
        this.worker(row,config,t),
        this.button("task-open-worktree","Open in VS Code",(_e,cx)=>cx.spawn(taskCx=>this.openTaskWorktree(row,config,taskCx)),t)
          .disabled(!boardAddress(row,shared("smartmate.snapshot"),config)),
        this.button("task-copy-worktree","Copy worktree path",(_e,cx)=>cx.write_to_clipboard(row.worktree),t).disabled(!row.worktree),
        this.button("task-open-artifacts","Open artifacts",(_e,cx)=>{
          setShared("smartmate.artifactIntent",{id:Date.now()+"-detail",preferTask:true});
          setShared("smartmate.taskView","artifacts");cx.notify();
        },t),
        this.button("task-pin",this.isPinned(row)?"Unpin task":"Pin task",(_e,cx)=>{this.remember(row,"task",null,true);cx.notify();},t),
        this.button("smartmate-copy-task","Copy task ID",(_event,cx)=>cx.write_to_clipboard(row.id),t),
      ]).when(Boolean(safePrUrl(row.pr)),el=>el.child(this.button("smartmate-task-pr","Open PR",(_event,cx)=>cx.open_url(safePrUrl(row.pr)),t))))
      .when(this.worktreeLaunch?.key===this.deliveryReviewKey(row,config),el=>el.child(div().text_size(11).text_color(t.blocked).whitespace_normal().child(this.worktreeLaunch.message)))
      .child(this.button("task-delivery","Delivery summary",(_e,cx)=>{this.mode="delivery";this.deliveryMessage="";cx.notify();},t))
      .child(this.button("task-history","History",(_e,cx)=>{this.mode="history";this.selected=null;cx.spawn(taskCx=>this.loadHistory(row,taskCx));cx.notify();},t))
      .when(Boolean(row.reason),el=>el.child(div().text_size(11).text_color(t.blocked).whitespace_normal().child(row.reason)))
      .child(section("CURRENT OBSERVATION",v_flex().gap(7)
        .child(field("Task state",labels[row.status]??row.status??"Unknown"))
        .child(field("Source",row.stateSource==="none"?"No current worker observation":row.stateSource))
        .when(Boolean(row.activity),el=>el.child(field("Core activity (separate observation)",labels[row.activity]??row.activity)))
        .when(Boolean(row.stateDetail),el=>el.child(field("Detail",row.stateDetail)))
        .when(Boolean(row.backlogState),el=>el.child(field("Backlog",row.backlogState.replaceAll("_"," "))))
        .when(Boolean(row.completion),el=>el.child(div().text_size(11).text_color(t.muted).whitespace_normal().child(row.completion)))))
      .child(section("PR / VALIDATION",this.reviewView(row,config,t)))
      .child(section("REPORTS / ARTIFACTS / DATA",this.resourcesView(row,config,t)))
      .child(section("WORKTREE RUNBOOKS",this.runbooksView(row,config,t)))
      .child(section("APPLICATION PREVIEW",this.previewsView(row,config,t)))
      .when(Boolean(row.holdReason||row.decisions?.length),el=>el.child(section("DECISIONS / HOLDS",v_flex().gap(8)
        .when(Boolean(row.holdReason),content=>content.child(field("Recorded question / reason (up to 8,000 characters)",row.holdReason)))
        .when(Boolean(row.holdKind),content=>content.child(field("Hold kind",row.holdKind)))
        .when(Boolean(row.holdBucket),content=>content.child(field("Hold classification",holdLabels[row.holdBucket]??row.holdBucket)))
        .when(Boolean(row.holdUntil),content=>content.child(field("Deferred until",row.holdUntil)))
        .children((row.decisions??[]).map(decision=>field(decision.key||decision.verb||"Open decision",decision.summary||"No question text recorded")))
        .when(row.holdKind==="captain"&&row.group!=="completed",content=>content.child(this.decisionForm(row,config,t)))
        .when(row.holdKind!=="captain",content=>content.child(div().text_size(10).text_color(t.muted).whitespace_normal().child("Worker decision events are view-only here. Respond through Firstmate."))))))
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
    const preferenceKey=this.preferenceKeyFor(config);
    if(preferenceKey!==this.preferenceKey){this.preferenceKey=preferenceKey;this.sourceKey=key;this.selected=null;this.filter="attention";this.search.set_value("");this.mode="tasks";this.inbox=null;this.actionMessage="";this.decisionMessage="";this.reviewMessage="";this.decisionPreview=null;this.inboxAttempt=null;
      this.historyResult=null;this.historyId.set_value("");try{const draft=JSON.parse(localStorage.getItem(this.draftKey())??"null");this.inboxAttempt=draft?.attempt??null;this.requestEditor.set_value(draft?.text??"");}catch{this.requestEditor.set_value("");}
      const saved=(shared("smartmate.boardViews")??{})[preferenceKey];
      if(saved){this.filter=taskGroups.some(([id])=>id===saved.filter)?saved.filter:"attention";this.selected=typeof saved.selected==="string"?saved.selected:null;this.search.set_value(typeof saved.query==="string"?saved.query:"");setShared("smartmate.taskProjectSelection",{source:key,project:typeof saved.project==="string"?saved.project:""});}
      else setShared("smartmate.taskProjectSelection",{source:key,project:""});
    }
    const board=taskBoard(fleet,runtime,config),fresh=fleetFresh(fleet,config);
    if(shared("smartmate.taskView")==="artifacts")return this.artifactsPage(board,config,fresh,t);
    const open=shared("smartmate.taskOpenRequest");
    if(open?.source===sourceIdentity(config)&&board.rows.some(row=>row.id===open.id)){this.selected=open.id;setShared("smartmate.taskOpenRequest",null);}
    const sourceMatches=Boolean(config&&fleet?.machine===config.machine&&fleet.home===config.home);
    const reading=Boolean(config&&shared("smartmate.fleetReading")===key);
    const selected=board.rows.find(row=>row.id===this.selected);
    if(selected&&this.lastRecent!==sourceIdentity(config)+selected.id){this.lastRecent=sourceIdentity(config)+selected.id;this.remember(selected);}
    const selection=shared("smartmate.taskProjectSelection");
    const project=selection?.source===key?selection.project:"";
    this.saveBoardPreferences(config,project);
    const compact=Boolean((shared("smartmate.compactViews")??{})[focused()?.space]);
    const matching=filterTasks(board.rows,this.search.value(),project);
    const changes=catchupChanges(board,(shared("smartmate.reviewBaselines")??{})[sourceIdentity(config)]);
    const visible=matching.filter(row=>row.group===this.filter);
    this.listRows=visible;this.cursor=Math.max(0,Math.min(this.cursor??0,visible.length-1));
    const statusColor=row=>row.group==="attention"?t.blocked:row.group==="completed"?t.done:row.group==="in_progress"?t.working:t.muted;
    return v_flex().track_focus(this.handle).on_key_down((event,cx)=>this.keyDown(event,cx)).size_full().min_h(0).min_w(0).bg(t.surface).text_color(t.foreground)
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
      .when(Boolean(config)&&this.mode==="tasks"&&!selected,el=>el.child(h_flex().px(12).pb(7)
        .gap(5).flex_wrap()
        .child(this.button("smartmate-new-request","Inbox / New request",(_e,cx)=>{this.mode="inbox";cx.spawn(taskCx=>this.loadInbox(taskCx));cx.notify();},t))
        .child(this.button("smartmate-catchup",`Since last review (${changes.length})`,(_e,cx)=>{this.mode="catchup";cx.notify();},t))))
      .when(Boolean(config)&&this.mode==="tasks"&&!selected,el=>el.child(h_flex().px(12).pb(7)
        .child(this.button("smartmate-all-homes","All homes / secondmates",(_e,cx)=>{this.mode="homes";cx.notify();},t))))
      .when(Boolean(config)&&this.mode==="tasks"&&!selected,el=>el.child(h_flex().px(12).pb(7).gap(5).flex_wrap().flex_none()
        .child(this.button("attention-center","Attention center",(_e,cx)=>{this.mode="attention";cx.notify();},t))
        .child(this.button("saved-items","Favorites / Recent",(_e,cx)=>{this.mode="saved";cx.notify();},t))
        .child(this.button("more-tools","More…",(_e,cx)=>{this.mode="more";cx.notify();},t))))
      .when(Boolean(config)&&(!fresh||reading),el=>el.child(div().mx(12).mb(8).p(8).rounded(4).bg(t.chrome)
        .text_size(10.5).text_color(t.muted).whitespace_normal()
        .child(reading?"Refreshing official backlog… Last observation remains visible."
          :sourceMatches&&fleet.error?fleet.error:"Official backlog is stale or unavailable. Refresh to retry.")))
      .when(Boolean(config)&&board.warnings.length>0,el=>el.child(div().mx(12).mb(8).text_size(10).text_color(t.blocked)
        .whitespace_normal().child(board.warnings.join(" "))))
      .when(!selected&&this.mode==="tasks",el=>el.child(v_flex().px(12).pb(10).gap(5).flex_none()
        .child(Input.new(this.search).h(30).px(8).rounded(4).bg(t.background).border_1().border_color(t.input).text_size(11).text_color(t.foreground))
        .child(this.button("smartmate-project-filter",`Project: ${project||"All"} ▾`,()=>openOverlay({mod:"smart-mate-project-menu",kind:"popup",width:260,
          props:{source:key,projects:[...new Set(board.rows.map(row=>row.project).filter(Boolean))].sort()}}),t))
        .children([taskGroups.slice(0,2),taskGroups.slice(2)].map(group=>h_flex().gap(5).children(group.map(([id,label])=>
          this.button("smartmate-tasks-"+id,`${label} (${matching.filter(row=>row.group===id).length})`,(_event,cx)=>{
            this.filter=id;this.selected=null;cx.notify();
          },t,this.filter===id).flex_1().min_w(0)))))))
      .when(Boolean(selected)&&!["decision","delivery"].includes(this.mode),el=>el.child(this.detail(selected,board,config,t)))
      .when(Boolean(selected)&&this.mode==="delivery",el=>el.child(this.deliveryView(selected,config,t)))
      .when(Boolean(selected)&&this.mode==="decision",el=>el.child(this.decisionPage(selected,config,t)))
      .when(this.mode==="inbox",el=>el.child(this.inboxView(t)))
      .when(this.mode==="catchup",el=>el.child(this.catchupView(board,config,fresh,t)))
      .when(this.mode==="homes",el=>el.child(this.homesView(t)))
      .when(this.mode==="more",el=>el.child(v_flex().px(12).pb(12).gap(8).flex_1().min_h(0).overflow_y_scrollbar()
        .child(this.button("more-back","← Back to tasks",(_e,cx)=>{this.mode="tasks";cx.notify();},t))
        .children([["history","History lookup"],["diagnostics","Connection diagnostics"],["preferences","View preferences"],["help","Keyboard help"]].map(([mode,label])=>this.button("more-"+mode,label,(_e,cx)=>{this.mode=mode;cx.notify();},t)))))
      .when(this.mode==="help",el=>el.child(this.keyboardHelp(t)))
      .when(this.mode==="preferences",el=>el.child(this.preferencesView(t)))
      .when(this.mode==="diagnostics",el=>el.child(this.diagnosticsView(config,t)))
      .when(this.mode==="saved",el=>el.child(this.savedView(board,t)))
      .when(this.mode==="attention",el=>el.child(this.attentionView(board,config,fresh,t)))
      .when(this.mode==="history",el=>el.child(this.historyView(t)))
      .when(!selected&&this.mode==="tasks",el=>el.child(v_flex().id("smartmate-task-list").track_scroll(this.listScroll).px(12).pb(10).gap(6).flex_1().min_h(0).overflow_y_scrollbar()
        .children(visible.map((row,index)=>v_flex().id("task-"+row.id).p(compact?6:10).gap(compact?3:6).flex_none().rounded(5).border_1().border_color(this.handle?.is_focused()&&index===this.cursor?t.accent:t.border).bg(this.handle?.is_focused()&&index===this.cursor?t.selected:t.chrome)
          .hover(item=>item.bg(t.hover)).cursor_pointer().accessibility_label("Task details: "+row.title)
          .on_click((_event,cx)=>{this.selected=row.id;this.cursor=index;this.handle.focus();cx.notify();})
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
