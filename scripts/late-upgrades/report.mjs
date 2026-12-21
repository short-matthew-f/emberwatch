// Collect complete JSONL batches, including interleaved worker output.
// node scripts/late-upgrades/report.mjs scratch/late/*.jsonl
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const runs = new Map();
for (const f of process.argv.slice(2)) {
  for (const line of readFileSync(f, "utf8").split("\n").filter(Boolean)) {
    const x = JSON.parse(line),
      k = x.style + "/" + x.plan;
    if (!runs.has(k)) runs.set(k, new Map());
    const cases = runs.get(k);
    const id = [x.team, x.map, x.seed].join("/");
    assert(!cases.has(id), "Duplicate case " + k + "/" + id);
    assert(
      !x.records.some((r) => r.timeout),
      "Inspect wave timeout " + k + "/" + id,
    );
    cases.set(id, x);
  }
}
const sum = (a) => a.reduce((x, y) => x + y, 0);
const mean = (a) => sum(a) / a.length;
const one = (n) => +n.toFixed(1);
const count = (a, fn) => a.filter(fn).length;
const maps = [],
  towers = [];
for (const [k, cases] of Array.from(runs).sort()) {
  assert.equal(cases.size, 224, k);
  const trials = [...cases.values()];
  const { style, plan } = trials[0];
  const baseline = runs.get(style + "/current");
  if (baseline)
    for (const [id, x] of cases) {
      const control = baseline.get(id);
      assert(control, "Missing baseline for " + id);
      assert.deepEqual(x.records.slice(0, 3), control.records.slice(0, 3));
      if (style === "probe") {
        // This is the same board and target with no late upgrades applied.
        assert.deepEqual(
          x.records.map((r) => r.probe?.[0]),
          control.records.map((r) => r.probe?.[0]),
        );
      }
    }
  if (style === "probe") {
    const groups = trials.flatMap((x) =>
      x.records.flatMap((r) =>
        r.probe ? [{ players: x.team.length, probe: r.probe }] : [],
      ),
    );
    for (const scope of ["all", "solo", "coop"]) {
      const boards = groups
        .filter(
          (x) => scope === "all" || (scope === "solo") === (x.players === 1),
        )
        .map((x) => x.probe);
      for (const i of [0, 1, 2]) {
        const rows = boards.map((b) => b[i]);
        towers.push({
          plan,
          scope,
          level: i + 3,
          boards: boards.length,
          mean_damage: one(mean(rows.map((r) => r.damage))),
          clears: count(rows, (r) => r.clear),
          survived: count(rows, (r) => r.survived),
          base_damage: one(mean(rows.map((r) => r.hurt))),
          no_breach: count(rows, (r) => !r.hurt),
          gain_vs_3: count(boards, (b) => !b[0].clear && b[i].clear),
          loss_vs_3: count(boards, (b) => b[0].clear && !b[i].clear),
          better_hp: count(boards, (b) => b[i].hurt < b[0].hurt),
          worse_hp: count(boards, (b) => b[i].hurt > b[0].hurt),
        });
      }
    }
    continue;
  }
  const changed = (old, now) =>
    baseline
      ? [...cases].filter(
          ([id, x]) => baseline.get(id).win === old && x.win === now,
        ).length
      : "";
  const reach = (key) =>
    count(trials, (x) => x.records.some((row) => row[key]));
  maps.push({
    style,
    plan,
    runs: trials.length,
    clears: count(trials, (x) => x.win),
    solo: count(trials, (x) => x.win && x.team.length === 1),
    duo: count(trials, (x) => x.win && x.team.length === 2),
    trio: count(trials, (x) => x.win && x.team.length === 3),
    quartet: count(trials, (x) => x.win && x.team.length === 4),
    reached_4: reach("fours"),
    reached_5: reach("maxed"),
    level_5_by_wave_7: count(trials, (x) =>
      x.records.slice(0, 7).some((y) => y.maxed),
    ),
    base_damage: one(
      mean(trials.map((x) => sum(x.records.map((r) => r.hurt)))),
    ),
    gained: changed(false, true),
    lost: changed(true, false),
  });
}
for (const batch of [maps, towers]) {
  if (!batch.length) continue;
  console.log(Object.keys(batch[0]).join(","));
  for (const row of batch) console.log(Object.values(row).join(","));
  console.log();
}
