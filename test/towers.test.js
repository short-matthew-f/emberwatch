import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, join, act, tick, towers } from "../public/game.js";
import { heroes } from "../public/campaign.js";
import { binaryFrame, decoder, pack, unpack } from "../public/net.js";

function place(s, type, x = 0, z = 0) {
  assert.equal(act(s, s.players[0], { op: "place", type, x, z }), undefined);
  return s.builds.at(-1);
}
function foe(id, x, type = 0) {
  return {
    id,
    x,
    z: 0,
    type,
    hp: 5000,
    max: 5000,
    stage: 1,
    angle: 0,
    slow: 0,
    cd: 100,
    stun: 0,
    burn: 0,
    pulse: 100,
    speed: 0,
    lane: 1,
    index: 1,
    offset: 0,
  };
}
function battle(type, ...enemies) {
  const s = fresh();
  join(s, 1, "Solo", { hero: heroes.findIndex((h) => h.kit.includes(type)) });
  const b = place(s, type);
  act(s, s.players[0], { op: "ready" });
  s.next = 100;
  s.left = 1;
  s.enemies = enemies;
  return { s, b, step: () => tick(s, {}, 0.05) };
}

test("five exclusive options each, common Wall, and each new pair fits the shared purse", () => {
  const unique = new Set();
  for (const [i, h] of heroes.entries()) {
    const s = fresh();
    join(s, 1, h.name, { hero: i });
    join(s, 2, "Friend", { hero: (i + 1) % heroes.length });
    assert.equal(h.kit[3], 3);
    for (const type of h.kit) if (type !== 3) unique.add(type);
    const low = place(s, h.kit[4]);
    assert.ok(low.spent <= 25);
    const high = place(s, h.kit[5], 3);
    assert.ok(high.spent >= 95);
    assert.equal(s.gold, i === 4 ? 55 : 50);
    s.gold = 19;
    assert.equal(
      act(s, s.players[1], { op: "place", type: 3, x: -3, z: 0 }),
      "Need more gold",
    );
    assert.equal(
      act(s, s.players[1], { op: "place", type: low.type, x: -3, z: 0 }),
      "Choose a class defense",
    );
    assert.equal(s.players[1].mana, 100);
    s.gold = 1000;
    for (const b of [low, high]) {
      const command = (op) =>
        act(s, s.players[0], { op, id: b.id, x: -4, z: 2, branch: 2 });
      command("move");
      assert.equal(b.x, -4);
      if (b.pet) assert.deepEqual(b.pet, { x: -4, z: 2 });
      command("upgrade");
      command("upgrade");
      assert.equal(b.branch, 2);
      b.hp--;
      command("repair");
      assert.equal(b.hp, b.max);
      const before = s.gold;
      command("sell");
      assert.equal(s.gold, before + Math.floor(0.8 * b.spent));
    }
    assert.equal(s.builds.length, 0);
  }
  assert.equal(unique.size, 30);
});

test("Spikes pulse once across a group and skip flyers", () => {
  const { s, step } = battle(
    13,
    foe(1, 1),
    foe(2, -2),
    foe(3, 1, 7),
    foe(4, 3),
  );
  step();
  step();
  assert.deepEqual(
    s.enemies.map((e) => 5000 - e.hp),
    [42, 42, 0, 0],
  );
});

test("Roost prefers flyers, synchronizes pursuit and returns between waves", () => {
  const bird = foe(2, 4, 7),
    ground = foe(1, 1);
  const { s, b, step } = battle(14, ground, bird);
  const decode = decoder();
  const base = Buffer.from(pack(s));
  decode(binaryFrame(1, base).buffer);
  step();
  assert.equal(b.pet.x, 0.75);
  const data = binaryFrame(2, Buffer.from(pack(s)), 1, base);
  assert.deepEqual(unpack(decode(data.buffer).frame).builds[0].pet, b.pet);
  for (let i = 0; i < 4; i++) step();
  assert.equal(5000 - bird.hp, Math.round(1.5 * towers[14].damage));
  assert.equal(ground.hp, 5000);
  s.enemies = [];
  s.left = 0;
  step();
  assert.deepEqual(b.pet, { x: 0, z: 0 });
});
test("Decoy redirects ground enemies but cannot lure a boss or flyer", () => {
  const mob = foe(1, 2.5),
    boss = foe(2, 2.6, 3),
    flyer = foe(3, 2, 7);
  mob.speed = 1;
  const { b, step } = battle(15, mob, boss, flyer);
  step();
  assert.equal(mob.lure, b.id);
  assert.ok(mob.x < 2.5 && mob.z === 0);
  assert.equal(boss.lure, undefined);
  assert.equal(flyer.lure, undefined);
});
test("Catapult needs a target outside its inner ring and splashes ground enemies", () => {
  const { s, b, step } = battle(16, foe(1, 1), foe(2, 5, 7));
  step();
  assert.ok(b.cd <= 0);
  s.enemies.push(foe(3, 5), foe(4, 6));
  step();
  assert.deepEqual(
    s.enemies.map((e) => 5000 - e.hp),
    [0, 0, 115, 115],
  );
});
test("Well pulls once per immunity period and leaves bosses in place", () => {
  const mob = foe(1, 3),
    boss = foe(2, 3, 3);
  const { b, step } = battle(17, mob, boss);
  step();
  assert.equal(mob.x, 1.85);
  b.cd = 0;
  step();
  assert.equal(mob.x, 1.85);
  assert.equal(boss.x, 3);
});
test("Prism ramps damage on a single target, caps and resets on switching", () => {
  const first = foe(1, 3),
    second = foe(2, 4);
  const { b, step } = battle(18, first, second);
  for (let i = 0; i < 8; i++) {
    const before = first.hp;
    b.cd = 0;
    step();
    assert.equal(
      before - first.hp,
      Math.round(23 * (1 + Math.min(i, 6) * 0.25)),
    );
    second.x = 1;
  }
  first.x = 12;
  b.cd = 0;
  step();
  assert.equal(second.hp, 4977);
});
test("Bramble stops movement, permits attacks and wears off sooner on bosses", () => {
  const mob = foe(1, 2.5),
    boss = foe(2, 2.6, 3),
    flyer = foe(3, 2, 7),
    melee = foe(4, 1);
  mob.speed = 2;
  melee.cd = 0;
  const { b, step } = battle(19, mob, boss, flyer, melee);
  step();
  assert.equal(mob.x, 2.5);
  assert.ok(mob.root > boss.root && boss.root > 0);
  assert.equal(flyer.root, undefined);
  assert.ok(b.hp < b.max);
  const root = mob.root;
  b.cd = 0;
  step();
  assert.ok(mob.root < root);
});
test("Guardian sweeps ground foes and repairs only the most damaged living defense", () => {
  const { s, b, step } = battle(20, foe(1, 1), foe(2, 2), foe(3, 1, 7));
  s.gold = 300;
  const wall = place(s, 3, -3),
    lost = place(s, 3, 4);
  lost.hp = 0;
  wall.hp = 10;
  b.hp = 100;
  step();
  assert.deepEqual(
    s.enemies.map((e) => 5000 - e.hp),
    [75, 75, 0],
  );
  assert.equal(wall.hp, 24);
  assert.equal(b.hp, 100);
  assert.ok(!s.builds.includes(lost));
});

test("Spikes, Bramble and Oil wear once per effective pulse and ignore all hostile targeting", () => {
  for (const type of [13, 19, 29]) {
    const melee = foe(31, 0.5),
      siege = foe(32, 1, 8),
      hex = foe(33, 1, 11),
      saboteur = foe(34, 0, 4);
    const { s, b, step } = battle(type, melee, siege, hex, saboteur);
    for (const e of s.enemies) e.cd = 0;
    s.players[0].z = 10;
    s.marks.push({ x: b.x, z: b.z, kind: 1, warning: 0.01, r: 3 });
    step();
    assert.equal(b.hp, b.max - 8);
    assert.equal(hex.hexTarget, undefined);
    assert.ok(s.enemies.every((e) => e.cd <= 0 && e.hp < e.max));
    step();
    assert.equal(b.hp, b.max - 8);
    assert.equal(unpack(JSON.parse(pack(s))).builds[0].hp, b.hp);
    act(s, s.players[0], { op: "repair", id: b.id });
    assert.equal(b.hp, b.max);
    b.hp = 3;
    b.cd = 0;
    s.enemies = [foe(35, 0, 7)];
    step();
    assert.equal(b.hp, 3);
    s.enemies = [melee];
    const hp = melee.hp;
    step();
    assert.ok(melee.hp < hp);
    assert.equal(s.builds.length, 0);
  }
});
test("A trap does not draw a siege attack away from a tower", () => {
  const siege = foe(2, 0, 8),
    { s, b, step } = battle(13, siege);
  const tower = place(s, 0, 3);
  siege.cd = 0;
  step();
  assert.ok(tower.hp < tower.max);
  assert.equal(b.hp, b.max - 8);
});
