// Boundary tests with abundant gold isolate slot ownership from income.
import assert from "node:assert/strict";
import { g, heroes, resetWallets, chapters, tier, slotsLeft } from "./lab.mjs";
import { accounting, fits, policy, specialist } from "./seats.mjs";
import { prices, priceNames } from "./prices.mjs";
import { earn } from "../../public/economy.js";
assert(g.loadPrices, "Start with SEAT_PRICES=1");
const original = g.towers.map((t) => t.price);
for (const name of priceNames) {
  g.loadPrices(prices[name]);
  for (const [i, t] of g.towers.entries()) {
    const [first, ...up] = prices[name][i],
      live = prices.current[i];
    assert.equal(t.price, first);
    assert.equal(live[0], original[i]);
    for (let j = 1; j <= 4; j++) {
      assert.equal(g.upgrade({ type: i, level: j }), up[j - 1]);
      assert.equal(live[j], Math.ceil(original[i] * j * 0.8));
      assert(up[j - 1] >= live[j]);
    }
    if (["steps", "early", "core"].includes(name))
      assert.equal(first + up[0] + up[1], live[0] + live[1] + live[2]);
  }
}
g.loadPrices(prices.current);
const grids = new Map();
function setup(map, n, h, rule) {
  const s = g.fresh(map, 0, Array(8).fill(7), 0);
  resetWallets(s);
  for (let i = 0; i < n; i++) g.join(s, i + 1, "Player", { hero: (h + i) % 6 });
  s.lab = rule;
  s.labBuilders = n - 1;
  earn(s, 10000 * n);
  if (!grids.has(map)) {
    const setup = structuredClone(s),
      grid = [];
    for (let z = -15; z <= 15 && grid.length < 24; z += 2)
      for (let x = -18; x < 18; x += 2) {
        const pos = { x, z };
        if (g.spot(setup, pos)) {
          grid.push(pos);
          setup.builds.push(pos);
        }
      }
    assert(grid.length >= 20);
    grids.set(map, grid);
  }
  return s;
}
function tryPlace(s, p, index = 0) {
  p.mana = 100;
  const pt = grids.get(s.map).find((pt) => g.spot(s, pt));
  const type = heroes[p.hero].kit[index];
  const expected = fits(accounting(s).seats[p.slot], type);
  const err = g.act(s, p, { op: "place", type, ...pt });
  assert.equal(!err, expected);
  return !err;
}
function fill(s, roster) {
  for (const p of roster) while (tryPlace(s, p)) assert(s.builds.length < 20);
}
const guarantees = [];
let returns = 0,
  paired = 0,
  checks = 0;
for (const map of chapters)
  for (const n of [2, 3, 4])
    for (const rule of specialist)
      for (let h = 0; h < 6; h++) {
        const s = setup(map, n, h, rule),
          p = s.players.at(-1),
          others = s.players.slice(0, -1);
        // Everyone else fills ordinary space before the combat player wants to build.
        fill(s, others);
        const cap = g.limit(s),
          cfg = policy(rule, cap, n, 1, n - 1);
        const available = accounting(s).seats.at(-1).left;
        assert.equal(available, cfg.reserved.at(-1));
        fill(s, [p]);
        assert.equal(accounting(s).free, 0);
        if (rule === "live") assert.equal(slotsLeft(s, p, cap), 0);
        if (available) {
          const b = s.builds.find((b) => b.owner === p.id);
          assert(!g.act(s, p, { op: "sell", id: b.id }));
          fill(s, others);
          assert(tryPlace(s, p));
          returns++;
        }
        if (map === 0 && h === 0) guarantees.push({ n, rule, available });
        checks++;
        if (cfg.discount !== 2) continue;
        // A full team cannot take the space between one and two lights.
        const t = setup(map, n, h, rule),
          owner = t.players[0];
        assert(tryPlace(t, owner, 4));
        fill(t, t.players);
        assert.equal(accounting(t).free, 0);
        assert(tryPlace(t, owner, 4));
        assert(!tryPlace(t, owner, 4));
        const light = t.builds.find(
          (b) => b.owner === owner.id && tier[b.type] === 0,
        );
        assert(!g.act(t, owner, { op: "sell", id: light.id }));
        fill(t, t.players.slice(1));
        assert(tryPlace(t, owner, 4));
        paired++;
      }
console.log({
  checks,
  returns,
  paired,
  ladders: original.length * priceNames.length,
});
console.table(guarantees.filter((g) => g.n === 4));
