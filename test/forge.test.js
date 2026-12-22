import test from "node:test";
import assert from "node:assert/strict";
import {
  heroes,
  maps,
  profile,
  restore,
  kit,
  loot,
  grant,
  comparison,
  effectiveStats,
  outfit,
} from "../public/campaign.js";
import {
  relics,
  packSize,
  craftCost,
  temper,
  craft,
  equip,
  salvage,
} from "../public/forge.js";
import { fresh, join, act, tick } from "../public/game.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";

const spare = () => ({ slot: 1, stat: 0, rarity: 1, value: 6, boss: false });
test("crafting is deterministic, never overspends, and only equips an empty slot", () => {
  const s = profile();
  s.shards = craftCost * 2;
  for (const args of [
    [-1, 3],
    [3, 9],
    [1.5, 1],
    ["0", 4],
  ])
    assert.equal(craft(s, ...args), null);
  const a = craft(s, 0, 1),
    b = craft(s, 0, 4);
  assert.equal(s.gear[0], a);
  assert.deepEqual(s.bag, [b]);
  assert.equal(b.stat, 4);
  assert.equal(b.value, 11);
  assert.equal(b.locked, true);
  assert.equal(craft(s, 1, 2), null);
  assert.equal(s.shards, 0);
  assert.ok(equip(s, b));
  assert.equal(s.gear[0], b);
  assert.deepEqual(s.bag, [a]);
  assert.equal(salvage(s, a), false);
  a.locked = false;
  assert.ok(salvage(s, a));
  assert.equal(salvage(s, a), false);
  assert.equal(salvage(s, b), false);
  assert.equal(s.shards, 3);
});
test("tempering has three ranks, costs 3/6/9 shards and stops at 25", () => {
  const s = profile();
  s.shards = 2;
  const a = spare();
  s.bag.push(a);
  assert.equal(temper(s, a), false);
  assert.equal(a.value, 6);
  s.shards = 18;
  for (const remaining of [15, 9, 0]) {
    assert.ok(temper(s, a));
    assert.equal(s.shards, remaining);
  }
  s.shards = 9;
  assert.equal(temper(s, a), false);
  assert.equal(a.value, 12);
  assert.equal(temper(s, spare()), false);
  const b = { ...spare(), value: 24 };
  s.gear[1] = b;
  assert.ok(temper(s, b));
  assert.equal(b.value, 25);
  assert.equal(temper(s, b), false);
  assert.equal(s.shards, 6);
});
test("overflow respects locks, protects a new relic and recycles one item exactly once", () => {
  const save = profile();
  save.gear[0] = { ...spare(), slot: 0 };
  save.bag = Array.from({ length: packSize }, () => ({
    ...spare(),
    locked: true,
  }));
  save.bag[2].locked = false;
  const drop = loot(8, 0, 2);
  assert.deepEqual(grant(save, drop, 6), { shards: 2, stored: true });
  assert.equal(save.bag.length, packSize);
  assert.equal(save.bag[0].origin, 2);
  assert.ok(save.bag[0].locked);
  const prev = save.bag.slice();
  assert.deepEqual(grant(save, loot(8, 0, 4), 8), { shards: 8, stored: false });
  assert.deepEqual(save.bag, prev);
  save.shards = 20;
  assert.equal(craft(save, 0, 2), null);
  assert.equal(save.shards, 20);
  assert.ok(craft(save, 4, 0));
});
test("compares effective values after talent and gear caps", () => {
  const s = profile();
  s.tree[0] = 10;
  s.gear[0] = { ...spare(), slot: 0, value: 25 };
  s.gear[1] = { ...spare(), value: 20 };
  assert.deepEqual(effectiveStats(s), [75, 0, 0, 0, 0]);
  assert.deepEqual(comparison(s, { ...spare(), value: 25 }), [0, 0, 0, 0, 0]);
  assert.deepEqual(
    comparison(s, { ...spare(), stat: 1, value: 11 }),
    [-10, 11, 0, 0, 0],
  );
  assert.equal(s.gear[1].value, 20);
});
test("older saves keep their Keep relic, new saves preserve the forge and reject invalid fields", () => {
  const data = { version: 1, heroes: heroes.map(() => profile()) };
  const s = data.heroes[0];
  delete s.shards;
  s.gear[0] = { ...spare(), slot: 0, boss: true, rarity: 4 };
  const legacy = restore(JSON.stringify(data))[0];
  assert.equal(legacy.shards, 0);
  assert.equal(kit(0, legacy).origin, 0);
  s.shards = 30;
  const item = craft(s, 3, 2);
  temper(s, item);
  grant(s, loot(8, 0, 7), 8);
  const round = restore(JSON.stringify(data))[0];
  assert.deepEqual(round.gear[3], item);
  assert.equal(round.shards, 15);
  assert.equal(round.bag[0].origin, 7);
  for (const [target, key, bad] of [
    [s, "shards", -1],
    [s, "shards", 0.4],
    [item, "rank", 4],
    [s.bag[0], "origin", 8],
  ]) {
    const before = target[key];
    target[key] = bad;
    assert.throws(() => restore(JSON.stringify(data)));
    target[key] = before;
  }
});
test("all eight boss drops work on every hero, through retries and solo checkpoints", () => {
  for (const hero of heroes.keys())
    for (const map of maps.keys()) {
      const saves = heroes.map(() => profile());
      const save = saves[hero];
      grant(save, loot(8, 1, map), 8);
      const load = kit(hero, save);
      assert.equal(load.origin, map);
      const s = fresh(map, 1);
      join(s, 1, "Test", load);
      s.phase = "Defeat";
      act(s, s.players[0], { op: "reset" });
      assert.equal(s.players[0].origin, map);
      assert.equal(
        restoreCheckpoint(checkpoint(s), [], saves).players[0].origin,
        map,
      );
    }
  const player = {};
  outfit(player, { relic: true, origin: "3" });
  assert.equal(player.origin, 0);
  outfit(player, { relic: false, origin: 4 });
  assert.equal(player.origin, 0);
});
function arena(origin, type = 0) {
  const s = fresh();
  join(s, 1, "Ranger", { hero: 0, relic: true, origin });
  const p = s.players[0];
  p.z = 1;
  p.hp = 60;
  p.skill = 4;
  p.shots = 4;
  for (const x of [-3, 0]) act(s, p, { op: "place", x, z: 1, type: 0 });
  for (const b of s.builds) b.cd = 30;
  s.builds[0].hp = 50;
  s.builds[1].hp = 150;
  act(s, p, { op: "ready" });
  s.enemies = [-2, -1, 0, 1, 7].map((x, i) => ({
    x,
    z: 0,
    hp: 1000,
    max: 1000,
    type: i ? 0 : type,
    stun: 1,
    slow: 0,
    cd: 0,
    burn: 0,
    stage: 1,
    index: 1,
    lane: 1,
    offset: 0,
    speed: 1,
    pulse: 3,
  }));
  return {
    s,
    p,
    attack: () => tick(s, { 1: { auto: true, fire: true } }, 0.05),
  };
}
test("each relic activates on its advertised condition and respects recharge", (t) => {
  t.mock.method(Math, "random", () => 0.99);
  const base = heroes[0].power + 2;
  for (const id of relics.keys()) {
    const { s, p, attack } = arena(id);
    attack();
    assert.equal(p.shots, 5);
    assert.equal(
      1000 - s.enemies[0].hp,
      Math.round(base * (id === 0 ? 2 : id === 5 ? 1 : 1.5)),
    );
    assert.equal(s.builds[0].hp, id === 1 ? 59 : 50);
    assert.equal(s.builds[1].hp, 150);
    assert.equal(s.enemies[1].slow > 0, id === 2);
    assert.ok(s.enemies.at(-1).slow <= 0);
    assert.equal(p.hp, id === 3 ? 69.6 : 60);
    assert.equal(s.enemies.filter((e) => e.hp < 1000).length, id === 4 ? 3 : 1);
    assert.equal(p.skill < 3.5, id === 6);
    assert.equal(p.guard > 0, id === 7);
  }
  const boss = arena(5, 3);
  boss.attack();
  assert.equal(1000 - boss.s.enemies[0].hp, Math.round(base * 2.5));
  const plain = arena(7);
  plain.p.shots = 3;
  plain.p.relicAt = 2;
  plain.attack();
  assert.equal(1000 - plain.s.enemies[0].hp, base);
  assert.equal(plain.p.guard, 0);
});

test("Awakened relics repair, recharge, replenish mana and stun only eligible targets", () => {
  for (const id of [3, 4, 6, 7]) {
    const { s, p, attack } = arena(id);
    p.awakened = true;
    p.mana = 50;
    for (const e of s.enemies) {
      e.stun = 0;
      e.cd = 5;
    }
    attack();
    assert.equal(p.shots, 5);
    assert.equal(s.builds[0].hp, id === 3 ? 60 : 50);
    assert.equal(p.overdrive, id === 4 ? 1.5 : 0);
    assert.equal(p.mana, id === 6 ? 56.15 : 50.15);
    assert.equal(s.enemies[0].stun > 0, id === 7);
    assert.ok(s.enemies.at(-1).stun <= 0);
  }
});
