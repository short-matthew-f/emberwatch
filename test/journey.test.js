import test from "node:test";
import assert from "node:assert/strict";
import { act, fresh, join, tick } from "../public/game.js";
import { heroes, kit, level, profile, restore } from "../public/campaign.js";
import { canStart, chapters } from "../public/progression.js";
import { packSize, statCaps } from "../public/forge.js";
import {
  builds,
  check,
  describe,
  journey,
  random,
  receive,
  record,
  route,
  start,
} from "../scripts/late-upgrades/profiles.mjs";

test("Campaign fixtures match actual rewards and unlocks wave by wave, including every boss", () => {
  // Skip combat only. The game itself generates every reward and clear.
  // No hunts here, just as in the fixtures for preceding chapters.
  const seed = 12923,
    original = Math.random;
  const fixtures = builds.map((role) => journey(seed, role));
  assert.equal(Math.random, original);
  try {
    const earned = builds.map(start);
    let progress = chapters.map(() => 0);
    Math.random = random(seed);
    for (const [i, { map, mode }] of route.entries()) {
      assert.deepEqual(progress, record(i));
      assert(canStart(progress, map, mode));
      const game = fresh(map, mode, progress, 0);
      join(game, 1, "Test", kit(0, earned[0]));
      const player = game.players[0];
      for (let wave = 1; wave <= 8; wave++) {
        assert.equal(game.wave, wave);
        assert.equal(act(game, player, { op: "ready" }), undefined);
        game.left = 0;
        tick(game, {}, 0.05);
        assert.equal(player.reward.wave, wave);
        assert.equal(!!player.reward.boss, wave === 8);
        for (const save of earned) receive(save, player.reward);
      }
      assert.equal(game.phase, "Victory");
      progress = game.campaign;
      assert.deepEqual(
        earned,
        fixtures.map((rows) => rows[i + 1]),
      );
    }
  } finally {
    Math.random = original;
  }
});

test("All four builds use legal, portable gear and every earned point in all 24 chapters", () => {
  for (const build of builds)
    for (const seed of [12923, 41621]) {
      const rows = journey(seed, build);
      for (const [step, save] of rows.entries()) {
        const xp =
          420 * Math.min(8, step) +
          460 * Math.min(8, Math.max(0, step - 8)) +
          500 * Math.max(0, step - 16);
        assert.equal(save.xp, xp);
        assert(save.shards >= 0 && save.bag.length <= packSize);
        const hero = step % heroes.length;
        const roster = heroes.map(profile);
        roster[hero] = save;
        const restored = restore(
          JSON.stringify({ version: 1, heroes: roster }),
        )[hero];
        const s = fresh();
        join(s, 1, "Test", kit(hero, restored));
        check(save, s.players[0]);
        assert(s.players[0].bonus.every((v, i) => v <= statCaps[i]));
        assert.equal(!!save.gear[0]?.awakened, step >= 9);
        if (step >= 4) assert(save.gear.every(Boolean));
      }
      assert.equal(rows[0].gear.filter(Boolean).length, 0);
      assert.deepEqual(
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 16].map((i) => level(rows[i].xp)),
        [1, 5, 9, 13, 17, 22, 26, 30, 30, 30],
      );
      const end = describe(rows[16]);
      assert.equal(end.renown, 13);
      assert.equal(end.full, 1);
      assert(end.spent > 0 && end.ranks > 0);
    }
});

test("Adventure unlocks Nightmare immediately and a guest's high level doesn't advance the host", () => {
  const progress = record(1);
  assert(canStart(progress, 0, 2));
  assert(!canStart(progress, 1, 2));
  const s = fresh(0, 0, record(0));
  for (const [i, role] of builds.entries()) {
    const save = journey(12923, role, i === 3 ? 16 : 0).at(-1);
    join(s, i + 1, "Test", kit(i, save), i === 3 ? 8 : 0);
  }
  assert.deepEqual(
    s.players.map((p) => p.level),
    [1, 1, 1, 30],
  );
  assert.deepEqual(s.campaign, record(0));
  assert.equal(
    act(s, s.players[0], { op: "travel", mode: 2 }),
    "Chapter or difficulty locked",
  );
});
