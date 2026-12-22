// Run from repository root. See playtests/capacity.md for definitions.
import { strict as assert } from "node:assert";
import {
  g,
  heroes,
  profile,
  resetWallets,
  goldOf,
  tier,
  cap,
  pool,
  room,
  random,
  runWave,
} from "./lab.mjs";
import { prepare } from "./prepare.mjs";
const { act, towers } = g;
const plans = {
  save: [],
  mix: [0, 0, 2, 4, 5, 1, 4, 0, 5, 2, 4, 0],
  flood: [0, 0, 2, 4, 4, 4, 4, 4, 4, 4, 4, 4],
};
function build(s, sites, style, rule) {
  assert(plans[style]);
  s.lab = rule;
  const count = s.players.length,
    plan = plans[style];
  let buys = 0,
    stop = 0,
    denied = 0,
    first = 0,
    refused = 0;
  // Start with one regular per seat (two in solo), then deliberately save
  // a wallet for a heavy. Other strategies always buy any affordable fit.
  const initial = Math.max(2, count);
  const orders =
    style === "save"
      ? [
          ...Array(initial).fill(0),
          ...Array(Math.max(2, count)).fill(5),
          2,
          4,
          1,
          0,
          4,
          2,
          1,
          4,
          0,
          4,
          0,
          4,
          1,
          2,
        ]
      : plan;
  const saving = new Set();
  for (
    let j = 0;
    j < (style === "save" ? orders.length : plan.length * 2 + 6);
    j++
  ) {
    const slot =
      j < orders.length
        ? orders[j]
        : style === "flood"
          ? plan[4]
          : plan[3 + ((j - plan.length) % 9)];
    if (s.builds.some((b) => b.order === j)) continue;
    if (slot === 5 && s.wave === 1 && style !== "save") continue;
    const p = s.players[j % count],
      type = heroes[p.hero].kit[slot];
    const purse = s.personal ? p.id : 0;
    if (saving.has(purse)) continue;
    if (goldOf(s, p) < towers[type].price || p.mana < 10) {
      if (
        style === "save" &&
        slot === 5 &&
        s.wave <= 4 &&
        room(s, p, type).fits
      )
        saving.add(purse);
      continue;
    }
    const cost = room(s, p, type);
    if (!cost.fits) {
      if (!first) {
        first = 1;
        stop = 1;
        refused = +cost.team;
        denied = +(slot === 5);
      }
      continue;
    }
    const site = sites.findIndex(
      (pt, k) => !s.builds.some((b) => b.site === k) && g.spot(s, pt),
    );
    if (site < 0) break;
    const err = act(s, p, { op: "place", ...sites[site], type });
    assert(!err, err);
    Object.assign(s.builds.at(-1), { site, order: j });
    buys++;
  }
  for (const b of s.builds) {
    const p = s.players.find((p) => p.id === b.owner);
    if (saving.has(s.personal ? p.id : 0)) continue;
    if (b.hp < b.max * 0.6) act(s, p, { op: "repair", id: b.id });
    act(s, p, { op: "upgrade", id: b.id, branch: 3 });
  }
  const left = cap(s) - pool(s);
  assert(left >= 0);
  if (s.personal)
    for (const p of s.players) assert(room(s, p, 0).personal >= 0);
  const n = s.builds.length;
  const costs = [0, 0, 0];
  for (const b of s.builds) costs[tier[b.type]]++;
  const spare = s.players.map((p) => room(s, p, 0).personal);
  const unspendable =
    left > 0 &&
    s.players.every((p) =>
      heroes[p.hero].kit.every((t) => !room(s, p, t).fits),
    );
  return {
    n,
    buys,
    stop,
    denied,
    refused,
    lights: costs[0],
    big: costs[2],
    waste: +unspendable,
    held: +(
      !!s.personal &&
      left > 0 &&
      spare.every((x) => x < room(s, s.players[0], 0).price)
    ),
    cash: s.gold,
    lvl: s.builds.reduce((sum, b) => sum + b.level, 0),
    value: s.builds.reduce((sum, b) => sum + b.spent, 0),
  };
}
const variants = (
  process.env.RULES || "flat,wide,soft,light,mild,pair,extra,pocket"
).split(",");
function test(map, seed, team, style, activity, wallet, mode) {
  const state = g.fresh(map, mode, Array(8).fill(7), seed % 9),
    rnd = random(seed);
  assert.equal(state.map, map);
  if (team.length > 1 && wallet === "personal") resetWallets(state);
  const order = team.split("").map(Number);
  for (let i = order.length - 1; i >= 1; i--) {
    let j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.forEach((hero, i) => g.join(state, i + 1, "Player", { hero }));
  let sims = 0;
  // A wave can be played once for rules producing identical physical builds.
  // Split on any difference. Merge no divergent histories.
  function advance(s, saves, group) {
    const sites = prepare(s, saves, seed);
    const next = new Map();
    for (const { rule, report } of group) {
      const v = structuredClone(s);
      const setup = build(v, sites, style, rule);
      const key = JSON.stringify([
        v.builds,
        v.gold,
        v.players.map((p) => [p.gold, p.mana]),
        v.uid,
      ]);
      if (!next.has(key)) next.set(key, { v, group: [] });
      next.get(key).group.push({ rule, report, setup });
    }
    for (const { v, group: rows } of next.values()) {
      const wave = runWave(v, seed * 8191 + s.wave * 173, activity);
      sims++;
      for (const r of rows) r.report.push({ ...r.setup, ...wave });
      if (v.phase === "Build") advance(v, structuredClone(saves), rows);
    }
  }
  const group = variants.map((rule) => ({ rule, report: [] }));
  advance(
    state,
    order.map(() => profile()),
    group,
  );
  for (const { rule, report: t } of group) {
    const sum = (k) => t.reduce((s, a) => s + a[k], 0);
    const end = t.at(-1);
    console.log(
      [
        map,
        seed,
        team,
        style,
        activity,
        wallet,
        mode,
        rule,
        end.clear,
        t.length,
        sum("clear"),
        sum("loss"),
        sum("hurt"),
        sum("hero"),
        sum("def"),
        t
          .filter((a) => a.clear)
          .reduce((s, a) => s + a.secs, 0)
          .toFixed(2),
        t.filter((a) => a.clear && a.secs >= 60 && a.secs <= 90).length,
        Math.max(...t.map((a) => a.n)),
        sum("buys"),
        sum("stop"),
        sum("refused"),
        sum("denied"),
        sum("waste"),
        sum("held"),
        end.n,
        end.lights,
        end.big,
        end.cash,
        end.lvl,
        end.value,
        t.findIndex((a) => a.stop) + 1,
        sims,
      ].join(","),
    );
  }
}
// Independent stress runs use the same seeds and wide budget. This
// multiplies the weapon stat, never the true damage after overkill.
if (process.env.HEAVY) {
  assert.deepEqual(variants, ["wide"]);
  for (const [i, t] of towers.entries())
    if (tier[i] === 2) t.damage *= +process.env.HEAVY;
}
if (process.env.HEAVY_PRICE) {
  assert(!process.env.HEAVY);
  for (const [i, t] of towers.entries())
    if (tier[i] === 2) t.price = +process.env.HEAVY_PRICE;
}
const [job, shards] = process.argv.slice(2).map(Number);
const teams = (
  process.env.TEAMS || "0,1,2,3,4,5,01,24,35,012,345,0123,2345,0145"
).split(",");
const seeds = (process.env.SEEDS || "7717,12923").split(",").map(Number);
const styles = (process.env.PLANS || "mix").split(",");
const ids = (process.env.MAPS || "0,1,2,3,4,6,7,5").split(",").map(Number);
let i = 0;
for (const seed of seeds)
  for (const style of styles)
    for (const map of ids)
      for (const team of teams) {
        if (i++ % shards !== job) continue;
        test(
          map,
          seed,
          team,
          style,
          process.env.ACTIVITY || "active",
          team.length === 1 ? "solo" : process.env.WALLET || "personal",
          Number(process.env.MODE || 0),
        );
      }
