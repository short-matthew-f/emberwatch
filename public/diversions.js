import { bendRoad } from "./terrain.js";

// Detours share the entrance and destination of the center road. Keep
// these out of map.paths so they never count as another gate or spawn.
export function addDiversion(map, id) {
  const frost = id === 2;
  if (!frost && id !== 3) return;
  const fork = frost ? 1 : 9,
    merge = frost ? 5 : 16;
  const from = map.paths[1],
    to = map.paths[frost ? 0 : 1];
  const turns = frost
    ? [
        [-3.4, -10.6],
        [-10.7, -10.6],
        [-12.6, -8],
        [-12.6, -4],
      ]
    : [
        [0, -9.6],
        [10.6, -9.6],
        [11.75, -7.5],
        [11.75, -1.5],
        [2, -1.5],
      ];
  const spur = bendRoad([from[fork], ...turns, to[merge]]);
  map.diversion = {
    name: frost ? "Drawbridge" : "Floodgate",
    direction: frost ? "west" : "east",
    detail: frost
      ? "Join the west road. The two rear ice roads accelerate by 45% for 10s."
      : "Loop around the eastern wall and return to the throne hall.",
    x: frost ? -7.1 : 2.3,
    z: frost ? -10.6 : -9.6,
    fork,
    spur,
    route: map.paths.length,
    path: [...from.slice(0, fork), ...spur, ...to.slice(merge + 1)],
  };
}
export const windowSeconds = 10;
export const armedSwitch = (auto) => ({
  auto,
  armed: true,
  until: 0,
  count: 0,
});
export const diversionOpen = (s) =>
  !!s.diversion && (s.diversion.armed || s.diversion.until > s.time + 1e-7);

// Build orders specify the desired state. Two teammates pressing the
// same button in one snapshot cannot undo each other or renew the timer.
export function setDiversion(s, p, a, map) {
  if (
    !map.diversion ||
    p.offline ||
    p.dead ||
    a.map !== s.map ||
    a.wave !== s.wave ||
    a.phase !== s.phase
  )
    return "Diversion unavailable";
  if (s.phase === "Build" && typeof a.auto === "boolean") {
    s.diversion = a.auto ? armedSwitch(true) : null;
    return;
  }
  if (s.phase !== "Battle" || a.auto !== undefined)
    return "Diversion unavailable";
  if (s.diversion) return;
  s.diversion = armedSwitch(false);
}
export function approachingFork(map, e) {
  return (
    !!map.diversion &&
    (e.approaching ||
      ((e.route ?? e.lane) === 1 &&
        e.index <= map.diversion.fork &&
        eligible(e)))
  );
}
export function eligible(e) {
  return e.type !== 3 && e.type !== 7 && !e.siege && !e.rune;
}
// Decide exactly once, at the junction. Changing or expiring a switch
// never teleports a column already committed to one of the two roads.
export function passFork(s, map, e) {
  const d = s.diversion;
  if (
    !d ||
    (e.route ?? e.lane) !== 1 ||
    e.index !== map.diversion.fork ||
    !eligible(e) ||
    !diversionOpen(s)
  )
    return;
  if (d.armed) {
    d.armed = false;
    d.until = s.time + windowSeconds;
  }
  d.count++;
  e.route = map.diversion.route;
}
export function reservedSite(map, p) {
  const d = map.diversion;
  return (
    !!d &&
    Math.abs(p.x - d.x) < (d.direction === "west" ? 2.9 : 1.25) &&
    Math.abs(p.z - d.z) < 2.35
  );
}
