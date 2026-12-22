// See playtests/personal-slots.md. Each build phase uses a separate wish list per player.
import assert from "node:assert/strict";
import { g, heroes, profile, resetWallets, random, runWave } from "./lab.mjs";
import { prepare } from "./prepare.mjs";
import { regular, specialist, accounting, fits } from "./seats.mjs";
const { act, towers } = g;
const order = {
  spread: [0, 4, 2, 4, 1, 5, 0, 2, 1, 4, 0, 2, 0, 1, 4, 0],
  save: [0, 5, 4, 4, 2, 1, 0, 5, 0, 2, 0, 1, 4, 0, 1, 2],
  normal: [0, 2, 1, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0],
};
function build(s, sites, plan, rule, builders, seed) {
  s.lab = rule;
  s.labBuilders = builders;
  const players = s.players.slice(0, builders);
  // Combat-only seats still fight. Send spendable gold in legal increments.
  for (const donor of s.players.slice(builders)) {
    const target = players[(donor.slot - builders + s.wave - 1) % builders];
    for (const amount of [50, 25, 10])
      while (donor.gold >= amount)
        assert(!act(s, donor, { op: "giveGold", to: target.id, amount }));
  }
  const flags = players.map(() => ({
    want: 0,
    blocked: 0,
    reserved: 0,
    placed: 0,
    wait: 0,
    heavy: 0,
    heavyDenied: 0,
  }));
  const start = accounting(s);
  const priority = players.map(
    (_, i) => players[(i + s.wave - 1 + seed) % builders],
  );
  const styles = players.map((p) =>
    plan === "mixed" ? ["spread", "save", "normal"][(p.slot + seed) % 3] : plan,
  );
  let buys = 0;
  for (let j = 0; j < 16; j++)
    for (const p of priority) {
      const r = flags[p.slot],
        style = styles[p.slot];
      if (
        r.wait ||
        p.mana < 10 ||
        s.builds.some((b) => b.owner === p.id && b.order === j)
      )
        continue;
      const slot = order[style][j],
        type = heroes[p.hero].kit[slot];
      const field = accounting(s),
        legal = fits(field.seats[p.slot], type);
      if (p.gold < towers[type].price) {
        if (style === "save" && slot === 5 && s.wave <= 4 && legal) r.wait = 1;
        continue;
      }
      const site = sites.findIndex(
        (pt, k) => !s.builds.some((b) => b.site === k) && g.spot(s, pt),
      );
      if (site < 0) continue;
      r.want = 1;
      if (slot === 5) r.heavy = 1;
      if (!legal) {
        r.blocked = 1;
        if (field.free > 0) r.reserved = 1;
        if (slot === 5) r.heavyDenied = 1;
        continue;
      }
      const err = act(s, p, { op: "place", ...sites[site], type });
      assert(!err, err);
      Object.assign(s.builds.at(-1), { site, order: j });
      r.placed = 1;
      buys++;
    }
  for (const b of s.builds) {
    const p = players.find((p) => p.id === b.owner);
    if (flags[p.slot].wait) continue;
    if (b.hp < b.max * 0.6) act(s, p, { op: "repair", id: b.id });
    act(s, p, { op: "upgrade", id: b.id, branch: 3 });
  }
  const { seats, free } = accounting(s),
    a = seats.slice(0, builders);
  const sum = (k) => flags.reduce((x, y) => x + y[k], 0);
  assert.equal(
    s.players.reduce((x, p) => x + p.gold, 0),
    s.gold,
  );
  return {
    n: s.builds.length,
    buys,
    free,
    slots: start.max,
    want: sum("want"),
    blocks: sum("blocked"),
    res: sum("reserved"),
    noFit: flags.filter((x) => x.blocked && !x.placed).length,
    stranded: flags.filter((x) => x.reserved && !x.placed).length,
    blockedGold: players.reduce(
      (x, p) => x + (flags[p.slot].blocked ? p.gold : 0),
      0,
    ),
    heavy: sum("heavy"),
    heavyDenied: sum("heavyDenied"),
    ownedHeavy: a.filter((v) => v.heavy > 0).length,
    paired: a.filter((v) => v.lights >= 2).length,
    bare: a.filter((v) => !v.count).length,
    gap:
      Math.max(...a.map((v) => v.count)) - Math.min(...a.map((v) => v.count)),
    levels: s.builds.reduce((v, b) => v + b.level, 0),
    cash: s.gold,
  };
}
function trial({ map, team, seed, plan, builders, activity }) {
  const s = g.fresh(map, 0, Array(8).fill(7), seed % 9),
    rnd = random(seed);
  assert.equal(s.map, map);
  resetWallets(s);
  const order = team.split("").map(Number);
  for (let i = order.length - 1; i >= 1; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.forEach((hero, i) => g.join(s, i + 1, "Player", { hero }));
  const list =
    process.env.SEAT_RULES?.split(",") ||
    (builders === team.length ? regular : specialist);
  const variants = list.map((rule) => ({ rule, records: [] }));
  // Simulate identical battle states once within a common history. Slot rules
  // affect placement only. Never merge previously diverged histories.
  function advance(s, saves, branches) {
    const sites = prepare(s, saves, seed),
      states = new Map();
    for (const branch of branches) {
      const v = structuredClone(s),
        data = build(v, sites, plan, branch.rule, builders, seed);
      const key = JSON.stringify([
        v.builds,
        v.players.map((p) => [p.gold, p.mana]),
        v.gold,
        v.uid,
      ]);
      if (!states.has(key)) states.set(key, { v, children: [] });
      states.get(key).children.push({ ...branch, data });
    }
    for (const { v, children } of states.values()) {
      const outcome = runWave(v, seed * 8191 + s.wave * 173, activity);
      for (const { data, records } of children)
        records.push({ ...data, ...outcome, timeout: +(v.phase === "Battle") });
      if (v.phase === "Build") advance(v, structuredClone(saves), children);
    }
  }
  advance(
    s,
    order.map(() => profile()),
    variants,
  );
  for (const { rule, records } of variants) {
    const sum = (k) => records.reduce((v, b) => v + b[k], 0);
    const result = {
      map,
      seed,
      team,
      plan,
      builders,
      activity,
      rule,
      win: records.at(-1).clear,
      waves: records.length,
      peak: Math.max(...records.map((r) => r.n)),
      duration: +records.reduce((v, x) => v + x.clear * x.secs, 0).toFixed(2),
      inBand: records.filter((x) => x.clear && x.secs >= 60 && x.secs <= 90)
        .length,
    };
    for (const key of Object.keys(records[0]))
      if (key !== "secs") result[key] = sum(key);
    console.log(JSON.stringify(result));
  }
}
const [batch, job, shards] = process.argv.slice(2);
const teams = ["01", "24", "35", "012", "345", "0123", "2345", "0145"];
const sets = {
  main: { teams, seeds: [7717, 12923], plans: ["spread", "save"] },
  roles: { teams, seeds: [7717, 12923], plans: ["mixed"], roles: true },
  one: {
    teams: teams.slice(-3),
    seeds: [7717, 12923],
    plans: ["save", "spread"],
    one: true,
  },
};
const set = sets[batch];
let i = 0;
for (const seed of set.seeds)
  for (const plan of set.plans)
    for (const map of [0, 1, 2, 3, 4, 6, 7, 5])
      for (const team of set.teams) {
        if (i++ % Number(shards) !== Number(job)) continue;
        const builders = set.one
          ? 1
          : set.roles
            ? Math.ceil(team.length / 2)
            : team.length;
        trial({
          map,
          team,
          seed,
          plan,
          builders,
          activity: set.activity || "active",
        });
      }
