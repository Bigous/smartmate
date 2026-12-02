import test from "node:test";
import assert from "node:assert/strict";
import { resolveEditorTarget, resolveTarget, sameTarget, fileAction, argumentChunks } from "../src/context.js";

function fixture() {
  return {
    focus: { space: "remote/s1", tab: "remote/b1", pane: "remote/p1", terminal: "remote/t1" },
    spaces: [{ id: "remote/s1", machine: "executor", tabs: [{ id: "remote/b1" }] }],
    panes: [{ pane: "remote/p1", terminal: "remote/t1", tab: "remote/b1", cwd: "/srv/worktree" }],
    machines: [{ name: "executor", layout: "ready" }],
  };
}
const config = { sshHosts: { executor: "dev-ssh" }, launcher: "/Applications/VS Code/bin/code" };

test("the VS Code action uses the local space folder when there is no terminal cwd", () => {
  const model = fixture();
  for (const folder of ["C:\\Projects\\Ação & files", "\\\\server\\share\\project", "/home/me/Ação & files"]) {
    const local = {id:"local-1",machine:null,folder};
    model.spaces = [local,{...local,id:"local-2"}];
    model.focus = {space:local.id,pane:null};
    const target = resolveEditorTarget(model,config);
    assert.deepEqual(target.args,["--new-window",folder]);
    assert.equal(target.command,config.launcher);
    model.focus.space = "local-2";
    assert.equal(sameTarget(target,resolveEditorTarget(model,config)),false);
  }
  model.spaces[1].folder = "relative-folder";
  assert.throws(()=>resolveEditorTarget(model,config),/absolute folder/);
  model.spaces[1].folder = "";
  model.localHome = () => "/home/me";
  assert.deepEqual(resolveEditorTarget(model,config).args,["--new-window","/home/me"]);
  assert.deepEqual(resolveEditorTarget(fixture(),config),resolveTarget(fixture(),config));
});

test("the VS Code action prefers the live local terminal folder to the space startup folder", () => {
  const model = fixture();
  const cwd = "C:\\dev\\projects\\smart-mate";
  model.spaces[0] = {...model.spaces[0],machine:null,folder:"C:\\Users\\fixture"};
  model.panes[0].cwd=cwd;
  const target=resolveEditorTarget(model,config);
  assert.deepEqual(target.args,["--new-window",cwd]);
  model.panes[0].cwd="C:\\dev\\another-project";
  assert.equal(sameTarget(target,resolveEditorTarget(model,config)),false);
  model.panes=[];
  model.focus={...model.focus,pane:null,cwd};
  assert.equal(resolveEditorTarget(model,config).folder,cwd);
  model.focus={space:model.focus.space,pane:null};
  assert.equal(resolveEditorTarget(model,config).folder,"C:\\Users\\fixture");
});

test("passes the live folder and launcher as separate arguments, preserving special characters", () => {
  const model = fixture();
  model.panes[0].cwd = "/srv/ação with spaces/'$(); & --folder-uri";
  const target = resolveTarget(model, config);
  assert.equal(target.command, config.launcher);
  assert.deepEqual(target.args, ["--new-window", "--remote", "ssh-remote+dev-ssh", model.panes[0].cwd]);
});

test("rejects offline/loading machines and missing host mappings", () => {
  for (const state of ["unavailable", "loading"]) {
    const model = fixture();
    model.machines[0].layout = state;
    assert.throws(() => resolveTarget(model, config), /unavailable/);
  }
  assert.throws(() => resolveTarget(fixture(), {}), /SSH alias/);
  assert.throws(() => resolveTarget(fixture(), { sshHosts: { executor: "-oProxyCommand=bad" } }), /SSH alias/);
});

test("rejects local, ambiguous and stale selections rather than using a fallback folder", () => {
  const local = fixture(); local.spaces[0].machine = null;
  assert.throws(() => resolveTarget(local, config), /remote Core/);
  const changed = fixture(); changed.focus.terminal = "remote/t2";
  assert.throws(() => resolveTarget(changed, config), /selection changed/);
  const tab = fixture(); tab.spaces[0].tabs = [];
  assert.throws(() => resolveTarget(tab, config), /selection changed/);
  for (const cwd of [null, "relative/path", "/srv/bad\nfolder", "/srv/bad\0folder"]) {
    const model = fixture(); model.panes[0].cwd = cwd;
    assert.throws(() => resolveTarget(model, config), /absolute Linux/);
  }
});

test("requires revalidation after folder, machine or selection changes", () => {
  const model = fixture();
  const before = resolveTarget(model, config);
  assert.equal(sameTarget(before, resolveTarget(model, config)), true);
  model.panes[0].cwd = "/srv/new-folder";
  assert.equal(sameTarget(before, resolveTarget(model, config)), false);
  assert.equal(sameTarget(before, { ...before, terminal: "remote/t2" }), false);
  assert.equal(sameTarget(before, { ...before, machine: "another" }), false);
  assert.equal(sameTarget(before, { ...before, home: "/different/firstmate-home" }), false);
});

test("binds Firstmate terminals to a fresh verified home, session and worktree", () => {
  const model = fixture();
  model.terminals = [{ address: "remote/t1", labels: { "firstmate.task": "fm-demo", "firstmate.home": "home-tag" } }];
  model.snapshot = { machine: "executor", home: "/srv/firstmate", home_tag: "home-tag", receivedAt: Date.now(),
    tasks: [{ id: "demo", terminal: "t1", verified: true, session: "default", worktree: "/srv/worktree", worktree_exists: true }] };
  // The address in a snapshot is qualified by its configured machine name.
  model.focus.terminal = "executor/t1"; model.panes[0].terminal = "executor/t1"; model.terminals[0].address = "executor/t1";
  const configured = { ...config, firstmate: { machine: "executor", home: "/srv/firstmate", session: "default" } };
  assert.equal(resolveTarget(model, configured).taskId, "demo");
  model.panes[0].cwd = "/srv/worktree/subfolder";
  assert.equal(resolveTarget(model, configured).folder, "/srv/worktree");
  model.snapshot.receivedAt = Date.now() - 25000;
  assert.throws(() => resolveTarget(model, configured), /Refresh/);
  model.snapshot.receivedAt = Date.now(); model.terminals[0].labels["firstmate.home"] = "other-home";
  assert.throws(() => resolveTarget(model, configured), /identity/);
});

test("file locations preserve Unicode and reject traversal or invalid line numbers", () => {
  const target = resolveTarget(fixture(), config);
  const file = target.folder + "/notes/ação sample.txt";
  assert.equal(fileAction(target, file, 2, 3).args.at(-1), file + ":2:3");
  assert.throws(() => fileAction(target, target.folder + "/../other.txt"), /inside/);
  assert.throws(() => fileAction(target, file, 0), /valid line/);
  assert.throws(() => fileAction(target, file, NaN), /valid line/);
  const text = "a".repeat(8191) + "🚢" + "ç".repeat(50000);
  const chunks = argumentChunks(text);
  assert.equal(chunks.join(""), text);
  assert.ok(chunks.every(chunk => Buffer.byteLength(chunk) < 65536));
});
