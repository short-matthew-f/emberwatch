import { freightLane } from "../public/fronts.js";
import { resetWallets } from "../public/economy.js";
import { standardWaves } from "../public/waves.js";
// Compare play styles with matched parties, gear rolls and build sites.
// Roll the rewards of earlier chapters independently so a loss on the Keep
// doesn't remove that party from our sample on the next map.
import { profile, grant, kit, level, loot, maps } from "../public/campaign.js";
import { rootOf, pathCodes } from "../public/paths.js";
import { imprint } from "../public/sets.js";
import { equip } from "../public/forge.js";
import { chapters } from "../public/progression.js";
import { act, fresh } from "../public/game.js";
import { parties, simulate } from "./party.js";
import { pathToFileURL } from "node:url";
const opening = chapters.slice(0, 4);
const styles = {
  "Heroes only": { sites: 0 },
  "Two towers": { sites: 2, upgrades: false },
  "One tower each": { sites: 4, upgrades: false },
  "Four, intermittent fire": { sites: 4, intermittent: true, upgrades: false },
  "Six, intermittent fire": { sites: 6, intermittent: true },
  "Six fixed, personal gold": {
    sites: 6,
    intermittent: true,
    personal: true,
    reposition: false,
  },
  "Six mobile, personal gold": { sites: 6, intermittent: true, personal: true },
  "Nine, intermittent fire": { sites: 9, intermittent: true },
  "Six signatures": { sites: 6, branchPlan: 3 },
  "Six reach": { sites: 6, branchPlan: 2 },
  "Six haste": { sites: 6, branchPlan: 1 },
  "Six signatures Rush": { sites: 6, branchPlan: 3, rush: true },
  "Six with upgrades": { sites: 6, prioritizeUpgrades: true },
  "Full defense": { sites: 11, prioritizeUpgrades: true },
  "Six on patrol": { sites: 6, guardRadius: 22 },
  "Heroes on patrol": { sites: 0, guardRadius: 22 },
  "Six with Rush": { sites: 6, rush: true },
  "Six unattended with Rush": { sites: 6, fight: false, rush: true },
  "Six unattended": { sites: 6, fight: false },
  "Defenses only": { fight: false },
};
function reward(save, drop) {
  grant(save, drop, drop.wave);
  // Keep auto-equipped gear and equip the latest boss reward. Spend the
  // available points on hero damage and take the first offensive path.
  const weapon = save.bag.find(
    (item) => item.boss && item.origin === drop.origin,
  );
  if (drop.boss && weapon) equip(save, weapon);
  const lv = level(save.xp);
  save.tree[0] = Math.min(10, lv - 1);
  save.spec = lv >= 3 ? 3 : 1;
}
export function night(
  team,
  map,
  seed,
  style,
  skills = false,
  mode = 0,
  full = false,
  patternPlan,
  specPlan,
  targetMode = 0,
) {
  if (!chapters.includes(map) || !Object.hasOwn(styles, style))
    throw Error("Unknown campaign map or play style");
  const saves = team.map(() => profile()),
    health = [],
    reports = [];
  let hunts = 0;
  const options = {
    ...styles[style],
    ...(style === "Full defense" && map === 5
      ? {
          // Cross the right-hand Ballista arcs over the east road, and split
          // off a second battery at the Ward. This uses normal build actions.
          layout: [
            [-2, 0, 0],
            [3, 7, 0],
            [1, 4, 2],
            [-10, 3, 0],
            [4, 0, 0],
            [-9, 5, 1],
            [2, 4, 1],
            [-14, 5, 2],
            [5, 2, 2],
            [2, 9, 0],
          ],
          crossfire: true,
        }
      : {}),
    targetMode,
    initial: fresh(
      map,
      mode,
      chapters.map(() => 7),
      seed % 9,
    ),
    useArts: skills,
    useDash: !!patternPlan,
    transform: skills,
    onBuild(s) {
      if (style === "Full defense" && map === 1 && s.wave >= 2)
        act(s, s.players[0], {
          op: "works",
          map,
          wave: s.wave,
          from: s.works,
          choice: freightLane(s) + 1,
        });
      if (style === "Full defense" && map === 7)
        act(s, s.players[0], {
          op: "works",
          map,
          wave: s.wave,
          from: s.works,
          choice: (s.wave % 3) + 1,
        });
      if (s.wave === 1) {
        for (let tier = 0; tier <= mode; tier++)
          for (const id of tier === mode
            ? chapters.slice(0, chapters.indexOf(map))
            : chapters)
            for (let w = 1; w <= standardWaves; w++)
              for (const save of saves)
                reward(save, { ...loot(w, tier, id), wave: w });
      }
      for (const p of s.players) {
        const save = saves[p.slot];
        if (p.reward) reward(save, p.reward);
        // The comparison baseline invests only in Valor. For a developed
        // hero, also spend the rest of the legal points on Craft and Spirit.
        if (full) {
          const spare = Math.max(0, level(save.xp) - 11);
          save.tree[1] = Math.min(10, spare);
          save.tree[2] = Math.max(0, spare - 10);
        }
        if (skills) {
          if (level(save.xp) >= 14) save.art = 2;
          if (level(save.xp) >= 12 && save.gear[4])
            save.gear[4].rune = 1 + (p.hero % 3);
        }
        if (patternPlan) {
          for (const [i, id] of patternPlan.entries()) {
            const slot = i + 1;
            if (save.gear[slot]?.pattern !== id && !imprint(save, slot, id))
              throw Error("Set unavailable with earned drops");
          }
        }
        if (specPlan) {
          const code = specPlan[p.slot];
          save.spec =
            level(save.xp) >= 3 ? code : pathCodes[rootOf(code) - 1][0];
        }
        act(s, p, { op: "loadout", load: kit(p.hero, save) });
      }
    },
    waveStats(s, wave, seconds) {
      health.push(s.hp);
      reports.push({ ...s.lastWave, seconds });
      if (s.phase === "Build" && s.players[0].reward?.bounty) hunts++;
    },
  };
  if (team.length > 1 && options.personal) resetWallets(options.initial);
  const result = simulate(team, map, mode, seed, options);
  return { ...result, health, style, hunts, reports };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const seeds = Number(process.argv[2] ?? 1);
  if (!Number.isSafeInteger(seeds) || seeds < 1)
    throw Error("Supply a positive seed count");
  const teams = [...parties(4)];
  for (const map of opening) {
    console.log(maps[map].name);
    const rows = {};
    for (const style of process.argv.length > 3
      ? process.argv.slice(3)
      : Object.keys(styles)) {
      const games = [];
      for (let seed = 1; seed <= seeds; seed++)
        for (const team of teams)
          games.push(night(team, map, seed * 1867, style));
      const mean = (f) => games.reduce((n, g) => n + f(g), 0) / games.length;
      const wins = games.filter((g) => g.win);
      const losses = games.filter((g) => !g.win);
      rows[style] = {
        clears: wins.length + "/" + games.length,
        "average crystal %": (mean((g) => g.core) / 10).toFixed(1),
        "avg lost towers": mean((g) => g.lost).toFixed(1),
        "avg downs": mean((g) => g.downs).toFixed(1),
        "defeats per wave (1–8)": Array.from(
          { length: standardWaves },
          (_, i) => losses.filter((g) => g.wave === i + 1).length,
        ).join(" "),
      };
    }
    console.table(rows);
  }
}
