import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  join,
  tick,
  act,
  forecast,
  priorities,
  nightRun,
  rangeOf,
  rescueRadius,
  heroFactor,
  defensePower,
  towers,
} from "../public/game.js";
import { pack, unpack, binaryFrame, decoder } from "../public/net.js";
import { heroes, maps } from "../public/campaign.js";
function room(map = 0, n = 1, hero = 0) {
  const s = fresh(map);
  for (let i = 0; i < n; i++) join(s, i + 1, "Guest", { hero });
  return s;
}
test("lane forecast equals scheduled spawns across every map, party size and wave, including Endless", () => {
  for (let map = 0; map < maps.length; map++)
    for (let n = 1; n <= 4; n++)
      for (const wave of [1, 2, 3, 4, 5, 6, 7, 8, 12, 15]) {
        const s = room(map, n);
        s.wave = wave;
        if (wave > 8) s.mode = 3;
        const prior = pack(s),
          { total, gates } = forecast(s);
        assert.equal(pack(s), prior);
        for (const p of s.players) act(s, p, { op: "ready" });
        assert.equal(total, s.left);
        const observed = gates.map(() => Array(12).fill(0));
        for (let i = 0; i < total; i++) {
          s.next = 0;
          s.enemies = [];
          tick(s, {}, 0.05);
          assert.equal(s.enemies.length, 1);
          const { lane, type } = s.enemies[0];
          observed[lane][type]++;
        }
        assert.deepEqual(
          observed,
          gates.map((g) => g.types),
        );
        if (map === 5 && (wave === 8 || wave === 12))
          assert.deepEqual(
            gates.map((g) => g.types[3]),
            [1, 1, 0],
          );
      }
});
function mob(id, x, z, options = {}) {
  return {
    id,
    x,
    z,
    type: 0,
    hp: 100,
    max: 100,
    stage: 1,
    angle: 0,
    slow: 0,
    cd: 100,
    stun: 0,
    burn: 0,
    pulse: 100,
    speed: 0,
    lane: 1,
    index: 3,
    offset: 0,
    ...options,
  };
}
function setup(type, mode, enemies, map = 0, x = 0, z = 0) {
  const s = room(
    map,
    1,
    heroes.findIndex((h) => h.kit.includes(type)),
  );
  const p = s.players[0];
  assert.equal(act(s, p, { op: "place", type, x, z }), undefined);
  const b = s.builds[0];
  if (mode)
    assert.equal(act(s, p, { op: "priority", id: b.id, mode }), undefined);
  act(s, p, { op: "ready" });
  s.next = 100;
  s.enemies = enemies;
  return { s, p, b, step: () => tick(s, {}, 0.05) };
}
test("only applicable modes are accepted, shared with allies and free to switch in combat", () => {
  const selectable = towers
    .map((_, i) => i)
    .filter((i) => priorities(i).length);
  assert.deepEqual(
    selectable,
    [0, 1, 4, 7, 8, 10, 14, 16, 18, 20, 21, 23, 24, 26, 27, 30],
  );
  for (let t = 0; t < towers.length; t++) {
    const { s, b } = setup(t, 0, []);
    join(s, 22, "Teammate");
    const p = s.players.at(-1);
    for (const mode of [-1, 99, 1.5, "1", null, {}, 0, 1, 2, 3, 4]) {
      const old = b.priority;
      const err = act(s, p, { op: "priority", id: b.id, mode });
      if (priorities(t).includes(mode)) {
        assert.equal(err, undefined);
        assert.equal(b.priority, mode);
      } else {
        assert.ok(err);
        assert.equal(b.priority, old);
      }
      assert.equal(s.gold, 170 - towers[t].price);
      assert.equal(p.mana, 100);
    }
  }
});
test("First follows a switchback, and compares paths to each separate crystal", () => {
  // Two enemies near each other on opposite runs of the left road in Hollow Mines.
  const back = mob(1, -10.8, 4, { lane: 0, index: 6 }),
    front = mob(2, -5, 4, { lane: 0, index: 12 });
  const mines = setup(0, 1, [back, front], 1, -9, 4);
  mines.step();
  assert.equal(mines.b.target, 2);
  const ward = mob(3, -7, 5, { lane: 0, index: maps[5].paths[0].length - 1 }),
    crystal = mob(4, 0, 2, { lane: 1, index: maps[5].paths[1].length - 1 });
  const crown = setup(0, 1, [ward, crystal], 5, -2, 3);
  crown.step();
  assert.equal(crown.b.target, 3);
});
test("First compares direct flight to ground routes", () => {
  const { b, step } = setup(0, 1, [
    mob(1, 1, 0, { index: 1, lane: 2 }),
    mob(2, 0, 4, { type: 7, index: 1, lane: 0 }),
  ]);
  step();
  assert.equal(b.target, 2);
});
test("Heavy keeps Prism on high max HP through damage, then resets for a new target", () => {
  const heavy = mob(2, 3, 0, { max: 500, hp: 60 });
  const { b, step } = setup(18, 2, [mob(1, 1, 0), heavy]);
  step();
  assert.equal(b.target, 2);
  b.cd = 0;
  step();
  assert.equal(b.charge, 1);
  heavy.x = 20;
  b.cd = 0;
  step();
  assert.equal(b.target, 1);
  assert.equal(b.charge, 0);
});
test("Flyers falls back to the nearest ground foe, Heavy still respects firing constraints", () => {
  const flying = mob(3, 4, 0, { type: 7, max: 3000 });
  const { step, b } = setup(0, 3, [mob(1, 1, 0), mob(2, 2, 0), flying]);
  step();
  assert.equal(b.target, 3);
  flying.x = 12;
  b.cd = 0;
  step();
  assert.equal(b.target, 1);
  const cat = setup(16, 2, [
    mob(1, 1, 0, { max: 300 }),
    mob(2, 6, 0),
    mob(3, 5, 0, { type: 7, max: 1000 }),
  ]);
  cat.step();
  assert.equal(cat.b.target, 2);
  const arc = setup(4, 2, [mob(1, 0, 2, { max: 400 }), mob(2, 0, -3)]);
  arc.step();
  assert.equal(arc.b.target, 2);
});
test("authority counts only damage dealt, including chain, splash and delayed fire damage", () => {
  const arc = setup(7, 0, [mob(1, 2, 0, { hp: 1 }), mob(2, 3, 0, { hp: 1 })]);
  arc.step();
  assert.equal(arc.b.kills, 2);
  assert.equal(arc.b.damage, 2);
  assert.equal(arc.s.defenseDamage, 2);
  assert.equal(arc.s.heroDamage, 0);
  const burn = setup(8, 0, [
    mob(1, 2, 0, { hp: 51 }),
    mob(2, 3, 0, { hp: 12 }),
  ]);
  burn.step();
  burn.step();
  assert.equal(burn.b.kills, 2);
  assert.equal(burn.b.damage, 63);
  assert.equal(burn.s.defenseDamage, 63);
  assert.equal(burn.s.heroDamage, 0);
  assert.equal(burn.p.damage, 63);
  assert.equal(burn.p.kills, 2);
});
test("priorities, counters, target rings and companion positions survive full and delta frames", () => {
  const { b, s, step } = setup(14, 2, [mob(81, 1, 0, { max: 300 })]);
  const decode = decoder(),
    base = Buffer.from(pack(s));
  const initial = unpack(decode(binaryFrame(1, base).buffer).frame);
  assert.equal(initial.builds[0].priority, 2);
  step();
  const restored = unpack(
    decode(binaryFrame(2, Buffer.from(pack(s)), 1, base).buffer).frame,
  ).builds[0];
  assert.equal(restored.target, 81);
  assert.equal(restored.damage, 71);
  assert.deepEqual(restored.pet, b.pet);
});

test("Rescue damage follows the enemy's assigned objective, including the ward", () => {
  for (const [map, lane, goal] of [
    [0, 1, maps[0].core],
    [7, 0, maps[7].ward],
    [7, 1, maps[7].core],
    [7, 2, maps[7].spire],
  ]) {
    for (const offset of [rescueRadius, rescueRadius + 0.1]) {
      const s = room(map);
      const p = s.players[0];
      act(s, p, { op: "ready" });
      p.x = goal.x;
      p.z = goal.z - offset;
      s.enemies = [mob(1, p.x, p.z, { lane, hp: 500, max: 500 })];
      act(s, p, { op: "burst" });
      const damage = Math.round(101 * (offset <= rescueRadius ? 1.75 : 1));
      assert.equal(s.heroDamage, damage);
      assert.equal(s.enemies[0].hp, 500 - damage);
      assert.equal(s.defenseDamage, 0);
    }
  }
});

test("A wave locks in tower power at spawn, and upgrades extend projectiles only", () => {
  for (let count = 1; count <= 4; count++) {
    const s = room(0, count);
    act(s, s.players[0], { op: "place", type: 0, x: 0, z: 0 });
    for (const p of s.players) act(s, p, { op: "ready" });
    s.next = 0;
    tick(s, {}, 0.05);
    const e = s.enemies[0];
    Object.assign(e, { x: 2, z: 0, hp: 500, max: 500, speed: 0 });
    if (count < 4) join(s, 5, "Late");
    tick(s, {}, 0.05);
    assert.equal(
      s.defenseDamage,
      Math.round(towers[0].damage * defensePower(count)),
    );
    assert.equal(s.heroDamage, 0);
  }
  for (const type of [0, 4, 7, 10, 21, 26]) {
    assert.equal(rangeOf({ type }), towers[type].range);
    assert.equal(rangeOf({ type, level: 5 }), towers[type].range + 1.8);
  }
  for (const type of [3, 13, 19, 29])
    assert.equal(rangeOf({ type, level: 5 }), towers[type].range);
});

test("Map reports survive selling, are absent from live frames and reset between maps", () => {
  for (const s of [fresh(), fresh(0, 0, []), nightRun(10)]) {
    join(s, 1, "Finn", { hero: 0 });
    const p = s.players[0];
    act(s, p, { op: "place", type: 0, x: 0, z: 0 });
    const b = s.builds[0];
    s.phase = "Battle";
    s.next = 100;
    s.left = 1;
    s.enemies = [mob(1, 1, 0, { hp: 7 })];
    tick(s, {}, 0.05);
    assert.equal(s.defenseDamage, 7);
    s.enemies = [mob(2, p.x, p.z, { hp: 3 })];
    act(s, p, { op: "burst" });
    assert.equal(s.heroDamage, 3);
    assert.equal(pack(s), pack({ ...s, defenseDamage: 0, heroDamage: 0 }));
    s.phase = "Build";
    act(s, p, { op: "sell", id: b.id });
    assert.equal(s.builds.length, 0);
    s.beacons = [1.23, 0.45];
    for (const phase of ["Build", "Victory", "Defeat"]) {
      s.phase = phase;
      const frame = unpack(JSON.parse(pack(s)));
      assert.deepEqual(frame.beacons, s.beacons);
      assert.equal(frame.heroDamage, 3);
      assert.equal(frame.defenseDamage, 7);
    }
    act(s, p, { op: "reset" });
    assert.equal(s.heroDamage, 0);
    assert.equal(s.defenseDamage, 0);
  }
});

test("A forward tower opens its target for full hero attacks, with hunts exempt", () => {
  const { s, p, b, step } = setup(0, 0, [mob(1, 0, -4, { hp: 500, max: 500 })]);
  const e = s.enemies[0];
  p.x = 0;
  p.z = -4;
  act(s, p, { op: "burst" });
  assert.equal(s.heroDamage, Math.round(101 * 0.35));
  assert.equal(heroFactor(s, { ...e, marked: true }), 1);
  assert.equal(heroFactor(s, { ...e, z: maps[0].core.z - 11 }), 1);
  step();
  assert.ok(b.damage > 0);
  assert.equal(heroFactor(s, e), 1);
  assert.equal(heroFactor(s, unpack(JSON.parse(pack(s))).enemies[0]), 1);
  p.skill = 0;
  act(s, p, { op: "burst" });
  assert.equal(s.heroDamage, Math.round(101 * 0.35) + 101);
  const split = room(7);
  const ward = maps[7].ward;
  split.enemies = [mob(2, ward.x, ward.z, { lane: 0 })];
  const frame = unpack(JSON.parse(pack(split)));
  assert.equal(heroFactor(frame, frame.enemies[0]), 1.75);
});
