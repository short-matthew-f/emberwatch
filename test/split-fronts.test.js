import test from "node:test";
import assert from "node:assert/strict";
import { maps, profile } from "../public/campaign.js";
import {
  fresh,
  join,
  act,
  tick,
  spot,
  objectiveFor,
  forecast,
  roadTime,
} from "../public/game.js";
import { pack, unpack, binaryFrame, decoder } from "../public/net.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { sites } from "../public/tactical.js";
import { gateDetail } from "../public/gates.js";
const cleared = maps.map(() => 7);
function room(map = 7, n = 1) {
  const s = fresh(map, 0, cleared);
  for (let i = 1; i <= n; i++) join(s, i, "Scout " + i, { hero: 0 });
  return s;
}
test("Every road is assigned to the base it actually reaches, with distinct travel times", () => {
  for (const [id, expected] of [
    [3, ["ward", "hp", "hp", "hp"]],
    [6, ["ward", "hp", "hp", "ward", "ward", "hp"]],
    [7, ["ward", "hp", "spire", "ward", "ward", "hp", "spire"]],
  ]) {
    const m = maps[id],
      s = room(id);
    const times = expected.map((key, r) => {
      const site = m.sites.find((a) => a.key === key);
      assert.equal(m.goals[r], site.point);
      assert.deepEqual(m.paths[r].at(-1), [site.point.x, site.point.z]);
      assert.equal(spot(s, site.point), false);
      return roadTime(s, r);
    });
    assert.ok(Math.max(...times) > Math.min(...times) * 1.4);
    s.wave = 5;
    const plan = forecast(s);
    for (const [lane, gate] of plan.gates.entries())
      for (const entry of gate.queue) {
        const site = m.sites.find((a) => a.key === expected[entry.route]);
        assert.equal(objectiveFor(s, { lane, route: entry.route }), site.point);
        assert.ok(
          gateDetail(s, m.gateForRoute[entry.route]).includes(
            "<em>" + site.name + "</em>",
          ),
        );
      }
    s.wave = 8;
    assert.equal(
      forecast(s).gates.reduce((n, g) => n + g.types[3], 0),
      id === 7 ? 2 : 1,
    );
  }
});
test("Spire jumps, healing, rally pings and enemy destinations survive four-player snapshots", () => {
  const s = room(7, 4),
    m = maps[7],
    p = s.players[0];
  const decode = decoder();
  let prev = null;
  function wire(i) {
    const bytes = Buffer.from(pack(s, { 1: { seq: i, firstTick: i } }));
    const frame = binaryFrame(i, bytes, i - 1, prev);
    prev = bytes;
    return unpack(decode(frame.slice().buffer).frame);
  }
  act(s, p, { op: "warp", side: 2 });
  assert.equal(p.z, m.jumps[2].z);
  for (const side of [3, -1, "2", null, 1.5]) act(s, p, { op: "warp", side });
  assert.equal(p.z, m.jumps[2].z);
  Object.assign(p, m.spire, { hp: 10 });
  tick(s, {}, 0.05);
  assert.ok(p.hp > 10);
  act(s, p, { op: "pingMap", ...m.spire });
  const a = wire(1);
  assert.equal(a.marks[0].x, m.spire.x);
  assert.equal(a.spire, 850);
  s.spire = 123;
  s.enemies = m.paths.map(([start], route) => ({
    id: 50 + route,
    x: start[0],
    z: start[1],
    hp: 50,
    max: 50,
    type: 7,
    route,
    lane: [0, 1, 2, 1, 0, 1, 2][route],
    angle: 0,
    stage: 1,
  }));
  const b = wire(2);
  assert.equal(b.spire, 123);
  assert.equal(sites(b).length, 3);
  b.enemies.forEach((e, r) => assert.equal(objectiveFor(b, e), m.goals[r]));
});
test("Each Moonrift base independently ends the match when destroyed", () => {
  for (const [lane, key] of ["ward", "hp", "spire"].entries()) {
    const s = room();
    act(s, s.players[0], { op: "ready" });
    s.next = 0;
    tick(s, {}, 0.05);
    s[key] = 1;
    Object.assign(s.players[0], { x: 0, z: 0 });
    Object.assign(s.enemies[0], maps[7].goals[lane], {
      lane,
      route: lane,
      type: 0,
      cd: 0,
    });
    tick(s, {}, 0.05);
    assert.equal(s[key], 0);
    assert.equal(s.phase, "Defeat");
  }
});
test("Moonrift saves carry Spire health and older runs migrate blocked sites", () => {
  const s = room(),
    saves = Array.from({ length: 6 }, () => profile());
  s.spire = 237;
  act(s, s.players[0], { op: "place", type: 0, x: 15, z: -5 });
  const raw = checkpoint(s);
  assert.equal(restoreCheckpoint(raw, cleared, saves).spire, 237);
  const data = JSON.parse(raw);
  data.spire = 0;
  assert.equal(restoreCheckpoint(JSON.stringify(data), cleared, saves), null);
  data.landscape = 2;
  delete data.spire;
  Object.assign(data.builds[0], maps[7].spire);
  const restored = restoreCheckpoint(JSON.stringify(data), cleared, saves);
  assert.equal(restored.spire, 850);
  assert.equal(restored.builds.length, 1);
  assert.ok(spot({ ...restored, builds: [] }, restored.builds[0]));
});
