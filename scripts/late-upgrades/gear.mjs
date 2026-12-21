// Separate the variability of the loot table from the combat seed sample.
import { builds, describe, journey, route } from "./profiles.mjs";
import { maps, settings } from "../../public/campaign.js";
import { standardWaves } from "../../public/waves.js";
import assert from "node:assert/strict";

const count = 256;
const average = (xs) => +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1);
function percentiles(xs) {
  const sorted = xs.slice().sort((a, b) => a - b);
  return [0.1, 0.5, 0.9].map(
    (p) => sorted[Math.round(p * (sorted.length - 1))],
  );
}
const rows = [];
for (const build of builds) {
  const saves = Array.from({ length: count }, (_, i) =>
    journey((i + 1) * 1867, build).map(describe),
  );
  for (const [step, { mode, map }] of route.entries()) {
    const group = saves.map((s) => s[step]),
      first = group[0];
    const row = {
      mode: settings[mode],
      chapter: (step % 8) + 1,
      map: maps[map].name,
      build,
      seeds: count,
      drops: step * standardWaves,
      xp: first.xp,
      level: first.level,
      renown: first.renown,
      training: first.points,
    };
    for (const r of group) {
      assert(r.xp === first.xp && r.points === first.points);
      assert.equal(r.awakened, +(step > 8));
    }
    for (const k of [
      "equipment",
      "legendary",
      "ranks",
      "power",
      "spent",
      "bank",
    ]) {
      const quantiles = percentiles(group.map((s) => s[k]));
      for (const [i, p] of [10, 50, 90].entries())
        row[k + "_p" + p] = quantiles[i];
    }
    for (const k of ["full", "awakened"])
      row[k + "_pct"] = average(group.map((s) => 100 * s[k]));
    for (const [i, k] of ["hero", "tower", "hp", "speed", "crit"].entries())
      row[k + "_mean"] = average(group.map((s) => s.stats[i]));
    rows.push(row);
  }
}
console.log(Object.keys(rows[0]).join(","));
for (const row of rows) console.log(Object.values(row).join(","));
