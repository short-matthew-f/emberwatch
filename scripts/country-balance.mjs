import {
  startHearth,
  startDye,
  rideRope,
  cutScreen,
  fork,
} from "../public/country.js";
import {
  act,
  tick,
  limit,
  repair,
  upgrade,
  towers,
  distance,
} from "../public/game.js";
import { heroes } from "../public/campaign.js";
import assert from "node:assert/strict";
const original = Math.random;
function trial(board, h, seed, mode) {
  let r = seed;
  Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const twin = board === "hearths",
    s = (twin ? startHearth : startDye)(h),
    p = s.players[0];
  const send = (op, data = {}) => act(s, p, { op, ...data });
  const mixed = mode === "mixed",
    patrol = mixed || mode === "active" || mode === "crossfire",
    split = mode !== "stack",
    rows = [];
  const sites = [];
  for (let i = 0; i < 10; i++) {
    const d = split ? (i % 2 ? 1 : -1) : -1;
    const [a, b] = (
      twin
        ? [
            [4, 1],
            [-4, 1],
            [1, 4],
            [-1, -3],
            [6, 3],
            [-6, 3],
            [0, -5],
            [0, 7],
            [6, -2],
            [-5, -3],
          ]
        : [
            [-3, 0],
            [-3, -3],
            [-3, 3],
            [0, -4],
            [0, 4],
            [3, 1],
            [-5, -2],
            [-5, 3],
            [3, -3],
            [-7, 3],
          ]
    )[split ? i >> 1 : i];
    sites.push(
      twin
        ? {
            x: d * (39 + a),
            z: -15 + b,
            heading:
              mode === "crossfire"
                ? Math.atan2(-d * a, -b)
                : Math.atan2(d * (i < 2 ? 5 : -5), 2),
          }
        : { x: 54.6 + a, z: d * (16.8 + b), heading: -Math.PI / 2 },
    );
  }
  for (let w = 1; w <= 8; w++) {
    for (let j = 0; j < 200; j++) tick(s, {}, 0.05);
    for (const [i, site] of sites.entries()) {
      const type = heroes[h].kit[mixed ? [0, 0, 1, 1, 0, 0, 2, 2, 4, 4][i] : 0];
      if (
        s.builds.length < limit(s) &&
        s.gold >= towers[type].price &&
        !s.builds.some((b) => distance(b, site) < 1.75)
      )
        send("place", { type, ...site });
    }
    for (let j = 0; j < 200; j++) tick(s, {}, 0.05);
    for (const b of s.builds)
      if (b.hp < b.max * 0.6 && s.gold >= repair(b))
        send("repair", { id: b.id });
    for (let level = 1; level < 5; level++)
      for (const b of s.builds)
        if (b.level === level && s.gold >= upgrade(b))
          send("upgrade", { id: b.id });
    send("ready");
    let n = 0,
      rides = 0,
      cuts = 0;
    while (s.phase === "Battle") {
      let goal = p;
      if (patrol) {
        if (twin) {
          const q = fork(s),
            side = Math.sign(p.x) || -1;
          const swap =
            !!q && q.delay < 5 && side === ((q.index / 6) % 2 ? 1 : -1);
          goal = swap ? { x: side * 25, z: -19 } : { x: side * 36, z: -15 };
          if (swap && !p.ride && !rideRope(s, p)) rides++;
        } else {
          if (s.screens && s.cutWave !== w) {
            goal =
              w <= 2
                ? { x: 37.8, z: w % 2 ? -6 : 6 }
                : { x: 17.85, z: w % 2 ? -13 : 9 };
            if (!cutScreen(s, p)) cuts++;
          } else
            goal = { x: 51, z: (Math.floor(s.time / 10) % 2 ? 1 : -1) * 16 };
        }
        if (p.skill <= 0 && s.enemies.some((e) => distance(e, p) < 7))
          send("burst");
      }
      const move = distance(goal, p) > 1;
      tick(
        s,
        {
          1: {
            x: move ? goal.x - p.x : 0,
            z: move ? goal.z - p.z : 0,
            fire: mode !== "idle",
            auto: true,
          },
        },
        0.05,
      );
      assert.ok(++n < 5600);
    }
    rows.push([
      board,
      heroes[h].name,
      seed,
      mode,
      w,
      s.phase,
      s.hp,
      s.spire,
      n / 20,
      s.lastWave.lost,
      rides,
      cuts,
    ]);
    if (s.phase === "Defeat") break;
  }
  return rows;
}
try {
  console.log(
    "map,hero,seed,policy,wave,result,first,second,seconds,lost,rides,cuts",
  );
  for (const board of (process.env.BOARD || "hearths,dye").split(","))
    for (const [h] of heroes.entries())
      for (const seed of [1867, 3734, 5601, 7468].slice(
        0,
        +(process.env.SEEDS || 4),
      ))
        for (const policy of (
          process.env.POLICIES || "idle,auto,active,mixed,stack"
        ).split(","))
          for (const row of trial(board, h, seed, policy))
            console.log(row.join(","));
} finally {
  Math.random = original;
}
