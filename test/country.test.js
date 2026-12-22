import assert from "node:assert/strict";
import { test, after } from "node:test";
import { battlefields as maps, maps as campaign } from "../public/campaign.js";
import {
  startHearth,
  startDye,
  hearthStages,
  dyeStages,
  cutScreen,
  rideRope,
  visible,
  hidden,
  ropes,
  screens,
  fork,
} from "../public/country.js";
import {
  act,
  forecast,
  objectiveFor,
  placementBlock,
  tick,
} from "../public/game.js";
import { changing } from "../public/shift.js";
import { constrain } from "../public/terrain.js";
import { vats, homes } from "../public/country-layout.js";
after(() => {
  for (const m of [...hearthStages, ...dyeStages])
    if (maps.includes(m)) maps.splice(maps.indexOf(m), 1);
});
function go(s) {
  assert.equal(act(s, s.players[0], { op: "ready" }), undefined);
}
function advance(s, n) {
  for (let i = 0; i < n; i++) tick(s, {}, 0.05);
}
test("Both trials send real groups to each objective in every wave without changing the campaign", () => {
  for (const start of [startHearth, startDye])
    for (let wave = 1; wave <= 8; wave++) {
      const s = start(0, wave),
        m = maps[s.map];
      assert.equal(campaign[s.map], undefined);
      assert.equal(m.sites.length, 2);
      for (const site of m.sites) assert.equal(s[site.key], site.max);
      const plan = forecast(s);
      assert.equal(
        plan.total,
        plan.gates.reduce((n, g) => n + g.count, 0),
      );
      go(s);
      let spawned = 0,
        bosses = 0;
      const goals = new Set();
      for (let i = 0; s.left && i < 1800; i++) {
        s.enemies = [];
        advance(s, 1);
        for (const e of s.enemies) {
          assert.ok(e.hp > 0 && Number.isFinite(e.hp));
          const map = maps[s.map],
            site = map.sites.find((x) => x.point === objectiveFor(s, e));
          assert.ok(site);
          goals.add(site.key);
          if (e.type === 3) bosses++;
          if (start === startHearth && e.route >= 2) assert.ok(!changing(s));
          spawned++;
        }
      }
      assert.equal(spawned, plan.total);
      assert.equal(goals.size, 2);
      assert.equal(bosses, Number(wave === 8));
    }
});
test("A rope flips the preview. The whole north group stays committed even after the hero rides back", () => {
  const a = startHearth(),
    b = startHearth(),
    p = a.players[0];
  go(a);
  go(b);
  assert.equal(fork(a).route, 3);
  assert.equal(rideRope(a, p), undefined);
  assert.ok(rideRope(a, p));
  advance(a, 13);
  assert.ok(p.ride && p.x > 0);
  advance(a, 12);
  assert.ok(!p.ride);
  assert.equal(fork(a).route, 2);
  while (!a.forkTarget && a.time < 25) advance(a, 1);
  assert.equal(a.forkTarget, 2);
  assert.equal(rideRope(a, p), undefined);
  advance(a, 75);
  advance(b, 480);
  assert.equal(b.forkTarget, 3);
  for (const s of [a, b])
    assert.ok(
      s.round.plan.queue.slice(12, 18).every((e) => e.route === s.forkTarget),
    );
  assert.equal(fork(a).route, 3);
});
test("The ravine changes twice, repairs both crystals and exposes a crossing for players and towers", () => {
  const point = { x: 0, z: 4.6 };
  assert.ok(
    hearthStages[1].remaining[2][0] < 0.62 * hearthStages[0].remaining[2][0],
  );
  for (const wave of [4, 6]) {
    const s = startHearth(0, wave);
    s.hp = 700;
    s.spire = 945;
    assert.ok(placementBlock(s, point));
    go(s);
    advance(s, 159);
    assert.ok(changing(s));
    advance(s, 1);
    assert.equal(s.hp, 800);
    assert.equal(s.spire, 1000);
    assert.equal(!!placementBlock(s, point), wave === 4);
    const p = { ...point };
    constrain(maps[s.map], p);
    assert.equal(p.x === 0, wave === 6);
    assert.equal(!!s.scrambleUntil, true);
    advance(s, 240);
    assert.equal(s.scrambleUntil, undefined);
  }
});
test("A surviving attacker damages one crystal and crosses once, in either direction", () => {
  for (const route of [0, 1]) {
    const s = startHearth(0, 7);
    go(s);
    advance(s, 30);
    const e = s.enemies[0],
      m = maps[s.map];
    Object.assign(e, m.goals[route], { type: 0, route, cd: 0 });
    advance(s, 1);
    assert.equal(e.route, route + 4);
    assert.equal(e.index, 1);
    assert.equal(objectiveFor(s, e), m.goals[1 - route]);
    const first = route ? "spire" : "hp",
      second = route ? "hp" : "spire";
    assert.ok(s[first] < 1000);
    assert.equal(s[second], 1000);
    Object.assign(e, m.goals[1 - route], { cd: 0 });
    advance(s, 1);
    assert.ok(s[second] < 1000);
    assert.equal(e.route, route + 4);
  }
});
test("Racks hide distant enemies, allow adjacent hits and drop independently of other runs", () => {
  const a = startDye(),
    b = startDye(),
    p = a.players[0];
  const c = screens.find((c) => c.x > 36 && c.z < 0);
  const unit = { x: c.x, z: c.z - 6 },
    tower = { x: c.x - 7, z: c.z - 5, owner: 1 };
  assert.ok(hidden(a, unit));
  assert.ok(!visible(a, tower, unit));
  assert.ok(visible(a, { x: unit.x + 4, z: unit.z }, unit));
  assert.ok(placementBlock(a, c));
  Object.assign(p, { x: c.x, z: c.z - 4 });
  assert.ok(!hidden(a, unit));
  assert.ok(visible(a, tower, unit));
  assert.equal(cutScreen(a, p), undefined);
  assert.ok(cutScreen(a, p));
  Object.assign(p, { x: 0, z: 20 });
  assert.ok(!hidden(a, unit));
  assert.ok(hidden(b, unit));
  assert.equal(placementBlock(a, c), undefined);
  assert.ok(placementBlock(b, c));
});
test("The 20 second fire lifts the shroud once, preserves every road and makes the free move clock last 12 seconds", () => {
  const s = startDye(0, 5),
    before = maps[s.map];
  go(s);
  advance(s, 200);
  assert.ok(s.screens.length > 0 && s.screens.length < screens.length);
  advance(s, 199);
  assert.equal(maps[s.map], before);
  advance(s, 1);
  assert.equal(maps[s.map].stage, 1);
  assert.deepEqual(maps[s.map].roads, before.roads);
  assert.equal(s.screens, undefined);
  assert.ok(s.scrambleUntil);
  advance(s, 240);
  assert.equal(s.scrambleUntil, undefined);
  assert.equal(startDye(0, 6).screens, undefined);
});
test("Both map scenes and placement checks use the same occupied sites", () => {
  const a = startHearth(),
    b = startDye();
  for (const [x, z] of homes)
    assert.ok(placementBlock(a, { x: x * 1.15, z: z * 1.15 }));
  for (const r of ropes) assert.ok(placementBlock(a, r));
  for (const [x, z] of vats)
    assert.ok(placementBlock(b, { x: x * 1.05, z: z * 1.05 }));
  for (const c of screens) assert.ok(placementBlock(b, c));
  assert.ok(placementBlock(b, { x: 6, z: 0 }));
});
