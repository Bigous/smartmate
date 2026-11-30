import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { sourceIdentity } from "../src/tasks.js";

// Exercise actual view callbacks without a live coordinator or native editor.
function element(type="element"){
  const node={type,props:{},children:[]};let proxy;
  proxy=new Proxy(node,{get(target,key){
    if(key in target)return target[key];
    return (...args)=>{
      if(key==="child")target.children.push(args[0]);
      else if(key==="children")target.children.push(...args[0]);
      else if(key==="when"){if(args[0])args[1](proxy);}
      else target.props[key]=args.length===1?args[0]:args;
      return proxy;
    };
  }});return proxy;
}
function nodes(root){return typeof root==="object"&&root? [root,...root.children.flatMap(nodes)]:[];}
function text(root){return typeof root==="string"?root:root?.children?.map(text).join(" ")??"";}

function setup(){
  const source={machine:"fixture",home:"/fixture/home",session:"default"},row={id:"question",title:"Fictional question",holdKind:"captain",group:"attention"};
  const calls=[],storage=new Map(),pending=[];
  const runtime={View:class{},div:()=>element("div"),v_flex:()=>element("column"),h_flex:()=>element("row"),Editor:{new:()=>element("editor")},
    sourceIdentity,fleetFresh:()=>true,shared:()=>null,run:()=>{},localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)},
    firstmateAction:async(_source,request)=>{calls.push(request);return request.action==="decision_preview"?{preview:{task:row.id,question:"Choose the fixture option",token:"fixture-token"}}:{decision:{recorded:true}};}};
  const sourceCode=readFileSync("mods/smart-mate-board/main.js","utf8").replace(/^import .*;\r?\n/gm,"").replace("export default class SmartMateBoard","class SmartMateBoard");
  vm.runInNewContext(sourceCode+"\nglobalThis.Board=SmartMateBoard;",runtime);
  const view=new runtime.Board();let value="";
  view.source=()=>source;view.selected=row.id;view.decisionEditor={value:()=>value,set_value:text=>value=text,focus:()=>{}};
  const cx={notify:()=>{},spawn:fn=>{pending.push(fn(cx));}};
  const theme={accent:"white",accent_foreground:"black",background:"black",border:"gray",selected:"gray",muted:"gray",dim:"gray",foreground:"white",chrome:"black"};
  const render=()=>view.decisionPage(row,source,theme),find=(tree,id)=>nodes(tree).find(node=>node.props.id===id);
  return {view,source,row,calls,storage,pending,cx,render,find,setText:text=>value=text};
}

test("outcome buttons visibly select a mode, never send, and enable an explicit final action",async()=>{
  const fixture=setup(),{view,source,row,calls,cx,render,find,setText,pending}=fixture;
  view.decisionPreview={task:row.id,source:sourceIdentity(source),question:"Fixture question",token:"token"};
  let tree=render();assert.equal(find(tree,"decision-confirm").props.disabled,true);
  find(tree,"decision-close").props.on_click({},cx);
  assert.equal(view.decisionMode,"close");assert.equal(calls.length,0);
  tree=render();assert.match(text(find(tree,"decision-close")),/● Close question/);
  assert.equal(find(tree,"decision-confirm").props.disabled,true);
  await view.answerDecision(cx);assert.equal(calls.length,0);
  setText("Use the fictional option and resume.");
  find(tree,"decision-release").props.on_click({},cx);tree=render();
  assert.match(text(find(tree,"decision-release")),/● Resume work/);
  assert.equal(find(tree,"decision-confirm").props.disabled,false);
  assert.match(text(find(tree,"decision-confirm")),/Send answer & resume work/);
  assert.equal(calls.length,0);
  find(tree,"decision-confirm").props.on_click({},cx);await Promise.all(pending);
  assert.equal(calls.length,1);assert.equal(calls[0].mode,"release");assert.equal(calls[0].text,"Use the fictional option and resume.");
});

test("a fresh hold preview preserves a draft but always requires a new explicit outcome",async()=>{
  const {view,row,cx,setText,calls}=setup();
  await view.previewDecision(row,cx);assert.equal(view.mode,"decision");
  setText("My unsent answer");view.saveDecisionDraft();view.selectDecisionMode("close",cx);
  await view.previewDecision(row,cx);
  assert.equal(view.decisionEditor.value(),"My unsent answer");assert.equal(view.decisionMode,null);
  assert.equal(calls.filter(call=>call.action==="decision_answer").length,0);
});

test("decision drafts stay isolated between Firstmate homes with equal task IDs",async()=>{
  const {view,source,row,cx,setText,calls}=setup();
  await view.previewDecision(row,cx);setText("Private draft for the first home");view.saveDecisionDraft();
  view.source=()=>({...source,home:"/fixture/other-home"});
  await view.previewDecision(row,cx);assert.equal(view.decisionEditor.value(),"");
  view.source=()=>source;await view.previewDecision(row,cx);
  assert.equal(view.decisionEditor.value(),"Private draft for the first home");
  assert.equal(view.decisionMode,null);assert.equal(calls.filter(call=>call.action==="decision_answer").length,0);
});
