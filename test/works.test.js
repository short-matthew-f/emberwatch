import test from "node:test";
import assert from "node:assert/strict";
import {
  works,
  landmarks,
  operate,
  ventBlocked,
  lavaHot,
} from "../public/works.js";
import { eligible } from "../public/diversions.js";
import { pulse } from "../public/infusion.js";
import { fresh, nightRun, act, tick, join, spot } from "../public/game.js";
import {
  heroes,
  maps,
  kit,
  grant,
  loot,
  profile,
  restore,
} from "../public/campaign.js";
import { awakenings, awakenedHit, equip } from "../public/forge.js";
import { pack, unpack } from "../public/net.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { mood } from "../public/music.js";
const wire = (s) => unpack(JSON.parse(pack(s)));
const resume = (s) =>
  restoreCheckpoint(
    checkpoint(s),
    maps.map(() => 7),
    heroes.map(() => profile()),
  );
function room(map, choice = 1) {
  const s = fresh(map);
  join(s, 1, "Solo", { hero: 0 });
  if (choice)
    assert.equal(
      act(s, s.players[0], { op: "works", map, wave: 1, from: 0, choice }),
      undefined,
    );
  return s;
}
const battle = (s) => s.players.forEach((p) => act(s, p, { op: "ready" }));
for (const map of [1, 5, 6, 7])
  test(
    works[map].name + " is optional, shared, saved, and locked at wave start",
    () => {
      const s = room(map, 0),
        [p] = s.players;
      const order = { op: "works", map, wave: 1, from: 0, choice: 1 };
      for (const bad of [
        { choice: -1 },
        { choice: 4 },
        { choice: "1" },
        { wave: 2 },
        { map: 0 },
      ])
        assert.ok(act(s, p, { ...order, ...bad }));
      const gold = s.gold;
      act(s, p, order);
      assert.equal(resume(s).works, 1);
      join(s, 2, "Friend");
      const q = s.players[1];
      assert.ok(act(s, q, order));
      assert.equal(s.gold, gold);
      assert.equal(wire(s).works, 1);
      battle(s);
      assert.ok(act(s, p, { ...order, from: 1, choice: 2 }));
      for (let i = 0; i < 120; i++) tick(s, {}, 0.05);
      const net = wire(s);
      assert.equal(net.time, 6);
      assert.equal(net.works, 1);
      assert.equal(
        landmarks(net, maps[map]).length,
        landmarks(s, maps[map]).length,
      );
      s.enemies = [];
      s.left = 0;
      tick(s, {}, 0.05);
      assert.equal(s.works, 1);
      assert.equal(s.phase, "Build");
      assert.equal(s.engine, null);
    },
  );
function operateAt(s, time) {
  s.time = time;
  operate(
    s,
    maps[s.map],
    (_, p, e, amount) => {
      e.hp -= amount;
    },
    () => {},
    eligible,
  );
}
const troop = (point) => ({ route: 0, ...point, hp: 100, type: 0 });
test("A cart hits once per pass and ignores air and boss traffic", () => {
  const s = room(1);
  battle(s);
  s.time = 1;
  const a = landmarks(s, maps[1])[0];
  s.enemies = [0, 3, 7].map((type) => ({ ...troop(a), type }));
  operateAt(s, 1);
  operateAt(s, 1.05);
  operateAt(s, 17);
  assert.deepEqual(
    s.enemies.map((e) => e.hp),
    [58, 100, 100],
  );
});
test("Sun shrine covers the chosen front with a capped four-second pulse", () => {
  const s = room(6, 2);
  battle(s);
  s.enemies = [
    ...Array.from({ length: 4 }, () => troop(maps[6].core)),
    troop(maps[6].ward),
  ];
  operateAt(s, 1);
  operateAt(s, 4.95);
  operateAt(s, 5);
  assert.deepEqual(
    s.enemies.map((e) => e.hp),
    [72, 72, 72, 100, 100],
  );
});
test("All three Ward rifts share a timer, ignore bosses and cannot loop troops", () => {
  const s = room(7);
  battle(s);
  const [a, b, c] = landmarks(s, maps[7]);
  assert.deepEqual([a.route, b.route, c.route], [0, 3, 4]);
  const first = troop(a),
    second = troop(b),
    third = troop(c),
    boss = { ...troop(a), type: 3 };
  s.enemies = [first, boss];
  operateAt(s, 5);
  assert.equal(first.index, a.end.index);
  assert.equal(first.x, a.end.x);
  assert.equal(boss.x, a.x);
  Object.assign(first, a);
  s.enemies.push(second, third);
  operateAt(s, 14);
  assert.equal(first.x, a.x);
  assert.equal(second.x, b.end.x);
  assert.equal(third.x, c.end.x);
  assert.equal(wire(s).engine.until, 15);
  const late = troop(a);
  s.enemies.push(late);
  operateAt(s, 15);
  assert.equal(late.x, a.x);
});
test("Crown vent changes site per wave, bursts once per cycle and preserves old builds", () => {
  const s = room(5, 0),
    p = s.players[0],
    m = maps[5];
  const a = landmarks({ ...s, works: 1 }, m)[0];
  assert.ok(spot(s, a));
  act(s, p, { op: "place", type: 0, x: a.x, z: a.z });
  act(s, p, { op: "works", map: 5, wave: 1, from: 0, choice: 1 });
  assert.ok(ventBlocked(s, m, a));
  assert.equal(resume(s).builds.length, 1);
  battle(s);
  s.enemies = [troop(a)];
  operateAt(s, 5.9);
  assert.equal(s.enemies[0].hp, 100);
  operateAt(s, 6);
  operateAt(s, 7);
  assert.ok(lavaHot(s));
  assert.equal(s.enemies[0].hp, 46);
  s.wave++;
  assert.ok(!ventBlocked(s, m, a));
});
test("Level-four infusions survive tower saves and the packed branch byte", () => {
  const s = room(1),
    p = s.players[0];
  s.gold = 2000;
  act(s, p, { op: "place", x: 0, z: 3, type: 0 });
  const b = s.builds[0];
  const order = { op: "infuse", id: b.id, from: 0, element: 1 };
  assert.ok(act(s, p, order));
  for (let i = 0; i < 3; i++) act(s, p, { op: "upgrade", id: b.id, branch: 3 });
  act(s, p, order);
  assert.equal(b.element, 1);
  assert.ok(act(s, p, order));
  for (const v of [resume(s), wire(s)]) {
    assert.equal(v.builds[0].element, 1);
    assert.equal(v.builds[0].branch, 3);
  }
  battle(s);
  assert.ok(act(s, p, { ...order, from: 1, element: 2 }));
});
test("Opposite marks combine once while identical elements cannot stack", () => {
  const s = room(1);
  s.time = 1;
  const b = { level: 4, x: 0, z: 0 },
    e = { ...b, hp: 100 };
  s.enemies = [e];
  function cast(element) {
    pulse(
      s,
      { ...b, element },
      null,
      (_, p, e, d) => (e.hp -= d),
      () => {},
      () => true,
    );
  }
  cast(1);
  cast(1);
  assert.equal(e.hp, 100);
  cast(2);
  cast(2);
  cast(1);
  assert.equal(e.hp, 76);
  assert.equal(e.tag, 0);
  s.time = 4;
  cast(2);
  assert.equal(e.slow, 0.8);
});
test("Eight awakened weapons survive import, equip, harder replay, and never enter Game Night", () => {
  const saves = heroes.map(() => profile()),
    save = saves[0];
  for (const map of maps.keys()) {
    assert.ok(awakenings[map]);
    assert.ok(!loot(8, 0, map).awakened);
    assert.ok(!loot(5, 2, map).awakened);
    grant(save, loot(8, 0, map), 8);
    grant(save, loot(8, 1, map), 8);
    assert.ok(save.bag[0].locked && save.bag[0].awakened);
    equip(save, save.bag[0]);
    const item = restore(JSON.stringify({ version: 1, heroes: saves }))[0];
    const load = kit(0, item);
    assert.ok(load.awakened);
    assert.equal(load.origin, map);
    const s = fresh(map, 1);
    join(s, 1, "Solo", load);
    s.phase = "Victory";
    act(s, s.players[0], { op: "harder" });
    assert.ok(s.players[0].awakened);
    const night = nightRun(1);
    join(night, 1, "Solo", load);
    assert.ok(!night.players[0].awakened);
  }
});
test("Awakened tower powers apply only to the correct targets and respect cooldowns", () => {
  const b = { hp: 1, max: 100 },
    e = { hp: 100, max: 100, slow: 1, type: 3 };
  const boost = (origin) => awakenedHit({ origin, awakened: true }, b, e, 1);
  assert.equal(boost(0), 1.18);
  assert.equal(boost(2), 1.12);
  assert.equal(boost(5), 1.15);
  boost(1);
  boost(1);
  assert.equal(b.hp, 3);
  assert.equal(awakenedHit({ origin: 5 }, b, e, 1), 1);
});
test("Music follows the fight, boss and victory without restarting between bosses", () => {
  const s = room(1);
  assert.equal(mood(s), 1);
  battle(s);
  assert.equal(mood(s), 2);
  s.enemies = [{ type: 3 }, { type: 3 }];
  assert.equal(mood(s), 3);
  s.enemies.shift();
  assert.equal(mood(s), 3);
  s.phase = "Victory";
  assert.equal(mood(s), 4);
});

test("The fifth level increases infusion targets, radius and pulse frequency", () => {
  for (const level of [4, 5]) {
    const s = room(1),
      b = { level, x: 0, z: 0, element: 1 };
    s.time = 10;
    s.enemies = [1, 2, 3, 3.5, 4.9, 5.1].map((x) => ({ x, z: 0, hp: 100 }));
    pulse(
      s,
      b,
      null,
      () => {},
      () => {},
      () => true,
    );
    assert.equal(s.enemies.filter((e) => e.tag).length, level === 4 ? 3 : 5);
    assert.equal(b.nextPulse, level === 4 ? 13 : 12);
  }
});
