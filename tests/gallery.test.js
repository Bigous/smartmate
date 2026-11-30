import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {spawnSync} from "node:child_process";

test("gallery package has an ordered reconstruction brief and a usable native preview",()=>{
  const recipe=readFileSync("RECIPE.md","utf8");assert.match(recipe,/^# SmartMate\r?\n/);
  assert.match(recipe,/!\[SmartMate\]\(preview\.png\)/);
  let previous=-1;for(const name of ["What you see","How it behaves","Built from","Watch out","Done when"]){const at=recipe.indexOf("## "+name);assert.ok(at>previous,name);previous=at;}
  assert.match(recipe,/fictional/);assert.match(recipe,/macOS\/Ubuntu client acceptance/);
  const png=readFileSync("preview.png");assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
  assert.ok(png.readUInt32BE(16)>=1280);assert.ok(png.readUInt32BE(20)>=720);assert.ok(png.length<4*1024*1024);
  const layout=JSON.parse(readFileSync("layouts/smart-mate.json","utf8"));
  const visit=node=>{if(node.content?.mod?.startsWith("smart-mate-"))assert.ok(existsSync("mods/"+node.content.mod+"/main.js"));for(const child of node.children??[])visit(child);};visit(layout);
});

test("gallery preparation without an explicit source cannot start a Core or change an app",()=>{
  const result=spawnSync(process.execPath,["scripts/gallery-demo.mjs","prepare"],{encoding:"utf8",windowsHide:true});
  assert.notEqual(result.status,0);assert.match(result.stderr,/PERSONAL_CONFIG_JSON/);
});
