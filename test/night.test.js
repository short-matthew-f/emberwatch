import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  join,
  nightRun,
  tick,
  limit,
  fresh,
  forecast,
} from "../public/game.js";
import { pack, unpack } from "../public/net.js";
import { profile, grant, restore, kit, level } from "../public/campaign.js";
import { itinerary, pending, offers, milestones } from "../public/night.js";
import { checkpoint } from "../public/recovery.js";
import { renown, techniques } from "../public/watch.js";
const veteran = {
  hero: 4,
  stats: [75, 75, 95, 40, 35],
  spec: 4,
  level: 30,
  origin: 7,
  relic: true,
  technique: 5,
};
function roundtrip(s) {
  return unpack(JSON.parse(pack(s)));
}
test("Game Night discards outside progression, preserves solo slot and binds the itinerary", () => {
  const s = nightRun(11);
  join(s, 1, "A", veteran);
  const p = s.players[0];
  assert.equal(p.hero, 4);
  assert.deepEqual(p.bonus, [0, 0, 0, 0, 0]);
  assert.equal(p.level, 1);
  assert.equal(p.spec, 0);
  assert.equal(p.technique, 0);
  assert.equal(p.relic, false);
  assert.equal(s.campaign, null);
  assert.equal(checkpoint(s), null);
  assert.ok(act(s, p, { op: "travel", map: 3 }));
  assert.ok(act(s, p, { op: "loadout", load: veteran }));
  assert.ok(act(s, p, { op: "draft", step: 0, pick: 0 }));
  assert.equal(s.map, 0);
  assert.equal(p.level, 1);
});
test("Four players choose independently, travel five maps and restart plain with no campaign rewards", () => {
  const s = nightRun(123);
  for (let i = 0; i < 4; i++) join(s, i + 1, "H" + i, { hero: i + 2 });
  for (const [stage, leg] of itinerary.entries()) {
    assert.equal(s.map, leg.map);
    assert.equal(s.gold, leg.gold);
    assert.equal(limit(s), leg.cap);
    for (let w = 1; w <= 6; w++) {
      assert.equal(s.wave, w);
      const remote = roundtrip(s);
      assert.deepEqual(forecast(s), forecast(remote));
      for (const [i, p] of s.players.entries()) {
        assert.equal(p.level, stage * 6 + w);
        assert.deepEqual(remote.players[i].picks, p.picks);
        if (pending(s, p)) {
          assert.ok(act(s, p, { op: "ready" }));
          assert.equal(p.ready, false);
          const step = p.picks.length;
          const cards = offers(s.night, p.hero, p.picks);
          assert.deepEqual(
            cards,
            offers(remote.night, p.hero, remote.players[i].picks),
          );
          const choice = { op: "draft", step, pick: i % cards.length };
          assert.ok(act(s, p, { ...choice, pick: cards.length }));
          assert.equal(act(s, p, choice), undefined);
          assert.ok(act(s, p, choice));
        }
        if (stage > 0) assert.ok(p.relic && p.technique);
        act(s, p, { op: "ready" });
      }
      assert.equal(s.phase, "Battle");
      assert.equal(s.left, forecast(remote).total);
      s.left = 0;
      tick(s, {}, 0.05);
      assert.ok(s.players.every((p) => !p.reward));
    }
    assert.equal(s.phase, "Victory");
    assert.ok(act(s, s.players[0], { op: "harder" }));
    act(s, s.players[0], { op: "continue" });
  }
  for (const p of s.players) assert.equal(p.picks.length, milestones.length);
  assert.equal(s.phase, "Victory");
  act(s, s.players[0], { op: "reset" });
  assert.equal(s.night.stage, 0);
  assert.ok(
    s.players.every(
      (p) => p.level === 1 && !p.spec && !p.relic && !p.picks.length,
    ),
  );
});
test("Joining a late leg catches up through the same choices. A loss ends the run.", () => {
  const s = nightRun(11, 4);
  join(s, 2, "Bob", veteran);
  const p = s.players[0];
  while (pending(s, p))
    assert.equal(
      act(s, p, { op: "draft", step: p.picks.length, pick: 1 }),
      undefined,
    );
  assert.equal(p.level, 25);
  assert.equal(p.picks.length, 11);
  act(s, p, { op: "ready" });
  s.hp = 0;
  tick(s, {}, 0.05);
  assert.equal(s.phase, "Defeat");
  assert.ok(act(s, p, { op: "continue" }));
  act(s, p, { op: "reset" });
  assert.equal(s.map, 0);
  assert.equal(s.players[0].level, 1);
});
test("Renown uses existing XP above 30, pays once per threshold and preserves combat caps", () => {
  const save = { ...profile(), xp: 3199, technique: 5 };
  const reward = { xp: 1, slot: 1, stat: 0, value: 3, rarity: 0 };
  grant(save, reward, 1);
  assert.equal(save.shards, 6);
  grant(save, reward, 2);
  assert.equal(save.shards, 6);
  assert.equal(renown(3500), 2);
  assert.equal(renown(302900), 1000);
  assert.equal(level(3500), 30);
  const data = JSON.stringify({
    version: 1,
    heroes: [save, { ...profile(), technique: 4 }, profile(), profile()],
  });
  const restored = restore(data);
  assert.equal(kit(0, restored[0]).technique, 5);
  assert.equal(kit(1, restored[1]).technique, 0);
});
test("Techniques unlock at the right levels and each dash executes only the chosen effect", () => {
  for (const [i, t] of techniques.entries()) {
    const s = fresh();
    join(s, 1, "Alex", { ...veteran, level: t.level - 1, technique: i + 1 });
    const p = s.players[0];
    assert.equal(p.technique, 0);
    act(s, p, {
      op: "loadout",
      load: { ...veteran, level: t.level, technique: i + 1 },
    });
    act(s, p, { op: "ready" });
    p.hp = 5;
    p.mana = 0;
    p.skill = 3;
    const b = { hp: 25, max: 100, x: p.x, z: p.z },
      e = { x: p.x, z: p.z, type: 1, slow: 0 };
    s.builds.push(b);
    s.enemies.push(e);
    act(s, p, { op: "dash" });
    assert.deepEqual(
      [p.hp > 5, b.hp > 25, e.slow > 0, p.skill < 3, p.mana > 0],
      techniques.map((_, j) => i === j),
    );
  }
});

test("All six heroes can draft either field perk with no campaign equipment", () => {
  for (let hero = 0; hero < 6; hero++)
    for (const perk of [0, 1]) {
      const s = nightRun(1867);
      join(s, 1, "A", { ...veteran, hero });
      const [p] = s.players;
      for (const [step, pick] of [2, perk].entries()) {
        s.wave = step + 2;
        assert.equal(act(s, p, { op: "draft", step, pick }), undefined);
        assert.equal(p.spec, step === 0 ? 8 : 9 + perk);
        assert.equal(p.path, 3);
        assert.equal(roundtrip(s).players[0].spec, p.spec);
      }
      assert.equal(p.setCode, 0);
      assert.equal(p.mastered, false);
    }
});
