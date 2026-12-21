import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  join,
  fresh,
  tick,
  forecast,
  nightRun,
  objectiveFor,
} from "../public/game.js";
import { rushGold } from "../public/difficulty.js";
import { maps, profile, heroes } from "../public/campaign.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { pack, unpack } from "../public/net.js";
import { battlePlan } from "../public/tactics.js";

function room(size = 1, wave = 2, map = 0) {
  const s = fresh(
    map,
    0,
    maps.map(() => 7),
    0,
  );
  for (let i = 0; i < size; i++) join(s, i + 1, "Guest", { hero: i });
  s.wave = wave;
  return s;
}
const vote = (s, p, yes = true) =>
  act(s, p, { op: "rush", yes, map: s.map, wave: s.wave });
const ready = (s, p) => act(s, p, { op: "ready" });
const wire = (s) => unpack(JSON.parse(pack(s)));
function start(s, enabled = true) {
  for (const p of s.players) {
    if (enabled) assert.equal(vote(s, p), undefined);
    assert.equal(ready(s, p), undefined);
  }
  assert.equal(s.phase, "Battle");
}
function finish(s) {
  s.left = 0;
  s.enemies = [];
  tick(s, {}, 0.05);
}

test("Rush is a unanimous choice per wave, separate from readiness", () => {
  const s = room(4);
  const [a, b, c, d] = s.players;
  assert.ok(vote(s, a, 1));
  assert.ok(act(s, a, { op: "rush", map: 0, wave: 4, yes: true }));
  assert.ok(act(s, a, { op: "rush", map: 1, wave: 2, yes: true }));
  assert.ok(!a.rushVote);
  for (const p of s.players) vote(s, p);
  vote(s, a);
  assert.ok(s.players.every((p) => !p.ready));
  assert.equal(s.phase, "Build");
  ready(s, a);
  assert.ok(vote(s, a, false));
  assert.equal(a.rushVote, true);
  vote(s, d, false);
  assert.deepEqual(
    wire(s).players.map((p) => p.rushVote),
    [true, true, true, false],
  );
  for (const p of [b, c, d]) ready(s, p);
  assert.equal(s.rush, 0);
  assert.equal(s.phase, "Battle");
  assert.ok(vote(s, d));
  assert.ok(s.players.every((p) => !p.rushVote));
  finish(s);
  assert.equal(s.wave, 3);
  assert.ok(vote(s, a));
  assert.doesNotMatch(battlePlan(s, 1), /voteRush/);
});
test("Rush preserves the gate schedule and promotes only forecast Bastions", () => {
  for (const count of [1, 4])
    for (const wave of [2, 4]) {
      const normal = room(count, wave, 7),
        fast = room(count, wave, 7);
      const base = forecast(normal);
      for (const p of fast.players) vote(fast, p);
      const plan = forecast(wire(fast));
      assert.deepEqual(
        base.gates.map((g) => g.types),
        plan.gates.map((g) => g.types),
      );
      assert.ok(plan.gates.some((g) => g.elites[2]));
      start(normal, false);
      start(fast);
      assert.equal(wire(fast).rush, 1);
      const actual = [0, 0, 0];
      for (let n = 0; n < plan.total; n++) {
        for (const s of [normal, fast]) {
          s.enemies = [];
          s.next = 0;
          tick(s, {}, 0.05);
        }
        const a = normal.enemies[0],
          b = fast.enemies[0];
        assert.equal(a.type, b.type);
        assert.equal(a.lane, b.lane);
        assert.equal(a.route, b.route);
        assert.ok(Math.abs(fast.next - normal.next * 0.6) < 1e-7);
        assert.equal(b.speed, a.speed * 1.2);
        if (b.elite === 2) actual[b.lane]++;
      }
      assert.deepEqual(
        actual,
        plan.gates.map((g) => g.elites[2]),
      );
    }
});
test("A clean Rush pays once to shared gold, even if an earlier wave had leaks", () => {
  for (const wave of [2, 4]) {
    const s = room(4, wave);
    s.hp = 700;
    const initial = s.gold;
    start(s);
    finish(s);
    assert.equal(s.gold, initial + 70 + rushGold(wave));
    assert.equal(s.rush, 0);
    assert.equal(wire(s).lastWave.rush, 1);
    assert.equal(s.lastWave.wave, wave);
    assert.ok(!s.players.some((p) => p.reward?.bounty));
    tick(s, {}, 0.05);
    assert.equal(s.gold, initial + 70 + rushGold(wave));
    start(s, false);
    assert.equal(s.lastWave, null);
    assert.equal(s.rush, 0);
  }
});
test("Rear scouts report their actual gate, Mystic healing and capped repairs", () => {
  const s = room(1, 3);
  s.players[0].hero = 3;
  start(s, false);
  s.next = 0;
  tick(s, {}, 0.05);
  const e = s.enemies[0];
  Object.assign(e, { type: 0, lane: 1, route: 4, cd: 0 });
  Object.assign(e, objectiveFor(s, e));
  tick(s, {}, 0.05);
  assert.equal(s.hp, 983);
  Object.assign(s.players[0], maps[0].core);
  assert.equal(act(s, s.players[0], { op: "burst" }), undefined);
  finish(s);
  const after = wire(s);
  assert.equal(after.hp, 1000);
  assert.equal(after.lastWave.healed, 16);
  assert.equal(after.lastWave.repaired, 1);
  assert.deepEqual(after.lastWave.breaches, [0, 17, 0]);
  assert.deepEqual(after.lastWave.gateLoss, [0, 0, 0, 0, 17, 0]);
  const plan = battlePlan(after, 1);
  assert.match(plan, /South gate −17 HP.*Healing \+16 HP.*Repair \+1 HP/s);
  assert.equal(plan.match(/class="breachedGate"/g)?.length, 1);
  assert.match(plan, /South gate lost 17 HP last wave/);
  const saved = restoreCheckpoint(
    checkpoint(s),
    s.campaign,
    heroes.map(() => profile()),
  );
  assert.deepEqual(saved.lastWave, after.lastWave);
});

test("Each of the three Moonrift sites can void Rush and credit the attacking gate", () => {
  for (const lane of [0, 1, 2]) {
    const s = room(1, 4, 7),
      initial = s.gold;
    start(s);
    s.next = 0;
    tick(s, {}, 0.05);
    const e = s.enemies[0];
    Object.assign(e, { type: 0, lane, route: lane, cd: 0 });
    Object.assign(e, objectiveFor(s, e));
    tick(s, {}, 0.05);
    assert.equal(s.rush, -1);
    assert.equal(wire(s).rush, -1);
    for (const [i, key] of ["ward", "hp", "spire"].entries()) {
      const expected = (i === 1 ? 1000 : 850) - (i === lane ? 18 : 0);
      assert.equal(s[key], expected);
      assert.equal(wire(s)[key], expected);
    }
    finish(s);
    assert.equal(s.gold, initial + 70);
    assert.equal(s.lastWave.rush, -1);
    assert.equal(wire(s).lastWave.breaches[lane], 18);
    assert.match(battlePlan(wire(s), 1), /breachedGate/);
  }
});
test("Last wave stats are separate from totals and survive a solo checkpoint without replaying a vote", () => {
  const s = room(1, 1);
  s.heroDamage = 500;
  s.defenseDamage = 600;
  act(s, s.players[0], { op: "place", type: 0, x: 0, z: 0 });
  start(s, false);
  s.builds[0].hp = 0;
  s.heroDamage += 33;
  s.defenseDamage += 74;
  finish(s);
  vote(s, s.players[0]);
  assert.deepEqual(s.lastWave, {
    wave: 1,
    rush: 0,
    lost: 1,
    breaches: [0, 0, 0],
    defense: 74,
    hero: 33,
  });
  assert.deepEqual(wire(s).lastWave, s.lastWave);
  const restored = restoreCheckpoint(
    checkpoint(s),
    s.campaign,
    heroes.map(() => profile()),
  );
  assert.deepEqual(restored.lastWave, s.lastWave);
  assert.equal(restored.players[0].rushVote, false);
});
test("Rush does not bypass a Game Night draft or confer permanent loot", () => {
  const s = nightRun(13);
  s.wave = 2;
  join(s, 1, "Guest", { hero: 0 });
  const p = s.players[0];
  vote(s, p);
  assert.ok(ready(s, p));
  assert.equal(s.phase, "Build");
  act(s, p, { op: "draft", step: 0, pick: 0 });
  ready(s, p);
  assert.equal(s.rush, 1);
  finish(s);
  assert.equal(wire(s).lastWave.rush, 1);
  assert.equal(p.reward, undefined);
  assert.equal(wire(s).night.stage, 0);
});
