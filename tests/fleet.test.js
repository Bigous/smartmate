import test from "node:test";
import assert from "node:assert/strict";
import { taskBoard, fleetFresh, boardAddress, safePrUrl, filterTasks } from "../mods/smart-mate-board/model.js";
import { attentionSummary, sourceIdentity } from "../src/tasks.js";
import { reviewBaseline, catchupChanges } from "../src/tasks.js";
import { taskSource, taskSources, consolidatedHomes } from "../src/tasks.js";
import { artifactTaskFor } from "../src/tasks.js";

const config={machine:"dev",home:"/srv/fm",session:"default"};
const task=(id,state="working")=>({id,backend:"hc",spawn_gen:"generation-a",current_state:{state,source:"run-step"},
  paths:{worktree:{path:"/srv/work/"+id}},hints:{open_decisions:[]}});
const record=(id,state="in_flight",extra={})=>({id,title:"Work "+id,structured:true,state,current_role:"worker",...extra});
const snapshot=(records,tasks=[])=>({machine:"dev",home:"/srv/fm",receivedAt:1000,fleet:{schema:"fm-fleet-snapshot.v1",
  fm_home:"/srv/fm",tasks,backlog:{records},inventory:{valid:true}}});

test("task search combines accent-insensitive terms with an exact project filter",()=>{
  const rows=[{id:"fix-login",title:"Ação no portal",branch:"fix/auth",project:"api"},
    {id:"other",title:"Portal login",branch:"main",project:"api-old"}];
  assert.deepEqual(filterTasks(rows,"ACAO auth","api"),[rows[0]]);
  assert.deepEqual(filterTasks(rows,"login","api"),[rows[0]]);
  assert.deepEqual(filterTasks(rows,"portal","api-old"),[rows[1]]);
  assert.equal(filterTasks(rows,"missing").length,0);
  assert.equal(filterTasks(rows,"   ").length,2);
});

test("attention badges count only fresh same-home data and acknowledge exact decision versions",()=>{
  const data=snapshot([record("a","in_flight",{captain_actionable:true,hold_reason:"Choose A"})]);
  const first=attentionSummary(data,null,config,{},1001);
  assert.equal(first.count,1);assert.equal(first.unseen,1);
  const seen={[sourceIdentity(config)]:{keys:first.keys}};
  assert.equal(attentionSummary(data,null,config,seen,1001).unseen,0);
  data.fleet.backlog.records[0].hold_reason="Choose B";
  assert.equal(attentionSummary(data,null,config,seen,1001).unseen,1);
  assert.equal(attentionSummary(data,null,{...config,home:"/other"},seen,1001).count,0);
  assert.equal(attentionSummary(data,null,config,seen,91000).fresh,false);
  assert.equal(attentionSummary({...data,error:"offline"},null,config,seen,1001).fresh,false);
});

test("catch-up persists an explicit baseline and never mistakes omitted records for completion",()=>{
  const board={official:true,warnings:[],rows:[{id:"a",title:"A",group:"in_progress"},{id:"b",title:"B",group:"queued"}]};
  const baseline=reviewBaseline(board,1000);
  const latest={...board,rows:[{...board.rows[0],group:"completed"},{id:"c",title:"C",group:"attention"}]};
  const changes=catchupChanges(latest,JSON.parse(JSON.stringify(baseline)));
  assert.deepEqual(changes.map(change=>change.kind),["Recorded complete","New task","No longer in inventory"]);
  assert.equal(catchupChanges({...latest,warnings:["limited"]},baseline).some(change=>change.removed),false);
  assert.deepEqual(catchupChanges(board,baseline),[]);assert.deepEqual(catchupChanges(board,null),[]);
});

test("consolidated homes keep equal task IDs and home selection isolated",()=>{
  const other={...config,home:"/srv/second",label:"Secondmate"},settings={firstmate:config,firstmateHomes:[other,config]};
  assert.equal(taskSources(settings,"dev").length,2);
  assert.equal(taskSource(settings,"dev",{dev:other.home}).home,other.home);
  assert.equal(taskSource(settings,"unknown"),null);
  const first=snapshot([record("same")],[task("same")]);
  const second={...snapshot([record("same","done")]),home:other.home};second.fleet.fm_home=other.home;
  const homes=consolidatedHomes({[sourceIdentity(config)]:first,[sourceIdentity(other)]:second},settings,"dev",null,1001);
  assert.equal(homes.length,2);assert.notEqual(homes[0].rows[0].key,homes[1].rows[0].key);
  assert.equal(homes[1].rows[0].origin.home,other.home);assert.equal(homes[1].rows[0].group,"completed");
  assert.equal(homes[0].fresh,true);assert.equal(consolidatedHomes({},settings,"dev",null,1001)[1].fresh,false);
});

test("artifact entry selection supports held tasks but refuses stale or cross-home worker association",()=>{
  const rows=[{id:"a",backend:"hc",worktree:"/work/a",generation:"g1"},{id:"held",backend:"herdr",worktree:"/work/held"}];
  const runtime={machine:config.machine,home:config.home,receivedAt:1000,tasks:[{id:"a",backend:"hc",worktree:"/work/a",spawn_gen:"g1",verified:true,session:config.session,terminal:"t1"}]};
  const focus={terminal:"dev/t1"};
  assert.equal(artifactTaskFor({rows},runtime,config,focus,null,1001).id,"a");
  assert.equal(artifactTaskFor({rows},runtime,config,focus,"held",1001).id,"held");
  assert.equal(artifactTaskFor({rows},runtime,config,focus,null,21000),null);
  assert.equal(artifactTaskFor({rows},runtime,{...config,home:"/other"},focus,null,1001),null);
  assert.equal(artifactTaskFor({rows},runtime,null,focus,"held",1001),null);
  assert.equal(artifactTaskFor({rows:[{...rows[0],generation:"old"}]},runtime,config,focus,null,1001),null);
});

test("official backlog separates live decisions, deferred holds, blocked dependencies and completed records",()=>{
  const input=snapshot([
    record("running"),record("answer","in_flight",{captain_actionable:true,hold_bucket:"live",hold_reason:"Choose A or B"}),
    record("later","in_flight",{current_role:"held",hold_bucket:"dated",hold_until:"2099-01-01"}),
    record("dependency","in_flight",{hold_bucket:"blocked",unresolved_blocker_ids:["missing"],blocked_by_ids:["missing"]}),
    record("aged","in_flight",{current_role:"held",hold_bucket:"aged"}),
    record("queued","queued"),record("finished","done"),record("orphan","in_flight",{requires_child_metadata:true}),
    record("unstructured","queued",{structured:false}),
  ],[task("running")]);
  const board=taskBoard(input,null,config),rows=Object.fromEntries(board.rows.map(row=>[row.id,row]));
  assert.equal(rows.running.group,"in_progress");
  assert.equal(rows.answer.group,"attention");assert.equal(rows.answer.holdReason,"Choose A or B");
  for(const id of ["later","dependency","aged","queued"])assert.equal(rows[id].group,"queued");
  assert.deepEqual(rows.dependency.blockers,["missing"]);
  assert.equal(rows.finished.group,"completed");assert.match(rows.finished.completion,/separate evidence/);
  assert.equal(rows.orphan.group,"attention");assert.match(rows.orphan.reason,/no worker metadata/);
  assert.equal(rows.unstructured,undefined);
});

test("task state never comes from a historical event and inventory contradictions stay visible",()=>{
  const worker={...task("running"),hints:{last_event_text:"blocked: old event",open_decisions:[]}};
  const contradicted=snapshot([record("running","done")],[worker]);
  contradicted.fleet.inventory={valid:false,reason:"Record mismatch"};
  const board=taskBoard(contradicted,null,config);
  assert.equal(board.rows[0].group,"attention");assert.equal(board.rows[0].status,"working");
  assert.deepEqual(board.warnings,["Record mismatch"]);
  const current=taskBoard(snapshot([record("running")],[worker]),null,config);
  assert.equal(current.rows[0].group,"in_progress");
  worker.hints.open_decisions=[{key:"choice",summary:"Choose",verb:"needs-decision"}];
  assert.equal(taskBoard(snapshot([record("running")],[worker]),null,config).rows[0].group,"attention");
});

test("fleet scope, stale data and changed task generations cannot redirect worker navigation",()=>{
  const input=snapshot([record("running")],[task("running")]);
  const runtime={machine:"dev",home:"/srv/fm",receivedAt:1000,tasks:[{id:"running",backend:"hc",verified:true,
    worktree:"/srv/work/running",spawn_gen:"generation-a",session:"default",terminal:"t1"}]};
  const row=taskBoard(input,runtime,config).rows[0];
  assert.equal(fleetFresh(input,config,1001),true);assert.equal(fleetFresh(input,config,91000),false);
  assert.equal(taskBoard(input,runtime,{...config,home:"/srv/other"}).rows.length,0);
  assert.equal(taskBoard(input,runtime,null).rows.length,0);
  assert.equal(boardAddress(row,runtime,config,1001),"dev/t1");
  assert.equal(boardAddress(row,runtime,config,21000),null);
  assert.equal(boardAddress({...row,generation:"old-generation"},runtime,config,1001),null);
  assert.equal(boardAddress({...row,worktree:"/srv/old"},runtime,config,1001),null);
  assert.equal(boardAddress(row,runtime,{...config,session:"different"},1001),null);
  assert.equal(fleetFresh({...input,error:"offline"},config,1001),false);
  assert.equal(taskBoard({...input,error:"offline"},runtime,config).rows.length,1);
});

test("metadata-only homes show explicit fallback and recorded links accept HTTPS without credentials",()=>{
  const runtime={machine:"dev",home:"/srv/fm",tasks:[{id:"old",backend:"herdr",verified:false,status:"unknown"}]};
  const fallback=taskBoard(null,runtime,config);
  assert.equal(fallback.official,false);assert.equal(fallback.rows[0].group,"attention");assert.equal(fallback.warnings.length,1);
  assert.equal(safePrUrl("https://github.com/example/project/pull/1"),"https://github.com/example/project/pull/1");
  for(const value of ["javascript:alert(1)","https://user:password@host/pull/1","https://host/a\nb","file:///tmp/a",null])assert.equal(safePrUrl(value),null);
});
