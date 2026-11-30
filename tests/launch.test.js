import test from "node:test";
import { fileLaunch } from "../mods/smart-mate-file-menu/launch-target.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, existsSync, readFileSync, rmSync, realpathSync } from "node:fs";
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
