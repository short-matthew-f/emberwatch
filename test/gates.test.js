import test from "node:test";
import assert from "node:assert/strict";
import { fresh, nightRun, forecast, act, join, tick } from "../public/game.js";
import { pending } from "../public/night.js";
import { pack, unpack, STEP } from "../public/net.js";
import { gateDetail, gateThreat } from "../public/gates.js";
import { maps } from "../public/campaign.js";
const cleared = maps.map(() => 7);

test("Gate queues match real spawn ticks, routes, elites and hunts over the wire", () => {
  for (const [s, w, n, rush] of [
    [fresh(0, 0, cleared, 1), 1, 1, false],
    [fresh(2, 0, cleared, 2), 2, 4, true],
    [fresh(3, 1, cleared, 7), 3, 3, false],
    [fresh(7, 2, cleared, 8), 4, 4, true],
    [fresh(6, 2, cleared, 1), 5, 2, false],
    [fresh(1, 0, cleared, 2), 8, 4, false],
    [fresh(3, 0, cleared, 3), 6, 3, false],
    [fresh(7, 0, cleared, 4), 7, 2, false],
    [fresh(5), 8, 1, false],
    [fresh(7), 6, 2, false],
    [fresh(3), 7, 3, false],
    [fresh(4, 3), 12, 3, false],
    [nightRun(4294967295, 3), 4, 2, true],
    [nightRun(123), 1, 1, false],
  ]) {
    s.wave = w;
    for (let i = 0; i < n; i++) join(s, i + 1, "Guest");
    for (const p of s.players) {
      while (s.night && pending(s, p))
        assert.equal(
          act(s, p, { op: "draft", step: p.picks.length, pick: 0 }),
          undefined,
        );
      if (rush) act(s, p, { op: "rush", yes: true, wave: w, map: s.map });
    }
    const plan = forecast(unpack(JSON.parse(pack(s))));
    const expected = plan.gates
      .flatMap((g, lane) => g.queue.map((e) => ({ ...e, lane })))
      .sort((a, b) => a.at - b.at);
    for (const p of s.players) act(s, p, { op: "ready" });
    assert.equal(s.left, expected.length);
    for (let step = 1; s.left; step++) {
      assert.ok(step < 5000);
      s.enemies = [];
      tick(s, {}, STEP / 1000);
      if (!s.enemies.length) continue;
      const e = s.enemies[0],
        next = expected.shift();
      assert.deepEqual(
        [
          (step * STEP) / 1000,
          e.lane,
          e.route,
          e.type,
          e.elite || 0,
          !!e.marked,
        ],
        [next.at, next.lane, next.route, next.type, next.elite, next.marked],
      );
    }
    assert.equal(expected.length, 0);
  }
});
test("Coordinated groups take one road per pair, flank bosses and divide the two objectives", () => {
  for (let map = 0; map < maps.length; map++)
    for (const wave of [4, 5, 8, 12])
      for (let roll = 0; roll < 9; roll++) {
        const s = fresh(map, wave === 12 ? 3 : 0, cleared, roll);
        s.wave = wave;
        join(s, 1, "Guest");
        const { gates } = forecast(s);
        const seen = new Set();
        for (const group of wave === 4 ? ["convoy"] : ["convoy", "vanguard"]) {
          const lane = gates.findIndex((g) =>
            g.queue.some((e) => e.formation === group),
          );
          assert.ok(!seen.has(lane));
          seen.add(lane);
          const pair = gates[lane].queue.filter((e) => e.formation === group);
          assert.deepEqual(
            pair.map((e) => e.type),
            group === "convoy" ? [2, 5] : [9, 6],
          );
          assert.equal(pair[0].route, pair[1].route);
          if (maps[map].ward || wave === 8 || wave === 12)
            assert.notEqual(lane, 1);
        }
      }
  const s = fresh(7, 2, cleared, 2);
  join(s, 1, "Guest");
  s.wave = 8;
  const html = gateDetail(s, 1);
  assert.match(html, />Ward</);
  assert.match(html, />Crystal</);
  assert.match(html, /Boss/);
});
test("Healers keep behind the Brute, hold heals until needed, and resume normal speed on its death", () => {
  const s = fresh();
  join(s, 1, "Guest");
  s.wave = 4;
  act(s, s.players[0], { op: "ready" });
  for (const slot of [12, 9]) {
    s.next = 0;
    s.left = slot;
    tick(s, {}, 0.05);
  }
  const [lead, e] = s.enemies;
  s.next = 100;
  const [x, z] = maps[s.map].paths[e.route][0];
  const [tx, tz] = maps[s.map].paths[e.route][1];
  const d = Math.hypot(tx - x, tz - z);
  Object.assign(lead, { x: x + (tx - x) / d, z: z + (tz - z) / d, offset: 0 });
  Object.assign(e, { x, z, pulse: 0, offset: 0 });
  const move = () => {
    const { x, z } = e;
    tick(s, {}, 0.05);
    return Math.hypot(e.x - x, e.z - z);
  };
  assert.ok(move() < e.speed * 0.05 * 0.5);
  assert.ok(e.pulse <= 0);
  lead.hp = lead.max - 10;
  move();
  assert.equal(lead.hp, lead.max);
  assert.equal(e.pulse, 3);
  lead.hp = 0;
  assert.ok(Math.abs(move() - e.speed * 0.05) < 1e-8);
});

test("Gate summaries flag one planning threat and use the count for that gate", () => {
  const show = (types, siege = false) =>
    gateThreat({ types, queue: [{ siege }] });
  assert.equal(show({}), "");
  assert.equal(show({ 0: 14, 1: 2 }), "2 Runners");
  assert.equal(show({ 0: 14, 2: 2, 6: 4, 11: 3 }), "4 Wraiths");
  assert.equal(show({ 2: 4, 5: 1 }), "4 Brutes");
  assert.equal(show({ 2: 4, 5: 2 }), "2 Healers");
  assert.equal(show({ 8: 1, 5: 2 }, true), "Siege");
  assert.equal(show({ 3: 1, 8: 1, 5: 2 }, true), "1 Boss");
  assert.equal(show({ 3: 2 }), "2 Bosses");
});
