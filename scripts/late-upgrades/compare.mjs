// node scripts/late-upgrades/compare.mjs scratch/journey/*.jsonl scratch/journey/*.ndjson
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { maps, settings } from "../../public/campaign.js";
import { builds, route } from "./profiles.mjs";

const expected = {
  campaign: 896,
  solo: 864,
  replay: 576,
  friends: 360,
  arrival: 48,
  probe: 224,
};
const followup = [];
const current = new Map(),
  mixed = new Map();
for (const file of process.argv.slice(2)) {
  for (const line of readFileSync(file, "utf8").trim().split("\n")) {
    if (!line) continue;
    const run = JSON.parse(line);
    const {
      suite,
      step,
      team,
      seed,
      roles,
      style,
      steps,
      seat,
      activity,
      plan,
    } = run;
    assert(["current", "mixed", "game"].includes(plan));
    const key = JSON.stringify([
      suite,
      step,
      team,
      seed,
      roles,
      style,
      steps,
      seat,
      activity,
    ]);
    const results = plan === "current" ? current : mixed;
    assert(!results.has(key), "Duplicate " + key);
    assert.equal(run.start.length, team.length);
    if (suite === "moonrift") {
      assert(plan !== "current" && step === 22 && [7, 22].includes(steps[0]));
      followup.push(run);
    } else if (suite === "replay") {
      assert.equal(step % 8, 0);
      assert([0, 1, 4, 8, 16].includes(steps[0]));
    } else {
      assert.deepEqual(
        steps,
        roles.map((_, i) =>
          ["friends", "arrival"].includes(suite) && seat === i ? 16 : step,
        ),
      );
    }
    assert.equal(run.records.at(-1).clear, run.win);
    if (run.win) assert.equal(run.records.length, 8);
    for (const [i, s] of run.start.entries()) {
      const n = steps[i],
        xp =
          420 * Math.min(8, n) +
          460 * Math.min(8, Math.max(0, n - 8)) +
          500 * Math.max(0, n - 16);
      assert.equal(s.xp, xp);
      assert.equal(s.level, Math.min(1 + Math.floor(xp / 100), 30));
      assert.equal(
        s.points
          .split("/")
          .map(Number)
          .reduce((a, b) => a + b),
        s.level - 1,
      );
      assert.equal(s.awakened, +(n > 8));
      if (!n) assert.equal(s.equipment, 0);
    }
    if (suite !== "moonrift") results.set(key, run);
  }
}
const rows = [...mixed.values()];
for (const [suite, count] of Object.entries(expected))
  assert.equal(rows.filter((r) => r.suite === suite).length, count, suite);
assert.equal(current.size, mixed.size);
for (const [key, r] of mixed) {
  const old = current.get(key);
  assert(old, key);
  assert.deepEqual(r.start, old.start);
  assert.deepEqual(r.order, old.order);
  for (const [i, w] of r.records.entries()) {
    if (w.fours || old.records[i]?.fours) break;
    const { samples, ...rest } = w;
    const { samples: prior, ...base } = old.records[i];
    assert.deepEqual(rest, base, key);
    assert.deepEqual(samples?.[0], prior?.[0], key);
  }
  r.old = old;
}
const sum = (a, f) => a.reduce((n, x, i) => n + f(x, i), 0);
const avg = (a, f) => +(sum(a, f) / a.length).toFixed(2);
const count = (a, f) => a.filter(f).length;
const wins = (a) => sum(a, (x) => x.win);
const hurts = (r) => sum(r.records, (w) => w.hurt);
const share = (r, i) => (r.damage[i] * 100) / sum(r.damage, (x) => x);
function compare(a) {
  const old = a.map((r) => r.old);
  const waves = a.flatMap((r) => r.records).filter((w) => w.clear);
  const reach = (runs, k, n = 8) =>
    count(runs, (r) => r.records.some((w) => w.wave <= n && w[k]));
  return {
    runs: a.length,
    old_wins: wins(old),
    wins: wins(a),
    gained: count(a, (r) => r.win > r.old.win),
    lost: count(a, (r) => r.win < r.old.win),
    old_4: reach(old, "fours"),
    new_4: reach(a, "fours"),
    old_5: reach(old, "maxed"),
    new_5: reach(a, "maxed"),
    old_5_by_7: reach(old, "maxed", 7),
    new_5_by_7: reach(a, "maxed", 7),
    old_loss_hp: avg(old, hurts),
    loss_hp: avg(a, hurts),
    clean: count(a, (r) => !hurts(r) && r.win),
    downs: sum(a, (r) => sum(r.records, (w) => w.downs)),
    hero_pct: avg(
      a,
      (r) =>
        (100 * sum(r.records, (w) => w.hero)) /
        sum(r.records, (w) => w.hero + w.def),
    ),
    wave_seconds: waves.length ? avg(waves, (w) => w.secs) : "",
  };
}
function write(name, table) {
  const header = Object.keys(table[0]).join(",");
  const out = table.map((r) => {
    assert.equal(Object.keys(r).join(","), header);
    return Object.values(r).join(",");
  });
  writeFileSync(
    "playtests/journey-" + name + ".csv",
    [header, ...out, ""].join("\n"),
  );
}
const title = (step) => (step === null ? "All" : maps[route[step].map].name);
const campaign = [],
  solo = [],
  replay = [],
  friends = [],
  probes = [];
const runs = rows.filter((r) => r.suite === "campaign");
const singles = rows.filter(
  (r) =>
    ["campaign", "solo"].includes(r.suite) &&
    r.team.length === 1 &&
    r.style === "anchor",
);
for (const [mode, name] of settings.slice(0, 3).entries()) {
  const here = (r) => route[r.step].mode === mode;
  for (const id of [null, ...route.keys()]) {
    if (id !== null && !here({ step: id })) continue;
    const match = (r) => here(r) && (id === null || r.step === id);
    for (const strategy of mode === 0 ? ["focus", "anchor"] : ["anchor"]) {
      const sample = runs.filter((r) => match(r) && r.style === strategy);
      assert.equal(sample.length, id === null ? 224 : 28);
      campaign.push({
        mode: name,
        map: title(id),
        strategy,
        ...compare(sample),
      });
    }
    for (const role of builds) {
      const sample = singles.filter((r) => match(r) && r.roles[0] === role);
      assert.equal(sample.length, id === null ? 96 : 12);
      solo.push({ mode: name, map: title(id), role, ...compare(sample) });
    }
  }
  const keep = [...singles, ...rows.filter((r) => r.suite === "replay")].filter(
    (r) => here(r) && route[r.step].map === 0,
  );
  for (const n of [0, 1, 4, 8, 16])
    for (const role of builds) {
      const sample = keep.filter(
        (r) => r.steps[0] === n && r.roles[0] === role,
      );
      assert.equal(sample.length, 12);
      replay.push({
        mode: name,
        prior_maps: n,
        level: sample[0].start[0].level,
        role,
        ...compare(sample),
      });
    }
}
const guests = rows.filter((r) => ["friends", "arrival"].includes(r.suite));
for (const step of [0, 1, 3])
  for (const activity of ["both", "active", "casual", "arrival"]) {
    const late = activity === "arrival";
    if (late && step !== 0) continue;
    const scope = guests.filter(
      (r) =>
        r.step === step &&
        (late
          ? r.suite === "arrival"
          : r.suite === "friends" &&
            (activity === "both" || r.activity === activity)),
    );

    for (const version of ["current", "mixed"])
      for (const role of ["All", ...builds]) {
        const select = (r) => (version === "mixed" ? r : r.old);
        const control = scope.filter(
          (r) =>
            r.seat === -1 && (!late || role === "All" || r.roles[3] === role),
        );
        assert.equal(
          control.length,
          late ? (role === "All" ? 24 : 6) : activity === "both" ? 24 : 12,
        );
        const a = scope
          .filter(
            (r) => r.seat >= 0 && (role === "All" || r.roles[r.seat] === role),
          )
          .map(select);
        const refs = a.map((r) =>
          select(
            control.find(
              (c) =>
                r.seed === c.seed &&
                r.team === c.team &&
                r.activity === c.activity &&
                r.roles.join() === c.roles.join(),
            ),
          ),
        );
        assert.equal(
          a.length,
          control.length * (!late && role === "All" ? 4 : 1),
        );
        for (const [i, r] of a.entries()) {
          const other = refs[i];
          if (late)
            assert.deepEqual(r.records.slice(0, 2), other.records.slice(0, 2));
          assert.deepEqual(r.order, other.order);
          assert.deepEqual(r.roles, other.roles);
          for (const j of r.order.keys())
            if (r.seat !== j) assert.deepEqual(r.start[j], other.start[j]);
        }
        friends.push({
          map: title(step),
          level: control[0].start[0].level,
          activity,
          version,
          role,
          controls: control.length,
          control_wins: wins(control.map(select)),
          mixed_games: a.length,
          mixed_wins: wins(a),
          gained: count(a, (r, i) => r.win > refs[i].win),
          lost: count(a, (r, i) => r.win < refs[i].win),
          control_share: avg(a, (r, i) => share(refs[i], r.seat)),
          guest_share: avg(a, (r) => share(r, r.seat)),
          over_half: count(a, (r) => share(r, r.seat) > 50),
          control_hp_lost: avg(refs, hurts),
          mixed_hp_lost: avg(a, hurts),
        });
      }
  }
for (const version of ["current", "mixed"])
  for (const group of ["all", "solo", "coop"]) {
    const a = rows
      .filter(
        (r) =>
          r.suite === "probe" &&
          (group === "all" || (group === "solo") === (r.team.length === 1)),
      )
      .flatMap((r) =>
        (version === "mixed" ? r : r.old).records.flatMap((w) =>
          w.samples ? [w.samples] : [],
        ),
      );
    for (const i of [0, 1, 2]) {
      probes.push({
        version,
        group,
        level: i + 3,
        boards: a.length,
        damage: avg(a, (r) => r[i].damage),
        gain_percent: +(
          100 *
          (sum(a, (r) => r[i].damage) / sum(a, (r) => r[0].damage) - 1)
        ).toFixed(1),
        loss_hp: avg(a, (r) => r[i].hurt),
        breach_free: count(a, (r) => !r[i].hurt),
        cleared: count(a, (r) => r[i].clear),
        gained_over_3: count(a, (r) => r[i].clear > r[0].clear),
        lost_vs_3: count(a, (r) => r[i].clear < r[0].clear),
      });
    }
  }
if (followup.length) {
  assert.equal(followup.length, 192);
  const moon = [];
  for (const role of builds) {
    const sample = followup.filter((r) => r.roles[0] === role);
    const early = sample.filter((r) => r.steps[0] === 7),
      late = sample.filter((r) => r.steps[0] === 22);
    const key = (r) => r.team + "/" + r.seed;
    assert.equal(new Set(early.map(key)).size, 24);
    assert.equal(new Set(late.map(key)).size, 24);
    const paired = late.map((r) => {
      const control = early.find((v) => key(v) === key(r));
      assert(control);
      return { early: control.win, late: r.win };
    });
    for (const [i, group] of [early, late].entries()) {
      moon.push({
        role,
        route: i ? "Full" : "Early",
        runs: group.length,
        wins: wins(group),
        unique_wins: count(paired, (r) =>
          i ? r.late > r.early : r.early > r.late,
        ),
        hp_lost: avg(group, hurts),
        downs: sum(group, (r) => sum(r.records, (w) => w.downs)),
        wave: avg(group, (r) => r.records.length),
        reached_4: count(group, (r) => r.records.some((w) => w.fours)),
        reached_5: count(group, (r) => r.records.some((w) => w.maxed)),
      });
    }
  }
  write("moonrift", moon);
}
for (const [name, table] of Object.entries({
  campaign,
  solo,
  replay,
  friends,
  probes,
}))
  write(name, table);
console.log(
  mixed.size,
  "matched pairs.",
  sum([...rows, ...current.values()], (r) => r.records.length),
  "waves before probes.",
);
console.table(campaign.filter((x) => x.map === "All"));
console.table(solo.filter((x) => x.map === "All"));
console.table(friends.filter((x) => x.role === "All" && x.activity === "both"));
console.table(probes.filter((x) => x.group === "all"));
