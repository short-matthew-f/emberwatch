import {
  startCoast,
  coastIds,
  useCoast,
  canLaunch,
  turns,
} from "../public/coast.js";
import { battlefields as maps, heroes } from "../public/campaign.js";
import {
  act,
  tick,
  limit,
  placementBlock,
  distance,
  repair,
  upgrade,
  towers,
} from "../public/game.js";
import { returnTower } from "../public/shift.js";
import assert from "node:assert/strict";

import { startFerry, mooring, cutRope } from "../public/ferry.js";
import { startKiln, stoker, stoke } from "../public/kiln.js";
import { startMarket, intercept, collectorPosition } from "../public/market.js";
import {
  startHearth,
  startDye,
  ropes,
  cutScreen,
  rideRope,
} from "../public/country.js";
const inland = {
  ferry: startFerry,
  kiln: startKiln,
  market: startMarket,
  hearths: startHearth,
  dye: startDye,
};
function attempt(id, h, seed, mode) {
  let r = seed;
  Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const s = inland[id] ? inland[id](h) : startCoast(id, h),
    picket = ["picket", "patrol", "reserve"].includes(mode),
    respond = ["intercept", "patrol", "reserve"].includes(mode),
    tactics = mode === "tactics" || mode === "combined" || respond || picket,
    p = s.players[0],
    active = mode !== "idle";
  const send = (op, props = {}) => act(s, p, { op, ...props });
  const wait = () => {
    for (let j = 0; j < 200; j++) tick(s, {}, 0.05);
  };
  // Look for legal sites around occupied objectives, facing across the goal.
  function targets() {
    const m = maps[s.map];
    if (inland[id]) return m.sites;
    if (id === "shore")
      return m.sites.filter(
        (v) =>
          s[v.key] &&
          v.number > 1 &&
          v.number < 5 &&
          (mode !== "pair" || v.number !== 3),
      );
    if (id === "light") return m.stage === 1 ? m.sites : m.sites.slice(0, 1);
    return m.sites.filter((v) => turns(s).some((i) => m.goals[i] === v.point));
  }
  function spot(v) {
    const { x, z } = v.point;
    for (let i = 0; i < 64; i++) {
      const a = ((i % 8) * Math.PI) / 4 + 0.19,
        d = 3 + Math.floor(i / 8) * 2;
      const q = {
        x: x + d * Math.sin(a),
        z: z + d * Math.cos(a),
        heading: a - Math.PI,
      };
      if (!placementBlock(s, q)) {
        if (mode === "approach") {
          const m = maps[s.map],
            lane = m.paths[m.goals.indexOf(v.point)],
            [u, w] = lane.at(-2);
          const size = Math.hypot(u - x, w - z);
          q.heading = Math.atan2(
            x - q.x + (5 * (u - x)) / size,
            z - q.z + (5 * (w - z)) / size,
          );
        }
        return q;
      }
    }
  }
  function build() {
    const goals = targets();
    const count = (v) =>
      s.builds.filter((b) => distance(b, v.point) < 11).length;
    for (let i = 0; i < maps[s.map].capacity; i++) {
      const v = goals.slice().sort((a, b) => count(a) - count(b))[0];
      if (!v) return;
      const q = spot(v);
      if (!q) return;
      if (s.hand.length) {
        assert.equal(returnTower(s, p, s.hand[0], q, q.heading), undefined);
        continue;
      }
      if (s.phase === "Battle" || s.builds.length >= limit(s)) return;
      const type =
        heroes[h].kit[
          mode === "combined"
            ? [0, 1, 0, 4][count(v) % 4]
            : mode === "heavy"
              ? [0, 0, 4, 1, 0, 4][count(v) % 6]
              : ["mixed", "evacuate", "pair"].includes(mode)
                ? [0, 1, 0, 2, 0, 1][count(v) % 6]
                : 0
        ];
      if (s.gold < towers[type].price) return;
      if (p.mana < 10) wait();
      assert.equal(send("place", { ...q, type }), undefined);
    }
  }
  for (let wave = 1; wave <= 8; wave++) {
    if (
      wave === 1 &&
      id === "shore" &&
      ["evacuate", "pair", "heavy", "escort", "tactics", "combined"].includes(
        mode,
      )
    ) {
      for (const v of [1, 2, 5, 4]) {
        const goal = maps[s.map].sites[v - 1].point;
        for (let k = 0; k < 600 && distance(p, goal) > 6; k++)
          tick(s, { 1: { x: goal.x - p.x, z: goal.z - p.z } }, 0.05);
        if (v === 1 || v === 5) assert.equal(useCoast(s), undefined);
      }
      assert.equal(s.saved.length, 2);
    }
    function walk(goal) {
      for (let j = 0; j < 400 && distance(p, goal) > 1.6; j++)
        tick(s, { 1: { x: goal.x - p.x, z: goal.z - p.z } }, 0.05);
    }
    if (tactics) {
      if (id === "kiln" && wave === 1) {
        walk(stoker);
        stoke(s, p);
      }
      if (id === "glass" && wave === 4) useCoast(s);
      if (id === "ferry" && [4, 5].includes(wave)) walk(mooring);
      else if (id === "hearths") walk(ropes[p.x > 0 ? 2 : 0]);
      else if (id === "dye" && s.screens) walk(s.screens.at(-1));
      else if (id === "bridge") walk({ x: 0, z: 5 });
      else if (id === "thaw" && [4, 6].includes(wave))
        walk(maps[s.map].sites[0].point);
      else if (inland[id]) walk(maps[s.map].core);
    }
    wait();
    build();
    wait();
    for (const b of s.builds)
      if (b.hp < b.max * 0.55 && s.gold >= repair(b))
        send("repair", { id: b.id });
    for (let i = 1; i < 5; i++)
      for (const b of s.builds)
        if (b.level === i && s.gold >= upgrade(b))
          send("upgrade", { id: b.id });
    let interactions = 0;
    if (
      active &&
      mode !== "hold" &&
      (id === "roundhouse" ||
        (id === "hill" && wave === 6) ||
        (id === "thaw" && [4, 6].includes(wave)) ||
        (id === "palace" && wave === 5))
    ) {
      if (!useCoast(s, p)) interactions++;
    }
    if (tactics && id === "roundhouse" && wave === 1 && s.builds.length) {
      const b = s.builds[0];
      for (const x of [-23, -35])
        if (
          !send("move", {
            id: b.id,
            x,
            z: 2,
            heading: x < -29 ? Math.PI / 2 : -Math.PI / 2,
          })
        )
          break;
    }
    // Put half the line (or two spare towers) forward after the change. Compare
    // the same layout with a hero who answers the tremor and one who stays.
    if (picket && [5, 7].includes(wave) && ["glass", "palace"].includes(id)) {
      const m = maps[s.map];
      const line =
        id === "glass"
          ? [
              [-4, 10],
              [-30, 14],
            ]
          : [
              [1, -5],
              [-3, 10],
            ];
      // Reuse surviving forward towers on wave 7 instead of accumulating a
      // second pair from the crystal line.
      const defenders = s.builds.slice(
        0,
        mode === "reserve" ? 2 : Math.floor(m.capacity / 2),
      );
      for (const [i, b] of defenders.entries()) {
        const [x, z] = line[i % 2];
        const q = spot({ point: { x, z } });
        if (q) assert.equal(send("move", { ...q, id: b.id }), undefined);
      }
    }
    send("ready");
    let n = 0,
      rescued = 0,
      target;
    const shifted = new Set();
    while (s.phase === "Battle") {
      if (active) {
        if (s.hand.length) {
          const n = s.hand.length;
          build();
          rescued += n - s.hand.length;
        }
        // Use a realistic fraction of the free move window to cover a
        // drifting crystal. At most one adjustment every two seconds.
        if (
          id === "thaw" &&
          s.scrambleUntil &&
          n % 40 === 0 &&
          shifted.size < 4
        ) {
          const candidates = s.builds
            .filter((b) => !shifted.has(b.id))
            .map((b) => {
              const goal = targets().sort(
                (a, c) => distance(a.point, b) - distance(c.point, b),
              )[0];
              return { b, goal, range: distance(b, goal.point) };
            })
            .sort((a, b) => b.range - a.range);
          if (candidates.length && candidates[0].range > 5) {
            const { b, goal } = candidates[0],
              q = spot(goal);
            if (q && !send("move", { ...q, id: b.id })) shifted.add(b.id);
          }
        }
        if (
          tactics &&
          id === "kiln" &&
          wave === 6 &&
          n === 205 &&
          s.scrambleUntil &&
          s.builds.length
        ) {
          const b = s.builds[0];
          assert.equal(
            send("move", { id: b.id, x: 20, z: 3, heading: -1.25 }),
            undefined,
          );
        }
        const boss = s.enemies.find((e) => e.type === 3);
        if (n % 10 === 0) {
          const closest = s.enemies
            .slice()
            .sort((a, b) => distance(a, p) - distance(b, p))[0];
          if (
            mode !== "hold" &&
            ((id === "harvest" && closest && distance(closest, p) < 50) ||
              (id === "pans" &&
                (s.broken !== undefined || maps[s.map].stage === 2)) ||
              (id === "yard" && canLaunch(s) && s.time >= 5) ||
              (id === "fair" && wave === 4 && s.time >= 2 && !s.lantern) ||
              (id === "bridge" &&
                maps[s.map].stage &&
                s.enemies.some(
                  (e) => e.route === 0 && e.index === 4 && e.x > -22,
                )) ||
              (id === "light" && (boss || (tactics && closest))))
          ) {
            if (!useCoast(s, boss ?? closest)) interactions++;
          }
          const m = maps[s.map];
          let nearest = Infinity;
          for (const e of s.enemies) {
            const v = m.goals[e.route],
              d = distance(e, v);
            if (d < nearest) {
              nearest = d;
              target = v;
            }
          }
          if (tactics) {
            if (id === "ferry" && [4, 5].includes(wave) && s.cutWave !== wave) {
              target = mooring;
              if (s.time > 9 && !cutRope(s, p)) interactions++;
            }
            if (id === "market" && s.collector?.loot) {
              target = collectorPosition(s.collector, s.time);
              if (!intercept(s, p)) interactions++;
            }
            if (id === "hearths" && !p.ride) {
              target = ropes[p.x > 0 ? 2 : 0];
              if (s.forkUntil > s.time && !interactions && !rideRope(s, p))
                interactions++;
            }
            if (id === "dye" && s.screens?.length && s.cutWave !== wave) {
              target = s.screens.at(-1);
              if (!cutScreen(s, p)) interactions++;
            }
            if (id === "bridge" && maps[s.map].stage) target = { x: 0, z: 5 };
            if (id === "roundhouse" && s.time < 18) target = { x: -29, z: -6 };
            if (id === "pans" && maps[s.map].stage === 2 && closest)
              target = closest;
          }
          const mouth = s.round.plan.eruption;
          if (
            respond &&
            mouth &&
            s.time >= mouth.at - 8 &&
            s.time < mouth.at + 4
          )
            target = mouth;
          if (boss && id === "glass") target = { x: boss.x + 5, z: boss.z - 5 };
        }
        if (p.skill <= 0 && s.enemies.some((e) => distance(p, e) < 7))
          send("burst");
      }
      const move = target && distance(target, p) > 1;
      tick(
        s,
        {
          1: {
            x: move ? target.x - p.x : 0,
            z: move ? target.z - p.z : 0,
            auto: true,
            fire: active,
          },
        },
        0.05,
      );
      assert.ok(
        ++n < 6000,
        [id, h, seed, wave, mode, s.enemies.length].join(" "),
      );
    }
    console.log(
      [
        id,
        heroes[h].name,
        seed,
        mode,
        wave,
        s.phase,
        n / 20,
        s.lastWave.lost,
        rescued,
        interactions,
        s.watch.damage || 0,
        s.watch.plays || 0,
        s.watch.affected || 0,
        ...["hp", "spire", "ward", "east", "cape"].map((key) =>
          maps[s.map].sites.some((v) => v.key === key) ? s[key] : "",
        ),
      ].join(","),
    );
    if (s.phase === "Defeat") break;
  }
}
const random = Math.random;
try {
  console.log(
    "board,hero,seed,policy,wave,result,seconds,lost,rescued,actions,damage,plays,affected,first,second,third,fourth,fifth",
  );
  for (const id of process.env.BOARD?.split(",") ?? coastIds)
    for (const mode of (process.env.POLICIES ?? "idle,active,mixed").split(","))
      for (const seed of [1867, 3734, 5601, 7468].slice(
        0,
        +(process.env.SEEDS ?? 4),
      ))
        for (const h of process.env.HERO
          ? process.env.HERO.split(",").map(Number)
          : heroes.keys())
          attempt(id, h, seed, mode);
} finally {
  Math.random = random;
}
