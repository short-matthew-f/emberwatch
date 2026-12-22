import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, join, act, tick, towers } from "../public/game.js";
import { combatCue } from "../public/combat.js";
import { heroes, profile } from "../public/campaign.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { snapshot, unpack } from "../public/net.js";
import { compactEncoder, compactDecoder } from "../public/wire.js";
import { resetWallets, earn } from "../public/economy.js";

function setup(hero, ...types) {
  const s = fresh();
  join(s, 1, "Builder", { hero });
  const p = s.players[0];
  s.gold = 2000;
  const send = (a) => act(s, p, a);
  types.forEach((type, i) =>
    assert.equal(
      send({ op: "place", type, x: i * 3, z: 0, heading: Math.PI / 2 }),
      undefined,
    ),
  );
  function add(x, z = 0, type = 0) {
    const e = {
      id: s.uid++,
      x,
      z,
      type,
      hp: 4000,
      max: 4000,
      stun: 0,
      cd: 99,
      slow: 0,
      speed: 0,
      offset: 0,
      index: 1,
      lane: 1,
      pulse: 10,
      burn: 0,
      stage: 1,
    };
    s.enemies.push(e);
    return e;
  }
  function step(n = 1) {
    if (s.phase === "Build") {
      for (const u of s.players) act(s, u, { op: "ready" });
      s.next = 99;
    }
    for (let i = 0; i < n; i++) tick(s, {}, 0.05);
  }
  return { s, p, send, step, add, b: s.builds[0] };
}
test("Ranger range matters, Volley honors rotation, and the Blind amplifies allied hits to a cap", () => {
  const shot = (x) => {
    const { add, step, b } = setup(0, 0);
    add(x);
    step();
    return b.damage;
  };
  assert.ok(shot(8) > shot(4) && shot(4) > shot(2));
  const { add, step, send, b } = setup(0, 1);
  const east = add(3),
    west = add(-3);
  step();
  assert.ok(east.hp < 4000);
  assert.equal(west.hp, 4000);
  send({ op: "rotate", id: b.id, heading: -Math.PI / 2 });
  b.cd = 0;
  step();
  assert.ok(west.hp < 4000);
  const t = setup(0, 2, 0);
  t.add(2).max = 100;
  const brute = t.add(4);
  for (let i = 0; i < 8; i++) {
    for (const b of t.s.builds) b.cd = 0;
    t.step();
  }
  assert.equal(brute.hunted, 6);
  t.s.builds[1].priority = 2;
  t.s.builds[1].cd = 0;
  const health = brute.hp;
  t.step();
  assert.equal(health - brute.hp, Math.round(1.3 * towers[0].damage));
});
test("Warhammer thumps on contact only and a cancelled swing stays silent", () => {
  for (const cancel of [false, true]) {
    const { s, b, add, step } = setup(1, 5);
    const e = add(1);
    const slams = () =>
      s.fx.filter((f) => combatCue(f, s).kind === "hammer").length;
    step();
    assert.equal(slams(), 0);
    if (cancel) b.hex = 1;
    for (let i = 0; i < 12 && e.hp === 4000; i++) {
      assert.equal(slams(), 0);
      step();
    }
    assert.equal(slams(), cancel ? 0 : 1);
    assert.equal(e.hp < 4000, !cancel);
  }
});
test("Warhammer and Meteor mark the impact, then miss enemies that leave the zone", () => {
  for (const [hero, k] of [
    [1, 5],
    [2, 8],
  ]) {
    const { add, step, s } = setup(hero, k);
    const a = add(1),
      b = add(1.5);
    step();
    assert.equal(a.hp, 4000);
    assert.equal(s.marks[0].kind, 12);
    b.x = 12;
    step(15);
    assert.ok(a.hp < 4000);
    assert.equal(b.hp, 4000);
    if (k === 5) assert.ok(a.stun > 0);
    else assert.ok(a.burn > 0);
  }
});
test("An Obelisk links across a road, loses the link after a sale and reverts to a local pulse", () => {
  const { add, step, s, send, b } = setup(2, 9, 9);
  const peer = s.builds[1];
  assert.equal(send({ op: "move", id: peer.id, x: 8, z: 0 }), undefined);
  const across = add(4),
    near = add(4, 2),
    second = add(4, 3),
    off = add(4, 5.6);
  step();
  assert.equal(4000 - across.hp, 2 * Math.round(2.5 * towers[9].damage));
  assert.equal(4000 - near.hp, 2 * Math.round(1.25 * towers[9].damage));
  assert.equal(second.hp, 4000);
  assert.equal(off.hp, 4000);
  s.phase = "Build";
  send({ op: "sell", id: peer.id });
  b.cd = 0;
  const before = across.hp,
    close = add(1);
  step();
  assert.equal(across.hp, before);
  assert.ok(close.hp < 4000);
});
test("The Mystic can stockpile three shots and deepen chill for the Bell", () => {
  const t = setup(3, 10);
  t.step(95);
  assert.equal(t.b.reserve, 3);
  const foe = t.add(3);
  t.step();
  assert.equal(4000 - foe.hp, 4 * towers[10].damage);
  const pair = setup(3, 12, 11);
  const v = pair.add(1.5);
  pair.step();
  assert.equal(
    pair.s.builds[1].damage,
    Math.round(towers[11].damage * 1.65 * 1.12),
  );
  pair.step(42);
  assert.equal(v.frost, 3);
});
test("A rally survives saves and compact frames. Only its owner can move it. Troops replenish independently", () => {
  const { s, b, send, step } = setup(4, 24);
  for (const x of [NaN, Infinity, 6, "2"])
    assert.ok(send({ op: "rally", id: b.id, x, z: 0 }));
  assert.equal(send({ op: "rally", id: b.id, x: 3, z: 1 }), undefined);
  const saved = restoreCheckpoint(
    checkpoint(s),
    [],
    heroes.map(() => profile()),
  );
  assert.deepEqual(saved.builds[0].rally, b.rally);
  join(s, 2, "Guest", { hero: 1 });
  resetWallets(s);
  earn(s, 100);
  assert.match(
    act(s, s.players[1], { op: "rally", id: b.id, x: 2, z: 1 }),
    /builder/,
  );
  step(18);
  assert.equal(b.troops.length, 3);
  assert.ok(b.troops.every((u) => u.x > 2));
  const encode = compactEncoder(),
    decode = compactDecoder(),
    first = snapshot(s);
  decode(encode(1, first).buffer);
  b.troops[0].hp = 0;
  send({ op: "rally", id: b.id, x: -3, z: 0 });
  step();
  const peer = unpack(decode(encode(2, snapshot(s), 1, first).buffer).frame)
    .builds[0];
  assert.deepEqual(peer.rally, { x: -3, z: 0 });
  assert.equal(peer.troops[0], null);
  assert.ok(peer.troops[1].x > 1);
  step(90);
  assert.ok(b.troops.every((u) => u.hp > 0));
  assert.equal(s.builds.length, 1);
});
test("The Crypt caps at four raised warriors and lets them expire", () => {
  const { add, b, step } = setup(4, 25);
  for (let i = 0; i < 8; i++) add(2).hp = 0;
  step();
  assert.equal(b.troops.length, 4);
  step(205);
  assert.equal(b.troops.length, 0);
});
test("Venom stacks against flyers, volatile blasts chain only once and fire remains on the road", () => {
  const poison = setup(5, 26);
  const bird = poison.add(2, 0, 7);
  poison.step(24);
  assert.equal(bird.venom, 3);
  const before = bird.hp;
  bird.x = 15;
  poison.step(10);
  assert.ok(bird.hp < before);
  const fuel = setup(5, 28);
  fuel.add(2).oil = 2;
  fuel.step();
  assert.equal(fuel.s.marks[0].kind, 14);
  fuel.b.cd = 8;
  const walker = fuel.add(2);
  fuel.step();
  assert.ok(walker.hp < 4000);
  const blast = setup(5, 30);
  const e = blast.add(1);
  e.venomUntil = 2;
  e.venomTick = 2;
  blast.step();
  assert.equal(
    4000 - e.hp,
    towers[30].damage + Math.round(0.32 * towers[30].damage),
  );
});
test("Retired Walls return the exact validated investment once, preserving the rest of the save", () => {
  const { s } = setup(0, 0);
  const raw = JSON.parse(checkpoint(s));
  delete raw.roster;
  raw.builds.push({ ...raw.builds[0], type: 3, x: 4, hp: 600, spent: 20 });
  const restore = (x) =>
    restoreCheckpoint(
      JSON.stringify(x),
      [],
      heroes.map(() => profile()),
    );
  const next = restore(raw);
  assert.equal(next.builds.length, 1);
  assert.equal(next.gold, s.gold + 20);
  assert.equal(restore(JSON.parse(checkpoint(next))).gold, next.gold);
  raw.builds[1].spent = 99999;
  assert.equal(restore(raw), null);
});

test("A pull primes a Meteor impact, with the same result in either build order", () => {
  const strike = (...types) => {
    const t = setup(2, ...types),
      target = t.add(1.5);
    const meteor = t.s.builds.find((v) => v.type === 8);
    t.step(16);
    return [meteor.damage, target];
  };
  const [normal] = strike(8);
  for (const types of [
    [8, 17],
    [17, 8],
  ]) {
    const [hit, foe] = strike(...types);
    assert.ok(foe.slow > 0);
    assert.ok(hit > normal * 1.65);
  }
});

test("Deep chill adds damage to the Bell, then expires", () => {
  const t = setup(3, 12, 11),
    v = t.add(1.5),
    bell = t.s.builds[1];
  for (let i = 1; i <= 3; i++) {
    for (const b of t.s.builds) b.cd = 0;
    const d = bell.damage;
    t.step();
    assert.equal(
      bell.damage - d,
      Math.round(towers[11].damage * 1.12 * (1.65 + 0.45 * (i - 1))),
    );
  }
  v.frostUntil = 0;
  t.b.cd = 10;
  bell.cd = 0;
  const d = bell.damage;
  t.step();
  assert.equal(bell.damage - d, Math.round(towers[11].damage * 1.12 * 1.65));
});

test("Oil Sprayer primes one strong ignition and cannot double count a second shot", () => {
  const t = setup(5, 29, 28),
    target = t.add(3.1),
    flame = t.s.builds[1];
  t.step();
  assert.equal(flame.damage, 4 * towers[28].damage);
  assert.equal(target.oil, 0);
  assert.equal(target.sprayUntil, 0);
  assert.equal(t.s.marks.filter((v) => v.kind === 14).length, 1);
});
test("A burning target can detonate Volatile Cannon only once per shot", () => {
  const t = setup(5, 30),
    v = t.add(1);
  v.burn = 2;
  t.step();
  assert.equal(
    t.b.damage,
    towers[30].damage + Math.round(0.32 * towers[30].damage),
  );
});
test("Sanctuary cleanses just one nearby hex on each pulse", () => {
  const t = setup(3, 20, 10, 10);
  for (const b of t.s.builds.slice(1)) b.hex = 2;
  t.step();
  assert.equal(t.s.builds[1].hex, undefined);
  assert.ok(t.s.builds[2].hex > 0);
  t.b.cd = 0;
  t.step();
  assert.equal(t.s.builds[2].hex, undefined);
});
