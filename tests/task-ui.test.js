import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import * as model from "../src/tasks.js";
import * as targets from "../src/context.js";
import { deliveryObservation, deliveryDifferences } from "../mods/smart-mate-board/delivery-delta.js";
import { firstmatePanel, firstmateRepository } from "../mods/smart-mate-chrome/repository.js";

function element(type="element"){
  const node={type,props:{},content:[]};let proxy;
  proxy=new Proxy(node,{get(target,key){if(key in target)return target[key];return (...args)=>{
    if(key==="child")target.content.push(args[0]);else if(key==="children")target.content.push(...args[0]);
    else if(key==="when"){if(args[0])args[1](proxy);}else target.props[key]=args.length===1?args[0]:args;return proxy;
  };}});return proxy;
}
function nodes(node){return node&&typeof node==="object"?[node,...node.content.flatMap(nodes)]:[];}
function text(node){return typeof node==="string"?node:node?.content?.map(text).join(" ")??"";}
function load(file,className,context){const source=readFileSync(file,"utf8").replace(/^import[\s\S]*?;\r?\n/gm,"").replace("export default class "+className,"class "+className);vm.runInNewContext(source+"\nglobalThis.Subject="+className+";",context);return new context.Subject();}
function fixture(){
  const source={machine:"dev",home:"/fixture/home",session:"default"};
  const rows=[{id:"a",title:"Worker A",group:"in_progress",backend:"hc",worktree:"/work/a",generation:"g1",status:"working",stateSource:"pane"},
    {id:"b",title:"Held task B",group:"attention",backend:"herdr",worktree:"/work/b",status:"unknown",stateSource:"none",holdKind:"captain"}];
  const profiles=[4200,4201].map(port=>({id:"web-"+port,url:`http://127.0.0.1:${port}/`,label:"Web "+port,...source,worktree:rows[0].worktree}));
  const props={firstmate:source,previewProfiles:profiles};
  const runtime={machine:"dev",home:source.home,receivedAt:Date.now(),tasks:[{id:"a",backend:"hc",worktree:"/work/a",spawn_gen:"g1",session:"default",terminal:"t1",verified:true}]};
  const body={id:"panel-body",active:"tasks"},panel={id:"panel",hidden:false,children:[body]},tree={children:[panel,{id:"sidebar",size:{px:268}}]};
  const shared={"smartmate.taskView":"tasks","smartmate.snapshot":runtime},calls=[],opened=[],pending=[];let focus={space:"s",tab:"tab",terminal:"dev/t1"};
  const context={...model,deliveryObservation,deliveryDifferences,firstmatePanel,firstmateRepository,View:class{},div:()=>element(),v_flex:()=>element(),h_flex:()=>element(),svg:()=>element(),image:()=>element(),Editor:{new:()=>element()},EditorState:{new:({value})=>({value:()=>value,release:()=>{}})},Input:{new:()=>element()},
    props:()=>props,shared:key=>shared[key],setShared:(key,value)=>shared[key]=value,spaces:()=>[{id:"s",machine:"dev"}],focused:()=>focus,layout:()=>tree,window:()=>({visible:true}),appHome:()=>"/client",
    taskBoard:()=>({official:true,rows,warnings:[]}),fleetFresh:()=>true,
    run:(command,args)=>{calls.push({command,args});if(command==="layout.select")body.active=args.child;if(command==="layout.show")panel.hidden=false;if(command==="layout.hide"||command==="smart-mate-chrome.tasks")panel.hidden=true;},
    firstmateAction:async(_source,request)=>{calls.push(request);return request.action==="resources"?{resources:{items:[],warnings:[],data:{outcome:"fixture verified"}}}:{service:{identity:"fixture"}};},
    exec:async()=>({code:0,stdout:JSON.stringify({reachable:true,status:200})}),localStorage:{getItem:()=>null,setItem:()=>{}}};
  const view=load("mods/smart-mate-board/main.js","SmartMateBoard",context);view.source=()=>source;view.selected="a";view.sourceKey="dev:"+source.home;view.search={value:()=>""};
  const cx={notify:()=>{},open_url:url=>opened.push(url),spawn:fn=>pending.push(fn(cx))};
  const theme={foreground:"white",muted:"gray",dim:"gray",chrome:"black",background:"black",border:"gray",accent:"white",selected:"gray"};
  const find=(node,id)=>nodes(node).find(item=>item.props.id===id),flush=async()=>{await Promise.all(pending.splice(0));};
  return {source,rows,profiles,props,runtime,shared,calls,opened,cx,context,view,theme,find,flush,body,panel,setFocus:value=>focus=value};
}

test("the open update dialog replaces a superseded changelog and waits for another click",async()=>{
  const state={},calls=[];
  const installed={commit:"a".repeat(40),tag:"v0.1.0"};
  const original={installed,latest:{commit:"b".repeat(40),tag:"v0.2.0"},total:1,commits:[{commit:"b",subject:"First change"}]};
  const latest={installed,latest:{commit:"c".repeat(40),tag:"v0.3.0"},total:2,commits:[...original.commits,{commit:"c",subject:"Second change"}]};
  let receipt;
  const context={View:class{},div:()=>element(),h_flex:()=>element(),v_flex:()=>element(),
    props:()=>({candidate:original}),theme:()=>({}),appHome:()=>"/test",shared:key=>state[key],
    setShared:(key,value)=>state[key]=value,readTextFile:async()=>JSON.stringify(receipt),
    exec:async(_program,args)=>{calls.push(args);return {code:0};}};
  const view=load("mods/smart-mate-update/main.js","SmartMateUpdate",context);
  const cx={notify:()=>{},timer:{every:()=>{}}};
  view.init(null,cx);
  await view.apply(original,cx);
  receipt={request:state["smartmate.updateRequest"].id,stage:"superseded",
    candidate:latest,message:"The latest published version changed."};
  await view.poll(cx);
  const rendered=text(view.render());
  assert.match(rendered,/v0\.3\.0/);
  assert.match(rendered,/2 incoming commit/);
  assert.match(rendered,/First change.*Second change/);
  assert.match(rendered,/latest published version changed/);
  assert.equal(state["smartmate.updateRequest"],null);
  await view.apply(original,cx);
  assert.equal(calls.length,1);
  await view.apply(view.candidate,cx);
  assert.equal(calls.length,2);
  assert.equal(calls[1][3],latest.latest.commit);
});

test("Changes commits the staged revision while leaving unstaged edits and new files alone",async()=>{
  const root=mkdtempSync(join(tmpdir(),"smartmate-index-"));
  const git=(...args)=>{
    const result=spawnSync("git",["-C",root,...args],{encoding:"utf8"});
    assert.equal(result.status,0,result.stderr);
    return result.stdout.trim();
  };
  try {
    git("init","-q");git("config","user.name","Fixture");git("config","user.email","fixture@example.invalid");
    writeFileSync(join(root,"tracked.txt"),"original\n");
    git("add","tracked.txt");git("commit","-qm","initial");
    writeFileSync(join(root,"tracked.txt"),"staged\n");git("add","tracked.txt");
    writeFileSync(join(root,"tracked.txt"),"working tree\n");
    writeFileSync(join(root,"new.txt"),"untracked\n");
    let pending;
    const cx={notify(){},spawn:callback=>{pending=callback(cx);}};
    const view=load("mods/smart-mate-changes/main.js","Changes",{
      View:class{},exec:async (cmd,args,options)=>{
        assert.equal(cmd,"git");assert.equal(options.cwd,root);
        const result=spawnSync(cmd,args,{cwd:root,encoding:"utf8"});
        return {code:result.status,stdout:result.stdout,stderr:result.stderr};
      }
    });
    Object.assign(view,{root,context:{},message:"staged only",files:[{path:"tracked.txt",staged:true,unstaged:true}],
      current:()=>true,refresh(){},input:{set_value(){}}});
    view.commit(cx);
    await pending;
    assert.equal(view.note,null);
    assert.equal(git("show","HEAD:tracked.txt"),"staged");
    assert.equal(git("status","--porcelain").split("\n").map(line=>line.trim()).join("\n"),"M tracked.txt\n?? new.txt");
    const untracked={path:"new.txt",unstaged:true};
    view.stage([untracked],true,cx);
    await pending;
    assert.equal(git("diff","--cached","--name-only"),"new.txt");
    view.hasHead=true;
    view.stage([{path:"new.txt",staged:true}],false,cx);
    await pending;
    assert.equal(git("diff","--cached","--name-only"),"");
    assert.equal(readFileSync(join(root,"new.txt"),"utf8"),"untracked\n");
  }finally{rmSync(root,{recursive:true,force:true});}
});

test("delivery comparison uses reviewed commit ancestry, check outcomes and attachment hashes",()=>{
  const observation=(head,bucket,sha256)=>deliveryObservation({at:1,git:{head},
    review:{pr:{url:"https://github.com/example/fixture/pull/1",checks:[{name:"Build",bucket}]}},
    resources:{items:[{key:"preview",name:"Preview",kind:"preview",sha256}]}});
  const before=observation("a","pending","old"),after=observation("b","passed","new");
  assert.deepEqual(deliveryDifferences(before,after,{base:"a",commits:["b New revision"]}),
    ["Commit · b New revision","Check changed · Build · pending → passed","Artifact changed · Preview"]);
  assert.match(deliveryDifferences(before,{...after,artifacts:null},{base:"other"})[0],/revision changed/);
  assert.ok(deliveryDifferences(before,{...after,artifacts:null}).includes("Artifact comparison unavailable."));
});

test("task details collapse the side panel and route artifacts to the selected task",()=>{
  const f=fixture();
  f.view.isPinned=()=>false;
  f.view.reviewView=f.view.resourcesView=f.view.runbooksView=f.view.previewsView=()=>element();
  const page=f.view.detail(f.rows[0],{rows:f.rows},f.source,f.theme);
  f.find(page,"task-collapse").props.on_click({},f.cx);
  assert.equal(f.panel.hidden,true);
  f.find(page,"task-open-artifacts").props.on_click({},f.cx);
  assert.equal(f.shared["smartmate.taskView"],"artifacts");
  assert.equal(f.shared["smartmate.artifactIntent"].preferTask,true);
  assert.equal(f.view.selected,"a");
});

test("delivery review saves only the current task's explicitly reviewed evidence",async()=>{
  const f=fixture();
  f.context.firstmateAction=async (_source,request)=>request.action==="delivery_git"
    ? {git:{branch:"demo",head:"abc",changed:0,paths:[]}} : {};
  await f.view.refreshDelivery(f.rows[0],f.cx);
  const page=f.view.deliveryView(f.rows[0],f.source,f.theme);
  const mark=f.find(page,"delivery-reviewed").props.on_click;
  assert.equal(f.shared["smartmate.deliveryReviews"],undefined);
  f.view.selected="b";
  mark({},f.cx);
  assert.equal(f.shared["smartmate.deliveryReviews"],undefined);
  f.view.selected="a";
  mark({},f.cx);
  assert.equal(Object.values(f.shared["smartmate.deliveryReviews"])[0].head,"abc");
});

test("preview cards retain independent checks, show feedback, and open expired previews after rechecking",async()=>{
  const f=fixture(),{view,rows,profiles,cx,theme,find,opened,calls,flush}=f;
  let page=view.previewsView(rows[0],f.source,theme);
  find(page,"preview-check-0").props.on_click({},cx);
  page=view.previewsView(rows[0],f.source,theme);assert.match(text(find(page,"preview-status-0")),/Checking/);await flush();
  page=view.previewsView(rows[0],f.source,theme);assert.match(text(find(page,"preview-status-0")),/Ready/);assert.equal(opened.length,0);
  find(page,"preview-check-1").props.on_click({},cx);await flush();
  page=view.previewsView(rows[0],f.source,theme);assert.match(text(find(page,"preview-status-0")),/Ready/);assert.match(text(find(page,"preview-status-1")),/Ready/);
  find(page,"preview-open-0").props.on_click({},cx);await flush();assert.equal(opened[0],profiles[0].url);
  view.previewStates[view.previewStateKey(rows[0],f.source,profiles[1])].at=Date.now()-31000;
  const count=calls.filter(call=>call.action==="preview_check").length;
  find(page,"preview-open-1").props.on_click({},cx);await flush();
  assert.equal(calls.filter(call=>call.action==="preview_check").length,count+1);assert.equal(opened[1],profiles[1].url);
});

test("unverified preview opening checks automatically and displays failures without launching a browser",async()=>{
  const f=fixture();f.context.exec=async()=>({code:0,stdout:JSON.stringify({reachable:false,error:"ECONNREFUSED"})});
  const page=f.view.previewsView(f.rows[0],f.source,f.theme);assert.equal(f.find(page,"preview-open-0").props.disabled,false);
  f.find(page,"preview-open-0").props.on_click({},f.cx);await f.flush();assert.equal(f.opened.length,0);
  const updated=f.view.previewsView(f.rows[0],f.source,f.theme);assert.match(text(f.find(updated,"preview-status-0")),/ECONNREFUSED/);
});

test("browser handoff errors are reported on the preview card rather than swallowed",async()=>{
  const f=fixture();f.cx.open_url=()=>{throw new Error("No browser handler");};
  const page=f.view.previewsView(f.rows[0],f.source,f.theme);
  f.find(page,"preview-open-0").props.on_click({},f.cx);await f.flush();
  assert.match(text(f.find(f.view.previewsView(f.rows[0],f.source,f.theme),"preview-status-0")),/No browser handler/);
  assert.equal(f.opened.length,0);
});

test("Artifacts and Tasks share the same panel and toolbar toggles migrate legacy artifact views",()=>{
  const f=fixture(),chrome=load("mods/smart-mate-chrome/main.js","SmartMateChrome",f.context);
  chrome.firstmateActive=()=>true;
  chrome.toggle("artifacts");assert.equal(f.body.active,"tasks");assert.equal(f.shared["smartmate.taskView"],"artifacts");assert.equal(f.shared["smartmate.artifactIntent"].preferTask,true);
  chrome.toggle("artifacts");assert.equal(f.panel.hidden,true);
  chrome.toggle("artifacts");assert.equal(f.shared["smartmate.artifactIntent"].resume,true);
  chrome.toggle("tasks");assert.equal(f.panel.hidden,false);assert.equal(f.shared["smartmate.taskView"],"tasks");
  f.body.active="tools";f.shared["smartmate.toolSection"]="artifacts";
  chrome.toggle("artifacts");assert.equal(f.body.active,"tasks");assert.equal(f.panel.hidden,false);
});

test("Firstmate actions follow the active Git origin even with the same executor and checkout folder name",async()=>{
  const f=fixture(),chrome=load("mods/smart-mate-chrome/main.js","SmartMateChrome",f.context);
  f.context.panes=()=>[];
  let origin="git@github.com:example/firstmate.git";
  f.context.exec=async()=>({code:0,stdout:origin});
  f.setFocus({space:"s",cwd:"/work/renamed"});
  chrome.refreshRepository(f.cx);await f.flush();
  assert.equal(chrome.firstmateActive(),true);
  origin="https://github.com/example/smartcomex.git";
  f.setFocus({space:"s",cwd:"/another/firstmate"});
  assert.equal(chrome.firstmateActive(),false);
  chrome.refreshRepository(f.cx);await f.flush();
  assert.equal(chrome.firstmateActive(),false);
  const count=f.calls.length;
  chrome.toggle("tasks");chrome.toggle("artifacts");
  assert.equal(f.calls.length,count);
  assert.equal(firstmateRepository("","C:\\src\\firstmate"),true);
  assert.equal(firstmateRepository(origin,"/work/firstmate"),false);
});

test("Artifacts prefers an explicitly inspected task and reuses its existing resource renderer",async()=>{
  const f=fixture();f.shared["smartmate.taskView"]="artifacts";f.shared["smartmate.artifactIntent"]={id:"open",preferTask:true};f.view.selected="b";
  f.view.refreshArtifactSelection(f.cx);await f.flush();assert.equal(f.view.artifactTaskId,"b");
  assert.equal(f.calls.find(call=>call.action==="resources").task,"b");
  f.shared["smartmate.artifactIntent"]={id:"reopen",resume:true};f.view.refreshArtifactSelection(f.cx);await f.flush();assert.equal(f.view.artifactTaskId,"b");
  const rendered=[];f.view.resourcesView=row=>{rendered.push(row.id);return element("shared-resources");};
  f.view.artifactsPage({rows:f.rows},f.source,true,f.theme);f.view.detail(f.rows[1],{rows:f.rows},f.source,f.theme);
  assert.deepEqual(rendered,["b","b"]);
  f.setFocus({space:"s",tab:"tab",terminal:"dev/t1"});f.view.artifactTerminal="dev/t2";f.view.refreshArtifactSelection(f.cx);await f.flush();assert.equal(f.view.artifactTaskId,"a");
});

test("late attachment responses cannot populate a different selected artifact task",async()=>{
  const f=fixture();f.shared["smartmate.taskView"]="artifacts";f.view.artifactTaskId="b";
  let finish;f.context.firstmateAction=()=>new Promise(resolve=>finish=resolve);
  const operation=f.view.loadResources(f.rows[1],f.cx);f.view.artifactTaskId="a";finish({resources:{items:[{name:"private B"}],warnings:[]}});await operation;
  assert.equal(f.view.taskResources,undefined);
});

test("standalone Artifacts previews use their chosen task without changing the inspected Tasks card",async()=>{
  const f=fixture();f.shared["smartmate.taskView"]="artifacts";f.view.artifactTaskId="b";f.view.selected="a";
  f.context.firstmateAction=async()=>({preview:{kind:"text",text:"Verified report for B",sha256:"fixture"}});
  await f.view.previewResource(f.rows[1],{key:"report-b",sha256:"fixture"},f.cx);
  assert.equal(f.view.resourcePreview.kind,"text");assert.equal(f.view.resourceText.value(),"Verified report for B");
  assert.equal(f.view.resourcePreview.key,f.view.resourceKey(f.rows[1],f.source));assert.equal(f.view.selected,"a");
});

test("gallery thumbnails stay scoped to the selected task and open the verified screenshot",async()=>{
  const f=fixture(),row=f.rows[0];
  const item={key:"shot",name:"Checkout screenshot",path:"/work/a/result.png",sha256:"fixture",size:500};
  f.context.firstmateAction=async()=>({gallery:[{key:item.key,ext:"png"}]});
  f.context.cachePreviewBytes=async()=>({path:"data/gallery.png",width:480,height:320});
  f.context.openOverlay=options=>f.opened.push(options);
  await f.view.loadGallery(row,[[item]],0,f.cx);
  const gallery=f.view.galleryView(row,{items:[item]},f.view.resourceKey(row,f.source),f.theme);
  f.find(gallery,"thumbnail-open-0").props.on_click();
  assert.equal(f.opened[0].props.snapshot.path,"data/gallery.png");
  assert.equal(f.opened[0].props.path,item.path);
  let finish;
  f.context.firstmateAction=()=>new Promise(resolve=>finish=resolve);
  const loading=f.view.loadGallery(row,[[item]],0,f.cx);
  f.view.selected="b";
  finish({gallery:[{key:item.key,ext:"png"}]});
  await loading;
  assert.equal(f.view.resourceGallery.cards[0].snapshot,undefined);
});


test("attention center expires failures and opens the exact task without sending actions",()=>{
 const f=fixture();f.view.observeTask(f.rows[0],{failedJobs:['job-1']});
 let page=f.view.attentionView({rows:f.rows},f.source,true,f.theme);
 assert.match(text(page),/failed runbook/);f.find(page,'attention-item-0').props.on_click({},f.cx);
 assert.equal(f.view.selected,'a');assert.equal(f.calls.length,0);
 const observations=f.shared['smartmate.taskObservations'][JSON.stringify([model.sourceIdentity(f.source),f.source.session])];
 assert.equal(model.attentionItems(f.rows,observations,Date.now()+91000).some(row=>row.id==='a'),false);
 assert.equal(model.attentionItems([{...f.rows[0],generation:'new'}],observations).length,0);
 f.view.observeTask(f.rows[0],{validationFailed:true});
 const record=f.shared['smartmate.taskObservations'][JSON.stringify([model.sourceIdentity(f.source),f.source.session])].a;
 record.validationAt=Date.now()-91000;f.view.observeTask(f.rows[0],{failedJobs:['job-2']});
 let reasons=model.attentionItems(f.rows,f.shared['smartmate.taskObservations'][JSON.stringify([model.sourceIdentity(f.source),f.source.session])])[0].reasons;
 assert.equal(reasons.some(reason=>reason.includes('PR checks')),false);
 record.validationAt=Date.now();assert.equal(model.attentionItems([{...f.rows[0],pr:'https://github.com/fixture/demo/pull/2'}],{a:record})[0]?.reasons.some(reason=>reason.includes('PR checks'))??false,false);
});


test("favorites remain scoped and changed preview mappings cannot launch saved applications",()=>{
 const f=fixture();f.view.remember(f.rows[0],'application',f.profiles[0],true);
 f.profiles[0].url='http://127.0.0.1:9999/';
 assert.equal(f.find(f.view.savedView({rows:f.rows},f.theme),'saved-open-0').props.disabled,true);
 f.view.source=()=>({...f.source,home:'/other'});assert.doesNotMatch(text(f.view.savedView({rows:f.rows},f.theme)),/Web 4200/);
 let entries=[];for(let i=0;i<100;i++)entries=model.rememberEntry(entries,{kind:'task',scope:'a',id:String(i)});
 assert.equal(entries.length,30);entries=model.rememberEntry(entries,entries[0],true);assert.equal(entries[0].pinned,true);
 entries=model.rememberEntry(entries,entries[0]);assert.equal(entries[0].pinned,true);
});


test("file search refuses late worker results and preserves dirty drafts on result opening",async()=>{
 const f=fixture(),target={machine:'dev',folder:'/work/a',terminal:'dev/t1',alias:'dev',command:'code',home:'/fixture/home',taskId:'a'};
 Object.assign(f.context,targets,{checking:()=>false,readTextFile:async()=> 'fixture backend'});
 const view=load('mods/smart-mate-tools/main.js','SmartMateTools',f.context);
 let current=target,resolve;view.target=()=>current;view.findQuery={value:()=> 'session'};
 f.context.exec=()=>new Promise(done=>resolve=done);
 const pending=view.findFiles(f.cx);await new Promise(done=>setTimeout(done,0));current={...target,folder:'/other'};
 resolve({code:0,stdout:JSON.stringify({root:'/work/a',paths:['session.ts']})});await pending;
 assert.equal(view.fileMatches,null);assert.match(view.message,/changed during search/);
 current=target;view.path={set_value:()=>{},value:()=> 'session.ts'};view.finding=true;
 view.loaded={target,path:'/work/a/old.ts',text:'original'};view.code={value:()=> 'unsaved draft'};
 await view.openMatch({target},'session.ts',false,f.cx);
 assert.equal(view.finding,true);assert.equal(view.code.value(),'unsaved draft');assert.match(view.message,/Save or discard/);
});


test("delivery summary keeps partial failures explicit and refuses late cross-task evidence",async()=>{
 const f=fixture();f.context.firstmateAction=async(_source,request)=>{
  if(request.action==='review_evidence')throw Error('GitHub unavailable');
  if(request.action==='delivery_git')return {git:{branch:'demo',head:'abc',changed:1,paths:[' M demo.ts']}};
  if(request.action==='resources')return {resources:{items:[],warnings:[]}};
  return {jobs:[]};
 };
 await f.view.refreshDelivery(f.rows[0],f.cx);let page=f.view.deliveryView(f.rows[0],f.source,f.theme);
 assert.match(text(page),/GitHub unavailable/);assert.match(text(page),/Unknown; no check verdict/);assert.match(text(page),/demo.ts/);
 f.view.delivery=null;f.context.firstmateAction=async()=>{f.view.selected='b';return {jobs:[]};};
 await f.view.refreshDelivery(f.rows[0],f.cx);assert.equal(f.view.delivery,null);assert.match(f.view.deliveryMessage,/changed/);
});


test("connection diagnostics separate Core reachability from stale or failed Firstmate reads",()=>{
 const f=fixture(),now=Date.now(),fleet={machine:'dev',home:f.source.home,receivedAt:now,fleet:{schema:'fm-fleet-snapshot.v1',fm_home:f.source.home}};
 assert.equal(model.connectionHealth(f.source,{layout:'offline'},f.runtime,fleet).state,'disconnected');
 assert.equal(model.connectionHealth(f.source,{layout:'ready'},{...f.runtime,error:'identity denied'},fleet).state,'identity-error');
 assert.equal(model.connectionHealth(f.source,{layout:'ready'},f.runtime,{...fleet,error:'Firstmate unavailable'}).state,'firstmate-error');
 assert.equal(model.connectionHealth(f.source,{layout:'ready'},f.runtime,fleet).state,'ready');
 assert.equal(model.connectionHealth(f.source,{layout:'ready'},f.runtime,fleet,now+91000).state,'stale');
 assert.equal(model.connectionHealth(f.source,{layout:'ready'},{...f.runtime,home:'/other'},fleet).state,'stale');
 f.context.machines=()=>[{name:'dev',layout:'ready'}];f.view.diagnosticsView(f.source,f.theme);
 f.find(f.view.diagnosticsView(f.source,f.theme),'diagnostics-refresh').props.on_click({},f.cx);
 assert.equal(f.calls[0].command,'smart-mate-context.refresh');
});


test("workspace preferences restore bounded widths and never launch task actions",()=>{
 const f=fixture(),chrome=load('mods/smart-mate-chrome/main.js','SmartMateChrome',f.context);
 chrome.firstmateActive=()=>true;
 f.shared['smartmate.workspaceViews']={s:{panelWidth:9999,sidebarWidth:-1,child:'tasks',hidden:false,sidebarHidden:false,tool:'review',taskView:'tasks'}};
 chrome.workspacePreferences();assert.equal(f.calls.find(call=>call.command==='layout.resize'&&call.args.id==='panel').args.px,600);
 assert.equal(f.calls.find(call=>call.command==='layout.resize'&&call.args.id==='sidebar').args.px,200);
 f.view.saveBoardPreferences(f.source,'demo');const key=f.view.preferenceKeyFor(f.source);
 assert.equal(f.shared['smartmate.boardViews'][key].selected,'a');
 assert.notEqual(key,f.view.preferenceKeyFor({...f.source,session:'other'}));
 assert.equal(f.calls.some(call=>call.action),false);
 const page=f.view.preferencesView(f.theme);f.find(page,'density-toggle').props.on_click({},f.cx);assert.equal(f.shared['smartmate.compactViews'].s,true);
});


test("task keyboard navigation preserves editor keys and never submits a decision",()=>{
 const f=fixture();let focused=true,stopped=0;f.view.handle={is_focused:()=>focused,focus:()=>focused=true};f.view.listRows=f.rows;f.view.selected=null;
 f.cx.stop_propagation=()=>stopped++;
 f.view.keyDown({key:'down'},f.cx);f.view.keyDown({key:'enter'},f.cx);assert.equal(f.view.selected,'b');
 f.view.mode='decision';focused=false;f.view.keyDown({key:'escape'},f.cx);assert.equal(f.view.mode,'decision');
 focused=true;f.view.keyDown({key:'escape'},f.cx);assert.equal(f.view.selected,null);assert.equal(f.view.mode,'tasks');assert.equal(f.calls.length,0);assert.equal(stopped,3);
});
