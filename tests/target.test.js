import test from "node:test";
import assert from "node:assert/strict";
import { resolveTarget, sameTarget } from "../mods/smart-mate-context/target.js";

function fixture() {
  return {
    focus: { space: "remote/s1", tab: "remote/b1", pane: "remote/p1", terminal: "remote/t1" },
    spaces: [{ id: "remote/s1", machine: "executor", tabs: [{ id: "remote/b1" }] }],
    panes: [{ pane: "remote/p1", terminal: "remote/t1", tab: "remote/b1", cwd: "/srv/worktree" }],
    machines: [{ name: "executor", layout: "ready" }],
  };
}
const config = { sshHosts: { executor: "dev-ssh" }, launcher: "/Applications/VS Code/bin/code" };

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
});
