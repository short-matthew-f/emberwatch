import { test, after } from "node:test";
import assert from "node:assert/strict";
import {
  startFerry,
  stages,
  mooring,
  cutRope,
  returnTower,
} from "../public/ferry.js";
import { battlefields as maps, maps as campaign } from "../public/campaign.js";
import {
  act,
  tick,
  rangeOf,
  placementBlock,
  forecast,
  limit,
} from "../public/game.js";
import { inland, inBasin } from "../public/terrain.js";
import { floorHeight, pickBuildSite } from "../public/elevation.js";

after(() => {
  for (const m of stages) if (maps.includes(m)) maps.splice(maps.indexOf(m), 1);
});
const advance = (s, ticks) => {
  for (let i = 0; i < ticks; i++) tick(s, {}, 0.05);
};
function send(s, op, props = {}) {
  return act(s, s.players[0], { op, ...props });
}
test("the top of Orchard Hill covers sections of both original roads", () => {
  const map = stages[0];
  const b = { type: 0, x: -9, z: 0 };
  const radius = rangeOf(b, map);
  const h = floorHeight(map, b.x, b.z);
  assert.ok(h > 1);
  const picked = pickBuildSite(map, { x: b.x, z: b.z - 0.75 * h });
  assert.ok(Math.abs(picked.z - b.z) < 0.001);
  for (const r of map.open) {
    assert.ok(
      map.paths[r].some(([x, z]) => Math.hypot(b.x - x, b.z - z) < radius),
    );
  }
});
test("all eight waves enter through active gates with real approach distance", () => {
  for (const m of stages)
    for (const r of m.open) {
      assert.ok(m.remaining[r][0] > 30);
      if (r === 2) continue;
      for (const [x, z] of m.paths[r])
        assert.ok(inland(m, x, z) && !inBasin(m, x, z));
    }
  for (let w = 1; w <= 8; w++) {
    const s = startFerry(0, w);
    const guide = forecast(s);
    const expected = stages[w >= 6 ? 2 : w >= 4 ? 1 : 0];
    assert.deepEqual(
      guide.routes.flatMap((n, r) => (n ? [r] : [])),
      expected.open,
    );
    send(s, "ready");
    const tally = guide.routes.map(() => 0);
    for (let t = 0; t < 1500 && s.left; t++) {
      // Remove the previous arrivals to isolate the whole spawn schedule.
      s.enemies = [];
      tick(s, {}, 0.05);
      for (const e of s.enemies) {
        assert.ok(maps[s.map].open.includes(e.route));
        assert.ok(Number.isFinite(e.hp) && e.hp > 0);
        tally[e.route]++;
      }
    }
    assert.deepEqual(tally, guide.routes);
  }
});
test("flood rescues an invested defense, reserves its slot and keeps it after free moves close", () => {
  const s = startFerry(0, 4),
    p = s.players[0];
  send(s, "place", { x: -18, z: -13, type: 0 });
  const b = s.builds[0];
  send(s, "upgrade", { id: b.id });
  send(s, "upgrade", { id: b.id, branch: 2 });
  b.hp -= 25;
  const before = structuredClone(b);
  Object.assign(p, { x: b.x, z: b.z });
  s.hp = 870;
  send(s, "ready");
  advance(s, 159);
  assert.equal(s.hand.length, 0);
  const old = s.enemies[0];
  advance(s, 1);
  assert.equal(s.hp, 970);
  assert.equal(s.hand[0], b);
  assert.equal(s.builds.length, 0);
  assert.equal(limit(s), 8);
  assert.ok(inland(maps[s.map], p.x, p.z));
  assert.equal(old, s.enemies[0]);
  assert.ok(placementBlock(s, b));
  assert.ok(returnTower(s, p, b, b));
  advance(s, 241);
  assert.equal(s.scrambleUntil, undefined);
  const gold = s.gold,
    mana = p.mana;
  assert.equal(returnTower(s, p, b, { x: 14, z: -24 }), undefined);
  assert.equal(s.gold, gold);
  assert.equal(p.mana, mana);
  assert.ok(returnTower(s, p, b, { x: 18, z: -22 }));
  assert.equal(s.hand.length, 0);
  assert.equal(limit(s), 9);
  for (const k of ["id", "owner", "hp", "max", "level", "spent", "branch"])
    assert.equal(b[k], before[k]);
});
test("free repositioning is limited to twelve seconds in both change waves", () => {
  for (const wave of [4, 6]) {
    const s = startFerry(0, wave);
    send(s, "place", { x: 28, z: -5, type: 0 });
    const move = (x) => send(s, "move", { id: s.builds[0].id, x, z: -5 });
    send(s, "ready");
    advance(s, 159);
    assert.ok(move(23));
    assert.equal(s.builds[0].x, 28);
    advance(s, 1);
    assert.equal(s.hp, 1000);
    const gold = s.gold;
    assert.equal(move(22), undefined);
    assert.equal(s.builds[0].x, 22);
    advance(s, 239);
    assert.equal(move(25), undefined);
    advance(s, 1);
    assert.ok(move(24));
    assert.equal(s.builds[0].x, 25);
    assert.equal(s.gold, gold);
  }
});
test("cutting the west rope holds one skiff only once per wave", () => {
  const s = startFerry(0, 4),
    p = s.players[0];
  send(s, "ready");
  assert.ok(cutRope(s, p));
  Object.assign(p, mooring);
  assert.equal(cutRope(s, p), undefined);
  assert.ok(cutRope(s, p));
  advance(s, 225);
  const boats = s.enemies.filter((e) => e.route === 2);
  assert.ok(boats.length >= 2);
  assert.equal(boats.filter((e) => e.root > 0).length, 1);
  const x = boats[0].x;
  advance(s, 60);
  assert.equal(boats[0].x, x);
  advance(s, 110);
  assert.ok(boats[0].x > x);
});
test("trial stages stay outside the campaign and reward catalog", () => {
  const count = campaign.length;
  const s = startFerry();
  assert.equal(campaign.length, count);
  assert.ok(!campaign[s.map]);
  assert.equal(maps[s.map], stages[0]);
});
