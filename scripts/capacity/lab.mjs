// Test-only loader. Substitute capacity at the placement gate, leave combat,
// gold, ownership, upgrades, placement geometry and the live server alone.
// Node 22.15+ or 23.5+. Game files are never rewritten.
import { registerHooks } from "node:module";
import { strict as assert } from "node:assert";
const urlFor = (name) => new URL(name, import.meta.url).href;
const target = urlFor("../../public/game.js");
const before =
  'if (s.builds.length >= limit(s)) return "Team defense limit reached";';
const gate = "if (!slotsLeft(s, p, limit(s)))";
const hooks = registerHooks({
  load(url, context, next) {
    const r = next(url, context);
    let suffix = "";
    if (url === urlFor("../first-night.js")) suffix = "export {reward};";
    if (url === urlFor("../party.js"))
      suffix = "export {drive,keep,water,vale,moon,moves};";
    if (url !== target && !suffix) return r;
    let src = r.source.toString();
    if (url === target) {
      suffix = "export {spawn};";
      assert(src.includes(before) && src.includes(gate));
      src = src
        .replace(
          before,
          "if (!s.lab && s.builds.length >= limit(s)) return 'Team defense limit reached';",
        )
        .replace(
          gate,
          "if (s.lab ? !globalThis.labFits(s,p,a.type) : !slotsLeft(s, p, limit(s)))",
        );
      if (process.env.SEAT_PRICES) {
        // Decouple purchase prices from upgrade prices for the economy sweep.
        const term = "Math.ceil(towers[b.type].price * b.level * 0.8)";
        assert(src.includes(term) && !process.env.KEEP_UPGRADES);
        suffix +=
          "let prices; export function loadPrices(v){prices=v; for(const [i,t] of towers.entries())t.price=v[i][0]}";
        src = src.replace(term, "prices[b.type][b.level]");
      } else if (process.env.KEEP_UPGRADES) {
        // Capture the shipped upgrade basis before overriding placement prices.
        const term = "towers[b.type].price * b.level * 0.8";
        assert(process.env.HEAVY_PRICE && src.includes(term));
        suffix += "export const upgradeBase = towers.map(t=>t.price);";
        src = src.replace(term, "upgradeBase[b.type] * b.level * 0.8");
      }
    }
    return { ...r, source: src + "\n" + suffix };
  },
});
export const g = await import("../../public/game.js");
export const { reward } = await import("../first-night.js");
export const bot = await import("../party.js");
export const { heroes, maps, profile, kit, loot } =
  await import("../../public/campaign.js");
export const { slotsLeft, goldOf, resetWallets } =
  await import("../../public/economy.js");
export const { chapters } = await import("../../public/progression.js");
export const { freightLane } = await import("../../public/fronts.js");
hooks.deregister();
export const tier = g.towers.map((t, i) =>
  [13, 15, 17, 19, 24, 29].includes(i)
    ? 0
    : [14, 16, 18, 20, 25, 30].includes(i)
      ? 2
      : 1,
);
for (const h of heroes)
  assert.deepEqual(
    h.kit.map((k) => tier[k]),
    [1, 1, 1, 1, 0, 2],
  );
// 111 is the shipped control. Pair gives one discount per builder on
// the second light. Pocket reserves a dedicated light slot per builder.
export const rules = {
  flat: [1, 1, 1],
  wide: [1, 2, 3],
  soft: [2, 3, 4],
  light: [1, 2, 2],
  mild: [2, 3, 3],
  pair: [1, 1, 1],
  pocket: [1, 1, 1],
  extra: [1, 2, 3],
};
export function usage(rule, list) {
  const costs = rules[rule];
  let used = 0,
    n = 0;
  for (const b of list) {
    const t = tier[b.type];
    used += costs[t];
    if (t === 0) n++;
  }
  return (
    used - Number((rule === "pair" && n >= 2) || (rule === "pocket" && n >= 1))
  );
}
export function cap(s, rule = s.lab) {
  return g.limit(s) * rules[rule][1] + (rule === "extra" ? 2 : 0);
}
export function room(s, p, type, rule = s.lab) {
  const max = cap(s, rule),
    share = s.personal ? Math.floor(max / s.players.length) : 0;
  let total = 0,
    held = 0,
    price;
  for (const q of s.players) {
    const list = s.builds.filter((b) => b.owner === q.id),
      cost = usage(rule, list);
    total += cost;
    if (q === p) price = usage(rule, [...list, { type }]) - cost;
    else held += Math.max(0, share - cost);
  }
  if (rule === "flat")
    assert.equal(
      Math.max(0, max - total - held),
      Math.max(0, slotsLeft(s, p, max)),
    );
  return {
    fits: max - total - held >= price,
    team: max - total >= price,
    left: max - total,
    personal: max - total - held,
    price,
  };
}
globalThis.labFits = (s, p, t) => room(s, p, t).fits;
export const pool = (s) =>
  s.players.reduce(
    (sum, p) =>
      sum +
      usage(
        s.lab,
        s.builds.filter((b) => b.owner === p.id),
      ),
    0,
  );
export function random(seed) {
  let x = 1 + ((Math.imul(seed, 2654435761) >>> 0) % 2147483646);
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
}
export function runWave(s, seed, activity) {
  const old = Math.random;
  Math.random = random(seed);
  try {
    const w = s.wave;
    for (const p of s.players) assert(!g.act(s, p, { op: "ready" }));
    assert.equal(s.phase, "Battle");
    let first,
      i = 0;
    const inputs = Object.fromEntries(
      s.players.map((p) => [p.id, { fire: activity !== "idle", auto: true }]),
    );
    for (; i < 6000 && s.phase === "Battle"; i++) {
      if (activity !== "idle" && i % 5 === 0)
        for (const p of s.players) {
          const k = inputs[p.id];
          k.fire = activity !== "casual" || (i + p.slot * 15) % 60 < 40;
          if (!k.fire) {
            k.x = k.z = 0;
            continue;
          }
          bot.drive(s, p, k, p.slot, 11);
          if (
            p.skill <= 0 &&
            i >= 30 + p.slot * 15 &&
            s.enemies.some((e) => g.distance(e, p) < (p.hero === 1 ? 5 : 9))
          )
            g.act(s, p, { op: "burst" });
        }
      g.tick(s, inputs, 0.05);
      if (s.enemies.length) first ??= i;
    }
    // A scripted party can leave enemies alive indefinitely.
    // Record these trials as uncleared and stop the scenario at five minutes.
    const stalled = s.phase === "Battle";
    if (stalled) {
      console.error(
        JSON.stringify({
          timeout: true,
          map: s.map,
          wave: w,
          team: s.players.map((p) => p.hero),
          left: s.left,
          types: s.enemies.map((e) => e.type),
          positions: s.enemies.map((e) => [e.hp, e.x, e.z]),
          activity,
          rule: s.lab,
        }),
      );
    }
    const a = stalled
      ? {
          ...s.round,
          defense: s.defenseDamage - s.round.defense,
          hero: s.heroDamage - s.round.hero,
        }
      : s.lastWave;
    return {
      loss: a.lost,
      hurt: a.breaches.reduce((x, y) => x + y, 0),
      hero: a.hero,
      def: a.defense,
      clear: +(!stalled && s.phase !== "Defeat"),
      secs: (i - 1 - (first ?? 0)) / 20,
    };
  } finally {
    Math.random = old;
  }
}
