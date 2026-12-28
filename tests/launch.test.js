import test from "node:test";
import { fileLaunch } from "../mods/smart-mate-file-menu/launch-target.js";
import { referencePage, referencePath, sourcePane } from "../mods/smart-mate-terminal-links/reference.js";
import { fileAction, resolveEditorTarget } from "../src/context.js";
import { openDockedPreview, previewRequests } from "../src/preview-dock.js";
import { runInNewContext } from "node:vm";

test("terminal references keep native positions and refuse traversal or foreign file URI hosts",()=>{
  assert.equal(referencePath({kind:"file",raw:"src/orders.go:42:9",line:42,column:9}),"src/orders.go");
  assert.equal(referencePath({kind:"file",raw:"src/orders.go#L42-L44",line:42}),"src/orders.go");
  assert.equal(referencePath({kind:"file",raw:"file:///srv/space%20name/file.go"}),"/srv/space name/file.go");
  assert.equal(referencePath({kind:"file",raw:"file:///srv/%2e%2e/file.go"}),null);
  assert.equal(referencePath({kind:"file",raw:"file://other/srv/file.go"}),null);
  assert.equal(referencePath({kind:"url",raw:"https://example.test"}),null);
  const pdf={kind:"url",raw:"file:///srv/report.pdf#page=3"};
  assert.equal(referencePage(pdf),3);
  assert.equal(referencePath(pdf),"/srv/report.pdf");
});

test("terminal references bind to the clicked pane even when another worktree is focused",()=>{
  const source={terminal:"executor/a",pane:"a",tab:"tab",space:"space",machine:"executor",cwd:"/work/a"};
  const spaces=[{id:"space",machine:"executor",tabs:[{id:"tab"}]}];
  const panes=[{...source,pane:"b",terminal:"executor/b",cwd:"/work/b",focused:true},{...source,focused:false}];
  assert.equal(sourcePane(source,spaces,panes).cwd,"/work/a");
  assert.throws(()=>sourcePane({...source,cwd:"/work/b"},spaces,panes),/clicked terminal changed/);
});

test("click dispatch opens preview with the verified worktree and refuses a pane that changes during the remote read",async()=>{
  const source={terminal:"executor/a",pane:"a",tab:"tab",space:"space",machine:"executor",cwd:"/work/a/src"};
  const clicked={...source,focused:false};
  const config={launcher:"fixture-code",sshHosts:{executor:"fixture-ssh"},
    firstmate:{machine:"executor",home:"/fm",session:"session"}};
  const calls=[];
  let change=false;
  let kind="file";
  let outside=false;
  let existing=false;
  const state={};
  const host={
    layout:()=>({children:[{id:"smart-mate-toolbar",content:{props:config}}]}),
    run:(command,args)=>calls.push({command,args}),
    setShared:(key,value)=>{state[key]=value;calls.push({key,value});},
    spaces:()=>[{id:"space",machine:"executor",tabs:[{id:"tab"}]}],
    panes:()=>[{...source,terminal:"executor/b",pane:"b",cwd:"/work/b",focused:true},clicked,
      ...(existing?[{pane:"past-preview",tab:source.tab,mod:"smart-mate-preview"}]:[]),
      {pane:"unrelated-preview",tab:"other",mod:"smart-mate-preview"}],
    machines:()=>[{name:"executor",layout:"ready"}],
    terminals:()=>[{address:source.terminal,labels:{"firstmate.task":"fm-one","firstmate.home":"home-tag"}}],
    shared:key=>key===previewRequests?state[key]:({machine:"executor",home:"/fm",home_tag:"home-tag",receivedAt:Date.now(),tasks:[
      {id:"one",terminal:"a",session:"session",verified:true,worktree_exists:true,worktree:"/work/a"},
    ]}),
    exec:async(command,args,options)=>{
      calls.push({command,args,options});
      if(change)clicked.cwd="/work/b";
      return {code:0,stdout:JSON.stringify({kind,path:outside?"/srv/manual/README.md":kind==="file"?"/work/a/src/orders.go":"/work/a/src"})};
    },
    fileAction,resolveEditorTarget,referencePage,referencePath,sourcePane,openDockedPreview,
  };
  const script=readFileSync(new URL("../mods/smart-mate-terminal-links/link.js",import.meta.url),"utf8")
    .replace(/^import .*\r?\n/gm,"").replace("export async function","async function");
  const handle=runInNewContext(script+"\nhandleLink",host);
  const click={source,link:{kind:"file",raw:"./orders.go:42:9",line:42,column:9}};
  assert.equal(await handle(click),"handled");
  assert.equal(calls[0].options.on,"executor");
  assert.deepEqual(Array.from(calls[0].args.slice(-3)),["/work/a","/work/a/src","./orders.go"]);
  assert.equal(calls[2].command,"pane.split");
  assert.equal(calls[2].args.direction,"right");
  assert.equal(calls[2].args.pane,source.pane);
  assert.equal(calls[2].args.mod,"smart-mate-preview");
  assert.equal(calls[2].args.props.path,"/work/a/src/orders.go");
  assert.equal(calls[2].args.props.line,42);
  assert.equal(calls[2].args.props.code.command,"fixture-code");
  assert.deepEqual(Array.from(calls[2].args.props.code.args),[
    "--reuse-window","--remote","ssh-remote+fixture-ssh","--goto","/work/a/src/orders.go:42:9",
  ]);
  assert.equal(calls[3].command,"pane.focus");
  assert.equal(calls[3].args.pane,source.pane);
  existing=true;
  calls.length=0;
  await handle({...click,link:{...click.link,line:51}});
  assert.equal(calls.length,2);
  assert.equal(calls[1].key,previewRequests);
  assert.equal(calls[1].value.tab.line,51);
  calls.length=0;
  kind="directory";
  await handle({source,link:{kind:"file",raw:"./src/"}});
  assert.equal(calls[1].command,"pane.focus");
  assert.equal(calls[2].key,"smartmate.filesFolder");
  assert.equal(calls[2].value.path,"/work/a/src");
  assert.equal(calls[3].args.child,"files");
  assert.equal(calls[4].command,"layout.show");
  calls.length=0;
  kind="file";
  outside=true;
  delete config.sshHosts.executor;
  assert.equal(await handle({source,link:{kind:"file",raw:"/srv/manual/README.md"}}),"handled");
  assert.equal(calls[0].options.on,"executor");
  assert.equal(calls[1].value.tab.root,"/srv/manual");
  assert.equal(calls[1].value.tab.path,"/srv/manual/README.md");
  assert.equal(calls[1].value.tab.code,null);
  config.sshHosts.executor="fixture-ssh";
  change=true;
  await assert.rejects(handle(click),/clicked terminal changed/);
  assert.equal(calls.filter(call=>call.command==="pane.split").length,0);
});
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, existsSync, readFileSync, writeFileSync, rmSync, realpathSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join, dirname, basename } from "node:path";
import { setTimeout } from "node:timers/promises";

test("the detached launcher preserves literal arguments in a separate process", async () => {
  const directory = mkdtempSync(join(tmpdir(), "smartmate-launch-test-"));
  try {
    const destination = join(directory, "literal-arguments.json");
    const argument = "ação with spaces; $() & 'quotes'";
    const result = spawnSync(process.execPath, ["src/launch-code.mjs", process.execPath, "-e",
      "require('node:fs').writeFileSync(process.argv[1],JSON.stringify(process.argv.slice(2)))", destination, argument],
      { encoding: "utf8", windowsHide: true, timeout: 5000 });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).requested, true);
    for (let attempt = 0; attempt < 50 && !existsSync(destination); attempt++) await setTimeout(20);
    assert.deepEqual(JSON.parse(readFileSync(destination, "utf8")), [argument]);
  } finally {
    assert.equal(realpathSync(dirname(directory)), realpathSync(tmpdir()));
    assert.ok(basename(directory).startsWith("smartmate-launch-test-"));
    rmSync(directory, { recursive: true });
  }
});
test("Files launch binds the clicked path and refuses another workspace or folder",()=>{
  const target={space:"s",pane:"p",machine:"dev",root:"/srv/project",full:"/srv/project/ação sample.txt",sshHosts:{dev:"ssh-alias"},launcher:"code"};
  const spaces=[{id:"s",active:true,machine:"dev"}],panes=[{pane:"p",cwd:target.root}];
  assert.deepEqual(fileLaunch(target,spaces,panes).args,["--reuse-window","--remote","ssh-remote+ssh-alias",target.full]);
  assert.throws(()=>fileLaunch(target,[{id:"other",active:true,machine:"dev"}],panes));
  assert.throws(()=>fileLaunch(target,spaces,[{pane:"p",cwd:"/other"}]));
  assert.throws(()=>fileLaunch({...target,sshHosts:{}},spaces,panes));
  const local={...target,machine:null,root:"C:\\project",full:"C:\\project\\ação.txt"};
  assert.deepEqual(fileLaunch(local,[{id:"s",active:true,machine:null}],[{pane:"p",cwd:local.root}]).args,["--reuse-window",local.full]);
});

test("artifact preview cache verifies bytes and preserves a modified local copy",()=>{
  const directory=mkdtempSync(join(tmpdir(),"smartmate-preview-test-"));
  try{
    const bytes=Buffer.from("fixture PNG bytes"),sha=createHash("sha256").update(bytes).digest("hex");
    const result=spawnSync(process.execPath,["mods/smart-mate-board/cache-preview.mjs",directory,sha,bytes.toString("base64")],{encoding:"utf8",windowsHide:true});
    assert.equal(result.status,0,result.stderr);const path=join(directory,JSON.parse(result.stdout).path);
    assert.deepEqual(readFileSync(path),bytes);writeFileSync(path,"local modification");
    const repeated=spawnSync(process.execPath,["mods/smart-mate-board/cache-preview.mjs",directory,sha,bytes.toString("base64")],{encoding:"utf8",windowsHide:true});
    assert.notEqual(repeated.status,0);assert.equal(readFileSync(path,"utf8"),"local modification");
    const large=Buffer.alloc(48000,65),hash=createHash("sha256").update(large).digest("hex"),base64=large.toString("base64");
    const call=args=>{const r=spawnSync(process.execPath,["mods/smart-mate-board/cache-preview.mjs",directory,hash,...args],{encoding:"utf8",windowsHide:true});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);};
    const {ticket}=call(["begin"]);
    for(let offset=0;offset<base64.length;offset+=12000)call(["append",ticket,String(offset/12000),base64.slice(offset,offset+12000)]);
    assert.deepEqual(readFileSync(join(directory,call(["finish",ticket]).path)),large);
  }finally{assert.equal(realpathSync(dirname(directory)),realpathSync(tmpdir()));assert.ok(basename(directory).startsWith("smartmate-preview-test-"));rmSync(directory,{recursive:true});}
});

test("client preview probe reports HTTP reachability without returning page content",async()=>{
  const server=createServer((_request,response)=>{response.writeHead(200,{"content-type":"text/html"});response.end("private fixture body");});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  try{
    const result=await new Promise((resolve,reject)=>{const child=spawn(process.execPath,["mods/smart-mate-board/probe-preview.mjs",`http://127.0.0.1:${server.address().port}/`],{windowsHide:true});let stdout="",stderr="";child.stdout.on("data",chunk=>stdout+=chunk);child.stderr.on("data",chunk=>stderr+=chunk);child.on("error",reject);child.on("close",code=>code===0?resolve(JSON.parse(stdout)):reject(Error(stderr)));});
    assert.equal(result.reachable,true);assert.equal(result.status,200);assert.equal(result.body,undefined);
  }finally{await new Promise(resolve=>server.close(resolve));}
  const refused=spawnSync(process.execPath,["mods/smart-mate-board/probe-preview.mjs","file:///tmp/fixture"],{encoding:"utf8",windowsHide:true});assert.notEqual(refused.status,0);
});
