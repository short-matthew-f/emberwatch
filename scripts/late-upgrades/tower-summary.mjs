// Summarize exactly matched teams and progression saves. Fail closed on
// incomplete output, duplicate shards, or an accidental lineup change.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { heroes } from "../../public/campaign.js";
const groups = new Map();
for (const file of process.argv.slice(2)) {
  for (const l of readFileSync(file, "utf8").trim().split("\n")) {
    if (!l) continue;
    const r = JSON.parse(l);
    const key = [r.team, r.step, r.seed].join("/");
    if (!groups.has(r.suite)) groups.set(r.suite, new Map());
    const group = groups.get(r.suite);
    assert(!group.has(key), key);
    group.set(key, r);
  }
}
const rows = [];
for (const strategy of ["standard", "starters", "tactical", "aimed"]) {
  const sample = groups.get(strategy);
  assert.equal(sample.size, 408);
  const comparator = groups.get(strategy === "aimed" ? "tactical" : "standard");
  for (const [id, r] of sample) {
    const other = comparator.get(id);
    assert.deepEqual(r.start, other.start);
    assert.deepEqual(r.order, other.order);
    if (strategy === "aimed" || strategy === "starters") {
      const starters = r.order.map((h) => heroes[h].kit[0]);
      for (const w of r.records)
        assert(w.defenses.every(([type]) => starters.includes(type)));
    }
  }
  for (const n of [0, 1, 2, 3, 4]) {
    const group = Array.from(sample.values()).filter(
      (r) => !n || n === r.team.length,
    );
    const waves = group.flatMap((r) => r.records);
    const sum = (list, f) => list.reduce((a, v) => a + f(v), 0);
    rows.push({
      strategy,
      players: n || "all",
      runs: group.length,
      clears: sum(group, (r) => r.win),
      hurt: sum(waves, (v) => v.hurt),
      downs: sum(waves, (v) => v.downs),
      lost: sum(waves, (v) => v.loss),
      reached5: group.filter((r) => r.records.some((v) => v.maxed)).length,
    });
  }
}
console.table(rows);
