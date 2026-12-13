import { eligible } from "./diversions.js";

export const gateColors = ["#ff946e", "#ffe581", "#64edff"];
export const airColor = "#f1c4ff",
  turnColor = "#58ffce";
export const ALL = -1,
  OFF = -2;

// The queue is the source of truth, including when a fork has only flyers.
// Diversions depend on combat timing. Never promise an exact diverted count.
export function routesFor(map, lanes, focus = ALL) {
  const result = [];
  lanes.forEach((gate, lane) => {
    if (!gate.count || (focus !== ALL && lane !== focus)) return;
    const groups = new Map();
    for (const e of gate.queue) {
      const route = e.route,
        air = e.type === 7;
      const key = route + (air ? "air" : "road");
      const goal = map.goals[route];
      if (!groups.has(key))
        groups.set(key, {
          lane,
          route,
          air,
          goal,
          count: 0,
          path: air ? [map.paths[lane][0], [goal.x, goal.z]] : map.paths[route],
          color: air ? airColor : gateColors[lane],
        });
      groups.get(key).count++;
    }
    result.push(...groups.values());
    if (lane === 1 && map.diversion && gate.queue.some(eligible))
      result.push({
        lane,
        route: map.diversion.route,
        turn: true,
        path: map.diversion.path,
        color: turnColor,
        goal: map.goals[map.diversion.route],
      });
  });
  return result;
}
export function cycleRoute(lanes, current) {
  const choices = [ALL, ...lanes.flatMap((g, i) => (g.count ? [i] : [])), OFF];
  return choices[(choices.indexOf(current) + 1) % choices.length];
}
// Arc-length samples give the same spacing on switchbacks and straight ramps.
export function trailPoints(map, tracks, focus) {
  const points = [];
  // Draw ground first. Give forks and shared endings one clean line, and
  // leave a gap in a flight trail wherever a ground arrow is already visible.
  for (const track of [...tracks].sort(
    (a, b) =>
      Number(!!a.air) - Number(!!b.air) ||
      Math.abs(a.lane - 1) - Math.abs(b.lane - 1),
  )) {
    const { path, lane, route, air, turn } = track;
    if (turn) continue; // The working mechanism already lights its spur.
    const d = air
      ? Math.hypot(path[1][0] - path[0][0], path[1][1] - path[0][1])
      : map.remaining[route][0];
    const stride = air ? 1.24 : map.jumps ? 3.25 : map.halfX > 26 ? 2.9 : 2.38;
    let next = air ? 3.1 : 3.35,
      at = 0,
      order = 0;
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        dx = path[i][0] - x,
        dz = path[i][1] - z;
      const length = Math.hypot(dx, dz);
      if (!length) continue;
      for (; next < at + length && next < d - 2.85; next += stride, order++) {
        const t = (next - at) / length;
        const u = x + t * dx,
          v = z + t * dz;

        // Side columns travel in opposite directions on Skyreach's upper span.
        const lateral =
          !air && focus === ALL && map.bridge && lane !== 1 ? 0.71 : 0;
        const px = u + (lateral * dz) / length,
          pz = v - (lateral * dx) / length;
        // Reserve the two construction sockets. The column underneath
        // crosses on another level, so it needn't break the upper trail.
        const b = map.bridge;
        if (b && Math.hypot(Math.abs(px) - b.pad, pz - b.z) < 1.72) continue;
        const space = (air ? 0.82 : 1.33) * (map.jumps ? 1.22 : 1);
        if (
          points.some((p) => {
            if (
              b &&
              !air &&
              lane !== 1 &&
              p.lane === 1 &&
              Math.abs(pz - b.z) < b.half
            )
              return false;
            return (px - p.x) ** 2 + (pz - p.z) ** 2 < space * space;
          })
        )
          continue;
        points.push({
          x: px,
          z: pz,
          yaw: Math.atan2(dx, dz),
          lane,
          air,
          order,
          color: track.color,
        });
      }
      at += length;
    }
  }
  return points;
}
