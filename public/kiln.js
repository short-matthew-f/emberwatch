import { battlefields as maps, indexRoads } from "./campaign.js";
import { distance } from "./game.js";
import { bendRoad, setCoast } from "./terrain.js";
import {
  startBoard,
  advanceBoard,
  planPacks,
  rescue,
  changeAt,
} from "./shift.js";

export const stageNames = ["Kilns alight", "Molten road", "Black glass"];
export const stoker = { x: 34, z: -23 };
export const great = { x: -11, z: 5, r: 4.2 };
export const cold = { x: 41, z: -23, r: 3.7 };
export const ovens = [
  great,
  cold,
  ...[
    [-26, -27],
    [-9, -23],
    [15, -8],
    [-34, 15],
    [17, 20],
  ].map(([x, z]) => ({ x, z, r: 3.55 })),
];
export const cottages = [
  [-46, -21],
  [-37, -19],
  [-31, -14],
  [-31, -3],
  [-25, 0],
  [-21, -6],
  [-3, -29],
  [5, -24],
  [11, -29],
  [23, -20],
  [5, -4],
  [23, -4],
  [-51, 15],
  [-47, 23],
  [-40, 23],
  [-46, 29],
  [-35, 30],
  [-27, 24],
  [-23, 20],
  [-4, 24],
  [5, 17],
  [26, 19],
  [37, 29],
  [49, 15],
  [51, 24],
  [50, -27],
];
const core = [42, -1],
  start = [
    [-53, 6],
    [-35, 5],
    [-22, 16],
    [-1, 17],
  ],
  south = [[23, 29], [36, 21], [42, 10], core];
const roads = [
  [
    [-53, -29],
    [-43, -29],
    [-26, -13],
    [-6, -11],
    [7, -20],
    [15, -19],
    [27, -8],
    [30, -2],
    core,
  ],
  [...start, [5, 4], [27, 5], core],
  [[2, 35], [6, 29], ...south],
  [...start, [7, 27], ...south],
  [...start, [14, 6], [27, 5], core],
].map((p) => bendRoad(p));
const routes = [
  [0, 1, 2],
  [0, 3, 2],
  [0, 4, 2],
];
export const heatRadius = 10;
function lit(s, k) {
  return k === great ? !maps[s.map].stage : k !== cold || s.stoked;
}
export function fireRate(s, b) {
  for (const k of ovens)
    if (lit(s, k) && distance(b, k) <= heatRadius)
      return k === great ? 1.55 : 1.3;
  return 1;
}
export function stoke(s, p) {
  if (s.stoked) return "The east kiln is already lit";
  if (p.dead || distance(p, stoker) > 4) return "Stand by the east bellows";
  s.stoked = true;
}
export const flowSeconds = 10;
export const end = 29;
export function front(s) {
  return s.wave === 4
    ? great.x +
        (end - great.x) *
          Math.min(1, Math.max(0, (s.time - changeAt) / flowSeconds))
    : end;
}
// Rendering, evacuation and placement all use this same cross-section.
export function halfWidth(x) {
  const u = (x - great.x) / (end - great.x);
  return (
    Math.sqrt(Math.max(0, 4 * u * (1 - u))) * (5.5 + 1.8 * Math.sin(u * 5.7))
  );
}
export function molten(s, b) {
  return (
    maps[s.map].stage === 1 &&
    b.x >= great.x &&
    b.x <= front(s) + 1e-7 &&
    Math.abs(b.z - great.z) <= halfWidth(b.x) + 0.4
  );
}
export function onGlass(b) {
  return (
    b.x >= great.x && b.x <= end && Math.abs(b.z - great.z) <= halfWidth(b.x)
  );
}
function updateStage(s) {
  advanceBoard(s, stages);
  if (s.stoked && maps[s.map].stage === 2) {
    const glass = (s.watch.glass ??= new Set());
    // A move off the cooled stream removes the bonus immediately.
    glass.clear();
    for (const b of s.builds) if (onGlass(b)) glass.add(b.id);
  }
  if (
    s.wave === 4 &&
    maps[s.map].stage === 1 &&
    s.time <= changeAt + flowSeconds + 0.1
  ) {
    for (let i = s.builds.length - 1; i >= 0; i--)
      if (molten(s, s.builds[i])) rescue(s, s.builds[i]);
  }
}
function plan(wave) {
  const detour = wave === 4 || wave === 5;
  const order = planPacks(
    wave,
    routes[wave < 4 ? 0 : wave < 6 ? 1 : 2],
    1.65,
    detour,
  );
  // Brutes and a healer escort the ram out of the short gate. The long
  // detour gets a herald instead, keeping the road under pressure.
  if (detour) {
    const fuel = [2, 2, 5, 9, 1, 2],
      bricks = [2, 2, 5, 2, 10, 1];
    for (const [i, entry] of order.queue.entries()) {
      if (entry.route === 3) entry.type = fuel[i % fuel.length];
      if (entry.route === 2) entry.type = bricks[i % bricks.length];
    }
  }
  return order;
}
export const stages = routes.map((open, stage) => {
  const map = {
    name: "Kiln Yard",
    stage,
    theme: 0,
    boss: "The Hollow King",
    capacity: 9,
    paths: roads,
    open,
    plan,
    updateStage,
    fireRate,
    roadSpeed: (e) => (e.route === 4 && e.x >= 0 && e.x <= end ? 1.45 : 1),
    perches: [],
    hill: [42, -1, 12, 12],
    hillBonus: 2,
    shelves: [],
    basins: [
      [-43, -8, 8, 7],
      [28, -31, 7, 3.7],
      [-16, 28, 9, 4.5],
    ],
    marchPace: 2.05,
    dummy: { x: 46, z: -7 },
    blockSite(b, s) {
      if (molten(s, b)) return "Molten slag · wait for black glass";
      if (ovens.some((k) => distance(k, b) < k.r + 0.6))
        return "Keep the kiln clear";
      if (distance(b, stoker) < 1.8) return "Keep the bellows clear";
      if (
        cottages.some(
          ([x, z]) => Math.abs(x - b.x) < 2.5 && Math.abs(z - b.z) < 2.1,
        )
      )
        return "Brickworks · choose open ground";
    },
    bank(p) {
      for (const k of ovens) {
        const d = distance(k, p);
        if (d >= k.r) continue;
        const a = Math.atan2(p.z - k.z, p.x - k.x);
        p.x = k.x + k.r * Math.cos(a);
        p.z = k.z + k.r * Math.sin(a);
      }
    },
  };
  setCoast(map, [
    [-37.5, 56, 56],
    [37.5, 56, 56],
  ]);
  indexRoads(map);
  return map;
});
export function startKiln(hero = 0, wave = 1) {
  return startBoard(stages, hero, wave, -5, 13);
}
