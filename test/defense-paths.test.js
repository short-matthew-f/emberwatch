import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  act,
  tick,
  join,
  towers,
  defenseHit,
  defenseLife,
  defenseInterval,
  retrainCost,
  upgrade,
  rangeOf,
  trapWear,
  nightRun,
} from "../public/game.js";
import { heroes, profile } from "../public/campaign.js";
import { forms } from "../public/arts.js";
import { towerPaths, pathPanel } from "../public/defense-paths.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { pack, unpack } from "../public/net.js";

const wire = (s) => unpack(JSON.parse(pack(s)));
function testTower(type, branch = 3, level = 3, s = fresh()) {
  const hero = heroes.findIndex((h) => h.kit.includes(type));
  join(s, 1, "Keeper", { hero });
  const p = s.players[0];
  s.gold = 5000;
  assert.equal(
    act(s, p, { op: "place", x: 0, z: 0, type, heading: Math.PI / 2 }),
    undefined,
  );
  const b = s.builds[0];
  const cmd = (op, path, extras = {}) =>
    act(s, p, { op, id: b.id, branch: path, ...extras });
  while (b.level < level) assert.equal(cmd("upgrade", branch), undefined);
  let uid = 500;
  function enemy(x = 0.6, extra = {}) {
    const v = {
      id: uid++,
      x,
      z: 0,
      type: 0,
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
      ...extra,
    };
    s.enemies.push(v);
    return v;
  }
  function start() {
    assert.equal(act(s, p, { op: "ready" }), undefined);
    s.next = 100;
    s.left = 1;
  }
  function step(n = 1) {
    for (let i = 0; i < n; i++) tick(s, {}, 0.05);
  }
  return { b, p, s, cmd, enemy, start, step };
}
test("All defenses offer three distinct level-three paths, including a named signature", () => {
  assert.equal(
    new Set(Object.values(forms).map((f) => f.name)).size,
    towers.length,
  );
  for (const type of heroes.flatMap((h) => h.kit)) {
    const paths = towerPaths(type);
    assert.equal(paths.length, 3);
    assert.equal(paths[2], forms[type]);
    for (const path of paths) assert.ok(path.text.length > 10);
    const { s, b, p } = testTower(type, 1, 2);
    const panel = pathPanel(s, b, p);
    assert.equal(panel.match(/data-branch/g).length, 3);
    assert.ok(panel.includes(forms[type].name));
    assert.equal(b.branch, 0);
    assert.equal(b.level, 2);
  }
});
test("Level five retraining preserves investment, stats and saved choices on every defense", () => {
  const saves = heroes.map(() => profile());
  for (const type of heroes.flatMap((h) => h.kit)) {
    const { s, p, b, cmd } = testTower(type, 2, 5);
    b.hp = Math.floor(b.max * 0.63);
    b.kills = 3;
    b.damage = 483;
    b.cd = 0.7;
    const fraction = b.hp / b.max,
      gold = s.gold,
      spent = b.spent,
      mana = p.mana;
    assert.equal(cmd("retrain", 3), undefined);
    assert.equal(s.gold, gold - retrainCost(b));
    assert.equal(b.max, defenseLife(b));
    assert.ok(b.hp / b.max <= fraction);
    assert.equal(b.spent, spent);
    assert.equal(p.mana, mana);
    assert.equal(b.cd, 0.7);
    assert.equal(b.kills, 3);
    assert.equal(b.damage, 483);
    assert.equal(wire(s).builds[0].branch, 3);
    const loaded = restoreCheckpoint(checkpoint(s), null, saves);
    assert.ok(loaded, towers[type].name);
    assert.deepEqual(loaded.builds, s.builds);
    const before = s.gold;
    cmd("sell");
    assert.equal(s.gold - before, Math.floor(0.8 * spent));
  }
});
test("Concurrent upgrade requests and invalid switches never spend more than once", () => {
  const { s, b, cmd, p, start } = testTower(4, 1, 2);
  const initial = s.gold,
    cost = upgrade(b);
  const expected = { fromLevel: 2, fromBranch: 0 };
  assert.ok(cmd("retrain", 1));
  assert.equal(cmd("upgrade", 2, expected), undefined);
  assert.ok(cmd("upgrade", 1, expected));
  assert.equal(b.level, 3);
  assert.equal(b.branch, 2);
  assert.equal(s.gold, initial - cost);
  for (const invalid of [-1, 0, 2, 4, "3", 1.2, null])
    assert.ok(cmd("retrain", invalid));
  assert.ok(cmd("retrain", 3, { fromBranch: 1, fromLevel: 3 }));
  assert.equal(s.gold, initial - cost);
  s.gold = 0;
  assert.ok(cmd("retrain", 1));
  assert.equal(s.gold, 0);
  s.gold = 500;
  start();
  assert.ok(cmd("retrain", 1));
  assert.equal(s.gold, 500);
  assert.equal(b.branch, 2);
  assert.equal(p.mana, 80);
});
test("A Game Night path can switch without changing the draft or granting gear", () => {
  const { s, b, p, cmd } = testTower(30, 3, 4, nightRun(515));
  assert.equal(cmd("retrain", 2), undefined);
  assert.equal(wire(s).builds[0].branch, 2);
  assert.deepEqual(p.picks, []);
  assert.equal(p.reward, undefined);
});
test("Bulwark retaliates with Thorns, then trades retaliation for durability with Fortify", () => {
  const { s, b, cmd, enemy, start, step } = testTower(6, 1);
  const hp = b.max;
  assert.equal(defenseInterval(b), towers[6].rate);
  const e = enemy(0.6, { cd: 0 });
  b.cd = 5;
  start();
  step();
  assert.equal(b.damage, 105);
  assert.equal(e.hp, 4895);
  s.phase = "Build";
  cmd("retrain", 2);
  assert.ok(b.max > hp);
  e.cd = 0;
  start();
  step();
  assert.equal(b.damage, 105);
});
test("Ranger signatures spread fire, mark heavy foes, mark prey and punish heavy enemies", () => {
  const fire = testTower(1);
  fire.enemy(1);
  const far = fire.enemy(2.1);
  fire.start();
  fire.step();
  assert.ok(far.hp < 5000);
  const ice = testTower(2);
  const slowed = ice.enemy(1, { slow: 1 }),
    ordinary = ice.enemy(2);
  ice.start();
  ice.step();
  assert.equal(slowed.huntCap, 9);
  assert.equal(ordinary.huntedUntil, undefined);
  const spikes = testTower(13);
  const grunt = spikes.enemy(),
    brute = spikes.enemy(1, { type: 2 }),
    boss = spikes.enemy(1.3, { type: 3 }),
    flyer = spikes.enemy(1.5, { type: 7 });
  spikes.start();
  spikes.step();
  assert.equal(5000 - brute.hp, Math.round(defenseHit(spikes.b) * 2));
  assert.equal(brute.hp, boss.hp);
  assert.ok(grunt.hp > brute.hp);
  assert.equal(flyer.hp, 5000);
  assert.equal(spikes.b.max - spikes.b.hp, trapWear);
  const falcon = testTower(14);
  const marked = falcon.enemy();
  falcon.start();
  falcon.step();
  assert.ok(marked.markUntil >= 2);
});
test("Aftershock needs a crowd and the Warden can stun or slow", () => {
  for (const count of [2, 3]) {
    const rotor = testTower(5);
    const first = rotor.enemy();
    for (let i = 1; i < count; i++) rotor.enemy();
    rotor.start();
    rotor.step(10);
    assert.equal(
      5000 - first.hp,
      Math.round(defenseHit(rotor.b) * (count === 3 ? 1.75 : 1)),
    );
  }
  for (const type of [6, 15, 16]) {
    const t = testTower(type),
      e = t.enemy(type === 16 ? 4 : 1);
    t.start();
    t.step();
    if (type === 16) t.step(16);
    assert.ok(type === 15 ? e.slow > 1 : e.stun > 0);
  }
});
test("Meteor and Rupture reward burning foes, Vortex pulls and Refraction splits a charged beam", () => {
  const meteor = testTower(8),
    direct = meteor.enemy(),
    splash = meteor.enemy(1);
  meteor.start();
  meteor.step(15);
  assert.ok(5000 - direct.hp > 1.9 * (5000 - splash.hp));
  assert.ok(splash.burn > 0);
  const rift = testTower(9),
    bright = rift.enemy(1, { burn: 2 }),
    plain = rift.enemy(1.8);
  rift.start();
  rift.step();
  assert.ok(5000 - bright.hp > 1.9 * (5000 - plain.hp));
  const well = testTower(17),
    grunt = well.enemy(3),
    boss = well.enemy(2.7, { type: 3 });
  well.start();
  well.step();
  assert.ok(grunt.x < 1);
  assert.equal(boss.x, 2.7);
  assert.ok(boss.hp < grunt.hp);
  const prism = testTower(18);
  prism.enemy();
  const other = prism.enemy(2);
  prism.start();
  for (let i = 0; i < 3; i++) {
    prism.b.cd = 0;
    prism.step();
  }
  assert.equal(other.hp, 5000);
  prism.b.cd = 0;
  prism.step();
  assert.ok(other.hp < 5000);
});
test("Mystic can repair, reduce incoming damage, root and protect several defenses", () => {
  for (const type of [11, 12, 20]) {
    const t = testTower(type);
    for (const x of [-2, 2, 4]) {
      assert.equal(
        act(t.s, t.p, { op: "place", type: 10, x, z: 0 }),
        undefined,
      );
      t.s.builds.at(-1).hp = 100;
    }
    if (type === 12) t.enemy(-2, { cd: 0 });
    else t.enemy();
    t.start();
    t.step();
    assert.deepEqual(
      t.s.builds.slice(1).map((b) => b.hp),
      type === 11
        ? [118, 100, 100]
        : type === 12
          ? [88, 100, 100]
          : [124, 124, 124],
    );
  }
  const t = testTower(19),
    e = t.enemy();
  t.start();
  t.step();
  assert.ok(e.rewindUntil > 5);
  assert.equal(t.b.max - t.b.hp, 8);
});
test("Summoner signatures regenerate, spread chills, finish and drain for allies", () => {
  const golem = testTower(22);
  golem.b.hp = 200;
  golem.start();
  golem.step(20);
  assert.equal(golem.b.hp, 236);
  const wisp = testTower(23);
  wisp.enemy();
  const other = wisp.enemy(-2);
  wisp.start();
  wisp.step();
  assert.ok(other.slow > 0);
  assert.equal(5000 - other.hp, Math.round(defenseHit(wisp.b) * 0.8));
  const bones = testTower(24),
    weak = bones.enemy(0.5, { hp: 1500 });
  bones.start();
  bones.step();
  assert.equal(1500 - weak.hp, Math.round(defenseHit(bones.b) * 2));
  const lich = testTower(25);
  for (let i = 0; i < 7; i++) lich.enemy(1, { hp: 0 });
  lich.enemy();
  lich.p.x = 1;
  lich.p.z = 1;
  lich.p.hp -= 50;
  lich.start();
  lich.step(2);
  assert.equal(lich.b.troops.length, 4);
  assert.equal(lich.p.max - lich.p.hp, 30);
});
test("Alchemist signatures prolong corrosion, supply oil and reward an ignition", () => {
  const acid = testTower(27),
    corroded = acid.enemy();
  acid.start();
  acid.step();
  assert.ok(corroded.acid > 3.8 && corroded.slow > 1);
  const still = testTower(28),
    burner = still.enemy();
  still.start();
  still.step();
  assert.ok(burner.oil > 2.8);
  still.b.cd = 0;
  still.step();
  assert.ok(!(burner.oil > 0));
  const tar = testTower(29),
    coated = tar.enemy();
  tar.start();
  tar.step();
  assert.ok(coated.acid > 0 && coated.oil > 0);
  assert.equal(tar.b.max - tar.b.hp, 8);
  const reactor = testTower(30),
    target = reactor.enemy(1, { oil: 2 });
  reactor.start();
  reactor.step();
  assert.equal(
    5000 - target.hp,
    Math.round(defenseHit(reactor.b) * 3) +
      Math.round(defenseHit(reactor.b) * 0.32),
  );
});
