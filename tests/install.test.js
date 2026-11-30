import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, basename } from "node:path";
import { install, uninstall } from "../scripts/install.mjs";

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
