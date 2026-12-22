import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, basename } from "node:path";
import { install, uninstall } from "../scripts/install.mjs";
import { install as applyPackage, readManifest } from "../mods/smart-mate-update/install-core.mjs";
import { findUpdate, reviewUpdate } from "../mods/smart-mate-update/releases.mjs";

test("installation is repeatable and preserves unrelated or modified files", () => {
  const home = mkdtempSync(join(tmpdir(), "smartmate-install-test-"));
  try {
    const first = install(home, { sshHosts: { demo: "demo" } });
    writeFileSync(join(home, "personal.txt"), "Keep me");
    assert.equal(install(home, { sshHosts: { demo: "demo" } }).files, first.files);
    const module = join(home, "mods/smart-mate-context/main.js");
    for(const mod of ["smart-mate-files","smart-mate-chrome"]){
      assert.equal(readFileSync(join(home,"mods",mod,"LICENSE-APACHE-2.0.txt"),"utf8"),readFileSync("licenses/Apache-2.0.txt","utf8"));
      assert.equal(readFileSync(join(home,"mods",mod,"LICENSE-LUCIDE-FEATHER.txt"),"utf8"),readFileSync("licenses/Lucide-Feather.txt","utf8"));
      assert.match(readFileSync(join(home,"mods",mod,"NOTICE.md"),"utf8"),/9a9ae13d998e6ed74c76e8eb13bdeb2e1420f50c/);
    }
    const original = readFileSync(module, "utf8");
    writeFileSync(module, original + "\n// personal change\n");
    assert.throws(() => install(home), /Local modification/);
    assert.throws(() => uninstall(home), /Preserving modified/);
    assert.match(readFileSync(module, "utf8"), /personal change/);
    writeFileSync(module, original);
    assert.ok(uninstall(home).removed > 0);
    assert.equal(existsSync(module), false);
    assert.equal(readFileSync(join(home, "personal.txt"), "utf8"), "Keep me");
    const previousProfile=process.env.USERPROFILE, previousHome=process.env.HOME;
    try{
      process.env.USERPROFILE=home;process.env.HOME=home;
      const daily=join(home,".config/herdr-app");
      assert.throws(()=>install(daily),/requires --allow-daily/);
      assert.equal(existsSync(daily),false);
      assert.ok(install(daily,{}, {allowDaily:true}).files>0);
      assert.ok(uninstall(daily).removed>0);
    }finally{
      if(previousProfile===undefined)delete process.env.USERPROFILE;else process.env.USERPROFILE=previousProfile;
      if(previousHome===undefined)delete process.env.HOME;else process.env.HOME=previousHome;
    }
  } finally {
    // Verify the absolute target before the recursive cleanup of this test's own directory.
    assert.equal(realpathSync(dirname(home)), realpathSync(tmpdir()));
    assert.ok(basename(home).startsWith("smartmate-install-test-"));
    rmSync(home, { recursive: true });
  }
});

test("applying a published revision reuses the installed config and rejects stale or edited layouts", () => {
  const home = mkdtempSync(join(tmpdir(), "smartmate-update-test-"));
  const base = "a".repeat(40), head = "b".repeat(40), sourceRoot = process.cwd();
  try {
    const config = {sshHosts:{demo:"personal-alias"}, previewProfiles:[]};
    applyPackage(home,config,{sourceRoot,revision:{commit:base,tag:"v0.1.0"}});
    const options = {sourceRoot,expectedRevision:base,revision:{commit:head,tag:"v0.2.0"}};
    const layoutPath = join(home,"layouts/smart-mate.json");
    const original = readFileSync(layoutPath);
    writeFileSync(layoutPath,"local edit");
    assert.throws(()=>applyPackage(home,null,options),/Local modification/);
    assert.equal(readManifest(home).revision.commit,base);
    writeFileSync(layoutPath,original);
    applyPackage(home,null,options);
    assert.deepEqual(JSON.parse(readFileSync(layoutPath)).children[0].content.props,config);
    assert.equal(readManifest(home).revision.tag,"v0.2.0");
    assert.throws(()=>applyPackage(home,null,options),/installed version changed/);
  } finally {
    assert.equal(realpathSync(dirname(home)),realpathSync(tmpdir()));
    assert.ok(basename(home).startsWith("smartmate-update-test-"));
    rmSync(home,{recursive:true});
  }
});

test("release discovery hides current and divergent revisions and reads paged commit summaries",async()=>{
  const base = "a".repeat(40), head = "b".repeat(40), tag = "v0.2.0";
  const installed = {commit:base,tag:"v0.1.0"};
  let status = "ahead";
  const paths = [];
  const request = async path => {
    paths.push(path);
    if (path === "/releases/latest") return {tag_name:tag};
    if (path === "/commits/"+tag) return {sha:head};
    const page = path.endsWith("page=1");
    return {status,behind_by:0,ahead_by:2,total_commits:2,commits:[
      {sha:(page?"c":"d").repeat(40),commit:{message:page?"Oldest\nDetails":"Newest"}},
    ]};
  };
  const update = await findUpdate(installed,request);
  assert.deepEqual(update.latest,{tag,commit:head});
  assert.deepEqual(update.commits.map(commit=>commit.subject),["Newest","Oldest"]);
  assert.ok(paths.some(path=>path.endsWith("page=2")));
  assert.equal(await findUpdate({commit:head},request),null);
  status = "diverged";
  assert.equal(await findUpdate(installed,request),null);
  assert.equal(await findUpdate(installed,async()=>null),null);
});

test("a superseded release returns the complete replacement changelog before installation",async()=>{
  const installed={commit:"a".repeat(40),tag:"v0.1.0"};
  const reviewed="b".repeat(40);
  const latest={commit:"c".repeat(40),tag:"v0.3.0"};
  const candidate={installed,latest,total:2,commits:[{commit:"b",subject:"First"},{commit:"c",subject:"Second"}]};
  const lookups=[];
  const lookup=async(base,_request,options)=>{
    assert.equal(base,installed);
    lookups.push(options?.log??true);
    return options?.log===false?{installed,latest,total:2}:candidate;
  };
  const result=await reviewUpdate(installed,reviewed,lookup);
  assert.equal(result.stage,"superseded");
  assert.equal(result.candidate,candidate);
  assert.deepEqual(lookups,[false,true]);
  assert.equal((await reviewUpdate(installed,latest.commit,lookup)).release.latest.commit,latest.commit);
  assert.equal((await reviewUpdate(installed,reviewed,async()=>null)).candidate,null);
});
