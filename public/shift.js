import { payoff } from "./trial-actions.js";
import { formations } from "./formations.js";
import { battlefields as maps } from "./campaign.js";
import { constrain, inland } from "./terrain.js";
import { fresh, join, placementBlock, moveTower } from "./game.js";
export const changeAt = 8;
export const scramble = 12;
// Each queue begins on the existing road. A change happens after the
// vanguard arrives, before the first group for a new landing can spawn.
const packs = [
  [0, 0, 0, 1, 0, 0],
  [0, 0, 1, 1, 1, 0],
  [0, 2, 0, 0, 1, 0],
  [9, 0, 1, 0, 1, 1],
  [0, 0, 2, 5, 0, 1],
  [10, 1, 0, 0, 1, 4],
  [0, 2, 0, 5, 1, 4],
  [2, 0, 1, 9, 4, 1],
];
const lateGroups = {
  1: "column",
  4: "demolition",
  8: "column",
  9: "demolition",
};
export function planPacks(wave, turns, finalPressure, spread = false) {
  const count = [6, 7, 8, 8, 9, 10, 11, 12][wave - 1];
  const pressure = spread
    ? 1.12
    : [1, 1.5, 1.6, 1, 1.35, 1, finalPressure, finalPressure][wave - 1];
  const queue = [];
  for (let i = 0; i < count; i++) {
    const route = turns[i % turns.length];
    const formation = wave >= 7 && lateGroups[i];
    const pack = formation
      ? formations[formation].troops
      : packs[Math.max(0, wave - 1 - (i % 3))];
    // On the first pack keep the original 8.4s runway for a route change.
    // Then send six close together followed by time to switch flanks.
    const lead = i === 0 && (wave === 4 || wave === 6);
    for (let j = 0; j < pack.length; j++) {
      const type = wave === 8 && i === 6 && !j ? 3 : pack[j];
      queue.push({
        gap: lead
          ? 1.4
          : (54 / (6 * count)) * (spread ? 1 : j === 5 ? 3.6 : 0.48),
        route,
        lane: turns.indexOf(route),
        type,
        health: type === 3 ? 1 : pressure,
        ...(formation ? { formation, rank: j } : {}),
      });
    }
  }
  return { queue, total: queue.length, finale: 0 };
}
export function startBoard(stages, hero, wave, x, z) {
  if (!maps.includes(stages[0])) maps.push(...stages);
  const stage = stages.findIndex(
    (m, i) => wave <= (m.changeWave ?? [4, 6, Infinity][i]),
  );
  const s = fresh(maps.indexOf(stages[stage]));
  s.wave = wave;
  s.hand = [];
  // Local trial feedback. Never sent in room snapshots or match reports.
  s.watch = { hits: {} };
  s.gold = 170 + (wave - 1) * 100;
  join(s, 1, "Ember", { hero, level: 1 });
  Object.assign(s.players[0], { x, z });
  return s;
}
export function changing(s) {
  const m = maps[s.map];
  if (m.changing) return m.changing(s);
  return s.wave === (m.changeWave ?? [4, 6][m.stage]);
}
export function advanceBoard(s, stages) {
  if (
    changing(s) &&
    s.time + 1e-8 >= (s.changeAt ?? maps[s.map].changeTime ?? changeAt)
  ) {
    const next = stages[maps[s.map].stage + 1];
    s.map = maps.indexOf(next);
    const map = s.board ?? next;
    s.scrambleUntil = s.time + scramble;
    if (map.objectives) {
      s.repaired = 0;
      for (const site of map.sites)
        if (s[site.key] > 0) {
          const hp = Math.min(site.max - s[site.key], 100);
          s[site.key] += hp;
          s.repaired += hp;
        }
    } else {
      s.repaired = Math.min(1000 - s.hp, 100);
      s.hp += s.repaired;
      if (map.spire) {
        const recovered = Math.min(100, 1000 - s.spire);
        s.spire += recovered;
        s.repaired += recovered;
      }
    }
    // Evacuate in place. Keep the actual defense, including investment,
    // damage, path and ownership. Its slot stays reserved while in hand.
    for (const p of [...s.players, ...s.drops]) if (!p.ride) constrain(map, p);
    for (const b of [...s.builds])
      if (map.blockSite(b, s) || !inland(map, b.x, b.z, 2)) rescue(s, b);
  }
  if (s.scrambleUntil && s.time + 1e-8 >= s.scrambleUntil)
    delete s.scrambleUntil;
}
export function returnTower(s, p, b, point, heading) {
  if (
    (heading !== undefined && !Number.isFinite(heading)) ||
    !s.hand.includes(b) ||
    b.owner !== p.id ||
    p.dead ||
    !["Build", "Battle"].includes(s.phase)
  )
    return "Unavailable";
  const reason = placementBlock(s, point);
  if (reason) return reason;
  s.hand.splice(s.hand.indexOf(b), 1);
  s.builds.push(b);
  // Same targeting and direction rules as an ordinary move.
  moveTower(b, { ...point, heading });
  if (s.phase === "Battle" && s.watch.recovered === b.id) {
    delete s.watch.recovered;
    s.watch.prize = b.id;
    s.watch.rapidUntil = s.time + 16;
    payoff(s, b, "Reclaimed · Haste and armor 16s", 0xffcd51);
  }
}

export function rescue(s, b) {
  s.builds.splice(s.builds.indexOf(b), 1);
  s.hand.push(b);
}
