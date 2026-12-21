import assert from "node:assert/strict";
import test from "node:test";
import { night } from "../scripts/first-night.js";
import { maps, heroes, profile } from "../public/campaign.js";
import {
  fresh,
  nightRun,
  join,
  act,
  tick,
  canRetry,
  forecast,
  placementBlock,
} from "../public/game.js";
import { pack, unpack } from "../public/net.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { resetWallets } from "../public/economy.js";
import { freightLane } from "../public/fronts.js";
import { towerPaths } from "../public/defense-paths.js";
import { battlePlan } from "../public/tactics.js";
const cleared = maps.map(() => 7);
const remote = (s) => unpack(JSON.parse(pack(s)));
function begin(s) {
  for (const p of s.players)
    assert.equal(act(s, p, { op: "ready" }), undefined);
  assert.equal(s.phase, "Battle");
  s.next = 100;
}
function loss(s) {
  s.hp = 0;
  tick(s, {}, 0.05);
  assert.equal(s.phase, "Defeat");
}
function mob(x, z, extra = {}) {
  return {
    x,
    z,
    index: 1,
    lane: 1,
    type: 0,
    id: 100,
    hp: 3000,
    max: 3000,
    cd: 20,
    stun: 0,
    burn: 0,
    slow: 0,
    pulse: 10,
    speed: 0,
    offset: 0,
    ...extra,
  };
}
function advance(s, n = 1, inputs = {}) {
  for (let i = 0; i < n; i++) tick(s, inputs, 0.05);
}
test("Only the host can retry the same roster. Wallets, tower investments and health roll back together", () => {
  const s = fresh(0, 0, [], 0);
  join(s, 1, "Ember", { hero: 0 });
  join(s, 2, "Ash", { hero: 1 });
  resetWallets(s);
  const [p, q] = s.players;
  s.wave = 4;
  s.hp = 620;
  assert.equal(act(s, p, { op: "place", type: 0, x: 0, z: 1 }), undefined);
  p.reward = { xp: 75 };
  const purse = p.gold;
  begin(s);
  s.builds[0].hp = 0;
  p.gold = 0;
  s.kills = 100;
  loss(s);
  assert.ok(remote(s).retryWave);
  act(s, q, { op: "retryWave" });
  assert.equal(s.phase, "Defeat");
  act(s, p, { op: "retryWave" });
  assert.equal(s.phase, "Build");
  assert.equal(s.wave, 4);
  assert.equal(s.hp, 620);
  assert.equal(s.players[0].gold, purse);
  assert.ok(s.builds[0].hp > 0);
  assert.equal(s.kills, 0);
  assert.equal(s.players[0].reward, undefined);
  assert.ok(s.players.every((p) => !p.ready));
  begin(s);
  loss(s);
  s.players.pop();
  assert.ok(!canRetry(s));
  assert.ok(!remote(s).retryWave);
});
test("Game Night spends a single retry across stages. Adventure repairs only surviving sites", () => {
  const s = nightRun(88);
  join(s, 1, "Ember", { hero: 0 });
  begin(s);
  loss(s);
  act(s, s.players[0], { op: "retryWave" });
  begin(s);
  loss(s);
  assert.ok(!canRetry(s));
  // A subsequent victory keeps the spent retry while carrying the draft.
  s.phase = "Victory";
  act(s, s.players[0], { op: "continue" });
  assert.equal(s.night.stage, 1);
  assert.equal(s.night.retried, true);
  for (const mode of [0, 1, 2]) {
    const c = fresh(3, mode, cleared, 0);
    join(c, 1, "Ember");
    begin(c);
    c.hp = 940;
    c.ward = 838;
    c.left = 0;
    advance(c);
    assert.equal(c.hp, mode ? 940 : 975);
    assert.equal(c.ward, mode ? 838 : 850);
    begin(c);
    loss(c);
    assert.equal(canRetry(c), mode === 0);
  }
});
test("A full old Arc and the Vale shrine survive the price and health migration", () => {
  const s = fresh(6, 0, cleared);
  join(s, 1, "Flint", { hero: 2 });
  assert.equal(s.works, 1);
  assert.equal(
    act(s, s.players[0], { op: "place", type: 7, x: 3, z: 9 }),
    undefined,
  );
  const data = JSON.parse(checkpoint(s));
  data.landscape = 7;
  data.builds[0].hp = 175;
  const restored = restoreCheckpoint(
    JSON.stringify(data),
    cleared,
    heroes.map(() => profile()),
  );
  assert.equal(restored.builds[0].hp, restored.builds[0].max);
  assert.equal(restored.works, 1);
});
test("The Keep sends exactly three south scouts and names blocked terrain", () => {
  const s = fresh(0, 0, [], 2);
  join(s, 1, "Ember");
  s.wave = 3;
  assert.equal(forecast(s).routes[4], 3);
  assert.match(placementBlock(s, { x: -5, z: -4 }), /rock/);
  assert.match(placementBlock(s, maps[0].core), /objective/);
});
test("Forecast puts prior losses and the Adventure repair above the next wave", () => {
  const s = fresh(1, 0, cleared, 0);
  join(s, 1, "Lark", { hero: 3 });
  s.wave = 5;
  s.hp = 795;
  s.lastWave = {
    wave: 4,
    hero: 22,
    defense: 78,
    rush: -1,
    lost: 3,
    breaches: [240, 0, 0],
    repaired: 35,
  };
  const plan = battlePlan(s, 1);
  assert.match(plan, /Left front −240 HP.*Repair \+35 HP/s);
  assert.ok(plan.indexOf("waveRecap") < plan.indexOf("planBody"));
  delete s.lastWave.repaired;
  assert.doesNotMatch(battlePlan(s, 1), /Repair \+35 HP/);
});
test("Temple forecasts give Summoners usable advice for the first air attack", () => {
  const s = fresh(4, 0, cleared, 0);
  join(s, 1, "Rowan", { hero: 4 });
  const text = battlePlan(s, 1);
  assert.match(text, /teal posts/);
  assert.equal(text.match(/Set a ranged tower to Flyers/g)?.length, 1);
  assert.doesNotMatch(text, /Roost/);
  s.wave = 4;
  assert.match(battlePlan(s, 1), /Right gate → left side of the bridge/);
  s.wave = 5;
  assert.match(battlePlan(s, 1), /Left gate → right side of the bridge/);
});
test("A hero who regenerates faster than the final enemy can hit cannot stall the wave", () => {
  const s = fresh();
  join(s, 1, "Ash", { hero: 1 });
  begin(s);
  s.left = 0;
  const p = s.players[0];
  Object.assign(p, maps[0].core);
  s.enemies = [mob(p.x, p.z, { cd: 0, type: 1 })];
  advance(s, 200);
  assert.ok(s.hp < 1000);
});
test("Arcanist marks round-trip and resolve once without hitting heroes. A remote Mystic mends and cleanses", () => {
  const s = fresh();
  join(s, 1, "Flint", { hero: 2 });
  join(s, 2, "Ash", { hero: 3 });
  const [p, q] = s.players;
  act(s, q, { op: "place", type: 10, x: 10, z: 4 });
  begin(s);
  const b = s.builds[0];
  b.hex = 2;
  b.hp -= 50;
  act(s, q, { op: "pingMap", x: b.x, z: b.z });
  act(s, q, { op: "burst" });
  assert.ok(!b.hex);
  assert.equal(b.hp, b.max - 15);
  b.cd = 5;
  const e = mob(6, 7);
  s.enemies = [e];
  act(s, p, { op: "burst", x: 6, z: 7 });
  assert.equal(remote(s).marks.find((m) => m.kind === 10).x, 6);
  advance(s, 16);
  assert.equal(e.hp, e.max);
  advance(s);
  assert.ok(e.hp < e.max - 180);
  assert.equal(p.hp, p.max);
  assert.ok(!s.marks.some((m) => m.kind === 10));
});
test("A switched track cancels freight protection. Hero hits bypass it", () => {
  for (const switched of [false, true]) {
    const s = fresh(1, 0, cleared, 0);
    join(s, 1, "Ash");
    s.wave = 2;
    if (switched) s.works = freightLane(s) + 1;
    begin(s);
    s.left -= 6;
    s.next = 0;
    advance(s);
    const e = s.enemies[0];
    assert.equal(!!remote(s).enemies[0].freight, !switched);
    s.players[0].x = e.x;
    s.players[0].z = e.z;
    advance(s, 1, { 1: { fire: true, auto: true } });
    assert.ok(e.hp < e.max);
  }
});
test("Six primary defenses offer twelve distinct drills. Training is bounded by earned levels", () => {
  const paths = heroes.flatMap((h) =>
    towerPaths(h.kit[0])
      .slice(0, 2)
      .map((v) => v.name),
  );
  assert.equal(new Set(paths).size, 12);
  const s = fresh();
  join(s, 1, "Ash", { level: 6, training: [0, 5, 0] });
  join(s, 2, "Ember", { level: 1, training: [10, 10, 10] });
  const [p, q] = s.players;
  assert.deepEqual(q.training, [0, 0, 0]);
  act(s, p, { op: "place", type: 0, x: -2, z: 5 });
  begin(s);
  s.builds[0].cd = 4;
  act(s, p, { op: "dash" });
  assert.equal(s.builds[0].cd, 0);
});
test("Tower protection absorbs hits until the King misses, then stays down", () => {
  const s = fresh(0, 0, [], 0);
  join(s, 1, "Ember");
  act(s, s.players[0], { op: "place", type: 0, x: 0, z: 2 });
  s.wave = 8;
  begin(s);
  const boss = mob(1, 1, { type: 3, towerGuard: true, pulse: 0 });
  s.enemies = [boss];
  advance(s);
  assert.equal(boss.hp, boss.max);
  assert.equal(remote(s).enemies[0].towerGuard, true);
  s.players[0].x = 12;
  advance(s, 55);
  assert.ok(!boss.towerGuard && boss.hp < boss.max);
});

test("Full coverage gives the Warden a solo route through the Mines and both spell and siege defenses a route through the Crown", () => {
  for (const [map, hero] of [
    [1, 1],
    [5, 1],
    [5, 2],
  ])
    for (const seed of [1867, 3734, 5601]) {
      const result = night([hero], map, seed, "Full defense");
      assert.ok(
        result.win,
        `${heroes[hero].name} on ${maps[map].name} at ${seed}`,
      );
    }
});
