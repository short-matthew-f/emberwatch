// Compare the same saves, sites and seeds across chapters, including losses.
// Usage: node scripts/watch-balance.js 3 [solo|pairs|party]
import { night } from "./first-night.js";
import { heroes, maps } from "../public/campaign.js";
import { chapters } from "../public/progression.js";
const repeats = Number(process.argv[2] || 1),
  mode = process.argv[3] || "solo";
if (
  !Number.isSafeInteger(repeats) ||
  repeats < 1 ||
  !["solo", "pairs", "party"].includes(mode)
)
  throw Error("Choose a positive seed count and solo, pairs or party");
const solos = heroes.map((_, i) => [i]);
const groups =
  mode === "pairs"
    ? [
        ["same", solos.map(([i]) => [i, i])],
        ["mixed", solos.map(([i]) => [i, (i + 1) % heroes.length])],
      ]
    : mode === "party"
      ? [
          [
            "personal",
            [
              [0, 1, 2, 3],
              [1, 3, 4, 5],
              [0, 0, 0, 0],
              [4, 4, 4, 4],
            ],
          ],
        ]
      : [
          ["active", solos],
          ["idle", solos],
        ];
console.log(
  "chapter,map,style,wins,runs,heroDamagePercent,clearedWaves,meanSeconds,under60,over90,winsByTeam",
);
for (const [i, id] of chapters.entries())
  for (const [label, teams] of groups) {
    if (
      process.env.CHAPTERS &&
      !process.env.CHAPTERS.split(",").includes(String(i + 1))
    )
      continue;
    const wins = teams.map(() => 0),
      times = [];
    let hero = 0,
      total = 0;
    for (let seed = 1; seed <= repeats; seed++)
      for (const [j, team] of teams.entries()) {
        const run = night(
          team,
          id,
          seed * 1867,
          label === "idle"
            ? "Six unattended"
            : label === "personal"
              ? "Six mobile, personal gold"
              : "Six with upgrades",
        );
        wins[j] += run.win;
        hero += run.heroDamage;
        total += run.heroDamage + run.defenseDamage;
        for (const [k, w] of run.reports.entries())
          if (run.win || k + 1 < run.reports.length) times.push(w.seconds);
      }
    console.log(
      [
        i + 1,
        maps[id].name,
        label,
        wins.reduce((n, v) => n + v, 0),
        teams.length * repeats,
        Math.round((100 * hero) / Math.max(1, total)),
        times.length,
        times.length
          ? (times.reduce((n, v) => n + v, 0) / times.length).toFixed(1)
          : "",
        times.filter((t) => t < 60).length,
        times.filter((t) => t > 90).length,
        wins.join("/"),
      ].join(","),
    );
  }
