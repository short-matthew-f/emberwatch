import assert from "node:assert/strict";
import test from "node:test";
import { maps, profile } from "../public/campaign.js";
import {
  fresh,
  act,
  tick,
  join,
  spot,
  move,
  forecast,
  siegeRune,
  siegeSlot,
  siegeLoss,
} from "../public/game.js";
import { clearShot, inland, onShelf } from "../public/terrain.js";
import { pack, unpack } from "../public/net.js";
import { reactions } from "../public/combat.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";

test("Every authored road stays inland and clears the solid terrain, including the forks", () => {
  for (const map of maps)
    for (const path of map.paths) {
      for (let i = 1; i < path.length; i++) {
        const [x, z] = path[i - 1],
          [u, v] = path[i];
        assert.ok(Math.hypot(x - u, z - v) > 0.01);
        for (let j = 0; j <= 50; j++) {
          const a = x + ((u - x) * j) / 50,
            b = z + ((v - z) * j) / 50;
          assert.ok(inland(map, a, b, -1e-6), map.name);
          assert.ok(!onShelf(map, a, b, 0.75), map.name + " " + a + " " + b);
        }
      }
    }
});
test("Movement slides along a shelf, construction rejects both rock and open air", () => {
  const s = fresh(1);
  join(s, 1, "Ranger");
  const p = s.players[0];
  Object.assign(p, { x: -10, z: 0 });
  for (let n = 0; n < 8; n++) move(p, { x: 1, z: 0.3 }, 0.05, 1);
  assert.ok(p.x < -9 && p.z > 0.2);
  for (const [x, z] of [
    [-8, 0],
    [-21, -12],
  ]) {
    assert.equal(spot(s, { x, z }), false);
    assert.ok(act(s, p, { op: "place", type: 0, x, z }));
  }
});
function shot(type, x, z, enemyType = 0, opts = {}) {
  const s = fresh(1);
  join(s, 1, "Tester", { hero: type === 8 ? 2 : type === 10 ? 3 : 0 });
  const p = s.players[0];
  s.gold = 500;
  assert.equal(act(s, p, { op: "place", type, x, z }), undefined);
  const b = s.builds[0];
  Object.assign(b, opts.build);
  act(s, p, { op: "ready" });
  s.left = 1;
  s.next = 100;
  const e = {
    id: 214,
    lane: 0,
    index: 3,
    type: enemyType,
    x: -5,
    z: 0,
    hp: 1000,
    max: 1000,
    speed: 0,
    offset: 0,
    angle: 0,
    burn: 0,
    slow: 0,
    cd: 10,
    stun: 0,
    pulse: 2,
    stage: 1,
    ...opts.enemy,
  };
  s.enemies.push(e);
  for (let i = 0; i < (type === 8 ? 15 : 1); i++) tick(s, {}, 0.05);
  return s;
}
test("The Mines gallery blocks direct ground fire. Moving, lobbing or targeting flyers works", () => {
  const m = maps[1];
  assert.equal(clearShot(m, { x: -10, z: 0 }, { x: -5, z: 0 }), false);
  assert.equal(clearShot(m, { x: -5, z: 0 }, { x: -10, z: 0 }), false);
  assert.equal(shot(0, -10, 0).defenseDamage, 0);
  assert.ok(shot(0, -5, 4).defenseDamage > 0);
  assert.ok(shot(8, -10, 0).defenseDamage > 0);
  assert.ok(shot(0, -10, 0, 7).defenseDamage > 0);
});
test("Only a successful combination labels damage in multiplayer frames", () => {
  for (const slow of [0, 1]) {
    const s = shot(10, -5, 2, 0, {
      build: { branch: 3, level: 3 },
      enemy: { slow },
    });
    const frame = unpack(JSON.parse(pack(s)));
    assert.equal(
      frame.fx.some((f) => reactions.get(f.color) === "Spirit ×1.65"),
      !!slow,
    );
  }
});
test("Old saves preserve tower investments when a shelf replaces a site", () => {
  const s = fresh(1);
  join(s, 1, "Ranger");
  s.gold = 500;
  act(s, s.players[0], { op: "place", type: 0, x: -10, z: 0 });
  act(s, s.players[0], { op: "upgrade", id: s.builds[0].id });
  const data = JSON.parse(checkpoint(s));
  delete data.landscape;
  data.builds[0].x = -8;
  data.x = -8;
  data.z = 0;
  const saved = restoreCheckpoint(JSON.stringify(data), [], [profile()]);
  assert.ok(saved);
  assert.equal(saved.gold, s.gold);
  assert.equal(saved.builds[0].level, 2);
  assert.ok(!onShelf(maps[1], saved.players[0].x, saved.players[0].z));
  assert.ok(spot({ ...saved, builds: [] }, saved.builds[0]));
});

test("Every siege route reaches its forecast rune, transmits the cast, and hits its assigned base only once", () => {
  for (const map of [1, 2, 3, 4])
    for (const roll of [0, 1, 2]) {
      const s = fresh(
        map,
        0,
        maps.map(() => 7),
        roll,
      );
      s.wave = 3;
      join(s, 1, "Guest");
      const p = s.players[0],
        rune = siegeRune(s);
      const remote = unpack(JSON.parse(pack(s)));
      assert.deepEqual(siegeRune(remote), rune);
      const gate = forecast(remote).gates[rune.lane];
      assert.equal(gate.queue.filter((e) => e.siege && e.type === 8).length, 1);
      act(s, p, { op: "ready" });
      s.left = siegeSlot;
      s.next = 0;
      tick(s, {}, 0.05);
      s.next = 200;
      const e = s.enemies[0];
      for (let i = 0; i < 1400 && !e.channel; i++) tick(s, {}, 0.05);
      assert.ok(e.channel > 0, "Missing cast on " + map + " " + rune.lane);
      assert.ok(unpack(JSON.parse(pack(s))).enemies[0].channel > 0);
      assert.equal(s.hp, 1000);
      for (let i = 0; i < 67; i++) tick(s, {}, 0.05);
      const west = map === 3 && rune.lane === 0;
      assert.equal(s.hp, 1000 - (west ? 0 : siegeLoss));
      assert.equal(s.ward, 850 - (west ? siegeLoss : 0));
      assert.equal(s.round.breaches[rune.lane], siegeLoss);
      assert.equal(e.rune, undefined);
    }
});
test("A campaign tower hurts an Invoker but a hero interrupts its channel", () => {
  const s = fresh(
    4,
    0,
    maps.map(() => 7),
    0,
  );
  join(s, 1, "Guest");
  const p = s.players[0];
  s.wave = 3;
  const r = siegeRune(s);
  assert.equal(
    act(s, p, { op: "place", type: 0, x: r.x, z: r.z + 4.9 }),
    undefined,
  );
  act(s, p, { op: "ready" });
  s.builds[0].cd = 100;
  s.left = siegeSlot;
  s.next = 0;
  tick(s, {}, 0.05);
  s.next = 200;
  const e = s.enemies[0];
  for (let i = 0; i < 850 && !e.channel; i++) tick(s, {}, 0.05);
  assert.ok(e.channel);
  s.builds[0].cd = 0;
  tick(s, {}, 0.05);
  assert.ok(e.hp > 0 && e.engaged);
  assert.ok(e.channel > 0);
  Object.assign(p, { x: e.x, z: e.z + 2 });
  tick(s, { 1: { fire: true, auto: true } }, 0.05);
  assert.equal(e.channel, undefined);
  assert.equal(e.rune, undefined);
  assert.equal(s.hp, 1000);
});
