import { test } from "node:test";
import assert from "node:assert/strict";
import { act, fresh, tick, join, forecast, towers } from "../public/game.js";
import { heroes, maps } from "../public/campaign.js";
import { pack, unpack, binaryFrame, decoder } from "../public/net.js";
import { night } from "../scripts/first-night.js";
import { battlePlan } from "../public/tactics.js";

function room(count = 1, hero = 0, map = 0) {
  const s = fresh(map);
  for (let i = 1; i <= count; i++) join(s, i, "Keeper", { hero });
  s.wave = 3;
  return s;
}
function launch(s) {
  for (const p of s.players) act(s, p, { op: "ready" });
  s.next = 0;
  s.left = 6;
  tick(s, {}, 0.05);
  s.next = 99;
  const e = s.enemies[0];
  assert.equal(e.type, 2);
  assert.ok(e.plated);
  return e;
}
test("All three opening roads see Brutes, the forecast teaches their counter, and wave one is clear", () => {
  for (const map of [0, 1, 2, 3]) {
    const s = room(4, 0, map);
    assert.ok(forecast(s).gates.every((g) => g.types[2] > 0));
    assert.match(battlePlan(s), /blue armor.+tower hit.+Barricade.+Titan/);
    s.wave = 1;
    assert.ok(forecast(s).total > 16);
    assert.ok(forecast(s).gates.every((g) => !g.types[2]));
  }
});
test("Packs have a gap in co-op. Solo and split objectives retain their spacing", () => {
  for (const [players, map] of [
    [1, 0],
    [4, 0],
    [4, 5],
    [4, 7],
  ]) {
    const s = room(players, 0, map);
    launch(s);
    s.next = 0;
    tick(s, {}, 0.05);
    const pause = s.next;
    s.next = 0;
    tick(s, {}, 0.05);
    if (players === 4 && map === 0) assert.ok(pause > s.next * 2);
    else assert.equal(s.next, pause);
  }
});
test("Blue armor reduces hero hits and lets the Brute pass heroes until it strikes a Barricade", (t) => {
  t.mock.method(Math, "random", () => 0.9);
  const s = room(),
    p = s.players[0];
  join(s, 2, "Ally", { hero: 1 });
  s.players[1].x = 12;
  assert.equal(
    act(s, s.players[1], { op: "place", type: 6, x: 0, z: 1 }),
    undefined,
  );
  s.builds[0].cd = 10;
  const e = launch(s);
  Object.assign(e, { x: 0, z: -3, offset: 0, index: 2 });
  Object.assign(p, { x: 0, z: -2 });
  const input = { 1: { fire: true, auto: true } };
  tick(s, input, 0.05);
  const attack = heroes[0].power + 2 * s.wave;
  // This Brute is still outside the perimeter and has full armor.
  assert.equal(e.max - e.hp, Math.round(attack * 0.2));
  assert.ok(e.z > -3);
  assert.equal(p.hp, p.max);
  assert.ok(e.plated);
  e.z = 0;
  tick(s, {}, 0.05);
  assert.equal(e.plated, false);
  assert.ok(s.builds[0].hp < towers[6].life);
  const hp = e.hp;
  p.cd = 0;
  tick(s, input, 0.05);
  assert.equal(hp - e.hp, attack);
  assert.equal(e.plated, false);
});
test("Every hero's basic tower can strip armor. Multiplayer deltas remove it too", () => {
  for (const [h, hero] of heroes.entries()) {
    const s = room(1, h);
    const type = hero.kit[0];
    act(s, s.players[0], { op: "place", x: 0, z: 2, type, heading: Math.PI });
    const e = launch(s);
    const decode = decoder();
    const first = Buffer.from(pack(s));
    const packet = binaryFrame(1, first, 0, null);
    const before = unpack(decode(packet.slice().buffer).frame);
    assert.equal(before.enemies[0].plated, true);
    Object.assign(e, { x: 0, z: -1 });
    tick(s, {}, 0.05);
    const second = binaryFrame(2, Buffer.from(pack(s)), 1, first);
    const after = unpack(decode(second.slice().buffer).frame);
    assert.equal(after.enemies[0].plated, false, hero.name);
    assert.ok(e.max - e.hp >= towers[type].damage);
    assert.equal(s.fx.filter((f) => f.color === 0x9df6ff).length, 1);
  }
});
test("Mines boss summons still have a valid road after the last scheduled spawn", () => {
  const s = room(4, 0, 1);
  s.wave = 8;
  for (const p of s.players) act(s, p, { op: "ready" });
  s.left = 7;
  s.next = 0;
  tick(s, {}, 0.05);
  s.left = 0;
  s.enemies[0].pulse = 0;
  tick(s, {}, 0.05);
  assert.equal(s.enemies[1].type, 4);
  assert.ok(maps[1].paths[s.enemies[1].lane]);
});
test("Four active heroes need defenses but have room to miss attacks on the first four maps", () => {
  const party = [0, 1, 2, 3];
  for (const map of [0, 1, 2, 3]) {
    const empty = night(party, map, 1867, "Heroes only");
    assert.equal(empty.defenseDamage, 0);
    assert.equal(empty.win, 0, maps[map].name);
    assert.equal(
      night(party, map, 1867, "Six, intermittent fire").win,
      1,
      maps[map].name,
    );
    const active = night(party, map, 1867, "Six with upgrades", true, 0, true);
    assert.equal(active.win, 1, maps[map].name);
    assert.ok(active.defenseDamage > active.heroDamage, maps[map].name);
  }
});

test("A forward patrol can support an upgraded defense but cannot replace it", () => {
  for (const [team, map] of [
    [[0], 1],
    [[4, 5], 7],
    [[1, 2, 3], 3],
    [[0, 1, 2, 3], 5],
  ]) {
    const guarded = night(team, map, 1867, "Six on patrol", true, 0, true);
    assert.ok(
      guarded.win || night(team, map, 1867, "Full defense", true, 0, true).win,
      "Patrol party " + team + " on " + map,
    );
    assert.ok(guarded.defenseDamage > 0 && guarded.heroDamage > 0);
    assert.equal(
      night(team, map, 1867, "Heroes on patrol", true, 0, true).win,
      0,
    );
  }
});

test("Newcomers have a solo kit but cannot replace a team's towers on opening night", () => {
  for (const team of [
    [4, 4, 4, 4],
    [5, 5, 5, 5],
    [4, 4, 5, 5],
    [1, 3, 4, 5],
  ])
    for (const map of [0, 1, 2, 3]) {
      assert.equal(night(team, map, 1867, "Heroes only").win, 0);
      const trial = night(team, map, 1867, "Six with upgrades");
      assert.ok(
        trial.win || night(team, map, 1867, "Full defense").win,
        maps[map].name + " with " + team,
      );
    }
});

test("An armored Brute takes the first freeze, then resists another until recovery or a tower hit", () => {
  for (const strip of [false, true]) {
    const s = room(3, 3);
    act(s, s.players[0], { op: "place", type: 10, x: 0, z: 0 });
    const e = launch(s);
    Object.assign(e, { x: 1, z: 0, speed: 0, hp: 5000, max: 5000 });
    s.builds[0].cd = 20;
    act(s, s.players[0], { op: "burst" });
    assert.equal(e.stun, 3);
    for (let i = 0; i < 62; i++) tick(s, {}, 0.05);
    act(s, s.players[1], { op: "burst" });
    assert.ok(e.stun <= 0);
    if (strip) s.builds[0].cd = 0;
    for (let i = 0; i < (strip ? 1 : 60); i++) tick(s, {}, 0.05);
    assert.equal(e.plated, !strip);
    act(s, s.players[2], { op: "burst" });
    assert.equal(e.stun, 3);
  }
});
test("Eight chapters remain defensible without a required class, and the finale needs defenses", () => {
  for (const id of [4, 6, 7, 5]) {
    for (const team of [
      [0, 1, 2, 4],
      [1, 3, 4, 5],
      [0, 2, 3, 5],
      [3, 3, 3, 3],
    ]) {
      const trial = night(team, id, 1867, "Six, intermittent fire");
      assert.ok(
        trial.win || night(team, id, 1867, "Six with upgrades").win,
        maps[id].name + " with " + team,
      );
      assert.equal(
        night(team, id, 1867, "Heroes only").win,
        0,
        maps[id].name + " with " + team,
      );
    }
  }
});
