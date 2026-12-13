import test from "node:test";
import assert from "node:assert/strict";
import { heroes, maps } from "../public/campaign.js";
import { fresh, join, act, tick } from "../public/game.js";
import { parties, run } from "../scripts/party.js";

function arena(...team) {
  const s = fresh();
  team.forEach((hero, i) => join(s, i + 1, heroes[hero].name, { hero }));
  for (const p of s.players) act(s, p, { op: "ready" });
  return s;
}
function target(x = -2, z = 4, type = 0) {
  return {
    x,
    z,
    hp: 1000,
    max: 1000,
    stun: 1,
    slow: 0,
    cd: 0,
    pulse: 3,
    burn: 0,
    type,
    stage: 1,
    index: 1,
    lane: 1,
    speed: 1,
    offset: 0,
  };
}
function attack(s) {
  tick(s, { 1: { fire: true, auto: true } }, 0.05);
}

test("Every third Ranger hit pierces only enemies behind the target in line and in reach", () => {
  const s = arena(0);
  s.enemies = [target(), target(-2, 1), target(0, 1), target(-2, -5)];
  const [first, behind, beside, far] = s.enemies;
  for (let i = 1; i <= 3; i++) {
    s.players[0].cd = 0;
    attack(s);
    assert.ok(first.hp < 1000);
    assert.equal(behind.hp < 1000, i === 3);
    assert.equal(beside.hp, 1000);
    assert.equal(far.hp, 1000);
  }
});
test("Arcanist discharges unused lightning into a lone enemy, never a group", (t) => {
  t.mock.method(Math, "random", () => 0.99);
  const s = arena(2);
  s.enemies = [target()];
  attack(s);
  assert.equal(1000 - s.enemies[0].hp, 36 + 17);
  s.players[0].cd = 0;
  s.enemies = [target(), target(-2, 2), target(-2, 1)];
  attack(s);
  assert.deepEqual(
    s.enemies.map((e) => 1000 - e.hp),
    [36, 23, 23],
  );
});
test("Mystic can trigger its own damage bonus and heal without another class", (t) => {
  t.mock.method(Math, "random", () => 0.99);
  const s = arena(3),
    p = s.players[0];
  p.z = 1;
  p.hp = 90;
  // Test the Mystic passive within the normal defense perimeter.
  s.enemies = [target(-2, -1)];
  s.enemies[0].stun = 0;
  act(s, p, { op: "burst" });
  const hp = s.enemies[0].hp;
  p.hp = 90;
  attack(s);
  assert.equal(hp - s.enemies[0].hp, 40);
  assert.equal(p.hp, 94);
});
test("Warden stun preserves longer freezes and bosses get recovery between stuns", () => {
  const s = arena(3, 1);
  s.enemies = [target(0, 4), target(0, 4, 3)];
  const [foe, boss] = s.enemies;
  foe.stun = boss.stun = 0;
  act(s, s.players[0], { op: "burst" });
  assert.equal(boss.stun, 0.6);
  assert.equal(boss.slow, 3);
  for (let i = 0; i < 14; i++) tick(s, {}, 0.05);
  const remaining = foe.stun;
  act(s, s.players[1], { op: "burst" });
  assert.ok(remaining > 1.5);
  assert.equal(foe.stun, remaining);
  assert.ok(boss.stun <= 0);
  assert.ok(boss.slow > 0);
});
test("Overlapping hazards in one volley apply the strongest hit once", () => {
  const s = arena(2),
    p = s.players[0];
  s.marks = [0, 1, 0].map((kind) => ({
    x: p.x,
    z: p.z,
    r: 2,
    warning: 0.01,
    kind,
  }));
  tick(s, {}, 0.05);
  assert.equal(p.hp, p.max - 45);
});
test("All classes can clear all eight Adventure maps solo with starter gear", () => {
  for (const [h, hero] of heroes.entries())
    for (const [i, map] of maps.entries()) {
      assert.equal(run([h], i, 0, 1867).win, 1, hero.name + " on " + map.name);
    }
});
test("Every class can be omitted on the two-crystal map, including in full rooms", () => {
  for (const [h, hero] of heroes.entries()) {
    const others = [1, 2, 3].map((n) => (h + n) % heroes.length);
    for (const party of [others, [...others, others[0]]]) {
      assert.equal(
        run(party, 5, 0, 1867).win,
        1,
        party.length + " players without " + hero.name,
      );
    }
  }
});
test("All 15 distinct four-hero parties can hold both Ashen Crown objectives", () => {
  for (const team of parties(4))
    if (new Set(team).size === 4)
      assert.equal(run(team, 5, 0, 1867).win, 1, team.join("+"));
});
test("Balance matrix covers all 209 unique lineups, including repeats", () => {
  const teams = [1, 2, 3, 4].flatMap((n) =>
    Array.from(parties(n), (p) => p.join("")),
  );
  assert.equal(new Set(teams).size, 209);
  assert.equal(teams.length, 209);
  for (const h of heroes.keys()) assert.ok(teams.includes(String(h).repeat(4)));
});

test("Veteran Ashen Crown stays winnable solo and for every distinct trio", () => {
  for (const n of [1, 3]) {
    for (const team of parties(n)) {
      if (new Set(team).size !== n) continue;
      const clears = [1, 2, 3, 4].filter(
        (seed) => run(team, 5, 1, seed * 1867).win,
      );
      assert.ok(
        clears.length >= 2,
        team.map((i) => heroes[i].name).join(" + ") +
          " cleared " +
          clears.length +
          "/4",
      );
    }
  }
});
