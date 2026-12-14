// Deterministic bot matches only. No player data, storage or network access.
import { heroes, maps } from "../public/campaign.js";
import { standardWaves } from "../public/waves.js";
import { night } from "./first-night.js";

const seeds = [1867, 3734, 5601, 7468];
const solo = heroes.map((_, i) => [i]);
const parties = [
  [0, 1, 2, 3],
  [1, 3, 4, 5],
];
const mean = (values) =>
  values.length
    ? Math.round(values.reduce((n, x) => n + x, 0) / values.length)
    : null;
function trial(map, teams, style, rolls, skills = true) {
  const matches = rolls.flatMap((seed) =>
    teams.map((team) => night(team, map, seed, style, skills)),
  );
  const wins = matches.filter((m) => m.win);
  const reports = wins.flatMap((m) => m.reports);
  const within = reports.filter(
    (r) => r.seconds >= 60 && r.seconds <= 90,
  ).length;
  console.log(
    JSON.stringify({
      map: maps[map].name,
      players: teams[0].length,
      style,
      wins: wins.length,
      matches: matches.length,
      secondsByWave: Array.from({ length: standardWaves }, (_, i) =>
        mean(wins.map((m) => m.reports[i].seconds)),
      ),
      within,
      waves: reports.length,
      breaches: reports.filter((r) => r.breaches.some(Boolean)).length,
      defensePercent: mean(
        reports.map((r) => (100 * r.defense) / Math.max(1, r.defense + r.hero)),
      ),
    }),
  );
}
if (process.argv[2] === "flanks") {
  for (const map of [6, 7])
    for (const teams of [solo, parties])
      for (const style of [
        "Six fixed, personal gold",
        "Six mobile, personal gold",
      ])
        trial(map, teams, style, seeds, false);
} else if (process.argv[2] === "keep") {
  for (const style of ["Six, intermittent fire", "Six unattended"])
    trial(0, solo, style, seeds);
} else
  for (const map of maps.keys()) {
    for (const teams of [solo, parties])
      trial(map, teams, "Six, intermittent fire", seeds.slice(0, 1));
  }
