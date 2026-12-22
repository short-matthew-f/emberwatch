import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  fresh,
  join,
  tick,
  spot,
  ward,
  capacity,
  rangeOf,
} from "../public/game.js";
import {
  heroes,
  profile,
  grant,
  kit,
  loot,
  maps,
  level,
} from "../public/campaign.js";
import { pack, unpack, binaryFrame, decoder } from "../public/net.js";
function world(hero = 0, map = 0, mode = 0) {
  const s = fresh(map, mode);
  join(s, 1, "Red", { hero });
  return s;
}
test("Each class has its own defenses and rejects other kits", () => {
  for (const [hero, h] of heroes.entries()) {
    const s = world(hero),
      p = s.players[0];
    s.gold = 2000;
    for (const [i, type] of h.kit.entries())
      act(s, p, { op: "place", type, x: i * 2, z: 2 });
    assert.deepEqual(
      s.builds.map((b) => b.type),
      h.kit,
    );
    assert.equal(p.mana, 50);
    act(s, p, {
      op: "place",
      type: heroes[(hero + 1) % 4].kit[0],
      x: -3,
      z: 1,
    });
    assert.equal(s.builds.length, 5);
    act(s, p, { op: "ready" });
    tick(s, {}, 0.05);
    act(s, p, { op: "burst" });
    assert.ok(p.skill > 0);
    assert.equal(unpack(JSON.parse(pack(s))).players[0].hero, hero);
  }
});
test("Five levels, branch choice, moving, shared capacity and building delay", () => {
  const s = world(),
    p = s.players[0];
  s.gold = 9999;
  act(s, p, { op: "place", type: 0, x: 2, z: 1 });
  let t = s.builds[0];
  for (let n = 0; n < 6; n++) act(s, p, { op: "upgrade", id: t.id, branch: 2 });
  assert.equal(t.level, 5);
  assert.equal(t.branch, 2);
  assert.ok(rangeOf(t) > 6);
  act(s, p, { op: "move", id: t.id, x: 6, z: 1 });
  assert.equal(t.x, 6);
  act(s, p, { op: "ready" });
  act(s, p, { op: "place", type: 0, x: -5, z: 5 });
  assert.equal(s.builds[1].delay, 1.5);
  for (let x = -14; x <= 14; x += 2)
    for (let z = -10; z <= 10; z += 2) {
      p.mana = 100;
      act(s, p, { op: "place", type: 0, x, z });
    }
  assert.equal(s.builds.length, capacity);
});
test("Hero progression, pack size, relic weapon and talents", () => {
  const save = profile();
  const item = loot(8, 0, 0);
  grant(save, item, 8);
  assert.equal(item.rarity, 4);
  assert.equal(kit(1, save).relic, true);
  for (let i = 0; i < 70; i++) grant(save, loot(1, 0, 0), 1);
  assert.equal(save.bag.length, 40);
  const base = kit(1, save).stats[0];
  save.tree[0]++;
  assert.equal(kit(1, save).stats[0], base + 4);
  assert.ok(level(save.xp) > 1);
  assert.equal(save.best, 8);
});
test("All maps and difficulties respect host selection, end conditions and private rewards", () => {
  for (const [map, m] of maps.entries())
    for (const mode of [0, 1, 2, 3]) {
      const s = world();
      join(s, 2, "Blue", { hero: 1 });
      act(s, s.players[1], { op: "travel", map, mode });
      assert.equal(s.map, 0);
      act(s, s.players[0], { op: "travel", map, mode });
      assert.equal(s.map, map);
      assert.equal(s.mode, mode);
      s.wave = mode === 3 ? 6 : 8;
      for (const p of s.players) act(s, p, { op: "ready" });
      for (let i = 0; i < 2200 && s.phase === "Battle"; i++) {
        for (const e of s.enemies) e.hp = 0;
        tick(s, {}, 0.05);
      }
      assert.equal(s.phase, mode === 3 ? "Build" : "Victory", m.name);
      assert.notEqual(s.players[0].reward, s.players[1].reward);
      assert.equal(s.players[1].reward.boss, true);
    }
});
test("Ashen Crown secondary objective can fall independently", () => {
  const s = world(0, 5);
  assert.equal(spot(s, ward), false);
  s.wave = 2;
  s.ward = 1;
  act(s, s.players[0], { op: "ready" });
  for (let i = 0; i < 1500 && s.phase === "Battle"; i++) tick(s, {}, 0.05);
  assert.equal(s.phase, "Defeat");
  assert.equal(s.ward, 0);
});
test("Pings expire and nearby teammates accelerate revives", () => {
  const s = world();
  join(s, 2, "Blue");
  const [a, b] = s.players;
  b.x = a.x;
  b.dead = 6;
  b.hp = 0;
  act(s, a, { op: "pingMap", x: 1, z: 1 });
  assert.equal(s.marks.length, 1);
  for (let i = 0; i < 80; i++) tick(s, {}, 0.05);
  assert.equal(b.dead, 0);
  assert.equal(a.revives, 1);
  assert.equal(s.marks.length, 0);
});
test("Binary delta stream reassembles variable-length snapshots and recovers after frame loss", () => {
  const s = world(3),
    decode = decoder();
  act(s, s.players[0], { op: "ready" });
  let prev,
    shorter = false;
  for (let n = 1; n <= 240; n++) {
    tick(s, { 1: { x: Math.sin(n), auto: true, fire: true } }, 0.05);
    const data = Buffer.from(pack(s));
    const packet = binaryFrame(n, data, n - 1, n % 20 ? prev : null);
    prev = data;
    if (packet.length < data.length) shorter = true;
    if (n === 15) continue;
    const msg = decode(packet.slice().buffer);
    if (!msg) {
      assert.ok(n > 15 && n < 20);
      continue;
    }
    assert.deepEqual(msg.frame, JSON.parse(data));
  }
  assert.ok(shorter);
});
import { restore } from "../public/campaign.js";
test("Portable hero saves preserve gear and reject invalid stats", () => {
  const data = { version: 1, heroes: heroes.map(() => profile()) };
  grant(data.heroes[1], loot(8, 2, 3), 8);
  const restored = restore(JSON.stringify(data));
  assert.deepEqual(kit(1, restored[1]), kit(1, data.heroes[1]));
  data.heroes[1].gear[0].stat = 100;
  assert.throws(() => restore(JSON.stringify(data)));
});
