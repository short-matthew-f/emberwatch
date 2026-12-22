// Use visible scout information and ordinary player commands. No enemy
// damage, gear, travel speed or resources change in these comparisons.
import assert from "node:assert/strict";
import { g, heroes, maps } from "./lab.mjs";

export function adapt(s) {
  const map = maps[s.map];
  const orders = g
    .forecast(s)
    .gates.flatMap((g) => g.queue)
    .filter(
      (e) =>
        e.formation && e.formation !== "convoy" && e.formation !== "vanguard",
    );
  if (!orders.length) return;
  const routes = new Set(orders.map((e) => e.route));
  // Only reposition a screen when there is a concentrated ground push.
  const split = orders.some((e) => e.formation === "split");
  if (!split) {
    const route = orders.reduce((a, b) => (a.at < b.at ? a : b)).route;
    const screen = s.builds.find((b) => g.isBarrier(b.type) || b.type === 22);
    if (screen) {
      const owner = s.players.find((p) => p.id === screen.owner);
      const road = map.roads[route];
      for (let j = road.length - 2; j >= 0; j--) {
        const [x, z] = road[j],
          [u, v] = road[j + 1];
        const steps = Math.ceil(Math.hypot(x - u, z - v));
        let placed = false;
        for (let i = 0; i < steps; i++) {
          const point = {
            x: Math.round(u + ((x - u) * i) / steps),
            z: Math.round(v + ((z - v) * i) / steps),
          };
          const d = g.distance(point, map.goals[route]);
          if (d < 4 || d > 9 || !g.spot(s, point, screen.id)) continue;
          assert(!g.act(s, owner, { op: "move", id: screen.id, ...point }));
          placed = true;
          break;
        }
        if (placed) break;
      }
    }
  }
  // Retask one tower per threatened objective, preserving the rest.
  const assignments = new Map();
  for (const route of routes) {
    const goal = map.goals[route];
    const priority = orders.some((e) => e.route === route && e.type === 7)
      ? 3
      : split
        ? 1
        : 4;
    const best = s.builds
      .filter(
        (b) => g.priorities(b.type).includes(priority) && !assignments.has(b),
      )
      .sort((a, b) => g.distance(a, goal) - g.distance(b, goal))[0];
    if (best && g.distance(best, goal) < 12) assignments.set(best, priority);
  }
  for (const b of s.builds) {
    const mode = assignments.get(b) ?? 0;
    if (b.priority !== mode)
      assert(
        !g.act(
          s,
          s.players.find((p) => p.id === b.owner),
          { op: "priority", id: b.id, mode },
        ),
      );
  }
}

// Leave the front only when the channel starts. One player responds.
export function intercept(s, p, k) {
  k.auto = true;
  const e = s.enemies.find((v) => v.channel > 0 && v.hp > 0);
  if (!e) return;
  const hunter = s.players
    .filter((v) => !v.dead)
    .sort((a, b) => g.distance(a, e.rune) - g.distance(b, e.rune))[0];
  if (p !== hunter) return;
  const d = g.distance(p, e),
    r = heroes[p.hero].reach;
  const dest = d < r * 0.85 ? e : e.rune;
  const gap = g.distance(dest, p);
  const advance = d > r * 0.75 && gap > 0.4;
  k.x = advance ? (dest.x - p.x) / gap : 0;
  k.z = advance ? (dest.z - p.z) / gap : 0;
  if (d < r) {
    k.auto = false;
    k.ax = e.x;
    k.az = e.z;
  }
}
