import { run, parties } from "./party.js";
import { settings } from "../public/campaign.js";
// Compare one order across all eligible towers against the same placement,
// roles and seed. New specialty pair first. Keep ineligible towers on Auto.
for (const difficulty of [0, 1, 2]) {
  const rows = [];
  for (const [mode, priority] of [
    "Auto",
    "First",
    "Heavy",
    "Flyers",
  ].entries()) {
    const counts = [0, 0, 0, 0],
      samples = [0, 0, 0, 0];
    let health = 0;
    for (let size = 1; size <= 4; size++) {
      for (const lineup of parties(size)) {
        const m = run(lineup, 5, difficulty, 1867, true, undefined, true, mode);
        samples[size - 1]++;
        counts[size - 1] += m.win;
        health += m.hp;
      }
    }
    const [solo, duos, trios, full] = counts.map(
      (c, i) => c + "/" + samples[i],
    );
    const total = samples.reduce((x, y) => x + y);
    rows.push({
      priority,
      solo,
      duos,
      trios,
      full,
      total: counts.reduce((x, y) => x + y) + "/" + total,
      meanHP: (health / total).toFixed(1) + "%",
    });
  }
  console.log("The Ashen Crown · " + settings[difficulty]);
  console.table(rows);
}
