// One hero, no retries, one clear of every preceding chapter. Generating
// each save independently avoids filtering later tests for winning bots.
import assert from "node:assert/strict";
import {
  effectiveStats,
  grant,
  kit,
  level,
  loot,
  profile,
} from "../../public/campaign.js";
import { chapters, recordVictory } from "../../public/progression.js";
import {
  craft,
  craftCost,
  equip,
  recipe,
  salvage,
  temper,
  temperCost,
} from "../../public/forge.js";
import { bonuses, imprint, knows, layout } from "../../public/sets.js";
import { runeLevel } from "../../public/arts.js";
import { renown, validTechnique } from "../../public/watch.js";
import { standardWaves } from "../../public/waves.js";

export const builds = ["Fighter", "Engineer", "Survivor", "Hybrid"];
// Preferences are policies, never bonuses passed directly to the game.
// Use the same path, gear and training policy at every stage for a build.
const policies = {
  Fighter: {
    order: [0, 1, 2],
    weights: [1.5, 0.4, 0.3, 1.25, 1],
    set: 1,
    path: [1, 3],
    dash: 4,
    rune: 1,
  },
  Engineer: {
    order: [1, 0, 2],
    weights: [0.6, 2.5, 0.35, 0.7, 0.5],
    set: 2,
    path: [2, 5],
    dash: 2,
    rune: 2,
  },
  Survivor: {
    order: [2, 0, 1],
    weights: [0.7, 0.5, 2, 0.7, 0.55],
    set: 3,
    path: [8, 9],
    dash: 1,
    rune: 3,
  },
  Hybrid: {
    weights: [1, 1, 0.8, 0.95, 0.9],
    set: 3,
    path: [8, 10],
    dash: 3,
    rune: 2,
  },
};

function train(s, p) {
  const lv = level(s.xp);
  s.tree.fill(0);
  for (let i = 0; i < lv - 1; i++)
    s.tree[p.order ? p.order[Math.floor(i / 10)] : i % 3]++;
  s.spec = p.path[+(lv >= 3)];
  s.art = lv >= 14 ? 2 : lv >= 8 ? 1 : 0;
  s.technique = validTechnique(p.dash, lv) || validTechnique(1, lv);
}

function outfit(s, p) {
  // Compare only effective bonuses. Keep a relic once earned, and prefer
  // awakened ones. Locked items stay in the pack even after replacement.
  function score(item) {
    const gear = s.gear.slice();
    gear[item.slot] = item;
    return (
      effectiveStats({ ...s, gear }).reduce(
        (sum, v, i) => sum + v * p.weights[i],
        0,
      ) + (item.boss ? (item.awakened ? 100 : 50) : 0)
    );
  }
  for (const item of s.bag.slice())
    if (score(item) > score(s.gear[item.slot])) assert(equip(s, item));
  for (const item of s.bag.slice()) if (!item.locked) assert(salvage(s, item));

  const initial = s.shards;
  const lv = level(s.xp);
  // Patch a missing slot before spending on upgrades. Don't forge a
  // weapon just before the first guaranteed boss drop.
  if (lv >= 5)
    for (let slot = 1; slot <= 4 && s.shards >= craftCost; slot++) {
      const best = p.weights
        .map((_, i) => recipe(slot, i))
        .sort((a, b) => score(b) - score(a))[0];
      const old = s.gear[slot];
      if (old && score(best) - score(old) < 9) continue;
      const item = craft(s, slot, best.stat);
      assert(item);
      if (old) assert(equip(s, item));
    }
  if (knows(s, p.set))
    for (let slot = 1; slot <= 4; slot++) imprint(s, slot, p.set);
  // Prefer inexpensive ranks on good items. Leave weak pieces for replacement.
  for (;;) {
    const choices = s.gear
      .filter(
        (item) =>
          item &&
          (item.value >= 14 || item.crafted || s.shards >= 36) &&
          temperCost(item) <= s.shards,
      )
      .map((item) => ({
        item,
        gain:
          (score({ ...item, value: Math.min(25, item.value + 2) }) -
            score(item)) /
          temperCost(item),
      }))
      .filter((x) => x.gain > 0)
      .sort((a, b) => b.gain - a.gain);
    if (!choices.length) break;
    assert(temper(s, choices[0].item));
  }
  if (lv >= runeLevel && s.gear[4]) s.gear[4].rune = p.rune;
  s.invested += initial - s.shards;
}

export function receive(s, drop) {
  grant(s, drop, drop.wave);
  const policy = policies[s.build];
  train(s, policy);
  outfit(s, policy);
  assert(s.shards >= 0);
}

export function start(build) {
  const s = { ...profile(), build, invested: 0 };
  train(s, policies[build]);
  return s;
}
export function describe(s) {
  const items = s.gear.filter(Boolean);
  const lv = level(s.xp);
  return {
    level: lv,
    xp: s.xp,
    renown: renown(s.xp),
    points: s.tree.join("/"),
    equipment: items.length,
    power: items.reduce((n, item) => n + item.value, 0),
    ranks: items.reduce((n, item) => n + (item.rank ?? 0), 0),
    legendary: items.filter((x) => x.rarity === 4).length,
    awakened: +!!s.gear[0]?.awakened,
    full: +bonuses(layout(s.gear), lv).includes(4),
    spent: s.invested,
    bank: s.shards,
    stats: effectiveStats(s),
  };
}

export const route = [0, 1, 2].flatMap((mode) =>
  chapters.map((map) => ({ mode, map })),
);
export function record(step) {
  const r = chapters.map(() => 0);
  for (const { map, mode } of route.slice(0, step))
    assert(recordVictory(r, map, mode));
  return r;
}
export function random(seed) {
  let x = 1 + ((Math.imul(seed, 2654435761) >>> 0) % 2147483646);
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
}
// Derive loot from seat and ordinal, independently of combat RNG. Each build
// sees precisely the same available drops, including earlier difficulties.
export function journey(seed, build, steps = route.length) {
  const s = start(build),
    checkpoints = [structuredClone(s)];
  const old = Math.random;
  Math.random = random(seed);
  try {
    for (const { map, mode } of route.slice(0, steps)) {
      for (let w = 1; w <= standardWaves; w++)
        receive(s, { ...loot(w, mode, map), wave: w });
      checkpoints.push(structuredClone(s));
    }
    return checkpoints;
  } finally {
    Math.random = old;
  }
}

export function check(s, player) {
  const load = kit(player.hero, s);
  assert.equal(player.level, level(s.xp));
  assert.deepEqual(player.training, s.tree);
  assert.equal(
    s.tree.reduce((a, b) => a + b, 0),
    player.level - 1,
  );
  assert.deepEqual(player.bonus, effectiveStats(s));
  for (const key of [
    "art",
    "spec",
    "technique",
    "rune",
    "setCode",
    "relic",
    "origin",
  ])
    assert.equal(player[key], load[key]);
  assert.equal(!!player.awakened, !!load.awakened);
}
