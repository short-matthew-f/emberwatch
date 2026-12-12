import { heroes, maps, settings } from "../public/campaign.js";
import { run, parties } from "./party.js";

const repeats = Number(process.argv[2] ?? 2);
const modes =
  process.argv.length > 3
    ? process.argv.slice(3).map((x) => settings.indexOf(x))
    : [0, 1, 2];
if (
  !Number.isSafeInteger(repeats) ||
  repeats < 1 ||
  modes.some((m) => m < 0 || m > 2)
) {
  throw Error(
    "Usage: npm run balance -- [seed count] [Adventure Veteran Nightmare]",
  );
}
function summary(group) {
  const wins = group.reduce((n, g) => n + g.win, 0);
  const mean = (key) =>
    (group.reduce((n, g) => n + g[key], 0) / group.length).toFixed(1);
  return {
    wins: wins + "/" + group.length,
    "win %": ((100 * wins) / group.length).toFixed(1),
    "weakest crystal %": mean("hp"),
    downs: mean("downs"),
    "lost towers": mean("lost"),
    seconds: mean("time"),
  };
}
for (const mode of modes) {
  const results = [];
  for (let n = 1; n <= 4; n++)
    for (const team of parties(n))
      for (const map of maps.keys())
        for (let i = 1; i <= repeats; i++)
          results.push(run(team, map, mode, i * 1867));
  console.log(
    settings[mode],
    mode === 2 ? "(+16 to each stat and relic)" : "(starter gear)",
  );
  const rows = { Overall: summary(results) };
  for (const [h, hero] of heroes.entries()) {
    rows[hero.name + " solo"] = summary(
      results.filter((g) => g.team === String(h)),
    );
    rows[hero.name + " only (1–4)"] = summary(
      results.filter((g) => g.team === String(h).repeat(g.team.length)),
    );
  }
  console.table(rows);
  // Keep party size fixed so large groups don't bias the comparisons.
  const omissions = {};
  for (const size of [2, 3, 4]) {
    const group = results.filter((g) => g.team.length === size);
    for (const [h, hero] of heroes.entries()) {
      const label = size + "P without " + hero.name;
      const without = group.filter((g) => !g.team.includes(h));
      const withHero = group.filter((g) => g.team.includes(h));
      const rate = (g) => summary(g)["win %"];
      const crown = (g) => g.filter((x) => x.map === 5);
      omissions[label] = {
        "win %": rate(without),
        "with hero %": rate(withHero),
        "Crown %": rate(crown(without)),
        "Crown with hero %": rate(crown(withHero)),
      };
    }
  }
  console.table(omissions);
  console.table(
    Object.fromEntries(
      maps.map((map, i) => [
        map.name,
        summary(results.filter((g) => g.map === i)),
      ]),
    ),
  );
}
