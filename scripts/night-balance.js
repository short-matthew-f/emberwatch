// Each leg starts with the drafts earned up to that point, including when
// testing a matchup that would have failed a prior chapter.
import { DISRUPT } from "../public/threats.js";
import { simulate, parties } from "./party.js";
import { nightRun, act } from "../public/game.js";
import { pending, itinerary } from "../public/night.js";
import { heroes, maps } from "../public/campaign.js";
const seed = Number(process.argv[2] || 1867);
const groups = [1, 2, 3, 4].flatMap((n) =>
  [...parties(n)].filter(
    (t) => new Set(t).size === n || (n === 4 && new Set(t).size === 1),
  ),
);
console.log(
  "Stage,Map,Size,Heroes,Sites,Win,Wave,Seconds,WeakestHP,Downs,DefensePct",
);
for (const [stage, { map }] of itinerary.entries()) {
  for (const team of groups) {
    if (process.argv[4] && team.length !== Number(process.argv[4])) continue;
    for (const sites of process.argv[3]
      ? [Number(process.argv[3])]
      : [6, ...([1, 4].includes(team.length) ? [0] : [])]) {
      const initial = nightRun(seed, stage);
      const g = simulate(team, map, 0, seed, {
        initial,
        useArts: true,
        rush: process.argv.includes("--rush"),
        targetMode: process.argv[9] === "disrupt" ? DISRUPT : 0,
        transform: process.argv[6] === "forms",
        branchPlan: process.argv[6] === "signatures" ? 3 : 0,
        sites,
        intermittent: process.argv[5] !== "continuous",
        onBuild(s) {
          for (const p of s.players)
            while (pending(s, p)) {
              const reason = act(s, p, {
                op: "draft",
                step: p.picks.length,
                pick:
                  p.picks.length === 0 && process.argv[8] === "fields"
                    ? 2
                    : p.picks.length === 1 && process.argv[8] === "fields"
                      ? p.slot % 2
                      : p.picks.length === 2 && process.argv[7] === "second"
                        ? 1
                        : p.picks.length === 5
                          ? p.hero % 3
                          : 0,
              });
              if (reason) throw Error(reason);
            }
        },
      });
      console.log(
        [
          stage + 1,
          maps[map].name,
          team.length,
          team.map((i) => heroes[i].name).join(" + "),
          sites,
          g.win,
          g.wave,
          g.time,
          g.hp.toFixed(1),
          g.downs,
          (
            (100 * g.defenseDamage) /
            Math.max(1, g.defenseDamage + g.heroDamage)
          ).toFixed(1),
        ].join(","),
      );
    }
  }
}
