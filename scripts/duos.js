// Compare every two-hero lineup under identical pressure on the two-crystal map.
import { run, parties } from "./party.js";
import { heroes } from "../public/campaign.js";

const repeats = Number(process.argv[2] ?? 16);
if (!Number.isSafeInteger(repeats) || repeats < 1)
  throw Error("Supply a positive seed count");
const results = [];
for (let i = 1; i <= repeats; i++) {
  for (const party of parties(2)) {
    for (const mode of [1, 2]) results.push(run(party, 5, mode, i * 1867));
  }
}
const wins = (g) => g.filter((x) => x.win).length + "/" + g.length;
const card = (group) => ({
  Veteran: wins(group.filter((g) => g.mode === 1)),
  Nightmare: wins(group.filter((g) => g.mode === 2)),
  Overall: wins(group),
  "Win %": ((100 * group.filter((g) => g.win).length) / group.length).toFixed(
    1,
  ),
  "Crystal lost": group.filter((g) => !g.core).length,
  "Ward lost": group.filter((g) => !g.ward).length,
  "Mean weaker HP %": (
    group.reduce((n, g) => n + g.hp, 0) / group.length
  ).toFixed(1),
});
const teams = {},
  omissions = {};
for (const party of parties(2)) {
  const label = party.map((i) => heroes[i].name).join(" + ");
  teams[label] = card(results.filter((x) => x.team === party.join("")));
}
for (const [i, h] of heroes.entries()) {
  omissions["With " + h.name] = card(results.filter((g) => g.team.includes(i)));
  omissions["Without " + h.name] = card(
    results.filter((g) => !g.team.includes(i)),
  );
}
console.log(
  "The Ashen Crown · scripted duos · starter gear on Veteran, relic and +16 per stat on Nightmare",
);
console.table(teams);
console.table(omissions);
