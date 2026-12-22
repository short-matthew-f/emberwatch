// Generate compact summaries from the simulation logs. Rows are matched by
// exact scenario before differences to the control are counted.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { chapters, maps, g, heroes, tier } from "./lab.mjs";
import { regular, specialist } from "./seats.mjs";
import { priceNames, prices } from "./prices.mjs";
const output = { seat: [], money: [], choices: [] };
const dir = "scratch/seats/";
const round = (v) => +v.toFixed(2);
const total = (rows, k) => rows.reduce((v, q) => v + q[k], 0);
const mean = (rows, k) =>
  rows.length ? round(total(rows, k) / rows.length) : "";
const pct = (x, y) => (y ? round((x * 100) / y) : "");
const key = (r) =>
  [
    r.map,
    r.seed,
    r.team,
    r.plan,
    r.records ? r.rule : r.builders,
    r.activity,
  ].join("/");
function read(batch, n, variants, identity) {
  const data = readFileSync(dir + batch + ".jsonl", "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  assert.equal(data.length, n * variants.length, batch);
  const index = new Map();
  for (const x of data) {
    const id = identity(x);
    assert(variants.includes(id));
    if (!index.has(key(x))) index.set(key(x), new Set());
    const set = index.get(key(x));
    assert(!set.has(id));
    set.add(id);
  }
  assert.equal(index.size, n);
  for (const set of index.values()) assert.equal(set.size, variants.length);
  return data;
}
function save(name, rows) {
  const keys = Object.keys(rows[0]);
  const lines = rows.map((r) => keys.map((k) => r[k]).join(","));
  const csv = [keys.join(","), ...lines].join("\n") + "\n";
  assert(!/undefined|NaN|Infinity/.test(csv));
  writeFileSync(dir + name + ".csv", csv);
  console.log(name, rows.length);
}
function flips(data, baseline, ident) {
  const ref = new Map(baseline.map((r) => [ident(r), r.win]));
  assert.equal(ref.size, data.length);
  let gained = 0,
    lost = 0;
  for (const row of data) {
    const w = ref.get(ident(row));
    assert(w !== undefined);
    gained += +(row.win > w);
    lost += +(row.win < w);
  }
  return { gained, lost };
}
function seatRows(batch) {
  const policies = batch === "main" ? regular : specialist;
  const data = read(
    batch,
    { main: 256, roles: 128, one: 96 }[batch],
    policies,
    (x) => x.rule,
  );
  const results = [];
  for (const x of data) {
    assert.equal(x.clear, x.waves - 1 + x.win);
    assert(!x.win || x.waves === 8);
    assert(x.stranded <= x.noFit && x.noFit <= x.blocks && x.blocks <= x.want);
    assert(x.res <= x.blocks);
  }
  function group(label, all) {
    if (!all.length) return;
    const ref = all.filter((x) => x.rule === "live");
    for (const rule of policies) {
      const d = all.filter((x) => x.rule === rule);
      const sum = (k) => total(d, k),
        avg = (k) => mean(d, k);
      const turns = d.reduce((v, r) => v + r.waves * r.builders, 0);
      results.push({
        group: label,
        rule,
        n: d.length,
        clears: sum("win"),
        ...flips(d, ref, key),
        builderTurns: turns,
        stranded: sum("stranded"),
        strandedPct: pct(sum("stranded"), turns),
        reservationPct: pct(sum("res"), turns),
        blockedAllPct: pct(sum("noFit"), turns),
        emptyBuilderPct: pct(sum("bare"), turns),
        accessHeavyPct: pct(sum("ownedHeavy"), turns),
        pairedPct: pct(sum("paired"), turns),
        avgBoard: round(sum("n") / sum("waves")),
        avgPeak: avg("peak"),
        avgFreeSlots: round(sum("free") / sum("waves")),
        builderGap: round(sum("gap") / sum("waves")),
        destroyed: avg("loss"),
        placed: avg("buys"),
        breachDamage: avg("hurt"),
        goldAfterBuild: round(sum("cash") / sum("waves")),
        heroPct: pct(sum("hero"), sum("hero") + sum("def")),
        clearSeconds: round(sum("duration") / sum("clear")),
        timeouts: sum("timeout"),
      });
    }
  }
  group("all", data);
  // Drop the entire matched scenario wherever a scripted party timed out.
  const stalled = new Set(data.filter((x) => x.timeout).map(key));
  if (stalled.size)
    group(
      "no stalls",
      data.filter((x) => !stalled.has(key(x))),
    );
  for (const n of [2, 3, 4])
    group(
      n + "P",
      data.filter((x) => x.team.length === n),
    );
  for (const m of chapters)
    group(
      maps[m].name,
      data.filter((x) => x.map === m),
    );
  for (const plan of ["save", "spread"]) {
    group(
      plan,
      data.filter((x) => x.plan === plan),
    );
    group(
      plan + "4P",
      data.filter((x) => x.plan === plan && x.team.length === 4),
    );
  }
  output.seat.push(...results.map((r) => ({ batch, ...r })));
}
function priceRows(batch) {
  const cross = ["control", "personal"].includes(batch);
  const styles = cross
    ? ["focus"]
    : batch === "core"
      ? ["even", "focus", "stack"]
      : batch === "kits"
        ? ["even", "focus"]
        : ["none"];
  const names =
    cross || batch === "base" ? ["current", "steps", "early"] : priceNames;
  const data = read(
    batch,
    cross ? 64 : 112,
    names.flatMap((p) => styles.map((s) => p + s)),
    (x) => x.price + x.style,
  );
  const results = [];
  if (batch === "core") {
    // No light or heavy appears in the regular-only plan. Identical prices
    // for its pieces must lead to identical outcomes.
    const standard = new Map(
      data
        .filter((x) => x.price === "steps")
        .map((r) => [key(r) + r.style, r.records]),
    );
    for (const x of data.filter((x) => x.price === "core"))
      assert.deepEqual(x.records, standard.get(key(x) + x.style));
  }
  for (const x of data) {
    const w = x.records;
    x.win = w.at(-1).clear;
    assert.equal(total(w, "clear"), w.length - 1 + x.win);
    assert(!x.win || w.length === 8);
    x.turns = w.length;
    x.firstDensity = w[0].density;
    x.first = w[0].count;
    x.destroyed = total(w, "loss");
    x.bought = total(w, "buys");
    x.spent = total(w, "upgrades");
    x.hurt = total(w, "hurt");
  }
  function group(label, all) {
    if (!all.length) return;
    const ref = all.filter((x) => x.price === "current");
    for (const price of names) {
      const d = all.filter((x) => x.price === price);
      const w = d.flatMap((x) => x.records);
      const waveEight = d.filter((x) => x.turns === 8).map((x) => x.records[7]);
      const clears = w.filter((x) => x.clear);
      const by = (k, i) =>
        d.filter((x) => x.records.slice(0, i).some((y) => y[k] > 0)).length;
      results.push({
        group: label,
        price,
        n: d.length,
        wins: total(d, "win"),
        ...flips(d, ref, (x) => key(x) + x.style),
        avgOpening: mean(d, "first"),
        openingPct: pct(total(d, "firstDensity"), d.length),
        full1: by("full", 1),
        full2: by("full", 2),
        full3: by("full", 3),
        full4: by("full", 4),
        fullEver: by("full", 8),
        path3: by("paths", 3),
        path4: by("paths", 4),
        path6: by("paths", 6),
        anyPath: by("paths", 8),
        anyMax: by("maxed", 8),
        wave8: waveEight.length,
        pathsAt8: mean(waveEight, "paths"),
        maxedAt8: mean(waveEight, "maxed"),
        densityAt8: pct(total(waveEight, "density"), waveEight.length),
        placementsGold: mean(d, "bought"),
        upgradeGold: mean(d, "spent"),
        avgCash: mean(w, "gold"),
        destroyed: mean(d, "destroyed"),
        breachDamage: mean(d, "hurt"),
        heroPct: pct(total(w, "hero"), total(w, "hero") + total(w, "def")),
        clearSeconds: mean(clears, "secs"),
        inBandPct: pct(
          clears.filter((g) => g.secs >= 60 && g.secs <= 90).length,
          clears.length,
        ),
        timeouts: total(w, "timeout"),
      });
    }
  }
  group("all", data);
  const stalled = new Set(
    data.filter((x) => x.records.at(-1).timeout).map(key),
  );
  if (stalled.size) {
    group(
      "no stalls",
      data.filter((x) => !stalled.has(key(x))),
    );
    for (const style of styles)
      group(
        style + " no stalls",
        data.filter((x) => x.style === style && !stalled.has(key(x))),
      );
  }
  group(
    "co-op",
    data.filter((x) => x.team.length > 1),
  );
  for (const n of [1, 2, 3, 4])
    group(
      n + "P",
      data.filter((x) => x.team.length === n),
    );
  for (const style of styles) {
    group(
      style,
      data.filter((x) => x.style === style),
    );
    group(
      style + "Solo",
      data.filter((x) => x.style === style && x.team.length === 1),
    );
    group(
      style + "Coop",
      data.filter((x) => x.style === style && x.team.length > 1),
    );
    for (const m of chapters)
      group(
        style + " " + maps[m].name,
        data.filter((x) => x.style === style && x.map === m),
      );
  }
  for (const m of chapters)
    group(
      maps[m].name,
      data.filter((x) => x.map === m),
    );
  output.money.push(...results.map((r) => ({ batch, ...r })));
  if (styles.length < 2) return;
  const totals = [];
  for (const price of names) {
    const byStyle = (style) =>
      data.filter((x) => x.price === price && x.style === style);
    const d = byStyle("focus"),
      even = byStyle("even");
    const groups = new Map();
    for (const x of data.filter((x) => x.price === price)) {
      if (!groups.has(key(x))) groups.set(key(x), new Set());
      groups.get(key(x)).add(x.win);
    }
    totals.push({
      price,
      n: d.length,
      even: total(even, "win"),
      focus: total(d, "win"),
      stack: styles.includes("stack") ? total(byStyle("stack"), "win") : "",
      ...flips(d, even, key),
      sensitive: [...groups.values()].filter((x) => x.size > 1).length,
    });
  }
  output.choices.push(...totals.map((r) => ({ batch, ...r })));
}
function openers() {
  const data = read("opening", 192, ["early"], (x) => x.price);
  const id = (x) => [x.seed, x.team, x.map].join("/");
  const normal = new Map(
    data.filter((x) => x.plan === "line").map((r) => [id(r), r]),
  );
  assert.equal(normal.size, 96);
  const tests = data
    .filter((x) => x.plan === "opener")
    .map((r) => {
      const ref = normal.get(id(r));
      const available = r.records[0].heavies > 0;
      if (!available) assert.deepEqual(ref.records, r.records);
      const damage = (x) => total(x.records.slice(0, 3), "hurt");
      return {
        hero: +r.team[0],
        map: r.map,
        available,
        regular: ref.records.at(-1).clear,
        heavy: r.records.at(-1).clear,
        before: damage(ref),
        after: damage(r),
        beforeLost: total(ref.records, "loss"),
        afterLost: total(r.records, "loss"),
        timeout: r.records.at(-1).timeout + ref.records.at(-1).timeout,
      };
    });
  const out = [];
  function group(group, a) {
    const d = a.filter((x) => x.available);
    out.push({
      group,
      all: a.length,
      available: d.length,
      normalWins: total(d, "regular"),
      heavyWins: total(d, "heavy"),
      gained: d.filter((x) => x.heavy > x.regular).length,
      lost: d.filter((x) => x.heavy < x.regular).length,
      earlyBreachNormal: mean(d, "before"),
      earlyBreachHeavy: mean(d, "after"),
      destroyedNormal: mean(d, "beforeLost"),
      destroyedHeavy: mean(d, "afterLost"),
      timeouts: total(a, "timeout"),
    });
  }
  group("all", tests);
  for (const m of chapters)
    group(
      maps[m].name,
      tests.filter((x) => x.map === m),
    );
  for (const [i, h] of heroes.entries())
    group(
      h.name,
      tests.filter((x) => x.hero === i),
    );
  save("personal-openers", out);
}
const seatSets = ["main", "roles", "one"];
const moneySets = ["core", "kits", "base", "control", "personal"];
const args = process.argv.slice(2);
for (const name of args.length
  ? args
  : [...seatSets, ...moneySets, "opening"]) {
  if (name === "opening") {
    openers();
    continue;
  }
  assert(seatSets.includes(name) || moneySets.includes(name));
  if (seatSets.includes(name)) seatRows(name);
  else priceRows(name);
}
for (const [kind, rows] of Object.entries(output))
  if (rows.length) save("personal-" + kind, rows);
save(
  "personal-ladders",
  priceNames.flatMap((price) =>
    g.towers.map((tower, i) => {
      const [place, to2, to3, to4, to5] = prices[price][i];
      return {
        price,
        tower: tower.name,
        category: ["light", "regular", "heavy"][tier[i]],
        place,
        to2,
        to3,
        to4,
        to5,
        total3: place + to2 + to3,
        total5: place + to2 + to3 + to4 + to5,
      };
    }),
  ),
);
