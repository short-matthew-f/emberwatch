// Compare exact matches, including order seed and wallet type. Inputs are
// numeric rows or simple identifiers written by the two experiment drivers.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { rules, heroes, maps, chapters } from "./lab.mjs";
const dir = "scratch/points/";
function read(name, count) {
  const [header, ...lines] = readFileSync(dir + name + ".csv", "utf8")
    .trim()
    .split(/\r?\n/);
  assert.equal(lines.length, count, name);
  const keys = header.split(",");
  return lines.map((line) => {
    const values = line.split(",");
    assert.equal(values.length, keys.length);
    return Object.fromEntries(
      keys.map((key, i) => [
        key,
        [
          "team",
          "plan",
          "rule",
          "activity",
          "wallet",
          "pack",
          "build",
        ].includes(key)
          ? values[i]
          : Number(values[i]),
      ]),
    );
  });
}
function save(name, rows) {
  const csv = [Object.keys(rows[0]), ...rows.map(Object.values)]
    .map((row) => row.join(","))
    .join("\n");
  assert(!/NaN|undefined|Infinity/.test(csv));
  writeFileSync(dir + name + ".csv", csv + "\n");
  console.log(name, rows.length, "summary rows");
}
const sum = (rows, k) => rows.reduce((acc, x) => acc + x[k], 0);
const fixed = (n) => +n.toFixed(2);
const key = (x) =>
  [x.map, x.seed, x.team, x.plan, x.activity, x.wallet, x.mode].join("/");
const byMatch = (rows) => new Map(rows.map((x) => [key(x), x]));
const campaigns = [];
function compare(group, rule, rows, control) {
  const baseline = byMatch(control);
  assert.equal(baseline.size, control.length);
  assert.equal(byMatch(rows).size, control.length);
  assert.equal(rows.length, control.length);
  let gained = 0,
    lost = 0;
  for (const x of rows) {
    const before = baseline.get(key(x));
    assert(before);
    if (x.win > before.win) gained++;
    if (x.win < before.win) lost++;
    assert(x.win ? x.clear === 8 : x.clear === x.waves - 1);
  }
  const total = (k) => sum(rows, k);
  const avg = (k) => fixed(total(k) / rows.length);
  const rate = (k) => fixed((100 * total(k)) / total("waves"));
  campaigns.push({
    group,
    rule,
    runs: rows.length,
    wins: total("win"),
    gained,
    lost,
    waves: total("waves"),
    clears: total("clear"),
    avgPeak: avg("peak"),
    avgPlaced: avg("buys"),
    avgDestroyed: avg("lost"),
    avgLightsLastBuild: avg("endLight"),
    avgHeaviesLastBuild: avg("endHeavy"),
    withHeavyLastBuild: rows.filter((x) => x.endHeavy > 0).length,
    capacityBlockPct: rate("blocked"),
    reservationBlockPct: rate("reserved"),
    unusablePct: rate("waste"),
    avgBreachDamage: avg("hurt"),
    heroDamagePct: fixed(
      (100 * total("hero")) / (total("hero") + total("def")),
    ),
    avgClearSeconds: fixed(total("seconds") / total("clear")),
    pct60to90: fixed((100 * total("inBand")) / total("clear")),
  });
}
const variants = Object.keys(rules);
function sweep(group, rows) {
  const selected = (r) => rows.filter((x) => x.rule === r);
  for (const r of variants) compare(group, r, selected(r), selected("flat"));
}
const batch = (name, n) => read(name, n * variants.length);
const main = [...batch("mix", 224), ...batch("save", 224)];
sweep("main", main);
for (const n of [1, 2, 3, 4])
  sweep(
    n + "P",
    main.filter((x) => x.team.length === n),
  );
for (const plan of ["mix", "save"]) {
  const subset = main.filter((x) => x.plan === plan);
  sweep(plan, subset);
  sweep(
    plan + "4P",
    subset.filter((x) => x.team.length === 4),
  );
}
for (const map of chapters)
  sweep(
    maps[map].name,
    main.filter((x) => x.map === map),
  );
for (const [i, h] of heroes.entries())
  sweep(
    "solo " + h.name,
    main.filter((x) => x.team === String(i)),
  );
sweep("utility", batch("flood", 72));
sweep("shared", batch("shared", 80));
const ref = main.filter(
  (x) =>
    x.rule === "wide" &&
    x.plan === "save" &&
    x.team.length !== 3 &&
    [0, 3, 7, 5].includes(x.map) &&
    x.seed === 7717,
);
const stress = { wide: ref };
for (const name of [
  "buff150",
  "buff300",
  "price110",
  "price125",
  "base110",
  "base125",
])
  stress[name] = read(name, 48);
for (const id of [null, 0, 3, 7, 5]) {
  const select = (rows) => rows.filter((x) => id === null || x.map === id);
  const group = id === null ? "active stress" : "stress " + maps[id].name;
  for (const [name, rows] of Object.entries(stress))
    compare(group, name, select(rows), select(ref));
}
const idle = read("idle", 48);
for (const name of ["idle", "idle150", "idle300"])
  compare("idle stress", name, read(name, 48), idle);
save("capacity-results", campaigns);

const lanes = [];
for (const [name, n] of [
  ["ranges", 13],
  ["clustered", 4],
  ["endurance", 3],
]) {
  const trials = new Map();
  const count = name === "endurance" ? 288 : 576;
  for (const x of read(name, count * n)) {
    const id = [x.hero, x.level, x.backed, x.depth, x.pack].join("/");
    if (!trials.has(id))
      trials.set(id, {
        hero: x.hero,
        backed: x.backed,
        level: x.level,
        pack: x.pack,
        incoming: x.incoming,
        scores: {},
        losses: {},
      });
    const row = trials.get(id);
    assert.equal(row.incoming, x.incoming);
    assert(!Object.hasOwn(row.scores, x.build));
    row.scores[x.build] = 1 - x.escapedHP / x.incoming;
    row.losses[x.build] = x.destroyed;
  }
  assert.equal(trials.size, count);
  for (const x of trials.values())
    assert.equal(Object.keys(x.scores).length, n);
  function line(group, rows) {
    const mean = (k) =>
      rows[0].scores[k] === undefined
        ? ""
        : fixed(
            (100 * rows.reduce((s, x) => s + x.scores[k], 0)) / rows.length,
          );
    const hits = (f) => rows.filter((x) => f(x.scores)).length;
    const result = { name, group, backed: rows[0].backed, trials: rows.length };
    for (const k of [
      "base",
      "light-1",
      "light-2",
      "light-3",
      "fund-3",
      "main-1",
      "main-2",
      "invest-1",
      "duo",
      "boost",
      "heavy",
      "heavy150",
      "heavy300",
    ])
      result[k] = mean(k);
    lanes.push({
      ...result,
      heavyWins: hits((s) => s.heavy > s.boost),
      duoWins: hits((s) => s.heavy < s.boost),
      ties: hits((s) => s.heavy === s.boost),
      heavyDestroyed: rows.filter((x) => x.losses.heavy > 0).length,
      duoLostAny: rows.filter((x) => x.losses.boost > 0).length,
      winsVs3Funded: hits((s) => s.heavy > s["fund-3"]),
      winsVs3Lights:
        name === "ranges" ? hits((s) => s.heavy > s["light-3"]) : "",
      positiveLight:
        name === "ranges" && !result.backed
          ? hits((s) => s["light-1"] > 0)
          : "",
      atLeastTriple:
        name === "ranges" && !result.backed
          ? hits((s) => 0 < s["light-1"] && s.heavy >= 3 * s["light-1"])
          : "",
    });
  }
  for (const backed of [0, 1]) {
    const rows = [...trials.values()].filter((x) => x.backed === backed);
    if (!rows.length) continue;
    line("all", rows);
    for (const [i, h] of heroes.entries())
      line(
        h.name,
        rows.filter((x) => x.hero === i),
      );
    for (const pack of ["rush", "armored", "air", "mixed"])
      line(
        pack,
        rows.filter((x) => x.pack === pack),
      );
    for (const level of [1, 3])
      line(
        "level " + level,
        rows.filter((x) => x.level === level),
      );
  }
}
save("capacity-lanes", lanes);
