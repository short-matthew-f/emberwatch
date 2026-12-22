import { test, after } from "node:test";
import assert from "node:assert/strict";
import {
  stages,
  startKiln,
  front,
  molten,
  fireRate,
  stoke,
  stoker,
} from "../public/kiln.js";
import { returnTower } from "../public/shift.js";
import { battlefields as maps, maps as campaign } from "../public/campaign.js";
import { act, tick, forecast, placementBlock, limit } from "../public/game.js";
import { inBasin, inland } from "../public/terrain.js";

after(() => {
  for (const m of stages) if (maps.includes(m)) maps.splice(maps.indexOf(m), 1);
});
const advance = (s, n) => {
  for (let i = 0; i < n; i++) tick(s, {}, 0.05);
};
const send = (s, op, data = {}) =>
  assert.equal(act(s, s.players[0], { op, ...data }), undefined);
test("all eight Kiln Yard queues use open roads, including the two B diversions", () => {
  for (const m of stages) {
    assert.equal(m.entrances.length, 3);
    for (const r of m.open) {
      assert.ok(m.remaining[r][0] > 30);
      for (const [x, z] of m.paths[r])
        assert.ok(inland(m, x, z) && !inBasin(m, x, z));
    }
  }
  for (let w = 1; w <= 8; w++) {
    const s = startKiln(0, w);
    assert.equal(campaign[s.map], undefined);
    const guide = forecast(s);
    const count = guide.routes.map(() => 0);
    send(s, "ready");
    for (let i = 0; i < 1600 && s.left; i++) {
      s.enemies = [];
      advance(s, 1);
      for (const e of s.enemies) {
        assert.ok(maps[s.map].open.includes(e.route));
        count[e.route]++;
      }
    }
    assert.equal(s.left, 0);
    assert.deepEqual(count, guide.routes);
    assert.deepEqual(
      count.flatMap((n, i) => (n ? [i] : [])),
      w < 4 ? [0, 1, 2] : w < 6 ? [0, 2, 3] : [0, 2, 4],
    );
  }
});
test("slag overtakes towers in order, and leaves a full two seconds to move after it stops", () => {
  const s = startKiln(0, 4),
    p = s.players[0];
  for (const x of [-5, 9, 27]) send(s, "place", { x, z: 5, type: 0 });
  const [first, middle, last] = s.builds;
  send(s, "upgrade", { id: first.id });
  s.hp = 830;
  send(s, "ready");
  advance(s, 160);
  assert.equal(s.hp, 930);
  assert.equal(front(s), -11);
  assert.equal(s.hand.length, 0);
  advance(s, 30);
  assert.deepEqual(s.hand, [first]);
  assert.equal(limit(s), 8);
  assert.equal(first.level, 2);
  assert.ok(molten(s, first));
  assert.ok(returnTower(s, p, first, first));
  assert.equal(returnTower(s, p, first, { x: 17, z: 26 }), undefined);
  send(s, "move", { id: middle.id, x: 20, z: 26 });
  advance(s, 159);
  assert.ok(!molten(s, last));
  advance(s, 1);
  assert.deepEqual(s.hand, [last]);
  advance(s, 10);
  assert.ok(Math.abs(front(s) - 29) < 1e-6);
  assert.ok(Math.abs(s.scrambleUntil - s.time - 2) < 1e-6);
  advance(s, 40);
  assert.equal(s.scrambleUntil, undefined);
  assert.equal(returnTower(s, p, last, { x: 22, z: 26 }), undefined);
  assert.equal(limit(s), 9);
});
test("a later wave start keeps the road hot until the glass opens, with speed confined to B", () => {
  const site = { x: 12, z: 6, type: 0 };
  for (const w of [5, 6]) {
    const s = startKiln(0, w);
    assert.match(placementBlock(s, site), /slag/);
    send(s, "ready");
    advance(s, 159);
    assert.ok(molten(s, site));
    advance(s, 1);
    assert.equal(molten(s, site), w === 5);
    if (w === 6) {
      assert.equal(placementBlock(s, site), undefined);
      const m = maps[s.map];
      assert.equal(m.roadSpeed({ route: 4, x: 14 }), 1.45);
      assert.equal(m.roadSpeed({ route: 4, x: -2 }), 1);
      assert.equal(m.roadSpeed({ route: 2, x: 14 }), 1);
    }
  }
});
test("stoking is local to this run and firing bonuses apply to actual cooldowns", () => {
  const s = startKiln(0, 4),
    p = s.players[0];
  assert.ok(stoke(s, p));
  const east = { x: 36, z: -18 };
  assert.equal(fireRate(s, east), 1);
  Object.assign(p, stoker);
  assert.equal(stoke(s, p), undefined);
  assert.ok(stoke(s, p));
  assert.equal(fireRate(s, east), 1.3);
  assert.equal(fireRate(startKiln(), east), 1);
  send(s, "place", { type: 0, x: -5, z: 4 });
  const b = s.builds[0];
  assert.equal(fireRate(s, b), 1.55);
  send(s, "ready");
  b.cd = 10;
  advance(s, 20);
  assert.ok(Math.abs(b.cd - 8.45) < 1e-6);
  advance(s, 140);
  assert.equal(fireRate(s, b), 1);
  assert.equal(fireRate(s, east), 1.3);
});
