import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { focused, spaces, panes, machines, props, theme, exec, checking, nextCommand, shared, terminals, setShared, appHome, readTextFile, window, home } from "herdr";
import { resolveEditorTarget, sameTarget } from "./target.js";
import { sourceIdentity, taskBoard, reviewBaseline, taskSource, taskSources, connectionHealth } from "./tasks.js";

function currentTarget() {
  return resolveEditorTarget({ focus: focused(), spaces: spaces(), panes: panes(), machines: machines(),
    terminals: terminals(), snapshot: shared("smartmate.snapshot"), localHome: home }, props());
}

export default class SmartMateContext extends View {
  busy = false;
  message = "";
  snapshotLoading=false;
  nextRead=0;
  sourceKey="";
  fleetLoading=false;
  nextFleetRead=0;
  fleetSourceKey="";
  fleetDue={};
  selectedFleetKey="";

  source(){const config=props()??{}, machine=spaces().find(item=>item.id===focused()?.space)?.machine;
    return taskSource(config,machine,shared("smartmate.activeTaskHomes")??{});}

  refreshFleet(cx){
    const selected=this.source();if(!selected||this.fleetLoading)return;
    const sources=taskSources(props()??{},selected.machine).sort((a,b)=>Number(b.home===selected.home)-Number(a.home===selected.home));
    const config=sources.find(source=>(this.fleetDue[sourceIdentity(source)]??0)<=Date.now());if(!config)return;
    this.fleetDue[sourceIdentity(config)]=Date.now()+60000;
    const key=`${config.machine}:${config.home}`;
    this.fleetSourceKey=key;this.nextFleetRead=Date.now()+60000;
    if(machines().find(item=>item.name===config.machine)?.layout!=="ready"){
      const cache=shared("smartmate.fleetSnapshots")??{};
      const failed={...(cache[sourceIdentity(config)]??{}),machine:config.machine,home:config.home,error:"Executor disconnected"};
      setShared("smartmate.fleetSnapshots",{...cache,[sourceIdentity(config)]:failed});
      if(config.home===selected.home)setShared("smartmate.fleetSnapshot",failed);return;
    }
    this.fleetLoading=true;setShared("smartmate.fleetReading",key);
    cx.spawn(async taskCx=>{
      try{
        const source=await readTextFile(`${appHome()}/mods/smart-mate-context/fleet.py`);
        if(!source)throw new Error("Fleet adapter is unavailable");
        const result=await exec("python3",["-c",source,"--home",config.home],{on:config.machine,timeout:24000});
        if(result.code!==0)throw new Error("Cannot read official Firstmate snapshot");
        const value=JSON.parse(result.stdout);
        if(value.schema_version!==1||value.home!==config.home)throw new Error("Unexpected fleet home");
        if(value.error)throw new Error(value.error);
        if(value.fleet?.schema!=="fm-fleet-snapshot.v1"||value.fleet.fm_home!==config.home
          ||!Array.isArray(value.fleet.tasks)||!Array.isArray(value.fleet.backlog?.records))throw new Error("Unexpected fleet schema");
        const snapshot={...value,machine:config.machine,receivedAt:Date.now()};
        setShared("smartmate.fleetSnapshots",{...(shared("smartmate.fleetSnapshots")??{}),[sourceIdentity(config)]:snapshot});
        const current=this.source();
        if(current?.machine===config.machine&&current.home===config.home)setShared("smartmate.fleetSnapshot",snapshot);
        const baselines=shared("smartmate.reviewBaselines")??{},identity=sourceIdentity(config);
        if(!baselines[identity])setShared("smartmate.reviewBaselines",{...baselines,[identity]:reviewBaseline(taskBoard(snapshot,shared("smartmate.snapshot"),config))});
      }catch(error){const current=this.source(),cache=shared("smartmate.fleetSnapshots")??{};
        const failed={...(cache[sourceIdentity(config)]??{}),machine:config.machine,home:config.home,error:error.message};
        setShared("smartmate.fleetSnapshots",{...cache,[sourceIdentity(config)]:failed});
        if(current?.machine===config.machine&&current.home===config.home)setShared("smartmate.fleetSnapshot",failed);
      }finally{this.fleetLoading=false;setShared("smartmate.fleetReading",null);taskCx.notify();}
    });
  }

  refresh(cx){
    const config=this.source();if(!config||this.snapshotLoading)return;
    this.sourceKey=`${config.machine}:${config.home}`;this.nextRead=Date.now()+10000;
    if(machines().find(item=>item.name===config.machine)?.layout!=="ready"){
      const previous=shared("smartmate.snapshot");
      setShared("smartmate.snapshot",{...(previous?.machine===config.machine&&previous.home===config.home?previous:{}),error:"Executor disconnected",machine:config.machine,home:config.home});return;
    }
    this.snapshotLoading=true;setShared("smartmate.snapshotReading",this.sourceKey);
    cx.spawn(async taskCx=>{
      try{
        const source=await readTextFile(`${appHome()}/mods/smart-mate-context/snapshot.py`);
        if(!source)throw new Error("Task adapter is unavailable");
        const result=await exec("python3",["-c",source,"--home",config.home],{on:config.machine,timeout:15000});
        if(result.code!==0)throw new Error("Cannot read Firstmate metadata");
        const snapshot=JSON.parse(result.stdout);
        if(snapshot.schema_version!==1||snapshot.home!==config.home||!Array.isArray(snapshot.tasks))throw new Error("Unexpected task identity");
        const current=this.source();if(current?.machine!==config.machine||current?.home!==config.home)return;
        setShared("smartmate.snapshot",{...snapshot,machine:config.machine,receivedAt:Date.now()});
      }catch(error){const current=this.source();if(current?.machine===config.machine&&current?.home===config.home){
        const previous=shared("smartmate.snapshot");
        setShared("smartmate.snapshot",{...(previous?.machine===config.machine&&previous.home===config.home?previous:{}),machine:config.machine,home:config.home,error:error.message});
      }}finally{this.snapshotLoading=false;setShared("smartmate.snapshotReading",null);taskCx.notify();}
    });
  }

  init(_props, cx) {
    if (checking()) return;
    this.refresh(cx);
    this.refreshFleet(cx);
    cx.timer.every(1000,timerCx=>{
      const source=this.source(),key=`${source?.machine}:${source?.home}`;
      if(key!==this.selectedFleetKey){this.selectedFleetKey=key;const cached=(shared("smartmate.fleetSnapshots")??{})[sourceIdentity(source)];
        setShared("smartmate.fleetSnapshot",cached??null);}
      if(window()?.visible!==false&&(key!==this.sourceKey||Date.now()>=this.nextRead))this.refresh(timerCx);
      if(window()?.visible!==false&&source&&taskSources(props()??{},source.machine).some(item=>Date.now()>=(this.fleetDue[sourceIdentity(item)]??0)))this.refreshFleet(timerCx);
    });
    cx.spawn(async taskCx => {
      for (;;) {
        const command = await nextCommand();
        if(command==="refresh"){this.fleetDue={};this.refresh(taskCx);this.refreshFleet(taskCx);}
        if (command === "open") {
          const displayed=shared("smartmate.editorRequest");setShared("smartmate.editorRequest",null);
          try { await this.open(displayed??currentTarget(), taskCx); }
          catch (error) { this.message = error.message; taskCx.notify(); }
        }
      }
    });
  }

  async open(displayed, cx) {
    if (checking() || this.busy) return;
    this.busy = true;
    this.message = "Starting VS Code…";
    cx.notify();
    try {
      const latest = currentTarget();
      if (!sameTarget(displayed, latest)) throw new Error("Space or worker context changed; review the folder and try again.");
      // Omit 'on': the editor always runs on the client.
      const result = await exec("node", [`${appHome()}/mods/smart-mate-context/launch-code.mjs`, latest.command, ...latest.args], { timeout: 15000 });
      this.message = result.code === 0
        ? "VS Code launch requested."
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
    const source=this.source(),health=connectionHealth(source,machines().find(machine=>machine.name===source?.machine),shared("smartmate.snapshot"),shared("smartmate.fleetSnapshot"));
    return h_flex().size_full().min_w(0).px(10).gap(8).items_center().bg(t.chrome).border_t(1).border_color(t.border).text_size(10).text_color(t.muted)
      .child(div().size(5).rounded(3).bg(target?t.idle:t.dim))
      .child(div().flex_none().child(target?.alias??(target?"Local space":"No remote worker")))
      .child(div().flex_1().min_w(0).truncate().tooltip(this.message||target?.folder||unavailable||"")
        .child(this.message||target?.folder||unavailable||"Select a worker"))
      .child(div().id("connection-status").max_w(230).truncate().cursor_pointer().accessibility_label("Open connection diagnostics").tooltip(health.label+" · "+health.detail)
        .on_click(()=>run("smart-mate-chrome.diagnostics")).child(health.label))
      .when(Boolean(target?.taskId),el=>el.child(div().max_w(180).truncate().tooltip(target.taskId).child(target.taskId)));
  }
}
