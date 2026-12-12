import test from "node:test";
import assert from "node:assert/strict";
import { fresh, join, tick, act, forecast } from "../public/game.js";
import { maps } from "../public/campaign.js";
import { pack, unpack } from "../public/net.js";
import { encounters, HERALD, castDuration } from "../public/encounters.js";
const advance = (s) => tick(s, {}, 0.05);
const snapshot = (s) => unpack(JSON.parse(pack(s)));
function add(s, type, x = 0, z = -6) {
  const e = {
    type,
    id: s.uid++,
    hp: 1000,
    max: 1000,
    stage: 1,
    x,
    z,
    lane: 0,
    index: 1,
    offset: 0,
    angle: 0,
    speed: 0,
    cd: 1,
    slow: 0,
    pulse: 0,
    stun: 0,
    burn: 0,
  };
  s.enemies.push(e);
  return e;
}
function arena(map, n = 1) {
  const s = fresh(map);
  for (let i = 1; i <= n; i++) join(s, i, "Player", { hero: i - 1 });
  s.wave = 6;
  for (const p of s.players) {
    act(s, p, { op: "ready" });
    Object.assign(p, { x: 0, z: 0 });
  }
  s.next = 999;
  const boss = add(s, 3);
  return { s, boss, p: s.players[0] };
}
function land(s) {
  for (const m of s.marks) m.warning = 0.01;
  advance(s);
}
test("All campaign bosses send their cast kind, radius and duration to the client", () => {
  for (const i of maps.keys()) {
    const { s } = arena(i);
    advance(s);
    const m = snapshot(s).marks[0];
    assert.equal(m.kind, encounters[i].kind);
    assert.equal(m.warning, castDuration(m.kind));
    assert.equal(m.r, s.marks[0].r);
  }
});
test("The King targets the closest living hero. A friend caught inside still spoils the opening", () => {
  for (const escape of [true, false]) {
    const { s, p, boss } = arena(0, 3);
    s.players[1].z = -1;
    s.players[2].z = -4;
    s.players[2].offline = true;
    advance(s);
    assert.equal(s.marks.length, 1);
    assert.equal(s.marks[0].z, -1);
    s.players[1].dash = 3;
    if (escape) p.x = 4;
    land(s);
    assert.equal(p.hp === p.max, escape);
    assert.equal(snapshot(s).enemies[0].exposed > 0, escape);
    assert.equal(boss.exposed > 0, escape);
    if (escape) {
      for (let i = 0; i < 41; i++) advance(s);
      assert.ok(boss.exposed <= 0);
    }
  }
});
test("A baited cave-in exposes the Tyrant and stuns nearby escorts", () => {
  const { s, p, boss } = arena(1);
  p.z = -4;
  const guard = add(s, 0, 1, -4);
  advance(s);
  assert.ok(s.enemies.some((e) => e.type === 4));
  p.x = 5;
  land(s);
  assert.ok(guard.stun > 1.5);
  assert.ok(boss.exposed > 0);
  assert.equal(p.hp, p.max);
});
test("Winter's eye rewards the center, chills only in the band and respects a dash", () => {
  const { s, p, boss } = arena(2, 4);
  advance(s);
  const [, hit, dash, out] = s.players;
  hit.x = 3;
  dash.x = 3;
  dash.dash = 3;
  out.x = 6;
  land(s);
  assert.equal(hit.chilled, 2);
  assert.ok(hit.hp < hit.max);
  for (const safe of [p, dash, out]) {
    assert.equal(safe.chilled, 0);
    assert.equal(safe.hp, safe.max);
  }
  assert.ok(boss.exposed > 0);
});
test("A living hero can intercept the tide. An empty or disconnected pool heals only escorts", () => {
  for (const who of ["live", "empty", "offline"]) {
    const { s, boss, p } = arena(3);
    const escort = add(s, 0);
    escort.hp = 400;
    boss.hp = 800;
    advance(s);
    if (who !== "empty") p.z = s.marks[0].z;
    if (who === "offline") p.offline = true;
    land(s);
    assert.equal(escort.hp, who === "live" ? 400 : 420);
    assert.equal(boss.exposed > 0, who === "live");
    assert.equal(boss.hp, 800);
    assert.equal(p.hp, p.max);
  }
});
test("Crosswind alternates axes, stuns flyers and hits once at the seam", () => {
  const { s, p, boss } = arena(4);
  const bird = add(s, 7, 3, 0);
  advance(s);
  assert.deepEqual(
    s.marks.map((m) => m.x),
    [-4, 0, 4],
  );
  p.x = 2;
  land(s);
  assert.equal(p.max - p.hp, 32);
  assert.ok(bird.stun > 2.4);
  boss.pulse = 0;
  advance(s);
  assert.deepEqual(
    s.marks.map((m) => m.z),
    [-4, 0, 4],
  );
});
test("Exposure prevents new ashfall for both lanes, then the normal pattern resumes", () => {
  const { s, boss } = arena(5);
  s.time = 5;
  boss.exposed = 1;
  boss.pulse = 20;
  advance(s);
  assert.equal(s.marks.length, 0);
  boss.exposed = 0;
  s.time = 11;
  advance(s);
  assert.equal(s.marks[0].kind, 0);
});
test("Blooms alternate even on fully captured beacons. Missing one costs no health or gold", () => {
  const { s, p, boss } = arena(6);
  const guard = add(s, 0);
  s.beacons = [2, 2];
  const gold = s.gold;
  advance(s);
  assert.equal(s.marks[0].x, maps[6].jumps[0].x);
  land(s);
  assert.equal(p.hp, p.max);
  assert.ok(!boss.exposed);
  boss.pulse = 0;
  advance(s);
  assert.equal(s.marks[0].x, maps[6].jumps[1].x);
  Object.assign(p, maps[6].jumps[1]);
  land(s);
  assert.ok(boss.exposed > 0);
  assert.ok(guard.stun > 1.9);
  assert.equal(s.gold, gold);
});
test("Shattering a shield stuns only nearby escorts once", () => {
  const { s, boss } = arena(7);
  const close = add(s, 0),
    far = add(s, 0, 14);
  boss.shielded = true;
  advance(s);
  assert.equal(boss.shielded, false);
  assert.ok(close.stun > 1.9);
  assert.ok(far.stun <= 0);
  close.stun = 0;
  advance(s);
  assert.ok(close.stun <= 0);
});
test("Heralds appear late, boost nearby troops once, and stop while stunned", () => {
  const { s } = arena(0);
  for (const wave of [4, 5, 6]) {
    s.wave = wave;
    assert.equal(
      forecast(s).gates.some((g) => g.types[HERALD]),
      wave >= 5,
    );
  }
  const speed = (count, stunned = false, type = 0, x = 0) => {
    const { s, boss } = arena(0);
    const runner = type === 3 ? boss : add(s, type);
    runner.speed = 1;
    for (let i = 0; i < count; i++) add(s, HERALD, x).stun = stunned ? 2 : 0;
    advance(s);
    return Math.hypot(runner.x, runner.z + 6) / 0.05;
  };
  for (const [velocity, want] of [
    [speed(0), 1],
    [speed(1), 1.18],
    [speed(2), 1.18],
    [speed(1, true), 1],
    [speed(1, false, 3), 1],
    [speed(1, false, HERALD), 1],
    [speed(1, false, 0, 6), 1],
  ])
    assert.ok(Math.abs(velocity - want) < 1e-6);
});
