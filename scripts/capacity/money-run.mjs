// Change price schedules in a simulation process only. Preserve targeting,
// tower stats, upgrade paths, personal wallets and actual campaign rewards.
import assert from "node:assert/strict";
import {
  g,
  heroes,
  profile,
  resetWallets,
  random,
  runWave,
  tier,
} from "./lab.mjs";
import { prepare } from "./prepare.mjs";
import { accounting, fits } from "./seats.mjs";
import { prices, priceNames } from "./prices.mjs";
const { act, towers } = g;
const decks = {
  line: [0, 2, 1, 0, 1, 2, 0, 2, 1, 0, 1, 2],
  mixed: [0, 4, 4, 2, 5, 0, 1, 0, 4, 0, 1, 2],
  heavy: [0, 5, 2, 4, 4, 0, 1, 2, 1, 0, 1, 2],
};
function build(s, sites, plan, price, style, seed, rule, lead) {
  g.loadPrices(prices[price]);
  s.lab = rule;
  const n = s.players.length;
  // Freeze the construction order across waves and rerun lost sites first.
  const sequence = s.players.map((_, i) => s.players[(seed + i) % n]);
  let buys = 0,
    upgrades = 0,
    repairs = 0,
    changes = 0;
  const start = s.gold;
  for (let j = 0; j < 12; j++)
    for (const p of sequence) {
      if (
        p.mana < 10 ||
        s.builds.some((b) => b.owner === p.id && b.order === j)
      )
        continue;
      const deck =
        plan !== "kits"
          ? "line"
          : n === 1
            ? "mixed"
            : ["heavy", "mixed", "line", "mixed"][(p.slot + seed) % n];
      const kit = heroes[p.hero].kit;
      const type =
        plan === "opener" &&
        p.hero === lead &&
        s.wave === 1 &&
        j === 0 &&
        towers[kit[5]].price <= p.gold
          ? kit[5]
          : kit[decks[deck][j]];
      if (
        towers[type].price > p.gold ||
        !fits(accounting(s).seats[p.slot], type)
      )
        continue;
      const site = sites.findIndex(
        (pt, k) => !s.builds.some((b) => b.site === k) && g.spot(s, pt),
      );
      if (site < 0) continue;
      const err = act(s, p, { op: "place", ...sites[site], type });
      assert(!err, err);
      Object.assign(s.builds.at(-1), { site, order: j, previous: 0 });
      buys += towers[type].price;
    }
  const { free, max, seats } = accounting(s);
  for (const p of s.players) {
    const own = s.builds.filter((b) => b.owner === p.id);
    for (const b of own) {
      b.score = b.damage - b.previous;
      b.previous = b.damage;
      if (b.hp < b.max * 0.6) {
        const prev = p.gold;
        act(s, p, { op: "repair", id: b.id });
        repairs += prev - p.gold;
      }
    }
    while (style !== "none" && p.mana >= 5) {
      const options = own.filter((b) => b.level < 5);
      if (!options.length) break;
      // Even investment, high-traffic sites to path choice first, or
      // deliberately save for the most productive tower all the way to L5.
      if (style === "even")
        options.sort((a, b) => a.level - b.level || a.id - b.id);
      else
        options.sort(
          (a, b) =>
            (style === "focus" ? +(a.level >= 3) - +(b.level >= 3) : 0) ||
            b.score - a.score ||
            a.id - b.id,
        );
      const b =
        style === "stack"
          ? options[0]
          : options.find((v) => g.upgrade(v) <= p.gold);
      if (!b || g.upgrade(b) > p.gold) break;
      const cost = g.upgrade(b);
      const err = act(s, p, { op: "upgrade", id: b.id, branch: 3 });
      assert(!err, err);
      upgrades += cost;
      changes++;
    }
  }
  assert.equal(start - s.gold, buys + repairs + upgrades);
  assert.equal(
    s.players.reduce((v, p) => v + p.gold, 0),
    s.gold,
  );
  const levels = [1, 2, 3, 4, 5].map(
    (l) => s.builds.filter((b) => b.level >= l).length,
  );
  return {
    full: +(free === 0),
    density: 1 - free / max,
    count: levels[0],
    changes,
    paths: levels[2],
    maxed: levels[4],
    buys,
    upgrades,
    repairs,
    gold: s.gold,
    pathOwners: s.players.filter((p) =>
      s.builds.some((b) => b.owner === p.id && b.level >= 3),
    ).length,
    heavies: seats.filter((a) => a.heavy).length,
    lights: s.builds.filter((b) => tier[b.type] === 0).length,
  };
}
function trial(map, seed, team, plan, rule, activity, styles, names) {
  const s = g.fresh(map, 0, Array(8).fill(7), seed % 9),
    rnd = random(seed);
  assert.equal(s.map, map);
  // A one-seat wallet uses the same gold as solo and lets the assertions match.
  resetWallets(s);
  const order = team.split("").map(Number);
  for (let i = order.length - 1; i >= 1; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.forEach((hero, i) => g.join(s, i + 1, "Player", { hero }));
  const rows = names.flatMap((price) =>
    styles.map((style) => ({ price, style, records: [] })),
  );
  function advance(s, saves, branches) {
    const sites = prepare(s, saves, seed),
      states = new Map();
    for (const branch of branches) {
      const v = structuredClone(s),
        data = build(
          v,
          sites,
          plan,
          branch.price,
          branch.style,
          seed,
          rule,
          Number(team[0]),
        );
      // Do not merge different monetary states or previously split histories.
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
      g.loadPrices(prices[children[0].price]);
      const outcome = runWave(v, seed * 8191 + s.wave * 173, activity);
      for (const { data, records } of children)
        records.push({ ...data, ...outcome, timeout: +(v.phase === "Battle") });
      if (v.phase === "Build") advance(v, structuredClone(saves), children);
    }
  }
  advance(
    s,
    order.map(() => profile()),
    rows,
  );
  for (const { price, style, records } of rows) {
    const t = records.map((r) => ({ ...r, secs: +r.secs.toFixed(2) }));
    console.log(
      JSON.stringify({
        map,
        seed,
        team,
        plan,
        rule,
        activity,
        price,
        style,
        records: t,
      }),
    );
  }
}
const [batch, job, shards] = process.argv.slice(2);
const teams = [
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "01",
  "24",
  "35",
  "012",
  "345",
  "0123",
  "2345",
  "0145",
];
const tests = {
  opening: {
    teams: ["0123", "1234", "2345", "3450", "4501", "5012"],
    plans: ["line", "opener"],
    seeds: [7717, 12923],
    styles: ["focus"],
    names: ["early"],
  },
  // These two sets match the mixed-kit co-op cases below, changing only
  // how many spaces a player may occupy.
  control: {
    teams: teams.slice(6),
    plans: ["kits"],
    seeds: [12923],
    styles: ["focus"],
    rule: "live",
    names: ["current", "steps", "early"],
  },
  personal: {
    teams: teams.slice(6),
    plans: ["kits"],
    seeds: [12923],
    styles: ["focus"],
    rule: "strictPair",
    names: ["current", "steps", "early"],
  },
  core: {
    teams,
    plans: ["line"],
    seeds: [7717],
    styles: ["even", "focus", "stack"],
  },
  kits: {
    teams,
    plans: ["kits"],
    seeds: [12923],
    styles: ["even", "focus"],
  },
  base: {
    teams,
    plans: ["line"],
    seeds: [7717],
    styles: ["none"],
    names: ["current", "steps", "early"],
  },
};
const set = tests[batch];
let i = 0;
for (const seed of set.seeds)
  for (const plan of set.plans)
    for (const map of [0, 1, 2, 3, 4, 6, 7, 5])
      for (const team of set.teams) {
        if (i++ % Number(shards) !== Number(job)) continue;
        trial(
          map,
          seed,
          team,
          plan,
          set.rule || (team.length === 1 ? "live" : "pair"),
          set.activity || "active",
          set.styles,
          set.names || priceNames,
        );
      }
