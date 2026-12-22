import test from "node:test";
import assert from "node:assert/strict";
import { heroes, profile, restore } from "../public/campaign.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { act, fresh, join, tick, skillLength } from "../public/game.js";
import { pack, unpack } from "../public/net.js";
import { combatCue } from "../public/combat.js";
import { parties } from "../scripts/party.js";
const frame = (s) => unpack(JSON.parse(pack(s)));
test("All six fresh heroes can join in any four distinct picks and rooms cap at four", () => {
  assert.equal(heroes.length, 6);
  const groups = [...parties(4)].filter((t) => new Set(t).size === 4);
  assert.equal(groups.length, 15);
  for (const team of groups) {
    const s = fresh();
    [...team, 0].forEach((hero, i) =>
      join(s, i + 1, heroes[hero].name, { hero }),
    );
    assert.deepEqual(
      frame(s).players.map((p) => p.hero),
      team,
    );
  }
});
test("Legacy imports replace only the original profiles. Six profiles round-trip", () => {
  const saves = heroes.map((h, i) => ({ ...profile(), xp: 100 * i }));
  const load = (n) =>
    restore(JSON.stringify({ version: 1, heroes: saves.slice(0, n) }));
  assert.deepEqual(load(6), saves);
  assert.deepEqual(load(4), saves.slice(0, 4));
  assert.throws(() => load(5));
});
function encounter(hero, spec = 0) {
  const s = fresh();
  join(s, 1, "Test", { hero, spec, level: 6 });
  const p = s.players[0];
  Object.assign(p, { x: 0, z: 0 });
  act(s, p, { op: "ready" });
  s.next = 0;
  tick(s, {}, 0.05);
  s.next = 99;
  const e = s.enemies[0];
  Object.assign(e, { hp: 5000, max: 5000, speed: 0, x: 1, z: 0, cd: 50 });
  return { s, p, e };
}
test("Legion consumes souls, cleaves, holds a pinged position and expires if unassigned", () => {
  const { s, p, e } = encounter(4, 3);
  for (let n = 0; n < 5; n++) s.enemies.push({ ...e, id: 500 + n, hp: 0 });
  tick(s, {}, 0.05);
  assert.equal(frame(s).players[0].essence, 3);
  act(s, p, { op: "burst" });
  const summoned = frame(s);
  assert.equal(summoned.players[0].legion.length, 4);
  assert.equal(summoned.players[0].essence, 0);
  assert.equal(combatCue(summoned.fx.at(-1), summoned).kind, "ultimate");
  const extra = { ...e, id: 42, x: 1.5 };
  s.enemies.push(extra);
  tick(s, {}, 0.05);
  assert.ok(e.hp < e.max && extra.hp < extra.max);
  act(s, p, { op: "pingMap", x: -10, z: 0 });
  for (let n = 0; n < 20; n++) tick(s, {}, 0.05);
  assert.ok(frame(s).players[0].legion.every((u) => u.x < -8));
  for (let n = 0; n < 105; n++) tick(s, {}, 0.05);
  assert.ok(frame(s).players[0].legion.every((u) => u.x < -8));
  const plain = encounter(4);
  act(plain.s, plain.p, { op: "burst" });
  for (let n = 0; n < 125; n++) tick(plain.s, {}, 0.05);
  assert.equal(plain.p.legion, undefined);
  assert.equal(skillLength(encounter(4, 6).p), 9);
});
test("Flasks cycle acid, oil and fire. Coatings and cooldowns reach peers", (t) => {
  t.mock.method(Math, "random", () => 0.95);
  const { s, p, e } = encounter(5, 6);
  const shot = () => {
    p.cd = 0;
    tick(s, { 1: { fire: true, auto: true } }, 0.05);
    return frame(s);
  };
  const a = shot();
  assert.equal(a.enemies[0].acid, 1);
  assert.equal(a.players[0].shots, 1);
  assert.equal(combatCue(a.fx[0], a).kind, "lob");
  const b = shot();
  assert.equal(b.enemies[0].oil, 1);
  assert.equal(b.enemies[0].stun, 0);
  const c = shot();
  assert.equal(c.enemies[0].oil, 0);
  assert.equal(c.players[0].shots, 0);
  assert.equal(b.enemies[0].hp - c.enemies[0].hp, Math.round(38 * 2 * 1.12));
  const hp = e.hp;
  act(s, p, { op: "burst" });
  assert.equal(hp - e.hp, Math.round(95 * 2 * 1.12));
  assert.equal(frame(s).enemies[0].oil, 1);
  assert.equal(e.acid, 0);
  assert.equal(skillLength(encounter(5, 4).p), 8);
});
test("Every new defense fires, breaks a plate and survives checkpoint restoration", () => {
  for (const hero of [4, 5])
    for (const type of heroes[hero].kit) {
      const { s, p, e } = encounter(hero);
      s.phase = "Build";
      assert.equal(
        act(s, p, { op: "place", type, x: 0, z: 0, heading: Math.PI / 2 }),
        undefined,
      );
      const b = s.builds[0];
      s.phase = "Battle";
      b.hp -= 50;
      if (type === 25) s.enemies.push({ ...e, id: 500, hp: 0 });
      e.plated = true;
      for (let n = 0; n < 9; n++) tick(s, {}, 0.05);
      assert.ok(b.damage > 0, "type " + type);
      assert.equal(e.plated, false);
      s.phase = "Build";
      const resumed = restoreCheckpoint(
        checkpoint(s),
        [],
        heroes.map(() => profile()),
      );
      assert.equal(resumed?.builds[0].type, type);
      assert.equal(resumed.builds[0].hp, b.hp);
    }
});
