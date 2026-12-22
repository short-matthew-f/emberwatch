// Complete, continuous solo runs. Spend only the proceeds of prior waves.
// Compare the same build policy with no hero, auto-fire, and active rescue.
import assert from "node:assert/strict";
import { startPond } from "../public/pond.js";
import { startFerry } from "../public/ferry.js";
import { startKiln } from "../public/kiln.js";
import { heroes, battlefields } from "../public/campaign.js";
import {
  act,
  tick,
  limit,
  upgrade,
  repair,
  towers,
  distance,
} from "../public/game.js";
import {
  startMarket,
  collectorPosition,
  intercept,
  richest,
} from "../public/market.js";
import { returnTower, changing } from "../public/shift.js";

// With BOARD=ferry, kiln or pond run the same clustering test to compare
// the earlier trials. Start the hero next to that crystal during untimed
// build. These comparisons deliberately skip each map's special actions.
const name = process.env.BOARD || "market";
const start = {
  market: startMarket,
  ferry: startFerry,
  kiln: startKiln,
  pond: startPond,
}[name];
assert.ok(start);
const offsets = [
  [3, 2],
  [-3, -2],
  [-3, 2],
  [3, -2],
  [0, 4],
  [0, -4],
  [-5, 0],
  [5, 0],
  [0, 7],
];
function trial(hero, seed, policy) {
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const s = start(hero),
    p = s.players[0],
    kit = heroes[hero].kit;
  const core = battlefields[s.map].core;
  const sites = offsets.map(([x, z]) => [core.x + x, core.z + z]);
  const aim = (x, z) => Math.atan2(-(x - core.x), -(z - core.z));
  if (name !== "market") Object.assign(p, { x: core.x + 3, z: core.z + 4 });
  const send = (op, data = {}) => act(s, p, { op, ...data });
  const play =
      policy === "rescue" ||
      policy === "ignore" ||
      ["mixed", "bait", "roof"].includes(policy),
    mix = policy === "mixed";
  const waves = [];
  function deploy() {
    for (const b of [...s.hand]) {
      for (const [x, z] of sites)
        if (!returnTower(s, p, b, { x, z }, aim(x, z))) break;
    }
  }
  for (let wave = 1; wave <= 8; wave++) {
    deploy();
    // Allow mana to refill during untimed construction.
    for (let i = 0; i < 200; i++) tick(s, {}, 0.05);
    for (const [i, [x, z]] of sites.entries()) {
      if (s.builds.length >= limit(s)) break;
      const type = kit[mix ? [0, 0, 1, 0, 2, 0, 1, 0, 4][i] : 0];
      if (s.gold < towers[type].price) continue;
      send("place", { type, x, z, heading: aim(x, z) });
    }
    for (let i = 0; i < 200; i++) tick(s, {}, 0.05);
    for (const b of s.builds)
      if (repair(b) > 0 && b.hp < b.max * 0.6) send("repair", { id: b.id });
    for (let level = 1; level < 5; level++)
      for (const b of s.builds)
        if (b.level === level && s.gold >= upgrade(b))
          send("upgrade", { id: b.id });
    if (changing(s) && (policy === "bait" || policy === "roof")) {
      const side = wave === 4 ? 1 : -1;
      const b = richest(s);
      const dest =
        policy === "bait"
          ? { x: -20 * side, z: -8 * side }
          : { x: 12.24 * side, z: -18.63 * side };
      if (b)
        assert.equal(
          send("move", {
            id: b.id,
            ...dest,
            heading: Math.atan2(-dest.x, -dest.z),
          }),
          undefined,
        );
    }
    send("ready");
    let n = 0,
      caught = 0;
    while (s.phase === "Battle") {
      const m = s.collector;
      const chase = m?.loot && play && policy !== "ignore";
      const goal = chase
        ? collectorPosition(m, s.time)
        : (policy === "roof" || policy === "bait") && changing(s) && richest(s)
          ? richest(s)
          : { x: core.x + 1, z: core.z + 1 };
      const walk = play && distance(goal, p) > 1;
      if (chase && distance(p, goal) < 5.7 && !intercept(s, p)) {
        caught++;
        deploy();
      }
      if (play && s.enemies.some((e) => distance(e, p) < 7) && p.skill <= 0)
        send("burst");
      tick(
        s,
        {
          1: {
            x: walk ? goal.x - p.x : 0,
            z: walk ? goal.z - p.z : 0,
            fire: policy !== "idle",
            auto: true,
          },
        },
        0.05,
      );
      assert.ok(++n < 4800);
    }
    assert.ok(s.lastWave.breaches.every(Number.isFinite));
    waves.push([
      wave,
      s.phase,
      s.hp,
      s.lastWave.breaches.reduce((a, b) => a + b, 0),
      n / 20,
      s.lastWave.lost,
      caught,
      s.builds.length,
      s.gold,
    ]);
    if (s.phase === "Defeat") break;
  }
  return waves;
}
const defaults =
  name === "market"
    ? "idle,auto,ignore,rescue,mixed,bait,roof"
    : "idle,auto,ignore,mixed";
const saved = Math.random;
try {
  console.log(
    "hero,seed,policy,wave,result,hp,damage,seconds,lost,caught,standing,gold",
  );
  for (const [hero, h] of heroes.entries())
    for (const seed of [1867, 3734, 5601, 7468].slice(
      0,
      Number(process.env.SEEDS || 4),
    ))
      for (const policy of (process.env.POLICIES || defaults).split(","))
        for (const wave of trial(hero, seed, policy))
          console.log([h.name, seed, policy, ...wave].join(","));
} finally {
  Math.random = saved;
}
