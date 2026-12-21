// Common Adventure placements, map interactions and progression for the two sweeps.
import { strict as assert } from "node:assert";
import {
  g,
  bot,
  maps,
  chapters,
  kit,
  loot,
  reward,
  freightLane,
  random,
} from "./lab.mjs";
const { act } = g;
const crown = [
  [-2, 0],
  [3, 7],
  [1, 4],
  [-10, 3],
  [4, 0],
  [-9, 5],
  [2, 4],
  [-14, 5],
  [5, 2],
  [2, 9],
];
function layout(s) {
  const id = s.map;
  const row = (
    { 3: bot.water, 6: bot.vale, 7: bot.moon, 5: crown }[id] || bot.keep
  ).map(([x, z]) => ({ x, z }));
  for (const [w, moves] of Object.entries(bot.moves[id] || {}))
    if (s.wave >= Number(w)) for (const [j, x, z] of moves) row[j] = { x, z };
  // Continue past the stock nine build sites along actual approach roads.
  const map = maps[id];
  for (const radius of [4, 7, 10, 13, 16, 19, 22])
    for (const path of map.paths) {
      let d = radius;
      for (let j = path.length - 1; j > 0; j--) {
        const [x, z] = path[j],
          [u, v] = path[j - 1],
          len = Math.hypot(x - u, z - v);
        if (d <= len) {
          row.push({
            x: Math.round(x + ((u - x) * d) / len),
            z: Math.round(z + ((v - z) * d) / len),
          });
          break;
        }
        d -= len;
      }
    }
  return row.map(({ x, z }) => ({
    x,
    z,
    heading:
      id === 0
        ? z >= 11
          ? Math.sign(x) * 1.65
          : s.wave === 7
            ? 0
            : Math.PI
        : id === 5 && x > 0
          ? Math.atan2(3 - x, 2 - z)
          : id === 3 && (x < -8 || x > 0)
            ? x < -8
              ? Math.atan2(-17 - x, 10 - z)
              : Math.atan2(9 - x, 11 - z)
            : Math.atan2(
                id === 7
                  ? Math.sign(x) * 16 - x
                  : id === 6
                    ? x * 0.65
                    : Math.sign(x) * Math.max(0, Math.abs(x) - 2),
                -3,
              ),
  }));
}
export function prepare(s, saves, seed, develop) {
  const old = Math.random;
  Math.random = random(seed * 157 + s.wave * 479);
  try {
    if ((s.map === 1 && s.wave >= 2) || s.map === 7)
      assert(
        !act(s, s.players[0], {
          op: "works",
          map: s.map,
          wave: s.wave,
          from: s.works,
          choice: s.map === 1 ? freightLane(s) + 1 : (s.wave % 3) + 1,
        }),
      );
    if (!develop && s.wave === 1)
      for (let d = 0; d <= s.mode; d++)
        for (const id of d === s.mode
          ? chapters.slice(0, chapters.indexOf(s.map))
          : chapters)
          for (let w = 1; w <= 8; w++)
            for (const save of saves)
              reward(save, { ...loot(w, d, id), wave: w });
    for (const p of s.players) {
      const save = saves[p.slot];
      if (p.reward) (develop ?? reward)(save, p.reward);
      assert(!act(s, p, { op: "loadout", load: kit(p.hero, save) }));
    }
  } finally {
    Math.random = old;
  }
  const sites = layout(s);
  for (const [n] of bot.moves[s.map]?.[s.wave] || []) {
    const b = s.builds.find((b) => b.site === n);
    if (b)
      act(
        s,
        s.players.find((p) => p.id === b.owner),
        { op: "move", id: b.id, ...sites[n] },
      );
  }
  return sites;
}
