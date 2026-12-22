import { test, after } from "node:test";
import assert from "node:assert/strict";
import {
  stages,
  startPond,
  door,
  operatePond,
  washed,
  sailsOn,
  shut,
} from "../public/pond.js";
import { battlefields as maps, maps as campaign } from "../public/campaign.js";
import { act, tick, placementBlock, limit, forecast } from "../public/game.js";
import { returnTower } from "../public/shift.js";
import { constrain } from "../public/terrain.js";
after(() => {
  for (const m of stages) if (maps.includes(m)) maps.splice(maps.indexOf(m), 1);
});
function advance(s, n) {
  for (let i = 0; i < n; i++) tick(s, {}, 0.05);
}
function send(s, op, data) {
  assert.equal(act(s, s.players[0], { op, ...data }), undefined);
}
test("Mill Pond opens a shorter crossing, then a church approach with room to defend", () => {
  const [a, b, shortcut, c] = stages[0].remaining.map((r) => r[0]);
  assert.ok(shortcut > a * 0.5 && shortcut < a * 0.6 && b > 30 && c > 30);
  for (let w = 1; w <= 8; w++) {
    const s = startPond(0, w);
    assert.ok(!campaign[s.map]);
    const guide = forecast(s);
    const count = guide.routes.map(() => 0);
    send(s, "ready");
    for (let i = 0; i < 1800 && s.left; i++) {
      s.enemies = [];
      advance(s, 1);
      for (const e of s.enemies) {
        assert.ok(maps[s.map].open.includes(e.route));
        if (e.route === 4) assert.equal(e.type, 7);
        if (w === 6 && e.route === 3) assert.ok(s.time >= 13);
        count[e.route]++;
      }
    }
    assert.deepEqual(count, guide.routes);
    assert.deepEqual(
      count.flatMap((v, i) => (v ? [i] : [])),
      w < 4 ? [0, 1, 4] : w < 6 ? [1, 2] : [1, 2, 3],
    );
  }
});
test("the bridge fails with the second hit, the 12 second move clock starts on dry ground", () => {
  const s = startPond(0, 4),
    p = s.players[0],
    bridge = { x: 38.4, z: 28.2 },
    bed = { x: -12, z: -10 };
  send(s, "place", { type: 0, ...bridge });
  const tower = s.builds[0];
  send(s, "upgrade", { id: tower.id });
  Object.assign(p, bridge);
  s.hp = 820;
  send(s, "ready");
  advance(s, 107);
  assert.equal(s.hand.length, 0);
  advance(s, 1);
  assert.equal(s.hand[0], tower);
  assert.equal(tower.level, 2);
  assert.equal(limit(s), 8);
  assert.ok(!washed(p));
  assert.match(placementBlock(s, bridge), /torrent/);
  advance(s, 51);
  assert.equal(s.scrambleUntil, undefined);
  assert.match(placementBlock(s, bed), /water/);
  advance(s, 1);
  assert.equal(s.hp, 920);
  assert.ok(Math.abs(s.scrambleUntil - s.time - 12) < 1e-6);
  const gold = s.gold;
  assert.equal(returnTower(s, p, tower, bed), undefined);
  assert.equal(s.gold, gold);
  assert.equal(s.builds[0], tower);
  advance(s, 240);
  assert.equal(s.scrambleUntil, undefined);
  assert.ok(placementBlock(s, bridge));
});
test("an armed mill waits for a real flyer then sweeps only the flight path in its reach", () => {
  const s = startPond(),
    p = s.players[0];
  send(s, "ready");
  assert.equal(operatePond(s, p), undefined);
  assert.ok(operatePond(s, p));
  advance(s, 400);
  assert.equal(s.sailEnd, undefined);
  for (let n = 0; n < 500 && !s.sailEnd; n++) advance(s, 1);
  assert.ok(sailsOn(s));
  assert.ok(s.kills >= 1);
  assert.ok(s.enemies.some((e) => e.type !== 7));
  advance(s, 241);
  assert.ok(!sailsOn(s));
});
test("bracing delays C for eight seconds without consuming entries or delaying the other gates", () => {
  function arrivals(hold) {
    const s = startPond(0, 6);
    send(s, "ready");
    const times = [[], [], [], []];
    for (let i = 0; i < 1800 && s.left; i++) {
      s.enemies = [];
      advance(s, 1);
      if (i === 199 && hold) {
        const p = s.players[0];
        assert.ok(operatePond(s, p));
        Object.assign(p, door);
        assert.equal(operatePond(s, p), undefined);
        assert.ok(shut(s));
        assert.ok(operatePond(s, p));
      }
      for (const e of s.enemies) times[e.route].push(i);
    }
    assert.equal(s.left, 0);
    assert.ok(!shut(s));
    return times;
  }
  const normal = arrivals(false),
    braced = arrivals(true);
  for (const route of [1, 2, 3]) {
    assert.equal(braced[route].length, normal[route].length);
    normal[route].forEach((t, i) =>
      assert.ok(
        Math.abs(braced[route][i] - t - (route === 3 ? 160 : 0)) <=
          (route === 3 ? 1 : 0),
      ),
    );
  }
});
test("island and causeway are accessible but only dry land accepts towers", () => {
  const s = startPond();
  const p = { x: -30, z: -1 };
  constrain(stages[0], p);
  assert.equal(p.x, -30);
  assert.match(placementBlock(s, p), /water/);
  assert.equal(placementBlock(s, { x: -8, z: -1 }), undefined);
  p.z = 10;
  constrain(stages[0], p);
  assert.ok(p.x < -30);
});
