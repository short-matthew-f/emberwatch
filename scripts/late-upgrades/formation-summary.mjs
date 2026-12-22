// Summarize independent simulations by strategy, party size and difficulty.
// "middle" extends the fixed strategy to duos and trios.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const groups = new Map(),
  controls = new Map(),
  seen = new Set();
for (const file of process.argv.slice(2)) {
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (!line) continue;
    const r = JSON.parse(line);
    const id = [r.team, r.step, r.seed].join("/");
    const strategy = r.suite === "middle" ? "formations" : r.suite;
    const sample = strategy + "/" + id;
    assert(!seen.has(sample), "Duplicate run " + sample);
    seen.add(sample);
    const n = r.team.length;
    const tier = ["Adventure", "Veteran", "Nightmare"][Math.floor(r.step / 8)];
    const key = [strategy, n, tier].join("/");
    if (!groups.has(key))
      groups.set(key, {
        strategy,
        n,
        tier,
        runs: 0,
        wins: 0,
        gained: 0,
        lost: 0,
        hurt: 0,
        towers: 0,
        downs: 0,
        waves: 0,
        seconds: 0,
      });
    const row = groups.get(key);
    if (strategy === "formations") {
      controls.set(id, r);
    } else {
      const baseline = controls.get(id);
      assert(baseline, "Missing control for " + id);
      assert.deepEqual(r.roles, baseline.roles);
      assert.deepEqual(r.start, baseline.start);
      assert.deepEqual(r.order, baseline.order);
      row.gained += Number(r.win > baseline.win);
      row.lost += Number(r.win < baseline.win);
    }
    row.runs++;
    row.wins += r.win;
    for (const w of r.records) {
      row.waves++;
      row.seconds += w.secs;
      row.hurt += w.hurt;
      row.towers += w.loss;
      row.downs += w.downs;
    }
  }
}
assert.equal(controls.size, 408);
assert.equal(groups.size, 30);
assert.equal(seen.size, 1272);
console.table(
  [...groups.values()].map((row) => {
    assert.equal(row.runs, [0, 48, 24, 16, 48][row.n]);
    return { ...row, seconds: +(row.seconds / row.waves).toFixed(1) };
  }),
);
