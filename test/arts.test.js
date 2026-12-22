import { test } from "node:test";
import assert from "node:assert/strict";
import { act, tick, join, fresh, nightRun } from "../public/game.js";
import { heroes, kit, restore, profile } from "../public/campaign.js";
import { equip, recipe } from "../public/forge.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { artCooldown, artCost, arts, forms } from "../public/arts.js";
import { pack, unpack } from "../public/net.js";
import { pending } from "../public/night.js";

function setup(h, art = 1, rune = 0, level = 14) {
  const s = fresh();
  s.gold = 3000;
  join(s, 1, "Ally", { hero: h, art, rune, level });
  const p = s.players[0];
  p.x = 0;
  p.z = 0;
  const enemy = (id, x, z) => ({
    id,
    x,
    z,
    hp: 900,
    max: 900,
    speed: 0,
    angle: 0,
    type: 0,
    offset: 0,
    burn: 0,
    slow: 0,
    stun: 0,
    cd: 100,
    pulse: 100,
    lane: 1,
    index: 1,
    stage: 1,
  });
  const a = enemy(15, 0, -2),
    b = enemy(16, 2, -3);
  function tower(type = heroes[h].kit[0], x = 0, z = 0) {
    assert.equal(
      act(s, p, { op: "place", x, z, type, heading: Math.PI }),
      undefined,
    );
    return s.builds.at(-1);
  }
  function start() {
    for (const u of s.players) act(s, u, { op: "ready" });
    s.next = 100;
    s.enemies = [a, b];
  }
  const cast = () => act(s, p, { op: "art" });
  return { s, p, a, b, tower, cast, start };
}
for (const [h, hero] of heroes.entries()) {
  for (const [i, skill] of arts[h].entries()) {
    test(
      hero.name +
        " · " +
        skill.name +
        " resolves, syncs and respects its independent cooldown",
      () => {
        const { s, p, a, b, tower, start, cast } = setup(h, i + 1);
        const t = tower();
        t.hp -= 50;
        p.hp -= 40;
        b.hp = 1000;
        cast();
        assert.equal(p.artTime, 0);
        start();
        p.mana = artCost - 1;
        assert.match(cast(), /mana/);
        p.mana = 100;
        assert.equal(cast(), undefined);
        assert.equal(p.artTime, artCooldown);
        assert.equal(p.mana, 100 - artCost);
        assert.equal(p.skill, 0);
        assert.match(cast(), /recharging/);
        assert.equal(p.mana, 100 - artCost);
        switch (h * 2 + i) {
          case 0:
            assert.equal(a.hp, 900);
            assert.ok(b.hp < 1000);
            break;
          case 1:
            assert.equal(b.root, 2);
            break;
          case 2:
            assert.equal(p.guard, 2.5);
            assert.ok(t.hp > t.max - 50);
            break;
          case 3:
            assert.equal(a.stun, 1);
            assert.equal(b.stun, 0);
            break;
          case 4:
            assert.equal(a.burn, 3);
            assert.ok(b.x < 2);
            break;
          case 5:
            assert.ok(a.hp < 900);
            break;
          case 6:
            assert.ok(p.hp > p.max - 40);
            assert.equal(a.slow, 2.5);
            break;
          case 7:
            assert.ok(b.hp < 1000);
            break;
          case 8:
            assert.equal(p.essence, 2);
            assert.ok(p.hp > p.max - 40);
            break;
          case 9:
            assert.equal(p.essence, 3);
            break;
          case 10:
            assert.equal(b.oil, 4);
            break;
          case 11:
            assert.equal(b.acid, 3);
            break;
        }
        act(s, p, { op: "burst" });
        const u = unpack(JSON.parse(pack(s))).players[0];
        assert.equal(u.art, i + 1);
        assert.equal(u.artTime, artCooldown);
        assert.ok(u.skill > 0);
        if (h === 4) assert.ok(u.legion.length);
        tick(s, {}, 0.05);
        assert.ok(p.artTime < artCooldown);
      },
    );
  }
  test(
    hero.name +
      " · " +
      forms[hero.kit[0]].name +
      " survives checkpoints and changes targeting or impact",
    () => {
      const { s, p, a, b, tower, start } = setup(h);
      const t = tower();
      for (let i = 0; i < 2; i++)
        act(s, p, { op: "upgrade", id: t.id, branch: 3 });
      assert.equal(t.branch, 3);
      const loaded = restoreCheckpoint(
        checkpoint(s),
        null,
        heroes.map(profile),
      );
      assert.equal(loaded.builds[0].branch, 3);
      assert.equal(unpack(JSON.parse(pack(s))).builds[0].branch, 3);
      p.hp -= 50;
      if (h === 4) a.hp = 350;
      start();
      tick(s, {}, 0.05);
      switch (h) {
        case 0:
          assert.ok(b.hp < 900);
          break;
        case 1:
          assert.ok(a.root > 0);
          break;
        case 2:
          assert.ok(a.burn > 0);
          assert.equal(b.hp, 900);
          break;
        case 3:
          assert.equal(p.hp, p.max - 44);
          break;
        case 4:
          assert.ok(b.hp < 900);
          break;
        case 5:
          assert.ok(a.acid > 0);
          break;
      }
    },
  );
}
test("A rune follows its Charm through equipping, saves and swaps", () => {
  const save = { ...profile(), art: 2, xp: 1300 };
  const charm = { ...recipe(4, 1), rune: 3 },
    spare = recipe(4, 0);
  save.gear[4] = charm;
  save.bag.push(spare);
  assert.equal(kit(1, save).rune, 3);
  equip(save, spare);
  assert.equal(kit(1, save).rune, 0);
  const data = restore(
    JSON.stringify({
      version: 1,
      heroes: [save, profile(), profile(), profile()],
    }),
  )[0];
  assert.equal(data.art, 2);
  equip(data, data.bag[0]);
  assert.equal(kit(1, data).rune, 3);
  assert.equal(kit(1, { ...save, xp: 600 }).art, 0);
  assert.equal(kit(1, { ...save, xp: 700 }).art, 1);
  assert.equal(kit(1, { ...data, xp: 1000 }).rune, 0);
});
test("Invalid or empty casts spend nothing. Each rune adds exactly its intended effect", () => {
  for (const rune of [1, 2, 3, 99]) {
    const { s, p, tower, start, cast, a } = setup(0, 1, rune);
    const t = tower();
    t.cd = 2;
    p.dash = 1;
    p.hp -= 30;
    start();
    s.enemies = [];
    const mana = p.mana;
    assert.match(cast(), /range/);
    assert.equal(p.mana, mana);
    assert.equal(p.artTime, 0);
    s.enemies = [a];
    cast();
    assert.equal(!p.dash, rune === 1);
    assert.equal(!t.cd, rune === 2);
    assert.equal(p.hp > p.max - 30, rune === 3);
    assert.equal(
      unpack(JSON.parse(pack(s))).players[0].rune,
      rune === 99 ? 0 : rune,
    );
  }
});
test("Night choices override campaign gates and cannot be replaced by external equipment", () => {
  const s = nightRun(932, 1);
  join(s, 1, "Newcomer", { hero: 5, art: 2, rune: 2, level: 30 });
  const p = s.players[0];
  assert.equal(p.art, 0);
  assert.equal(p.rune, 0);
  while (pending(s, p))
    act(s, p, { op: "draft", step: p.picks.length, pick: 1 });
  assert.equal(p.art, 2);
  assert.equal(p.rune, 0);
  s.wave = 4;
  act(s, p, { op: "draft", step: 5, pick: 2 });
  assert.equal(p.rune, 3);
  assert.ok(act(s, p, { op: "loadout", load: { hero: 0, art: 1, rune: 1 } }));
  assert.equal(p.art, 2);
  assert.equal(p.rune, 3);
});
test("Invalid tower path IDs do not consume resources", () => {
  const { p, s, tower } = setup(3);
  const wall = tower(10);
  act(s, p, { op: "upgrade", id: wall.id });
  const gold = s.gold;
  assert.ok(act(s, p, { op: "upgrade", id: wall.id, branch: 4 }));
  assert.equal(s.gold, gold);
  assert.equal(wall.level, 2);
});
