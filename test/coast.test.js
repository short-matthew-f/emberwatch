import assert from "node:assert/strict";
import { test, after } from "node:test";
import {
  battlefields as maps,
  maps as campaign,
  heroes,
} from "../public/campaign.js";
import {
  act,
  forecast,
  placementBlock,
  heightBonus,
  tick,
} from "../public/game.js";
import { changing, returnTower } from "../public/shift.js";
import {
  coastIds,
  startCoast,
  coastStages,
  useCoast,
  switchDike,
  turns,
  lit,
  lamp,
} from "../public/coast.js";

const map = (s) => maps[s.map];
const start = (s) =>
  assert.equal(act(s, s.players[0], { op: "ready" }), undefined);
const advance = (s, n) => {
  for (let i = 0; i < n; i++) tick(s, {}, 0.05);
};
after(() => {
  for (const id of coastIds)
    for (const m of coastStages(id))
      if (maps.includes(m)) maps.splice(maps.indexOf(m), 1);
});

test("All coastal and final solo trials have eight playable schedules, indexed objectives and one finale", () => {
  for (const id of coastIds)
    for (let w = 1; w <= 8; w++) {
      const s = startCoast(id, w % heroes.length, w);
      assert.equal(campaign[s.map], undefined);
      assert.equal(s.players[0].hero, w % 6);
      const f = forecast(s);
      assert.equal(
        f.gates.reduce((sum, g) => sum + g.count, 0),
        f.total,
      );
      assert.ok(f.routes.every(Number.isFinite));
      start(s);
      assert.equal(s.left, f.total);
      const q = s.round.plan.queue;
      assert.equal(q.filter((e) => e.type === 3).length, +(w === 8));
      const stage = coastStages(id)[w < 4 ? 0 : w < 6 ? 1 : 2];
      for (const e of q) {
        assert.ok(stage.goals[e.route]);
        assert.ok(e.lane < s.round.breaches.length);
      }
      advance(s, w === 4 && id === "yard" ? 335 : 175);
      assert.equal(map(s), stage);
      assert.ok(s.enemies.every((e) => map(s).goals[e.route]));
      assert.equal(!!s.scrambleUntil, w === 4 || w === 6);
    }
});
test("Every active objective has a local legal defense site in every settled layout", () => {
  for (const id of coastIds)
    for (const w of [1, 5, 8]) {
      const s = startCoast(id, 0, w);
      for (const { point, number } of map(s).sites) {
        let count = 0;
        for (let dz = -8; dz <= 8; dz += 2)
          for (let dx = -8; dx <= 8; dx += 2)
            if (!placementBlock(s, { x: point.x + dx, z: point.z + dz }))
              count++;
        assert.ok(count >= 2, id + " " + w + " crystal " + number);
      }
    }
});
test("Harvest front spreads across twelve files. Each bale hits a ground enemy once", () => {
  const s = startCoast("harvest", 0, 8);
  assert.equal(new Set(map(s).paths.map((r) => r[0][1])).size, 12);
  assert.ok(heightBonus(map(s), { x: 25 * 1.75, z: -19 * 1.75, type: 0 }) > 0);
  start(s);
  advance(s, 8);
  const e = s.enemies[0];
  Object.assign(s.players[0], { x: e.x, z: e.z });
  assert.equal(useCoast(s, { x: 0, z: 0 }), undefined);
  advance(s, 1);
  assert.ok(s.bale.hits.has(e.id));
  assert.ok(useCoast(s));
});
test("Pruning buys exactly one wave. The glass guard protects the hero-facing side", () => {
  const s = startCoast("glass", 0, 4);
  assert.ok(changing(s));
  assert.equal(useCoast(s), undefined);
  assert.ok(useCoast(s));
  assert.ok(!changing(s));
  start(s);
  advance(s, 170);
  assert.equal(map(s).stage, 0);
  s.phase = "Build";
  s.wave = 5;
  s.time = 0;
  s.enemies = [];
  assert.ok(changing(s));
  start(s);
  advance(s, 161);
  assert.equal(map(s).stage, 1);
  assert.ok(map(s).goals.every((pt) => pt === map(s).sites[0].point));
  const boss = { x: -3, z: 0 };
  Object.assign(s.players[0], { x: -10, z: 0 });
  assert.ok(
    map(s).bossHit(s, boss, { x: 10, z: 0 }) >
      map(s).bossHit(s, boss, { x: -10, z: 0 }),
  );
});
test("Sluice choices are local, capped at four and patching restores future routes", () => {
  const a = startCoast("pans"),
    b = startCoast("pans");
  const before = turns(a);
  assert.ok(switchDike(a, 0));
  assert.equal(switchDike(a, 1), undefined);
  assert.equal(switchDike(a, 0), undefined);
  assert.notDeepEqual(turns(a), before);
  assert.deepEqual(turns(b), before);
  const choice = turns(a);
  start(a);
  advance(a, 345);
  assert.notEqual(a.broken, undefined);
  assert.notDeepEqual(turns(a), choice);
  assert.equal(useCoast(a), undefined);
  assert.deepEqual(turns(a), choice);
  assert.ok(
    a.round.plan.queue.slice(-a.left).every((e) => choice.includes(e.route)),
  );
  const tide = startCoast("pans", 0, 5);
  assert.ok(placementBlock(tide, { x: 0, z: 24 }));
  assert.ok(heightBonus(map(tide), { x: -27.5, z: 21.25, type: 0 }));
  const dry = startCoast("pans", 0, 7);
  start(dry);
  assert.equal(useCoast(dry), undefined);
  assert.ok(dry.crack.until > dry.time);
});
test("Launching the hull is a one-shot action with a timed fallback and a permanent new gate", () => {
  for (const wait of [0, 5, 8]) {
    const s = startCoast("yard", 0, 4);
    start(s);
    advance(s, wait * 20);
    if (wait !== 8) assert.equal(useCoast(s), undefined);
    assert.ok(useCoast(s));
    advance(s, 161);
    assert.equal(map(s).stage, 1);
    assert.ok(s.kills > 0);
    assert.ok(map(s).paths[3][0][0] > 65);
  }
});
test("Two beacon fires can survive. A drowned outer village cannot count toward victory", () => {
  const s = startCoast("shore", 0, 6);
  const p = s.players[0],
    gold = s.gold;
  Object.assign(p, map(s).sites[0].point);
  assert.equal(useCoast(s), undefined);
  Object.assign(p, map(s).sites[1].point);
  advance(s, 1);
  assert.equal(s.gold, gold + 55);
  assert.deepEqual(s.saved, [1]);
  Object.assign(p, map(s).sites[0].point);
  assert.ok(useCoast(s));
  s.ward = 0;
  start(s);
  advance(s, 161);
  assert.equal(map(s).sites.length, 3);
  assert.equal(s.phase, "Battle");
  assert.equal(s.ward, 0);
  s.east = 0;
  advance(s, 1);
  assert.equal(s.phase, "Defeat");
});
test("A lighthouse withdrawal preserves an upgraded defense. The lamp controls tower damage", () => {
  const s = startCoast("light", 0, 4);
  const p = s.players[0];
  let where;
  for (let x = 49; x < 60 && !where; x++)
    for (let z = 16; z < 26; z++)
      if (!placementBlock(s, { x, z })) where = { x, z };
  assert.ok(where);
  assert.equal(act(s, p, { op: "place", ...where, type: 0 }), undefined);
  const b = s.builds[0];
  assert.equal(act(s, p, { op: "upgrade", id: b.id }), undefined);
  start(s);
  advance(s, 161);
  assert.equal(s.hand[0], b);
  assert.equal(b.level, 2);
  assert.ok(returnTower(s, p, b, where));
  const spot = { x: lamp.x + 4, z: lamp.z };
  assert.equal(returnTower(s, p, b, spot), undefined);
  const boss = { x: -32, z: 0 };
  assert.equal(map(s).bossHit(s, boss, b), 0);
  assert.equal(useCoast(s, boss), undefined);
  assert.ok(lit(s, boss));
  assert.equal(map(s).bossHit(s, boss, b), 1);
});

test("Points divert one unstarted B column and preserve the destination", () => {
  for (const w of [1, 4, 6]) {
    const s = startCoast("roundhouse", 0, w);
    assert.equal(useCoast(s), undefined);
    start(s);
    assert.ok(useCoast(s));
    const q = s.round.plan.queue;
    assert.ok(q.slice(0, 6).every((e) => e.route === 3 && e.lane === 3));
    assert.ok(q.slice(6).every((e) => e.route !== 3));
    advance(s, 170);
    assert.equal(map(s).goals[3], map(s).goals[0]);
    assert.ok(map(s).remaining[3][0] > map(s).remaining[0][0]);
  }
  const s = startCoast("roundhouse");
  start(s);
  advance(s, 11);
  assert.equal(useCoast(s), undefined);
  assert.ok(s.round.plan.queue.slice(0, 6).every((e) => e.route === 0));
  assert.ok(s.round.plan.queue.slice(18, 24).every((e) => e.route === 3));
});
test("Old Man Hill can postpone either shift, once per trial", () => {
  for (const wave of [4, 6]) {
    const s = startCoast("hill", 0, wave),
      stage = map(s).stage;
    assert.equal(useCoast(s), undefined);
    assert.ok(!changing(s));
    start(s);
    advance(s, 170);
    assert.equal(map(s).stage, stage);
    Object.assign(s, { wave: wave + 1, time: 0, phase: "Build", enemies: [] });
    assert.ok(useCoast(s));
    assert.ok(changing(s));
    start(s);
    advance(s, 170);
    assert.equal(map(s).stage, stage + 1);
  }
});
test("Ice carries an upgraded tower with its floe and steering is local to a run", () => {
  const positions = [];
  for (const steer of [false, true]) {
    const s = startCoast("thaw", 0, 4),
      p = s.players[0];
    assert.equal(
      act(s, p, { op: "place", type: 0, x: 21, z: -15, heading: 1 }),
      undefined,
    );
    const b = s.builds[0];
    assert.equal(act(s, p, { op: "upgrade", id: b.id }), undefined);
    if (steer) assert.equal(useCoast(s), undefined);
    start(s);
    advance(s, 161);
    assert.equal(s.builds[0], b);
    assert.equal(b.level, 2);
    assert.notEqual(b.x, 21);
    assert.notEqual(b.z, -15);
    assert.ok(!placementBlock(s, b, b.id));
    positions.push(b.x);
  }
  assert.ok(Math.abs(positions[0] - positions[1] - (146 * 3) / 120) < 1e-6);
});
test("The span drops defenses into reserve and the rope cuts a nearby skiff", () => {
  const s = startCoast("bridge", 0, 4),
    p = s.players[0];
  assert.equal(act(s, p, { op: "place", type: 0, x: -10, z: 0 }), undefined);
  start(s);
  advance(s, 175);
  assert.equal(s.hand.length, 1);
  assert.ok(placementBlock(s, { x: -10, z: 0 }));
  const boat = s.enemies[0];
  Object.assign(boat, { x: -9, z: 18, index: 4 });
  assert.equal(useCoast(s), undefined);
  assert.ok(useCoast(s));
  advance(s, 21);
  assert.ok(!s.enemies.includes(boat));
  advance(s, 20);
  assert.equal(p.ride, undefined);
  assert.equal(p.x, 6);
  assert.ok(useCoast(s));
});
test("The storm rescues dune towers and sealing a door redirects only future stair troops", () => {
  const s = startCoast("palace", 0, 4),
    p = s.players[0];
  assert.ok(useCoast(s));
  assert.equal(act(s, p, { op: "place", type: 0, x: 0, z: -20 }), undefined);
  start(s);
  advance(s, 170);
  assert.equal(s.hand.length, 1);
  for (const side of [-1, 1]) {
    const a = startCoast("palace", 0, 6);
    start(a);
    const q = a.round.plan.queue;
    const closed = side < 0 ? 2 : 3;
    const count = q.filter((e) => e.route >= 2).length;
    assert.equal(useCoast(a, { x: side, z: 0 }), undefined);
    assert.ok(useCoast(a, { x: -side, z: 0 }));
    assert.ok(q.every((e) => e.route !== closed));
    assert.equal(q.filter((e) => e.route === 5 - closed).length, count);
  }
});
test("Only the five-second fair blackout accepts a lantern. Forks start at A", async () => {
  const { blackout } = await import("../public/wonders.js");
  const s = startCoast("fair", 0, 4);
  start(s);
  advance(s, 35);
  assert.ok(!blackout(s));
  assert.ok(useCoast(s));
  advance(s, 1);
  assert.ok(blackout(s));
  assert.equal(useCoast(s, { x: -60, z: -20 }), undefined);
  assert.equal(s.lantern, "A");
  assert.ok(useCoast(s));
  advance(s, 99);
  assert.ok(blackout(s));
  advance(s, 1);
  assert.ok(!blackout(s));
  for (const m of coastStages("fair").slice(1)) {
    assert.deepEqual(m.paths[0][0], m.paths[4][0]);
    assert.notEqual(m.goals[0], m.goals[4]);
  }
});
