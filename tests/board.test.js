import test from "node:test";
import assert from "node:assert/strict";
import { usableSnapshot, taskAddress, taskSource, needsAttention } from "../mods/smart-mate-board/model.js";

const config = { machine: "dev", home: "/srv/home-a", session: "session-a" };
const snapshot = { machine: "dev", home: "/srv/home-a", receivedAt: 1000 };
const task = { verified: true, backend: "hc", session: "session-a", terminal: "t1" };

test("refuses cross-home, cross-session and stale navigation", () => {
  assert.equal(taskAddress(task, snapshot, config, 1001), "dev/t1");
  assert.equal(taskAddress(task, snapshot, { ...config, home: "/srv/home-b" }, 1001), null);
  assert.equal(taskAddress(task, snapshot, { ...config, session: "session-b" }, 1001), null);
  assert.equal(taskAddress(task, snapshot, config, 21000), null);
  assert.equal(taskAddress(task, { ...snapshot, error: "offline" }, config, 1001), null);
  assert.equal(taskAddress({ ...task, verified: false }, snapshot, config, 1001), null);
  assert.equal(usableSnapshot(snapshot, "dev", "/srv/home-a", 500), false);
  const sources = { firstmate: config, firstmateHomes: [{ ...config, machine: "other" }] };
  assert.equal(taskSource(sources, null), null);
  assert.equal(taskSource(sources, "unconfigured"), null);
  assert.equal(taskSource(sources, "other").machine, "other");
  assert.equal(taskSource(sources, "dev"), config);
  assert.equal(needsAttention({ ...task, status: "working" }, config), false);
  assert.equal(needsAttention({ ...task, status: "blocked" }, config), true);
  assert.equal(needsAttention({ ...task, verified: false }, config), true);
});
