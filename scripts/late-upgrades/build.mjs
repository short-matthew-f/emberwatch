import assert from "node:assert/strict";
import {
  g,
  runWave,
  heroes,
  goldOf,
  slotsUsed,
  style as suite,
} from "./lab.mjs";
import { loadOrder } from "./tactics.mjs";
const { act, towers } = g;
const decks = {
  line: [0, 2, 1, 0, 1, 2, 0, 2, 1, 0, 1, 2],
  mixed: [0, 3, 3, 2, 4, 0, 1, 0, 3, 0, 1, 2],
  heavy: [0, 4, 2, 3, 3, 0, 1, 2, 1, 0, 1, 2],
};
// Try each hero's signature setup before filling spare slots. Indices are
// positions in that hero's kit, including a pair of Obelisks for the Arcanist.
const openings = [
  [0, 3, 1, 2, 4, 0, 3, 0, 4, 0, 1, 0],
  [0, 2, 3, 1, 4, 0, 3, 0, 4, 0, 1, 0],
  [0, 2, 2, 3, 1, 4, 0, 0, 4, 0, 1, 0],
  [0, 2, 1, 3, 4, 0, 1, 0, 3, 0, 1, 0],
  [0, 3, 1, 2, 4, 0, 3, 0, 4, 0, 1, 0],
  [0, 3, 2, 1, 4, 0, 3, 0, 4, 0, 1, 0],
];
// Keep the sites and order identical across price and damage variants.
export function build(s, sites, seed, style) {
  const n = s.players.length;
  // Freeze the construction order across waves and rerun lost sites first.
  const sequence = s.players.map((_, i) => s.players[(seed + i) % n]);
  let buys = 0,
    upgrades = 0,
    repairs = 0,
    changes = 0;
  const start = s.gold;
  const tactics = suite === "tactical";
  const single = suite === "starters" || suite === "aimed";
  const decksByOwner = s.players.map((p) => {
    const deck =
      n === 1
        ? "mixed"
        : ["heavy", "mixed", "line", "mixed"][(p.slot + seed) % n];
    if (single) return decks[deck].map(() => 0);
    if (tactics) return [...loadOrder(s, p), ...decks[deck]].slice(0, 12);
    return suite === "screen" ? openings[p.hero] : decks[deck];
  });
  for (let j = 0; j < 12; j++)
    for (const p of sequence) {
      if (
        p.mana < 10 ||
        s.builds.some((b) => b.owner === p.id && b.order === j)
      )
        continue;
      const order = decksByOwner[p.slot];
      const type = heroes[p.hero].kit[order[j]];
      if (towers[type].price > goldOf(s, p)) continue;
      const site = sites.findIndex(
        (pt, k) => !s.builds.some((b) => b.site === k) && g.spot(s, pt),
      );
      if (site < 0) continue;
      const err = act(s, p, { op: "place", ...sites[site], type });
      if (err && /limit|reserved|slot/i.test(err)) continue;
      assert(!err, err);
      Object.assign(s.builds.at(-1), { site, order: j, previous: 0 });
      buys += towers[type].price;
    }
  const max = g.limit(s),
    free = max - slotsUsed(s);
  for (const p of s.players) {
    const own = s.builds.filter((b) => b.owner === p.id);
    for (const b of own) {
      b.score = b.damage - b.previous;
      b.previous = b.damage;
      if (b.hp < b.max * 0.6) {
        const prev = goldOf(s, p);
        act(s, p, { op: "repair", id: b.id });
        repairs += prev - goldOf(s, p);
      }
    }
    while (p.mana >= 5) {
      const maxLevel =
        style === "paths" || style === "probe" ? 3 : style === "four" ? 4 : 5;
      const options = own.filter((b) => b.level < maxLevel);
      // In the specialist strategy, put one tower per player first once
      // everything is at level two. Save for it until capped or destroyed.
      const anchor =
        style === "anchor" &&
        !own.some((b) => b.level === 5) &&
        !own.some((b) => b.level < 2);
      options.sort(
        (a, b) =>
          (anchor
            ? Number(!!b.anchor) - Number(!!a.anchor)
            : style === "stack"
              ? 0
              : +(a.level >= 3) - +(b.level >= 3)) ||
          b.score - a.score ||
          a.id - b.id,
      );
      const b =
        anchor || style === "stack"
          ? options[0]
          : options.find((v) => g.upgrade(v) <= goldOf(s, p));
      if (!b || g.upgrade(b) > goldOf(s, p)) break;
      if (anchor) b.anchor = true;
      const cost = g.upgrade(b);
      const branch =
        (tactics || suite === "aimed") &&
        [1, 4, 5, 11, 12, 16, 18, 25, 26, 30].includes(b.type)
          ? 2
          : 3;
      const err = act(s, p, { op: "upgrade", id: b.id, branch });
      assert(!err, err);
      upgrades += cost;
      changes++;
    }
  }
  assert.equal(start - s.gold, buys + repairs + upgrades);
  if (s.personal)
    assert.equal(
      s.players.reduce((v, p) => v + p.gold, 0),
      s.gold,
    );
  const levels = [1, 2, 3, 4, 5].map(
    (l) => s.builds.filter((b) => b.level >= l).length,
  );
  return {
    full: +(free === 0),
    density: 1 - free / max,
    count: levels[0],
    changes,
    paths: levels[2],
    maxed: levels[4],
    buys,
    upgrades,
    repairs,
    gold: s.gold,
    fours: levels[3],
    lateCost: s.builds.reduce(
      (sum, b) =>
        sum +
        towers[b.type].upgrades
          .slice(2, b.level - 1)
          .reduce((a, x) => a + x, 0),
      0,
    ),
  };
}
// Compare a single high-traffic site on identical late-wave boards. Fund
// only its upgrade, without taking any other purchase away. The main sweep
// separately accounts for affordability and competition for the same gold.
export function probe(s, seed, skills = false) {
  const target = s.builds
    .filter((b) => b.level === 3 && b.score > 0)
    .sort((a, b) => b.score - a.score)[0];
  if (!target) return;
  return [3, 4, 5].map((level) => {
    const state = structuredClone(s);
    const b = state.builds.find((v) => v.id === target.id);
    const p = state.players.find((v) => v.id === b.owner);
    const gold = goldOf(state, p);
    let cost = 0;
    while (b.level < level) {
      const price = g.upgrade(b);
      state.gold += price;
      if (state.personal) p.gold += price;
      p.mana += 5;
      cost += price;
      assert.equal(act(state, p, { op: "upgrade", id: b.id }), undefined);
    }
    const result = runWave(state, seed, "active", skills);
    return {
      level,
      cost,
      gold,
      type: b.type,
      damage: b.damage - target.damage,
      survived: state.builds.includes(b),
      ...result,
    };
  });
}
