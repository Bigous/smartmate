import { View, div, svg } from "gpui-kit";
import { h_flex, ScrollHandle } from "gpui-base";
import { spaces, panes, focused, machines, terminals, shared, props, theme, run, layout,
  openOverlay, checking, nextCommand, setShared, setWindowTitle, window, settings, exec, appHome, readTextFile, home } from "herdr";
import { resolveEditorTarget } from "./target.js";
import { taskSource, sourceIdentity, attentionSummary, logicalPanel } from "./tasks.js";
import { firstmatePanel, firstmateRepository } from "./repository.js";

function find(node,id) { if(!node)return null;if(node.id===id)return node;for(const child of node.children??[]){const result=find(child,id);if(result)return result;} }
const panels=[ ["tasks","Tasks","tasks"], ["files","Files","files"], ["edit","Editor","edit"],
  ["changes","Changes","changes"], ["review","Review","review"], ["data","Data","data"], ["artifacts","Artifacts","artifacts"] ];

export default class SmartMateChrome extends View {
  width=1200;
  autoCollapsed=false;
  manualSidebar=false;
  init(_props,cx) {
    this.scroll=ScrollHandle.new();
    if(checking())return;
    this.autoCollapsed=Boolean(shared("smartmate.sidebarAuto"));
    this.manualSidebar=Boolean(shared("smartmate.sidebarManual"));
    setWindowTitle("SmartMate");
    this.updateDue=0;
    cx.timer.every(1500,timerCx=>this.checkForUpdate(timerCx));
    this.checkForUpdate(cx);
    this.refreshRepository(cx);
    cx.timer.every(500,timerCx=>{
      this.refreshRepository(timerCx);this.workspacePreferences();this.responsive();timerCx.notify();
    });
    if(find(layout(),"panel-body")?.active==="tools"&&shared("smartmate.toolSection")==="artifacts"){
      setShared("smartmate.taskView","artifacts");
      setShared("smartmate.artifactIntent",{id:Date.now()+"-migrated",preferTask:false});
      run("layout.select",{stack:"panel-body",child:"tasks"});
    }
    cx.spawn(async taskCx=>{for(;;){const command=await nextCommand();
      if(panels.some(([id])=>id===command))this.toggle(command);
      if(command==="diagnostics"){
        if(!this.firstmateActive())continue;
        const body=find(layout(),"panel-body"),panel=find(layout(),"panel");
        if(panel?.hidden||body?.active!=="tasks"||shared("smartmate.taskView")==="artifacts")this.toggle("tasks");
        run("smart-mate-board.diagnostics");
      }
      if(command==="sidebar")this.sidebar();
      if(command==="update")this.showUpdate();
      if(command==="motion")setShared("smartmate.reducedMotion",!shared("smartmate.reducedMotion"));
      taskCx.notify();
    }});
  }
  repositoryLocation(){
    const focus=focused(),space=spaces().find(item=>item.id===focus?.space);
    if(!space)return null;
    const allPanes=panes();
    const pane=allPanes.find(item=>item.pane===focus?.pane);
    const terminal=allPanes.find(item=>item.tab===focus?.tab&&item.terminal&&item.cwd);
    const cwd=pane?.cwd||terminal?.cwd||space.folder||focus?.cwd;
    return cwd?{cwd,machine:space.machine??null}:null;
  }
  firstmateActive(){
    const location=this.repositoryLocation();
    return Boolean(location&&this.repository?.key===JSON.stringify(location)&&this.repository.firstmate);
  }
  refreshRepository(cx){
    const location=this.repositoryLocation();
    if(!location){this.repository=null;return;}
    const key=JSON.stringify(location);
    if(this.repository?.key===key&&this.repository.until>Date.now())return;
    const probe={key,until:Date.now()+30000,firstmate:this.repository?.key===key&&this.repository.firstmate};
    this.repository=probe;
    cx.spawn(async cx=>{
      try{
        const options={cwd:location.cwd,on:location.machine,timeout:5000};
        const origin=await exec("git",["remote","get-url","origin"],options);
        const folder=origin.code===0?null:await exec("git",["rev-parse","--show-toplevel"],options);
        if(this.repository!==probe||JSON.stringify(this.repositoryLocation())!==key)return;
        probe.firstmate=(origin.code===0||folder?.code===0)&&firstmateRepository(
          origin.code===0?origin.stdout:"",folder?.stdout??"",props()?.firstmateRepositoryNames);
      }catch{
        if(this.repository===probe)probe.firstmate=false;
      }
      if(this.repository===probe)cx.notify();
    });
  }
  showUpdate(){
    const candidate=this.updateCandidate();
    if(!candidate||candidate.latest.commit===shared("smartmate.updateApplied"))return;
    openOverlay({mod:"smart-mate-update",kind:"dialog",modal:true,width:0.55,height:0.65,props:{candidate}});
  }
  updateCandidate(){
    const replacement=shared("smartmate.updateReplacement");
    if(replacement&&replacement.previous===this.availableUpdate?.latest.commit)return replacement.candidate;
    return this.availableUpdate;
  }
  checkForUpdate(cx){
    if(this.updateChecking)return;
    const now=Date.now(), due=now>=this.updateDue;
    const pending=shared("smartmate.updateRequest");
    if(!due&&(!pending||pending.head===shared("smartmate.updateApplied")))return;
    this.updateChecking=true;
    if(due)this.updateDue=now+30*60*1000;
    cx.spawn(async taskCx=>{
      try{
        if(pending){
          const bytes=await readTextFile(appHome()+"/.smartmate-update.json");
          const receipt=bytes?JSON.parse(bytes):null;
          if(receipt?.request===pending.id&&receipt.stage==="done"){
            this.availableUpdate=null;
            setShared("smartmate.updateApplied",pending.head);
          }
          if(receipt?.request===pending.id&&receipt.stage==="superseded"&&shared("smartmate.updateRequest")?.id===pending.id){
            setShared("smartmate.updateReplacement",{id:pending.id,previous:pending.head,
              candidate:receipt.candidate??null,message:receipt.message});
            setShared("smartmate.updateRequest",null);
          }
          if(now-pending.at>180000&&shared("smartmate.updateRequest")?.id===pending.id)setShared("smartmate.updateRequest",null);
        }
        if(!due)return;
        const result=await exec("node",[appHome()+"/mods/smart-mate-update/update.mjs","check"],{timeout:60000});
        if(result.code===0){
          this.availableUpdate=JSON.parse(result.stdout);
        }
      }catch{ /* Keep the previous result during a transient lookup failure. */ }
      finally{this.updateChecking=false;taskCx.notify();}
    });
  }
  workspacePreferences(){
    const key=focused()?.space;if(!key)return;
    const all=shared("smartmate.workspaceViews")??{},root=layout(),panel=find(root,"panel"),sidebar=find(root,"sidebar"),body=find(root,"panel-body");
    if(!panel||!sidebar||!body)return;
    if(this.workspaceKey!==key){
      this.workspaceKey=key;this.preferenceRestoring=Date.now()+1000;
      this.restoreTaskPanel=false;
      const saved=all[key];if(!saved)return;
      if(Number.isFinite(saved.panelWidth))run("layout.resize",{id:"panel",px:Math.max(280,Math.min(600,saved.panelWidth))});
      if(Number.isFinite(saved.sidebarWidth))run("layout.resize",{id:"sidebar",px:Math.max(200,Math.min(480,saved.sidebarWidth))});
      if(["tasks","files","changes","tools"].includes(saved.child))run("layout.select",{stack:"panel-body",child:saved.child});
      if(["edit","review","data"].includes(saved.tool))setShared("smartmate.toolSection",saved.tool);
      setShared("smartmate.taskView",saved.taskView==="artifacts"?"artifacts":"tasks");
      this.restoreTaskPanel=!saved.hidden&&saved.child==="tasks"&&!this.firstmateActive();
      run(saved.hidden||this.restoreTaskPanel?"layout.hide":"layout.show",{id:"panel"});
      this.sidebarState(false,false);run(saved.sidebarHidden?"layout.hide":"layout.show",{id:"sidebar"});
      return;
    }
    if(Date.now()<this.preferenceRestoring)return;
    if(this.restoreTaskPanel&&body.active==="tasks"&&this.firstmateActive()){
      this.restoreTaskPanel=false;run("layout.show",{id:"panel"});return;
    }
    if(!panel.hidden&&body.active==="tasks"&&!this.firstmateActive()){
      run("layout.hide",{id:"panel"});return;
    }
    const saved={panelWidth:panel.size?.px,sidebarWidth:sidebar.size?.px,hidden:Boolean(panel.hidden),sidebarHidden:Boolean(sidebar.hidden),child:body.active,tool:shared("smartmate.toolSection")??"edit",taskView:shared("smartmate.taskView")??"tasks"};
    if(JSON.stringify(all[key])!==JSON.stringify(saved))setShared("smartmate.workspaceViews",{...all,[key]:saved});
  }
  sidebarState(auto,manual){
    this.autoCollapsed=auto;this.manualSidebar=manual;
    if(shared("smartmate.sidebarAuto")!==auto)setShared("smartmate.sidebarAuto",auto);
    if(shared("smartmate.sidebarManual")!==manual)setShared("smartmate.sidebarManual",manual);
  }
  sidebar(){this.sidebarState(false,true);run("layout.toggle",{id:"sidebar"});}
  responsive(){
    const root=layout(),panel=find(root,"panel"),sidebar=find(root,"sidebar");
    if(!panel||panel.hidden||this.manualSidebar)return;
    const available=this.width-(sidebar?.size?.px??268);
    if(available<720&&!sidebar?.hidden){this.sidebarState(true,false);run("layout.hide",{id:"sidebar"});}
    else if(available>1100&&sidebar?.hidden&&this.autoCollapsed){this.sidebarState(false,false);run("layout.show",{id:"sidebar"});}
  }
  toggle(id) {
    if(firstmatePanel(id)&&!this.firstmateActive())return;
    this.restoreTaskPanel=false;
    const root=layout(), panel=find(root,"panel"), body=find(root,"panel-body");
    const tool=["edit","review","data"].includes(id);
    const selected=logicalPanel(body,shared("smartmate.toolSection")??"edit",shared("smartmate.taskView")??"tasks");
    if(!panel?.hidden&&selected===id&&!(id==="artifacts"&&body?.active==="tools")) {
      const restore=this.autoCollapsed;this.sidebarState(false,true);
      run("layout.hide",{id:"panel"});
      if(restore)run("layout.show",{id:"sidebar"});
      return;
    }
    if(panel?.hidden)this.sidebarState(this.autoCollapsed,false);
    if(this.width-(find(root,"sidebar")?.size?.px??268)<720&&!this.manualSidebar&&!find(root,"sidebar")?.hidden){this.sidebarState(true,false);run("layout.hide",{id:"sidebar"});}
    if(tool)setShared("smartmate.toolSection",id);
    if(id==="tasks"||id==="artifacts")setShared("smartmate.taskView",id);
    if(id==="artifacts")setShared("smartmate.artifactIntent",{id:Date.now()+"-"+Math.random(),preferTask:!panel?.hidden&&selected==="tasks",resume:Boolean(panel?.hidden&&selected==="artifacts")});
    if(id==="tasks"){
      const machine=spaces().find(item=>item.id===focused()?.space)?.machine;
      const source=taskSource(props()??{},machine,shared("smartmate.activeTaskHomes")??{}),seen=shared("smartmate.attentionSeen")??{};
      const summary=attentionSummary(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),source,seen);
      if(summary.fresh)setShared("smartmate.attentionSeen",{...seen,[sourceIdentity(source)]:{keys:summary.keys,at:Date.now()}});
    }
    run("layout.select",{stack:"panel-body",child:id==="artifacts"?"tasks":tool?"tools":id});
    run("layout.show",{id:"panel"});
  }
  render() {
    const t=theme(), space=spaces().find(item=>item.id===focused()?.space);
    const tabs=space?.tabs??[], root=layout(), panel=find(root,"panel"), body=find(root,"panel-body");
    const active=tabs.findIndex(tab=>tab.active);
    if(this.activeTab!==tabs[active]?.id){this.activeTab=tabs[active]?.id;if(active>=0)this.scroll.scroll_to_item(active);}
    const selected=panel?.hidden?null:logicalPanel(body,shared("smartmate.toolSection")??"edit",shared("smartmate.taskView")??"tasks");
    const compact=this.width<1400, w=window();
    const update=this.updateCandidate();
    const source=taskSource(props()??{},space?.machine,shared("smartmate.activeTaskHomes")??{});
    const attention=attentionSummary(shared("smartmate.fleetSnapshot"),shared("smartmate.snapshot"),source,shared("smartmate.attentionSeen")??{});
    const stop=(_event,cx)=>cx.stop_propagation();
    const lightsPadding=w?.platform==="macos"&&!w.fullscreen?76/settings().zoom:0;
    let target, unavailable;
    try{target=resolveEditorTarget({focus:focused(),spaces:spaces(),panes:panes(),machines:machines(),terminals:terminals(),snapshot:shared("smartmate.snapshot"),localHome:home},props()??{});}catch(error){unavailable=error.message;}
    const action=(id,label,icon,callback,on=false,iconOnly=false)=>h_flex().id(id).h(28).px(compact||iconOnly?6:8).gap(5).flex_none().items_center().rounded(5)
      .bg(on?t.selected:t.chrome).text_color(on?t.foreground:t.muted).text_size(11.5)
      .hover(el=>el.bg(t.hover).text_color(t.foreground)).tooltip(label).accessibility_label(label)
      .on_mouse_down("left",stop).on_click(callback).child(svg(`mods/smart-mate-chrome/${icon}.svg`).size(14))
      .when(!compact&&!iconOnly,el=>el.child(label));
    const windowButton=(id,label,icon,command)=>h_flex().id(id).w(38).h_full().flex_none().items_center().justify_center()
      .text_color(t.muted).hover(el=>el.bg(id==="smartmate-window-close"?t.ansi1:t.hover).text_color(t.foreground))
      .tooltip(label).accessibility_label(label).on_mouse_down("left",stop).on_click(()=>run(command))
      .child(svg(`mods/smart-mate-chrome/${icon}.svg`).size(16));
    return h_flex().id("smartmate-toolbar").size_full().min_w(0).pl(8+lightsPadding).gap(3).items_center().bg(t.chrome).border_b(1).border_color(t.border)
      .on_size_change((size,cx)=>{const width=Math.round(size.width);if(this.width!==width){this.width=width;this.responsive();cx.notify();}})
      .child(action("smartmate-sidebar","Toggle sidebar","sidebar",()=>this.sidebar(),false,true))
      .when(this.width>820,el=>el.child(div().px(6).mr(8).text_size(13).font_semibold().text_color(t.foreground).child("SmartMate")))
      .child(action("smartmate-search","Find workspace or agent","search",()=>run("mod.open",{name:"picker"}),false,true))
      .child(h_flex().id("smartmate-tab-scroll").flex_1().min_w(0).h_full().gap(4).items_center().overflow_x_scrollbar().track_scroll(this.scroll)
        .on_size_change((_size,cx)=>{if(active>=0){this.scroll.scroll_to_item(active);cx.notify();}})
        .children(tabs.map(tab=>h_flex().id(`smartmate-tab-${tab.id}`).h(28).px(9).gap(7).items_center().rounded(5).flex_none()
          .bg(tab.active?t.surface:t.chrome).border_b(tab.active?2:0).border_color(t.accent).text_color(tab.active?t.foreground:t.muted).text_size(12)
          .hover(el=>el.bg(t.hover)).on_mouse_down("left",stop).on_click(()=>run("tab.select",{id:tab.id}))
          .on_mouse_down("right",(_e,cx)=>{cx.stop_propagation();openOverlay({mod:"menu",kind:"popup",width:200,props:{tab:"tab",target:{id:tab.id,space:space.id}}});})
          .child(svg("mods/smart-mate-chrome/terminal.svg").size(13))
          .child(div().max_w(compact?100:180).truncate().child(tab.named?tab.name:(panes().find(pane=>pane.tab===tab.id)?.program?.name??tab.name)))
          .when(Boolean(tab.status),el=>el.child(div().size(5).rounded(3).bg(t[tab.status]??t.muted)))
          .when(tab.active,el=>el.child(div().id(`smartmate-close-${tab.id}`).size(14).text_size(14).text_color(t.dim).tooltip("Close terminal tab")
            .on_mouse_down("left",stop).on_click((_e,cx)=>{cx.stop_propagation();run("tab.close",{id:tab.id});}).child("×"))))))
      .child(div().id("smartmate-new-tab").size(26).flex_none().rounded(5).text_color(t.muted).tooltip("New terminal or agent")
        .on_mouse_down("left",stop).on_click(()=>openOverlay({mod:"new-menu",kind:"popup",width:250,height:512})).child(svg("mods/smart-mate-chrome/plus.svg").size(14)))
      .child(div().w(1).h(16).mx(4).bg(t.border))
      .child(h_flex().id("smartmate-action-scroll").min_w(0).flex_none().gap(3).when(this.width<720,el=>el.w(170).overflow_x_scrollbar())
      .children(panels.filter(([id])=>!firstmatePanel(id)||this.firstmateActive()).map(([id,label,icon])=>action(`smartmate-panel-${id}`,label,icon,()=>this.toggle(id),selected===id)
        .when(id==="tasks"&&Boolean(source),el=>el
          .tooltip(attention.fresh?`${attention.count} need attention · ${attention.unseen} new since last opened`:"Task data stale or unavailable")
          .child(div().text_size(10).text_color(attention.unseen?t.blocked:t.muted).child(attention.fresh?String(attention.count):"?"))
          .when(attention.unseen>0,button=>button.child(div().size(5).rounded(3).bg(t.blocked)))))))
      .child(div().w(1).h(16).mx(4).bg(t.border))
      .child(h_flex().id("smartmate-vscode").h(28).px(9).gap(5).flex_none().items_center().rounded(5).text_size(11.5)
        .bg(target?t.selected:t.chrome).text_color(target?t.accent:t.dim).disabled(!target)
        .tooltip(target?`Open ${target.folder}${target.alias?" on "+target.alias:""} in VS Code`:unavailable)
        .accessibility_label("Open selected space folder or remote worktree in VS Code")
        .on_mouse_down("left",stop)
        .on_click(()=>{if(target){setShared("smartmate.editorRequest",target);run("smart-mate-context.open");}})
        .child(svg("mods/smart-mate-chrome/code.svg").size(14)).when(this.width>950,el=>el.child("VS Code")))
      .when(Boolean(update)&&update.latest.commit!==shared("smartmate.updateApplied"),el=>el.child(
        h_flex().id("smartmate-update-available").h(27).px(8).flex_none().items_center().rounded(5).cursor_pointer()
          .bg(t.accent).text_color(t.background).text_size(11).font_semibold()
          .tooltip("SmartMate " + update.latest.tag + " is available").accessibility_label("SmartMate update available")
          .on_mouse_down("left",stop).on_click(()=>this.showUpdate()).child("Update")))
      .when(Boolean(w?.buttons),el=>el.child(div().w(8).flex_none())
        .child(windowButton("smartmate-window-minimize","Minimize","win-min","window.minimize"))
        .child(windowButton("smartmate-window-maximize",w?.maximized?"Restore":"Maximize",w?.maximized?"win-restore":"win-max","window.maximize"))
        .child(windowButton("smartmate-window-close","Close window","win-close","window.close")));
  }
  close(){setWindowTitle(null);}
}
