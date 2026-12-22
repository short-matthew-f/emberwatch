import { payoff } from "./trial-actions.js";
// Opt-in solo board. Registration happens only in the standalone playtest.
// All stages share route indices so a troop already marching keeps its road.
import { indexRoads } from "./campaign.js";
import { bendRoad, setCoast, inland } from "./terrain.js";
import { distance } from "./game.js";

export const mooring = { x: -39, z: 3 };
import { planPacks, startBoard, advanceBoard } from "./shift.js";
export { changeAt, scramble, changing, returnTower } from "./shift.js";
export const stageNames = ["Orchard roads", "Spring tide", "Ferry aground"];
export const landing = [9, -23];
const pier = [-46, -5],
  fork = [-30, -5],
  arch = [30, -6],
  crystal = [47, -6];
const crest = [[-19, -13], [-7, -12.5], [3, -25], landing];
const north = [[17, -26], [24, -24], [27, -18], [27, -8], arch, crystal];
const bend = [[21, 13], [25, 3], [27, -4], arch, crystal];
const roads = [
  [pier, fork, ...crest, ...north],
  [pier, fork, [-25, -2], [-19, 11], [-11, 13], [5, 17], [13, 18], ...bend],
  [[-53, -32], [-35, -29], [-13, -27], landing, ...north],
  [[37, 32], [37, 23], [49, 17], [53, 9], [53, -3], [51, -6], crystal],
  [[9, 29], [14, 25], ...bend],
].map((path) => bendRoad(path));
export const huts = [
  [-33, 10, 0],
  [-31, 16, 0],
  [-17, -6, 0],
  [25, 21, 0],
  [31, 13, 0],
  [38, 4, 1],
  [42, 11, 1],
  [49, -15, 1],
  [41, -19, 1],
];
const original = [
  [-37.5, 43, 51],
  [-32, 42, 55],
  [-25, 41, 56],
  [-19, 43, 56],
  [-12, 41, 56],
  [-9, 41, 56],
];
const washed = [
  [-37.5, -2, 51],
  [-32, -6, 55],
  [-27, -10, 56],
  [-23, -9, 56],
  [-17, -1, 56],
  [-13, 14, 56],
  [-11, 24, 56],
  [-9, 34, 56],
];
const shore = [
  [-7, 41, 56],
  [-5, 46, 56],
  [1, 42, 56],
  [11, 41, 56],
  [18, 38, 56],
  [23, 32, 56],
  [27, 23, 56],
  [29, 11, 56],
  [30, -30, 54],
  [33, -34, 42],
  [37.5, -37, 37.2],
];
// A row-only clamp can throw a hero sideways across the whole bay when
// crossing an almost horizontal shoreline. Project to its nearest segment.
function dryShore(map, p, margin) {
  let best = Infinity,
    nearest;
  const rows = map.profile;
  for (let i = 1; i < rows.length; i++) {
    const [z, w, e] = rows[i - 1],
      [v, l, r] = rows[i];
    for (const side of [-1, 1]) {
      const x = side === 1 ? e : -w,
        dx = (side === 1 ? r : -l) - x,
        dz = v - z;
      const t = Math.max(
        0,
        Math.min(1, ((p.x - x) * dx + (p.z - z) * dz) / (dx * dx + dz * dz)),
      );
      const bx = x + t * dx,
        bz = z + t * dz;
      const d = Math.hypot(bx - p.x, bz - p.z);
      if (d < best) {
        best = d;
        const scale = (margin * side) / Math.hypot(dx, dz);
        nearest = { x: bx - dz * scale, z: bz + dx * scale };
      }
    }
  }
  return { safe: best >= margin && inland(map, p.x, p.z), nearest };
}
export const stages = [0, 1, 2].map((stage) => {
  const map = {
    name: "Ferry Landing",
    stage,
    theme: 0,
    boss: "The Hollow King",
    capacity: 9,
    paths: roads,
    plan,
    updateStage,
    open: [
      [0, 1],
      [1, 2],
      [1, 3, 4],
    ][stage],
    hillBonus: 6,
    perches: [],
    hill: [0, 0, 15, 11],
    shelves: [],
    basins: stage ? [] : [[-18, -27, 10, 5]],
    marchPace: 2.05,
    dummy: { x: 39, z: -10 },
    bank(p) {
      const { safe, nearest } = dryShore(this, p, 0.45);
      if (!safe) Object.assign(p, nearest);
    },
    blockSite(b) {
      if (!dryShore(this, b, 1.05).safe) return "Water · move farther inland";
      if (
        huts.some(
          ([x, z]) => Math.abs(b.x - x) < 2.6 && Math.abs(b.z - z) < 2.3,
        )
      )
        return "Cottage · choose open ground";
      if (distance(b, mooring) < 2) return "Keep the mooring clear";
      if (Math.abs(b.x - 30) < 1.3 && Math.abs(b.z + 6) < 3)
        return "Keep the fish arch clear";
    },
  };
  setCoast(map, [...(stage ? washed : original), ...shore]);
  indexRoads(map);
  return map;
});

function plan(wave) {
  return planPacks(
    wave,
    wave < 4 ? [1, 0] : wave < 6 ? [1, 2] : [1, 3, 4],
    1.4,
  );
}
export function startFerry(hero = 0, wave = 1) {
  return startBoard(stages, hero, wave, -7, 2);
}
function updateStage(s) {
  advanceBoard(s, stages);
  if (s.cutWave === s.wave && s.holdBoat) {
    const boat = s.enemies.find(
      (e) => e.route === 2 && e.x < landing[0] - 2 && e.hp > 0,
    );
    if (boat) {
      boat.root = Math.max(boat.root || 0, 8);
      s.holdBoat = false;
      s.watch.wake = { x: boat.x, z: boat.z, until: s.time + 11 };
      payoff(s, boat, "Undertow · 11s", 0x59ecff, 1, 12);
    }
  }
  const wake = s.watch.wake;
  if (wake?.until > s.time)
    for (const e of s.enemies)
      if (e.route === 2 && distance(e, wake) < 12) {
        e.slow = Math.max(e.slow, 2);
        e.exposed = Math.max(e.exposed || 0, 10);
      }
}
export function cutRope(s, p) {
  if (
    s.phase !== "Battle" ||
    s.wave < 4 ||
    s.wave > 5 ||
    s.cutWave === s.wave ||
    p.dead
  )
    return "Cut once during waves 4 and 5";
  if (distance(p, mooring) > 4) return "Stand by the west mooring";
  if (
    !s.enemies.some((e) => e.route === 2 && e.x < landing[0] - 2) &&
    !s.round.plan.queue
      .slice(s.round.plan.total - s.left)
      .some((o) => o.route === 2)
  )
    return "All boats have landed";
  s.cutWave = s.wave;
  // Stop only the next incoming craft. The orchard road stays active.
  s.holdBoat = true;
}
