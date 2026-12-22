import { test } from "node:test";
import assert from "node:assert/strict";
import {
  act,
  forecast,
  tick,
  placementBlock,
  heightBonus,
  limit,
  roadTime,
} from "../public/game.js";
import { pickBuildSite } from "../public/elevation.js";
import {
  startMarket,
  intercept,
  mark,
  richest,
  street,
  collectorPosition,
} from "../public/market.js";
import { blocks, streets, crossed } from "../public/market-layout.js";
import { returnTower } from "../public/shift.js";

const send = (s, op, args = {}) => act(s, s.players[0], { op, ...args });
function tower(s, x, z, type = 0) {
  assert.equal(send(s, "place", { x, z, type }), undefined);
  return s.builds.at(-1);
}
function until(s, time) {
  for (let i = Math.round((time - s.time) * 20); i > 0; i--) {
    // Step using simulation time so Build cannot masquerade as a transition.
    assert.equal(s.phase, "Battle");
    tick(s, {}, 0.05);
  }
}
test("Market Cross forecasts every entrance and schedules the two escorts after the breach", () => {
  for (let wave = 1; wave <= 8; wave++) {
    const s = startMarket(0, wave);
    const { total, gates } = forecast(s);
    assert.equal(
      total,
      gates.reduce((n, g) => n + g.count, 0),
    );
    assert.equal(
      gates.filter((g) => g.count).length,
      wave < 4 ? 4 : wave < 6 ? 5 : 6,
    );
    if (wave === 4 || wave === 6)
      assert.ok(gates[wave === 4 ? 4 : 5].queue[0].at > 10);
    send(s, "ready");
    assert.equal(s.left, total);
  }
});
test("Gold roof picking, reach and placement match the standing market buildings", () => {
  const s = startMarket();
  for (const b of blocks) {
    if (!b.roof) {
      assert.ok(placementBlock(s, b));
      continue;
    }
    const target = pickBuildSite(s.board, {
      x: b.x + 0.3,
      z: b.z - 0.75 * b.top,
    });
    assert.equal(target.x, b.x);
    assert.equal(target.z, b.z);
    assert.equal(heightBonus(s.board, { ...target, type: 0 }), 4);
    assert.equal(heightBonus(s.board, { ...target, type: 13 }), 0);
    assert.equal(placementBlock(s, target), undefined);
    assert.ok(placementBlock(s, { x: b.x + 2, z: b.z }));
  }
});
test("Sales, moving and upgrades steer the thief only before lock, then arriving enemies use the actual cut", () => {
  const s = startMarket(0, 4),
    other = startMarket(0, 4);
  const first = tower(s, 3, 3),
    second = tower(s, -4, -2),
    third = tower(s, 5, 0);
  assert.equal(richest(s), first);
  send(s, "upgrade", { id: second.id });
  assert.equal(mark(s).id, second.id);
  send(s, "ready");
  until(s, 1);
  send(s, "sell", { id: second.id });
  assert.equal(mark(s).id, first.id);
  assert.equal(send(s, "move", { id: first.id, x: 21, z: 8 }), undefined);
  const path = street(mark(s));
  until(s, 5);
  assert.equal(s.collector.id, first.id);
  assert.ok(send(s, "move", { id: first.id, x: 15, z: 9 }));
  send(s, "upgrade", { id: third.id });
  assert.equal(s.collector.id, first.id);
  const old = roadTime(s, 4);
  s.hp = 820;
  until(s, 8);
  assert.equal(s.hp, 920);
  assert.equal(s.board.stage, 1);
  assert.deepEqual(s.board.paths[4], path);
  assert.notEqual(old, roadTime(s, 4));
  assert.equal(other.board.paths[4], streets[4]);
  assert.ok(!s.board.blocks.some((b) => crossed(path, b)));
  assert.equal(s.collector.loot, first);
  assert.equal(limit(s), 8);
  until(s, 16);
  const unit = s.enemies.find((e) => e.route === 4);
  assert.ok(unit);
  assert.ok(unit.z > streets[4][0][1] && unit.x < streets[4][0][0]);
  const [a, b] = path;
  assert.ok(
    Math.abs(
      (unit.z - a[1]) * (b[0] - a[0]) - (unit.x - a[0]) * (b[1] - a[1]),
    ) /
      Math.hypot(b[0] - a[0], b[1] - a[1]) <
      1,
  );
  until(s, 20);
  assert.equal(s.held, first);
  assert.equal(s.scrambleUntil, undefined);
  assert.equal(limit(s), 8);
  s.left = 0;
  s.enemies = [];
  tick(s, {}, 0.05);
  assert.equal(s.wave, 5);
  assert.deepEqual(s.hand, [first]);
  assert.equal(s.held, undefined);
  assert.deepEqual(s.board.paths[4], path);
});
test("Dislodging the loot preserves the slot, investment, health and chosen branch", () => {
  const s = startMarket(0, 6),
    p = s.players[0];
  const roof = s.board.blocks.find((b) => b.roof && b.x < -20);
  const b = tower(s, roof.x, roof.z);
  send(s, "upgrade", { id: b.id });
  send(s, "upgrade", { id: b.id, branch: 2 });
  b.hp -= 13;
  const before = [b.id, b.spent, b.hp, b.branch];
  send(s, "ready");
  until(s, 8);
  assert.equal(s.board.stage, 2);
  assert.equal(s.board.roof(b.x, b.z), 0);
  assert.equal(s.collector.loot, b);
  assert.ok(intercept(s, p));
  Object.assign(p, collectorPosition(s.collector, s.time));
  assert.equal(intercept(s, p), undefined);
  assert.ok(intercept(s, p));
  assert.equal(limit(s), 8);
  assert.ok(returnTower(s, p, b, { x: 0, z: 0 }));
  assert.equal(returnTower(s, p, b, { x: 4, z: -4 }), undefined);
  assert.equal(limit(s), 9);
  assert.deepEqual([b.id, b.spent, b.hp, b.branch], before);
  assert.equal(s.builds.filter((t) => t === b).length, 1);
});
test("A second defense on a collapsed rooftop goes straight to hand. An empty field still opens a street", () => {
  const s = startMarket(0, 4);
  const roof = blocks.find((b) => b.roof && crossed(streets[4], b));
  const target = tower(s, 23.4, -13.5);
  const saved = tower(s, roof.x, roof.z);
  send(s, "ready");
  until(s, 8);
  assert.equal(s.collector.loot, target);
  assert.deepEqual(s.hand, [saved]);
  const empty = startMarket(0, 4);
  send(empty, "ready");
  until(empty, 8);
  assert.equal(empty.board.stage, 1);
  assert.equal(empty.collector.loot, undefined);
  assert.equal(empty.hand.length, 0);
  assert.equal(empty.board.paths[4].length, 2);
});
