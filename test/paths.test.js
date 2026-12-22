import test from "node:test";
import assert from "node:assert/strict";
import { fresh, join, act, tick, towers, dashing } from "../public/game.js";
import { kit, profile, restore, outfit } from "../public/campaign.js";
import { pack, unpack } from "../public/net.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { paths, pathLabel } from "../public/paths.js";

function foe(x, z = 0, extra = {}) {
  return {
    x,
    z,
    // Isolate path bonuses on targets already hit by a defense.
    engaged: true,
    hp: 1000,
    max: 1000,
    stun: 1,
    slow: 0,
    cd: 0,
    pulse: 3,
    burn: 0,
    type: 0,
    stage: 1,
    index: 1,
    lane: 1,
    speed: 1,
    offset: 0,
    ...extra,
  };
}
function fight(hero, spec, { type, friend = false, level = 6 } = {}) {
  const s = fresh();
  s.gold = 2000;
  join(s, 1, "Rowan", { hero, spec, level });
  if (friend) join(s, 2, "Ash", { hero, level });
  const [p, ally] = s.players;
  for (const u of s.players) {
    if (type !== undefined)
      assert.equal(
        act(s, u, { op: "place", x: u === p ? 1 : -2, z: 1, type }),
        undefined,
      );
    act(s, u, { op: "ready" });
    u.x = 0;
    u.z = 0;
  }
  s.next = 100;
  return {
    s,
    p,
    ally,
    b: s.builds[0],
    other: s.builds[1],
    burst: () => act(s, p, { op: "burst" }),
  };
}
function attack(s, ...targets) {
  s.enemies = targets;
  tick(s, { 1: { fire: true, auto: true } }, 0.05);
}
test.beforeEach((t) => t.mock.method(Math, "random", () => 0.99));

test("legacy saves, unlocked paths and talent points survive import, retries and checkpoints", () => {
  const saves = paths.map(() => profile());
  const portable = () => restore(JSON.stringify({ version: 1, heroes: saves }));
  delete saves[0].spec;
  assert.equal(portable()[0].spec, 0);
  saves[0].spec = 3;
  assert.throws(portable, /specialization/);
  for (const hero of paths.keys()) {
    for (const spec of [0, 1, 2, 3, 4, 5, 6, 8, 9, 10]) {
      Object.assign(saves[hero], { spec, xp: 500, tree: [1, 2, 2] });
      const records = portable();
      assert.deepEqual(records[hero].tree, [1, 2, 2]);
      const s = fresh();
      join(s, 1, "Rowan", kit(hero, records[hero]));
      s.phase = "Defeat";
      act(s, s.players[0], { op: "reset" });
      assert.equal(s.players[0].spec, spec);
      assert.equal(
        restoreCheckpoint(checkpoint(s), [], records).players[0].spec,
        spec,
      );
      assert.equal(Boolean(pathLabel(hero, spec)), spec !== 0);
    }
  }
});
test("level gates ignore forged flags, malformed IDs and mid-wave changes", () => {
  const p = {};
  for (const spec of [
    3,
    4,
    5,
    6,
    7,
    9,
    10,
    11,
    -2,
    "2",
    1.5,
    null,
    undefined,
  ]) {
    outfit(p, { hero: 1, spec, level: 2, path: 2, mastered: true });
    assert.deepEqual([p.spec, p.path, p.mastered], [0, 0, false]);
  }
  for (const [spec, level, path, mastered] of [
    [2, 1, 2, false],
    [1, 6, 1, false],
    [4, 3, 1, false],
    [5, 5, 2, false],
    [6, 6, 2, true],
  ]) {
    outfit(p, { hero: 1, spec, level });
    assert.deepEqual([p.path, p.mastered], [path, mastered]);
  }
  const { s, p: u, burst } = fight(0, 3, { level: 5 });
  act(s, u, { op: "loadout", load: { hero: 0, spec: 6, level: 6 } });
  assert.equal(u.spec, 3);
  s.enemies = [foe(12)];
  burst();
  assert.equal(s.enemies[0].hp, 1000);
});
test("same-class players have independent paths through snapshots with and without jump pads", () => {
  for (const map of [0, 6]) {
    const s = fresh(map);
    for (const id of [1, 2, 3, 4])
      join(s, id, "Ranger", { hero: 0, spec: [0, 3, 5, 4][id - 1], level: 6 });
    if (map === 6) for (const u of s.players) u.warp = 1.25;
    const [p, q] = s.players;
    act(s, p, { op: "ready" });
    act(s, p, { op: "loadout", load: { hero: 0, spec: 3, level: 6 } });
    act(s, q, { op: "loadout", load: { hero: 0, spec: 6, level: 6 } });
    const snapshot = unpack(JSON.parse(pack(s)));
    assert.deepEqual(
      snapshot.players.map((u) => u.spec),
      [0, 6, 5, 4],
    );
    assert.ok(snapshot.players.every((u) => u.warp === (map === 6 ? 1.25 : 0)));
  }
});
test("Hawkeye rewards distance, checks Finisher on each pierced foe and gains Skyfall", () => {
  const { s, p, burst } = fight(0, 3);
  p.shots = 2;
  const first = foe(7, 0, { hp: 300 }),
    second = foe(8);
  attack(s, first, second);
  assert.equal(first.hp, 300 - Math.round(31 * 1.15 * 1.18));
  assert.equal(second.hp, 1000 - Math.round(31 * 1.15 * 0.85));
  s.enemies = [foe(12)];
  burst();
  assert.equal(s.enemies[0].slow, 1.5);
  assert.equal(s.enemies[0].hp, 899);
});
test("Windstep changes recharge without extending invulnerability", () => {
  const { s, p } = fight(0, 4);
  act(s, p, { op: "dash" });
  assert.equal(p.dash, 2);
  assert.ok(dashing(p));
  for (let i = 0; i < 5; i++) tick(s, {}, 0.05);
  assert.ok(!dashing(p));
  for (let i = 5; i < 40; i++) tick(s, {}, 0.05);
  assert.equal(p.dash, 0);
});
test("Trapper applies Barbed Trail to groups and never roots bosses", () => {
  const { s, b, burst } = fight(0, 5, { type: 13 });
  s.enemies = [foe(1), foe(2)];
  tick(s, {}, 0.05);
  assert.ok(s.enemies.every((e) => e.slow > 1.4));
  assert.equal(b.damage, 2 * Math.round(towers[13].damage * 1.18));
  s.enemies[1].type = 3;
  delete s.enemies[1].root;
  burst();
  assert.equal(s.enemies[0].root, 1.5);
  assert.ok(!s.enemies[1].root);
  assert.ok(s.enemies.every((e) => e.slow === 3));
});
test("Outposts combines with Trapper only on the owner's far defense", () => {
  const { s, p, b, other } = fight(0, 6, { type: 0, friend: true });
  p.x = -8;
  s.enemies = [foe(0, 0, { slow: 1 })];
  tick(s, {}, 0.05);
  assert.equal(b.damage, Math.round(36 * 1.1 * 1.18));
  assert.equal(other.damage, 36);
});
test("Vanguard sweeps farther, heals once per attack and upgrades Earthshatter", () => {
  const { s, p, burst } = fight(1, 3);
  p.hp = 90;
  attack(s, foe(5), foe(-5));
  assert.equal(p.hp, 93);
  assert.deepEqual(s.enemies.map((e) => 1000 - e.hp).sort(), [42, 52]);
  s.enemies = [foe(7)];
  burst();
  assert.equal(s.enemies[0].hp, 840);
});
test("Hammerfall checks each swept foe's stun individually", () => {
  const { s } = fight(1, 4);
  attack(s, foe(2), foe(3, 0, { stun: 0 }));
  assert.deepEqual(
    s.enemies.map((e) => 1000 - e.hp),
    [65, 42],
  );
});
test("Bastion boosts repairs to owned defenses and shields allied walls", () => {
  const { s, b, other, burst } = fight(1, 5, { type: 6, friend: true });
  s.enemies = [foe(1, 1, { stun: 0 })];
  tick(s, {}, 0.05);
  assert.equal(b.max - b.hp, 10);
  assert.equal(b.damage, 18 + towers[6].damage);
  b.hp = other.hp = 20;
  burst();
  assert.equal(b.hp, 20 + 2 * Math.ceil(b.max * 0.18));
  assert.equal(other.hp, 20 + Math.ceil(other.max * 0.18));
});
test("Rampart and Sanctuary work solo near a defense and wear off at range", () => {
  for (const [hero, spec, type] of [
    [1, 6, 4],
    [3, 5, 10],
  ]) {
    const { s, p, b } = fight(hero, spec, { type });
    s.enemies = [foe(1)];
    tick(s, {}, 0.05);
    assert.equal(b.damage, Math.round(towers[type].damage * 1.12));
    b.cd = 0;
    p.x = -8;
    tick(s, {}, 0.05);
    assert.equal(
      b.damage,
      Math.round(towers[type].damage * 1.12) + towers[type].damage,
    );
  }
});
test("Stormcaller jumps farther with Long Arc, stuns with Thunderclap and discharges with Overload", () => {
  const { s, burst } = fight(2, 3);
  attack(s, foe(0, 1), foe(5, 1), foe(-5, 1), foe(0, -4));
  assert.deepEqual(
    s.enemies.map((e) => 1000 - e.hp),
    [36, 23, 23, 23],
  );
  s.enemies = [foe(5, 0, { stun: 0 }), foe(4, 0, { type: 3, stun: 0 })];
  burst();
  assert.ok(s.enemies.every((e) => e.stun === 0));
  step(s, 17);
  assert.deepEqual(
    s.enemies.map((e) => e.stun),
    [0.95, 0.6 - 0.05],
  );
  const solo = fight(2, 4);
  attack(solo.s, foe(4));
  assert.equal(solo.s.enemies[0].hp, 1000 - 36 - 35);
});
test("Runesmith chains Arc damage through burning packs and readies only owned towers", () => {
  const { s, b, other, burst } = fight(2, 5, { type: 7, friend: true });
  other.cd = 10;
  s.enemies = [1, 2, 3, 4].map((x) => foe(x, 0, { burn: 1 }));
  tick(s, {}, 0.05);
  assert.ok(s.enemies.every((e) => e.hp < 999));
  const base = towers[7].damage;
  assert.equal(
    b.damage,
    Math.round(base * 1.2) + 3 * Math.round(base * 0.7 * 1.2),
  );
  assert.ok(b.cd > 0);
  burst();
  assert.equal(b.cd, 0);
  assert.ok(other.cd > 9);
});
test("Fireburst catches targets outside the original Comet blast", () => {
  const { s } = fight(2, 6, { type: 8 });
  s.enemies = [foe(1), foe(4)];
  step(s, 15);
  assert.ok(s.enemies.every((e) => e.burn > 0));
});
test("Frostweaver self-chills on the third hit, shatters and slows bosses with Icebound", () => {
  const { s, p, burst } = fight(3, 3);
  p.shots = 2;
  attack(s, foe(3, 0, { stun: 0 }));
  assert.equal(s.enemies[0].hp, 1000 - Math.round(31 * 1.45));
  assert.ok(s.enemies[0].slow > 1);
  s.enemies[0].type = 3;
  burst();
  assert.equal(s.enemies[0].slow, 5);
  const quick = fight(3, 4);
  quick.burst();
  assert.equal(quick.p.skill, 12);
});
test("Lifekeeper repairs owned defenses, doubles low-health healing and preserves longer guards", () => {
  const { s, p, ally, b, other, burst } = fight(3, 6, {
    type: 10,
    friend: true,
  });
  b.hp = 40;
  other.hp = 10;
  p.hp = 20;
  ally.hp = 80;
  attack(s, foe(4));
  assert.deepEqual([b.hp, other.hp, p.hp, ally.hp], [45, 10, 28, 84]);
  ally.guard = 2;
  burst();
  assert.deepEqual([p.guard, ally.guard], [1.5, 2]);
});

function step(s, n = 1) {
  for (let i = 0; i < n; i++) tick(s, {}, 0.05);
}
test("Falconer keeps Arrow storm local and locks the distant field to its own ping", () => {
  const { s, p, ally, burst } = fight(0, 9, { friend: true });
  const close = foe(1),
    weak = foe(-11),
    strong = foe(-12, 0, { hp: 1800 });
  s.enemies = [weak, close, strong];
  act(s, ally, { op: "pingMap", x: 4, z: 0 });
  act(s, p, { op: "pingMap", x: -12, z: 0 });
  burst();
  assert.ok(close.hp < 1000);
  assert.equal(strong.hp, 1800);
  assert.equal(ally.field, undefined);
  step(s);
  assert.equal(p.field.x, -12);
  assert.ok(strong.markUntil > s.time);
  assert.equal(weak.markUntil, undefined);
  assert.ok(weak.hp < 1000);
  const snapshot = unpack(JSON.parse(pack(s)));
  assert.deepEqual(snapshot.players[0].field, {
    x: -12,
    z: 0,
    remaining: 3.95,
  });
  assert.equal(snapshot.enemies[2].markedByFalcon, true);
  assert.equal(snapshot.players[1].field, undefined);
  step(s, 41);
  act(s, p, { op: "pingMap", x: 8, z: 1 });
  assert.equal(p.field.x, -12);
  step(s, 37);
  assert.equal(p.field.pulses, 4);
  step(s);
  assert.equal(p.field, undefined);
  assert.equal(unpack(JSON.parse(pack(s))).players[0].field, undefined);
});
test("Pinion aims at the nearest living enemy by default, or the caster on an empty lane", () => {
  const { s, p, ally, burst } = fight(0, 10, { friend: true });
  act(s, ally, { op: "pingMap", x: -8, z: 1 });
  s.enemies = [foe(4), foe(1), foe(0, 0, { hp: 0 })];
  burst();
  assert.equal(p.field.x, 1);
  step(s);
  assert.ok(s.enemies.some((e) => e.slow > 0));
  p.offline = true;
  step(s);
  assert.equal(p.field, undefined);
  const solo = fight(0, 8, { level: 1 });
  solo.burst();
  assert.equal(solo.p.field.x, solo.p.x);
  solo.s.left = 0;
  step(solo.s);
  assert.equal(solo.p.field, undefined);
});
test("Marshal protects another builder's wall and Rally heals living allies", () => {
  const { s, p, other, burst } = fight(1, 10, { type: 6, friend: true });
  other.hp = 40;
  burst();
  s.enemies = [foe(other.x, other.z, { stun: 0 })];
  step(s);
  assert.equal(
    other.hp,
    40 + Math.ceil(other.max * 0.18) + Math.ceil(other.max * 0.03) - 9,
  );
  const rally = fight(1, 9, { friend: true });
  rally.ally.hp = 10;
  rally.burst();
  step(rally.s);
  assert.equal(rally.ally.hp, 10 + Math.ceil(0.04 * rally.ally.max));
});
test("Starbinder respects flying and boss immunities and widens only with Wide Orbit", () => {
  for (const code of [9, 10]) {
    const { s, p, burst } = fight(2, code);
    burst();
    const targets = [0, 7, 3].map((type) => foe(3, 0, { type, stun: 10 })),
      edge = foe(6, 0, { stun: 10 });
    s.enemies = [...targets, edge];
    step(s);
    assert.ok(targets[0].x < 3);
    assert.equal(targets[0].slow > 0, code === 10);
    assert.equal(targets[1].x, 3);
    assert.equal(targets[2].x, 3);
    assert.equal(edge.x < 6, code === 9);
    step(s, 59);
    const hp = targets[0].hp;
    step(s);
    assert.equal(hp - targets[0].hp, Math.round(17 * 1.65) + 1);
  }
});
test("Two Oracles grant only one recharge bonus and one cooldown refund per pulse", () => {
  const { s, p, ally, b, burst } = fight(3, 9, { type: 10, friend: true });
  outfit(ally, { hero: 3, spec: 10, level: 6 });
  burst();
  act(s, ally, { op: "burst" });
  b.cd = 5;
  p.artTime = 5;
  p.mana = 10;
  ally.hp = 10;
  step(s);
  assert.ok(Math.abs(b.cd - 4.94) < 1e-6);
  assert.ok(Math.abs(p.artTime - 4.45) < 1e-6);
  assert.ok(Math.abs(p.mana - 14.15) < 1e-6);
  assert.equal(ally.hp, 10 + Math.ceil(ally.max * 0.04));
});
test("Ferryman transports the legion, spends souls and earns only one back per pulse", () => {
  for (const spec of [9, 10]) {
    const { s, p, burst } = fight(4, spec);
    p.essence = 3;
    p.hp = 20;
    act(s, p, { op: "pingMap", x: 14, z: 1 });
    burst();
    assert.ok(p.legion.every((u) => u.x > 12));
    assert.equal(p.soulsSpent, 3);
    s.enemies = [foe(13), foe(14), foe(15)];
    step(s);
    assert.equal(p.essence, 1);
    assert.equal(p.hp, spec === 9 ? 26 : 20);
    assert.ok(
      s.enemies.every((e) => e.hp < 1000 && e.slow > 0 === (spec === 10)),
    );
    const peer = unpack(JSON.parse(pack(s))).players[0];
    assert.equal(peer.legion.length, 3);
    assert.equal(peer.field.x, 14);
  }
});
test("Botanist heals and coats after Catalyst, including Graft repairs or Briars slow", () => {
  for (const spec of [9, 10]) {
    const { s, p, b, burst } = fight(5, spec, { type: 27 });
    b.hp = 30;
    burst();
    p.hp = 20;
    s.enemies = [foe(2)];
    step(s);
    assert.equal(p.hp, 26);
    assert.equal(b.hp, 30 + (spec === 10 ? Math.ceil(b.max * 0.02) : 0));
    assert.ok(s.enemies[0].acid > 0);
    assert.ok(s.enemies[0].oil > 0 && s.enemies[0].slow > 0);
  }
});
test("Fields round-trip alongside arts, patterned gear and hero resources", () => {
  for (const hero of paths.keys()) {
    const s = fresh();
    join(s, 1, "A", {
      hero,
      level: 14,
      spec: 10,
      art: 1,
      rune: 1,
      setCode: 170,
    });
    const p = s.players[0];
    act(s, p, { op: "ready" });
    act(s, p, { op: "burst" });
    const peer = unpack(JSON.parse(pack(s))).players[0];
    assert.equal(peer.field.remaining, 4);
    assert.equal(peer.spec, 10);
    assert.equal(peer.setCode, 170);
    assert.equal(peer.overdrive, 4);
    assert.equal(peer.art, 1);
    assert.equal(peer.rune, 1);
  }
});
