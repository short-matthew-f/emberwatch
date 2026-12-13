import test from "node:test";
import assert from "node:assert/strict";
import {
  profile,
  grant,
  loot,
  restore,
  heroes,
  kit,
  outfit,
  maps,
} from "../public/campaign.js";
import { act, fresh, join, nightRun, tick } from "../public/game.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { pack, unpack } from "../public/net.js";
import { equip, salvage, recipe, temper, packSize } from "../public/forge.js";
import {
  bonuses,
  layout,
  dropPattern,
  patternMaps,
  knows,
  imprint,
  setChanges,
  patternOf,
} from "../public/sets.js";

const remote = (s) => unpack(JSON.parse(pack(s)));
const piece = (slot, pattern) => ({
  ...recipe(slot, 2),
  pattern,
  locked: false,
});
function dressed(patterns) {
  const save = profile();
  save.xp = 1500;
  for (const [i, id] of patterns.entries())
    grant(save, { ...piece(i + 1, id), xp: 0 }, 1);
  return save;
}
function start(code, h = 0, extra = 0) {
  const s = fresh();
  join(s, 1, "Test", { hero: h, setCode: code, level: 16, art: 1 });
  for (let i = 0; i < extra; i++) join(s, i + 2, "Ally", { hero: 1 });
  const [p] = s.players;
  for (const u of s.players) {
    Object.assign(u, { x: 0, z: 0 });
    act(s, u, { op: "ready" });
  }
  s.next = 0;
  tick(s, {}, 0.05);
  s.next = 100;
  const e = s.enemies[0];
  Object.assign(e, { hp: 5000, max: 5000, x: 0, z: -1, cd: 99, speed: 0 });
  return { s, p, e };
}
function shoot(s) {
  const p = s.players[0];
  p.cd = 0;
  tick(s, { [p.id]: { fire: true, auto: true } }, 0.05);
}

test("Fine and better nonweapon drops teach regional patterns without changing relics or bonus rolls", () => {
  for (const [map] of maps.entries()) {
    const distribution = [0, 0, 0, 0];
    for (let i = 0; i < 6; i++) distribution[dropPattern(map, (i + 0.5) / 6)]++;
    assert.equal(distribution[patternMaps[map]], 4);
    assert.deepEqual(distribution.slice(1).sort(), [1, 1, 4]);
    for (let wave = 1; wave <= 6; wave++) {
      const item = loot(wave, 2, map);
      assert.equal(!!patternOf(item), !!item.slot && item.rarity > 0);
      if (wave === 6) assert.equal(item.origin, map);
    }
  }
  const save = dressed([1]);
  save.bag = Array.from({ length: packSize }, () => recipe(2, 0));
  assert.equal(grant(save, { ...piece(1, 2), xp: 1 }, 1).stored, false);
  assert.ok(knows(save, 2));
  assert.ok(!knows(save, 3));
});

test("Set progress survives swaps, salvage, tempering, a free re-imprint and a portable save", () => {
  const save = dressed([1, 1, 2, 2]);
  save.shards = 12;
  save.gear[4].rune = 2;
  assert.deepEqual(bonuses(layout(save.gear), 16), [0, 2, 2, 0]);
  assert.deepEqual(setChanges(save.gear, piece(3, 1), 16), [
    { gain: false, name: "Foundry · 2 pieces" },
  ]);
  assert.ok(imprint(save, 3, 1));
  assert.equal(save.shards, 8);
  assert.deepEqual(setChanges(save.gear, piece(4, 1), 16), [
    { gain: true, name: "Kestrel · 4 pieces" },
  ]);
  assert.ok(imprint(save, 4, 1));
  assert.equal(save.shards, 4);
  assert.ok(temper(save, save.gear[4]));
  const spare = piece(4, 3);
  grant(save, { ...spare, xp: 0 }, 1);
  const charm = save.gear[4];
  assert.ok(equip(save, save.bag[0]));
  assert.equal(salvage(save, charm), false);
  assert.ok(equip(save, charm));
  assert.ok(salvage(save, save.bag[0]));
  const [copy] = restore(
    JSON.stringify({
      version: 1,
      heroes: [save, profile(), profile(), profile()],
    }),
  );
  const shards = copy.shards;
  assert.ok(imprint(copy, 4, 3));
  assert.equal(copy.shards, shards);
  assert.equal(copy.gear[4].rank, 1);
  assert.equal(kit(0, copy).rune, 2);
  assert.equal(patternOf(copy.gear[4]), 3);
  assert.equal(patternOf(copy.gear[3]), 1);
});
test("Old gear stays plain. Locked patterns, insufficient shards, weapons and invalid layouts confer no bonus", () => {
  const save = profile();
  save.gear[0] = recipe(0, 0);
  save.gear[2] = recipe(2, 3);
  save.shards = 4;
  save.patterns = 1;
  assert.equal(imprint(save, 2, 1), false);
  save.xp = 400;
  assert.equal(imprint(save, 2, 2), false);
  assert.equal(imprint(save, 0, 1), false);
  assert.equal(imprint(save, 1, 1), false);
  assert.equal(imprint(save, "2", 1), false);
  assert.equal(save.shards, 4);
  save.shards = 3;
  assert.equal(imprint(save, 2, 1), false);
  assert.equal(kit(0, save).setCode, 0);
  for (const code of [-1, 1.1, 256, 999, "85", {}, null]) {
    const p = {};
    outfit(p, { level: 30, setCode: code, sets: [0, 4, 4, 4] });
    assert.deepEqual(p.sets, [0, 0, 0, 0]);
  }
  for (let code = 0; code < 256; code++) {
    assert.deepEqual(bonuses(code, 2), [0, 0, 0, 0]);
    assert.ok(bonuses(code, 9).every((v) => v <= 2));
    assert.ok(bonuses(code, 10).reduce((a, b) => a + b, 0) <= 4);
  }
  assert.deepEqual(bonuses(85, 3), [0, 2, 0, 0]);
  assert.deepEqual(bonuses(85, 10), [0, 4, 0, 0]);
});
test("All six specialists consume one Kestrel charge on a landed basic attack and only hit two extra foes", () => {
  for (const h of heroes.keys()) {
    const { s, p, e } = start(85, h);
    act(s, p, { op: "dash" });
    assert.equal(remote(s).players[0].volley, 3);
    tick(s, { 1: { fire: true, ax: 12, az: 3 } }, 0.05);
    assert.equal(p.shots, 0);
    assert.ok(p.volley > 0);
    shoot(s);
    assert.equal(p.volley, 0);
    assert.ok(e.slow > 1);
    assert.equal(p.shots, 1);
  }
  const { s, p, e } = start(85);
  s.enemies.push(...[2, 3, 4].map((x) => ({ ...e, x, id: 100 + x })));
  act(s, p, { op: "dash" });
  shoot(s);
  assert.equal(s.enemies.filter((v) => v.hp < v.max).length, 3);
  assert.equal(s.enemies[3].hp, 5000);
  const pair = start(5);
  act(pair.s, pair.p, { op: "dash" });
  for (let i = 0; i < 62; i++) tick(pair.s, {}, 0.05);
  assert.equal(pair.p.volley, 0);
});
test("Foundry repairs the owner's weakest two and accelerates only that player's ready defenses", () => {
  const { s, p } = start(170, 4, 1);
  const b = [10, 40, 80, 10].map((hp, i) => ({
    id: 100 + i,
    type: 0,
    owner: i === 3 ? 2 : 1,
    hp,
    max: 100,
    x: 10,
    z: i * 2,
    cd: 2,
    delay: 0,
    angle: 0,
    level: 1,
    spent: 50,
    branch: 0,
  }));
  s.builds = b;
  act(s, p, { op: "burst" });
  assert.deepEqual(
    b.map((v) => v.hp),
    [18, 48, 80, 10],
  );
  assert.equal(remote(s).players[0].overdrive, 4);
  act(s, p, { op: "burst" });
  tick(s, {}, 0.05);
  assert.equal(b[0].hp, 18);
  assert.ok(Math.abs(b[0].cd - 1.9375) < 1e-8);
  assert.equal(b[3].cd, 1.95);
});
test("Moonwell counts actual hits, heals one eligible ally and applies a single cooldown reduction", () => {
  const { s, p, e } = start(255, 1, 3);
  const [, near, other, away] = s.players;
  p.hp = 50;
  near.hp = 10;
  other.hp = 40;
  away.hp = 1;
  away.offline = true;
  p.skill = p.artTime = 4;
  s.enemies.push({ ...e, id: 301, x: 1 });
  for (let i = 0; i < 5; i++) shoot(s);
  assert.equal(remote(s).players[0].cycle, 5);
  assert.equal(near.hp, 10);
  shoot(s);
  assert.equal(p.cycle, 0);
  assert.ok(p.hp > 50 && near.hp > 10);
  assert.equal(other.hp, 40);
  assert.equal(away.hp, 1);
  assert.ok(e.slow > 0);
  assert.ok(Math.abs(p.skill - 2.95) < 1e-8);
  assert.ok(Math.abs(p.artTime - 2.95) < 1e-8);
});
test("Equipment persists across campaign transitions, respects build locks and never enters Game Night", () => {
  const save = dressed([3, 3, 1, 1]),
    load = kit(5, save);
  const s = fresh(0, 0, []);
  join(s, 1, "Test", load);
  const restored = restoreCheckpoint(
    checkpoint(s),
    [],
    heroes.map((_, i) => (i === 5 ? save : profile())),
  );
  assert.equal(restored.players[0].setCode, load.setCode);
  const [p] = s.players;
  act(s, p, { op: "ready" });
  act(s, p, { op: "loadout", load: { ...load, setCode: 255 } });
  assert.equal(p.setCode, load.setCode);
  act(s, p, { op: "dash" });
  s.wave = 6;
  s.left = 0;
  tick(s, {}, 0.05);
  assert.equal(p.volley, 0);
  act(s, p, { op: "continue" });
  assert.deepEqual(remote(s).players[0].sets, [0, 2, 0, 2]);
  const night = nightRun(1867);
  join(night, 1, "Test", load);
  assert.equal(night.players[0].setCode, 0);
  assert.ok(act(night, night.players[0], { op: "loadout", load }));
  assert.equal(night.players[0].setCode, 0);
});
