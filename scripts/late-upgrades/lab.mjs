// Node 22.15+ or 23.5+. Only this process sees the experiment.
import { random } from "./profiles.mjs";
export { random };
import { registerHooks } from "node:module";
import assert from "node:assert/strict";
const plans = {
  // Keep the original study's plan IDs stable for repeat comparisons.
  game: null,
  current: [3.2, 4.8],
  price: [2.4, 3.4],
  power: [3.2, 4.8, 0.82, 1.0],
  mixed: [2.6, 3.8, 0.82, 1.0],
  extreme: [2.4, 3.4, 1.25, 1.65],
};
export const [, , plan = "current", style = "focus", shard = "0", total = "1"] =
  process.argv;
assert(Object.hasOwn(plans, plan));
const params = plans[plan];
const urlFor = (name) => new URL(name, import.meta.url).href;
const hook = registerHooks({
  load(url, context, next) {
    const r = next(url, context);
    if (url === urlFor("../party.js"))
      return {
        ...r,
        source:
          r.source.toString() + "\nexport {drive,keep,water,vale,moon,moves};",
      };
    if (url === urlFor("../first-night.js"))
      return { ...r, source: r.source.toString() + "\nexport {reward};" };
    if (url !== urlFor("../../public/game.js") || !params) return r;
    const src = r.source.toString();
    const before = /export function defenseHit\(b, s\) \{[\s\S]*?\n\}/;
    assert(before.test(src));
    const late =
      params[2] === undefined
        ? "(s?.players.length === 1 ? 0.52 : 0.28) * high"
        : "(high ? " +
          params[2] +
          " + (high === 2 ? " +
          params[3] +
          " : 0) : 0)";
    return {
      ...r,
      source: src.replace(
        before,
        `export function defenseHit(b, s) {
        const high = s?.campaign && s.mode === 0 ? Math.max(0, b.level - 3) : 0;
        return towers[b.type].damage * (1 + 0.72 * (b.level - 1 - high) + ${late});
      }`,
      ),
    };
  },
});
export const g = await import("../../public/game.js");
export const { reward } = await import("../first-night.js");
export const bot = await import("../party.js");
export const { heroes, maps, profile, kit, loot } =
  await import("../../public/campaign.js");
export const { goldOf, resetWallets, slotsUsed } =
  await import("../../public/economy.js");
export const { chapters } = await import("../../public/progression.js");
export const { freightLane } = await import("../../public/fronts.js");
hook.deregister();
if (params)
  for (const t of g.towers) {
    for (let i = 0; i < 2; i++)
      t.upgrades[i + 2] = 5 * Math.round((t.basePrice * params[i]) / 5);
  }

export function runWave(s, seed, activity, skills = false, respond) {
  let downs = 0;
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
          // A distant saboteur can attack a regenerating blocker forever.
          // Once the wave runs long, leave the patrol and hunt stragglers.
          if (skills && !s.left && i >= 3600 && s.enemies.length) {
            const target = s.enemies[0];
            const d = g.distance(target, p);
            k.x = d > 1 ? (target.x - p.x) / d : 0;
            k.z = d > 1 ? (target.z - p.z) / d : 0;
          } else {
            bot.drive(s, p, k, p.slot, 11);
            respond?.(s, p, k);
          }
          if (
            skills &&
            !p.dash &&
            s.enemies.some((e) => g.distance(e, p) < heroes[p.hero].reach)
          )
            g.act(s, p, { op: "dash" });
          if (
            p.skill <= 0 &&
            i >= 30 + p.slot * 15 &&
            s.enemies.some((e) => g.distance(e, p) < (p.hero === 1 ? 5 : 9))
          )
            g.act(s, p, { op: "burst" });
          if (
            skills &&
            p.art &&
            !p.artTime &&
            i % 20 === 0 &&
            s.enemies.some((e) => g.distance(e, p) < 8)
          )
            g.act(s, p, { op: "art" });
        }
      g.tick(s, inputs, 0.05);
      if (skills) for (const p of s.players) if (p.dead === 6) downs++;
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
      ...(skills ? { downs } : {}),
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
