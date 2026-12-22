import test from "node:test";
import assert from "node:assert/strict";
import { configuredLayout } from "../scripts/configure-layout.mjs";
import { readFileSync } from "node:fs";

function nodes(node){return [node,...(node.children??[]).flatMap(nodes)];}

test("compact layout keeps one controller and gives terminal space directly below it",()=>{
  const layout=configuredLayout({});
  const all=nodes(layout);
  assert.equal(layout.type,"column");
  assert.equal(layout.titlebar,"none");
  assert.deepEqual(layout.link_handlers,["smart-mate-terminal-links"]);
  assert.equal(all.filter(node=>["tabs","smart-mate-chrome"].includes(node.content?.mod)).length,1);
  const work=all.find(node=>node.id==="smart-mate-work");
  assert.equal(layout.children[0].content.mod,"smart-mate-chrome");
  assert.ok(layout.children[0].size.px<=40);
  assert.equal(layout.children[0].window_drag,true);
  assert.equal(work.children[0].id,"smart-mate-content");
  assert.ok(all.find(node=>node.id==="smart-mate-context").size.px<=24);
  assert.equal(all.filter(node=>node.content?.mod==="smart-mate-tools").length,1);
  assert.equal(all.find(node=>node.id==="spaces").content.mod,"spaces");
  assert.equal(all.find(node=>node.id==="agents").content.mod,"agents");
  assert.deepEqual(all.find(node=>node.id==="sidebar-footer").content,{mod:"workspace-chrome",props:{footer:true}});
  assert.equal(all.filter(node=>node.content?.mod==="smart-mate-fleet").length,0);
});

test("configuration and pixel assets survive packaging without fixed tree-position assumptions",()=>{
  const config={sshHosts:{executor:"ssh-alias"},launcher:"native-code",firstmate:{machine:"executor",home:"/srv/home"}};
  const all=nodes(configuredLayout(config));
  for(const node of all.filter(item=>item.content?.mod?.startsWith("smart-mate-"))){
    assert.deepEqual(node.content.props.sshHosts,config.sshHosts);
    assert.equal(node.content.props.launcher,config.launcher);
  }
  const asset=readFileSync("mods/smart-mate-fleet/art/crew-0.svg","utf8");
  assert.match(asset,/shape-rendering="crispEdges"/);
  assert.match(asset,/width="40" height="48"/);
});
