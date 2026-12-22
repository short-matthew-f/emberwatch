import test from "node:test";
import assert from "node:assert/strict";
import { fresh, join, tick, act, forecast, siegeRune } from "../public/game.js";
import { heroes, maps } from "../public/campaign.js";
import { pack, unpack } from "../public/net.js";
import { formations, waveFormation } from "../public/formations.js";
import {
  battlePlan,
  formationCaller,
  gateForecast,
} from "../public/tactics.js";
import { gateDetail } from "../public/gates.js";

function game(map, wave, players = 1, mode = 0, roll = 0) {
  const s = fresh(map, mode, Array(8).fill(7), roll);
  s.wave = wave;
  for (let i = 1; i <= players; i++) join(s, i, "Hero");
  return s;
}
const remote = (s) => unpack(JSON.parse(pack(s)));
const orders = (s) =>
  gateForecast(s)
    .gates.flatMap((g, gate) => g.queue.map((e) => ({ ...e, gate })))
    .filter((e) => formations[e.formation])
    .sort((a, b) => b.slot - a.slot);

test("Campaign orders keep complete groups, siege, boss counts and hunts on every map", () => {
  for (const map of maps.keys())
    for (const mode of [0, 1, 2])
      for (const size of [1, 2, 3, 4])
        for (const wave of [4, 5, 6, 7, 8]) {
          const s = game(map, wave, size, mode, (size + map + wave) % 9);
          const entries = orders(s),
            key = waveFormation(s);
          const plan = forecast(s),
            queue = plan.gates.flatMap((g) => g.queue);
          assert.equal(queue.filter((e) => e.siege).length, +!!siegeRune(s));
          assert.equal(
            queue.filter((e) => e.type === 3).length,
            wave === 8 ? (maps[map].twins ? 2 : 1) : 0,
          );
          assert.equal(queue.filter((e) => e.marked).length, +(wave === 5));
          assert.ok(entries.every((e) => !e.siege && !e.marked));
          if (!key) {
            assert.ok(wave === 8 && maps[map].twins);
            assert.equal(entries.length, 0);
            continue;
          }
          assert.ok(entries.length === 6 || entries.length === 12);
          for (let i = 0; i < entries.length; i += 6) {
            const group = entries.slice(i, i + 6);
            assert.deepEqual(
              group.map((e) => e.type),
              formations[key].troops,
            );
            assert.equal(
              new Set(group.map((e) => e.route)).size,
              key === "split" ? 3 : 1,
            );
            assert.ok(group.every((e, j) => e.slot === group[0].slot - j));
          }
          if (entries.length === 12 && key !== "split")
            assert.equal(
              entries[0].route === entries[6].route,
              key === "attrition",
            );
        }
  for (const s of [fresh(0), fresh(0, 3), game(0, 3)]) {
    if (!s.players.length) {
      join(s, 1, "Solo");
      s.wave = 5;
    }
    assert.equal(orders(s).length, 0);
  }
});

test("Online scouts, HUD callouts and actual spawns agree, including the second attack", () => {
  for (const [map, wave] of [
    [0, 4],
    [1, 5],
    [4, 6],
    [7, 7],
    [2, 8],
  ]) {
    const s = game(map, wave, 4, 1, 2);
    if (wave === 4)
      for (const p of s.players)
        act(s, p, { op: "rush", yes: true, map, wave });
    const client = remote(s),
      entries = orders(client),
      key = waveFormation(client);
    assert.deepEqual(entries, orders(s));
    const brief = battlePlan(client);
    assert.ok(brief.includes(formations[key].name));
    if (!forecast(s).gates.some((g) => g.types[11]))
      assert.doesNotMatch(brief, /A Hexer can silence/);
    assert.ok(
      gateDetail(client, entries[0].gate).includes(formations[key].name),
    );
    for (const p of s.players) act(s, p, { op: "ready" });
    const call = formationCaller();
    for (let i = 1; s.left; i++) {
      assert.ok(i < 5000);
      s.enemies = [];
      tick(s, {}, 0.05);
      if (!s.enemies.length) continue;
      const u = s.enemies[0],
        entry = entries[0],
        message = call(remote(s));
      if (entry?.slot !== s.left + 1) {
        assert.equal(message, "");
        continue;
      }
      assert.equal(i / 20, entry.at);
      assert.equal(u.route, entry.route);
      assert.equal(u.type, entry.type);
      assert.ok(message.includes(maps[map].gateNames[entry.gate]));
      if (key !== "split")
        assert.equal(
          message,
          formations[key].name + " · " + maps[map].gateNames[entry.gate],
        );
      entries.shift();
    }
    assert.equal(entries.length, 0);
  }
});

function arena(tower = 0, wave = 4) {
  const s = fresh(0, 0, [], 0);
  const hero = heroes.findIndex((h) => h.kit.includes(tower));
  join(s, 1, "Solo", { hero });
  const p = s.players[0];
  s.wave = wave;
  assert(!act(s, p, { op: "place", type: tower, x: 0, z: 0 }));
  assert(!act(s, p, { op: "ready" }));
  s.next = 100;
  const b = s.builds[0];
  function add(type, x = 0, z = -1) {
    const e = {
      id: s.uid++,
      x,
      z,
      type,
      hp: 5000,
      max: 5000,
      stage: 1,
      slow: 0,
      stun: 0,
      cd: 0,
      burn: 0,
      pulse: 10,
      speed: 0,
      lane: 1,
      route: 1,
      index: 1,
      offset: 0,
    };
    s.enemies.push(e);
    return e;
  }
  return { s, p, b, add, step: () => tick(s, {}, 0.05) };
}

test("A real roadblock takes the Saboteur's hit for an expensive neighbor and opens it to attack", () => {
  for (const type of [6, 22]) {
    const { s, b, add, step } = arena(type);
    const expensive = { ...b, type: 0, id: s.uid++, x: 2, spent: 500, cd: 10 };
    s.builds.push(expensive);
    b.cd = 10;
    const e = add(4, 0, -2);
    step();
    const guard = b.troops?.[0] ?? b;
    assert.ok(guard.hp < guard.max);
    assert.equal(expensive.hp, expensive.max);
    assert.ok(e.pinnedUntil > s.time);
    b.hp = 0;
    e.cd = 0;
    step();
    assert.ok(expensive.hp < expensive.max);
  }
});

test("Brutes absorb a first ordinary shot, acid bypasses it, control makes Wraiths vulnerable", () => {
  function damage(type, status = {}, tower = 0) {
    const { add, step } = arena(tower);
    const e = Object.assign(add(type, 0, -3), status);
    step();
    if (status.plated) assert.equal(e.plated, false);
    return e.max - e.hp;
  }
  const ordinary = damage(0);
  assert.ok(ordinary > 0);
  assert.ok(damage(2, { plated: true }) < ordinary);
  assert.ok(damage(2, { plated: true, acid: 1 }) >= ordinary);
  assert.ok(damage(6) < ordinary);
  assert.equal(damage(6, { slow: 1 }), ordinary);
  assert.equal(damage(6, {}, 21), damage(0, {}, 21));
});

test("Healers prioritize armored recovery without stacking. Burn and acid cut the pulse", () => {
  const { b, add, step } = arena();
  b.cd = 10;
  const brute = add(2),
    grunt = add(0),
    acid = add(0),
    fire = add(0);
  for (const e of [brute, grunt, acid, fire]) e.hp = 2000;
  acid.acid = 1;
  fire.burn = 1;
  add(5).pulse = add(5).pulse = 0;
  step();
  assert.equal(brute.hp, 2750);
  assert.equal(grunt.hp, 2500);
  assert.equal(acid.hp, 2125);
  assert.equal(fire.hp, 2124);
});

test("Runners stay behind their own Brute until contact, then sprint near the objective unless slowed", () => {
  const s = game(0, 4);
  const first = orders(s)[0];
  act(s, s.players[0], { op: "ready" });
  for (let rank = 0; rank < 6; rank++) {
    s.left = first.slot - rank;
    s.next = 0;
    tick(s, {}, 0.05);
  }
  const [brute, , , , runner] = s.enemies;
  assert.equal(runner.escort, brute.id);
  s.next = 100;
  brute.hp--;
  tick(s, {}, 0.05);
  assert.equal(runner.escort, undefined);
  const { core } = maps[0];
  s.enemies = [runner];
  s.players[0].x = -15;
  for (const [slow, factor] of [
    [0, 1.5],
    [2, 0.48],
  ]) {
    Object.assign(runner, { x: core.x, z: core.z - 5, slow, index: 99 });
    tick(s, {}, 0.05);
    assert.ok(
      Math.abs(runner.z - (core.z - 5) - runner.speed * factor * 0.05) < 1e-6,
    );
  }
});
test("A Briar Snare interrupts a Charger and gives a boss a shorter root", () => {
  const { add, step } = arena(13, 5);
  const charger = add(10, 0, -2),
    boss = add(3, 0, -2);
  charger.committed = true;
  charger.windup = 0.65;
  step();
  assert.ok(charger.root > 0);
  assert.equal(charger.windup, undefined);
  assert.ok(charger.root > boss.root);
});
test("Ranger shots reward taking out support units, and the earlier waves stay unchanged", (t) => {
  t.mock.method(Math, "random", () => 0.95);
  const shot = (type, wave) => {
    const { s, p, add, b } = arena(0, wave);
    b.cd = 100;
    const target = add(type, p.x, p.z - 3);
    tick(s, { 1: { fire: true, auto: true } }, 0.05);
    return target.max - target.hp;
  };
  assert.equal(shot(5, 3), shot(0, 3));
  for (const type of [5, 9, 11])
    assert.equal(shot(type, 4), Math.round(shot(0, 4) * 1.35));
});
test("Only column Brutes brace against ordinary fire, control removes the reduction", () => {
  function shot(formation, slow = 0, mode = 1) {
    const t = arena(0);
    t.s.mode = mode;
    const target = t.add(2, 0, -3);
    Object.assign(target, { formation, slow });
    t.step();
    return target.max - target.hp;
  }
  const usual = shot(undefined);
  assert.equal(shot("column", 0, 0), usual);
  assert.ok(shot("column") < usual * 0.6);
  assert.equal(shot("column", 1), usual);
  assert.equal(shot("attrition"), usual);
});

test("Attrition healers pulse sooner and slowing a split flyer cancels its speed advantage", () => {
  const t = arena(0, 7);
  t.b.cd = 50;
  const ally = t.add(0);
  ally.hp = 2000;
  const healer = t.add(5);
  Object.assign(healer, { formation: "attrition", pulse: 0 });
  t.step();
  assert.equal(healer.pulse, 2);
  function step(formation, slow) {
    const t = arena(0, 6);
    t.b.cd = 50;
    const foe = t.add(7);
    const { x, z } = foe;
    Object.assign(foe, { speed: 1, formation, slow });
    t.step();
    return Math.hypot(foe.x - x, foe.z - z);
  }
  assert.ok(step("split", 0) > step(undefined, 0) * 1.29);
  assert.equal(step("split", 1), step(undefined, 1));
});
