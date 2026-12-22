// A player-side strategy. Use only visible forecasts and legal build actions.
import assert from "node:assert/strict";
import { g, maps } from "./lab.mjs";
import {
  directional,
  inArc,
  onBeam,
  summons,
  rallyRange,
} from "../../public/emplacements.js";

export function loadOrder(s, p) {
  const team = s.players.map((v) => v.hero);
  const hasFront = team.includes(1) || team.includes(4);
  const sky = g.forecast(s).gates.some((v) => v.types[7] > 0);
  // A partner can cover the air while a second player holds the ground.
  const partner = team.length > 1;
  return [
    sky || partner ? [0, 4, 1, 3, 2] : [0, 3, 4, 1, 2],
    partner ? [0, 2, 1, 4, 3] : [0, 4, 2, 1, 3],
    partner && hasFront ? [0, 3, 1, 2, 2] : [0, 2, 2, 3, 1, 4],
    partner && hasFront ? [0, 2, 1, 4, 3] : [0, 2, 1, 3, 4],
    team.includes(1) ? [0, 2, 4, 3, 1] : [0, 3, 1, 2, 4],
    partner ? [0, 3, 2, 4, 1] : [0, 3, 2, 1, 4],
  ][p.hero];
}

// Sample the final bends of each approach, weighting by incoming traffic.
function approach(s) {
  const map = maps[s.map],
    { routes } = g.forecast(s);
  const points = [];
  map.roads.forEach((road, i) => {
    if (!routes[i]) return;
    let traveled = 0;
    for (let j = road.length - 1; j > 0 && traveled < 18; j--) {
      const [x, z] = road[j],
        [u, v] = road[j - 1],
        len = Math.hypot(u - x, v - z);
      for (let n = 0; n < len && traveled + n < 18; n += 1) {
        if (traveled + n < 2) continue;
        points.push({
          x: x + ((u - x) * n) / len,
          z: z + ((v - z) * n) / len,
          w: routes[i] * Math.min(1, len - n),
        });
      }
      traveled += len;
    }
  });
  return points;
}

export function position(s) {
  const points = approach(s);
  if (!points.length) return;
  for (const b of s.builds) {
    const k = b.type,
      r = g.rangeOf(b, maps[s.map]);
    const p = s.players.find((u) => u.id === b.owner);
    const send = (a) => g.act(s, p, { id: b.id, ...a });
    const near = points.filter((v) => g.distance(v, b) < r);
    if (directional(k) && near.length) {
      let best = 0,
        heading = b.heading;
      for (let i = 0; i < 24; i++) {
        const angle = (i * Math.PI) / 12;
        let score = 0;
        for (const v of near)
          if (inArc(k, angle, v.x - b.x, v.z - b.z)) score += v.w;
        if (score > best) {
          best = score;
          heading = angle;
        }
      }
      assert(!send({ op: "rotate", heading }));
    }
    if (summons(k)) {
      let best = 0,
        target;
      for (const pt of points) {
        if (g.distance(pt, b) > rallyRange) continue;
        let score = 0;
        for (const v of points) if (g.distance(pt, v) < r) score += v.w;
        if (score > best) {
          best = score;
          target = pt;
        }
      }
      // A bridge can make a nearby point unavailable.
      if (target) send({ op: "rally", x: target.x, z: target.z });
    }
  }
  // Put the second part of a combo where the first one's targets will pass.
  const pairs = [
    [9, 9],
    [17, 8],
    [12, 11],
    [29, 28],
    [6, 5],
  ];
  for (const [first, second] of pairs) {
    const a = s.builds.find((v) => v.type === first);
    if (!a) continue;
    const b = s.builds.find(
      (v) =>
        v.type === second && v !== a && (first !== 9 || v.owner === a.owner),
    );
    if (!b) continue;
    const radius = g.rangeOf(a, maps[s.map]),
      r = g.rangeOf(b, maps[s.map]);
    const owner = s.players.find((p) => p.id === b.owner);
    let best = 0,
      site;
    for (const v of [b, ...points]) {
      const q = { x: Math.round(v.x), z: Math.round(v.z) };
      if (
        g.distance(q, a) > (first === 9 ? Math.min(r, radius) : r) ||
        !g.spot(s, q, b.id)
      )
        continue;
      const heading = Math.atan2(a.x - q.x, a.z - q.z);
      let score = 0;
      for (const t of points) {
        if (
          first === 9
            ? onBeam(a, q, t)
            : g.distance(t, a) < radius &&
              g.distance(t, q) < r &&
              (second !== 28 || inArc(28, heading, t.x - q.x, t.z - q.z))
        )
          score += t.w;
      }
      if (score > best) {
        best = score;
        site = { ...q, heading };
      }
    }
    if (site) assert(!g.act(s, owner, { op: "move", id: b.id, ...site }));
  }
}
