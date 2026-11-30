import test from "node:test";
import { fileLaunch } from "../mods/smart-mate-file-menu/launch-target.js";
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
