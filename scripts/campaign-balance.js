// A repeatable Adventure pass with equipment and skills from prior chapters.
// Every distinct party plus single-class stacks, with an optional exhaustive run.
import { maps } from "../public/campaign.js";
import { chapters } from "../public/progression.js";
import { night } from "./first-night.js";
import { parties } from "./party.js";

const [samples = "1", group = "all", ...options] = process.argv.slice(2);
const seeds = Number(samples);
if (
  !Number.isSafeInteger(seeds) ||
  seeds < 1 ||
  !["all", "small", "four"].includes(group) ||
  options.some((o) => o !== "--repeats" && o !== "--json")
)
  throw Error(
    "Usage: npm run campaign:balance -- [seeds] [all|small|four] [--repeats] [--json]",
  );

const json = options.includes("--json");
const includeRepeats = options.includes("--repeats");
const sizes =
  group === "small" ? [1, 2, 3] : group === "four" ? [4] : [1, 2, 3, 4];
const plans = sizes.flatMap((size) => {
  const teams = [...parties(size)].filter((team) => {
    const distinct = new Set(team).size;
    return (
      includeRepeats || distinct === size || (size === 4 && distinct === 1)
    );
  });
  const styles = ["Six, intermittent fire"];
  if (size === 4)
    styles.push("Four, intermittent fire", "Heroes only", "Six with upgrades");
  if (size === 1) styles.push("Heroes only");
  return styles.map((style) => ({ size, teams, style }));
});
for (const map of chapters) {
  const rows = [];
  for (const { size, teams, style } of plans) {
    const games = [];
    for (let n = 1; n <= seeds; n++)
      for (const team of teams) games.push(night(team, map, n * 1867, style));
    const average = (key) =>
      (games.reduce((sum, g) => sum + g[key], 0) / games.length).toFixed(1);
    const wins = games.filter((g) => g.win).length;
    const row = {
      players: size,
      style,
      clears: wins + "/" + games.length,
      "weaker objective %": average("hp"),
      "defenses lost": average("lost"),
      downs: average("downs"),
      seconds: average("time"),
    };
    rows.push(row);
    if (json)
      console.log(JSON.stringify({ map, name: maps[map].name, ...row, games }));
  }
  if (!json) {
    console.log(maps[map].name);
    console.table(rows);
  }
}
