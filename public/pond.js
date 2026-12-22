import { battlefields as maps, indexRoads } from "./campaign.js";
import { bendRoad, setCoast } from "./terrain.js";
import { distance } from "./game.js";
import { startBoard, advanceBoard, planPacks, rescue } from "./shift.js";

import { siegePacks } from "./trial-siege.js";
export const stageNames = ["Mill road", "The empty lake", "Drowned parish"];
export const mill = { x: 22, z: 12 },
  winch = { x: 27, z: 10 },
  church = { x: 5, z: 11 },
  door = { x: 9, z: 11 };
export const dam = { x: 30, z: 17 },
  rupture = 4.4,
  impact = 5.4;
export const ruins = [
  [-23, 3],
  [-17, 4],
  [-27, 8],
  [-17, 13],
  [1, -3],
  [13, 3],
  [13, 15],
  [-4, 17],
];
export const houses = [
  [-36, 18],
  [-33, 24],
  [49, -26],
  [55, -22],
  [49, -19],
  [57, -13],
  [49, 31],
  [55, 24],
  [58, 15],
];
export const lake = { x: -4, z: 0, w: 35, d: 24 };
const a = [-59, -20],
  b = [-8, -38],
  core = [42, -11];
const roads = [
  [
    a,
    [-47, -17],
    [-51, 7],
    [-39, 27],
    [-17, 34],
    [10, 34],
    [31, 33.75],
    [46, 22.5],
    [55, 12],
    [54, -6],
    core,
  ],
  [b, [-7, -31], [12, -30], [28, -34], [42, -30], [42, -18], core],
  [a, [-45, -15], [-29, -9], [4, -10], [25, -6], core],
  [[door.x, door.z], [22, 4], [34, -4], core],
  [[-42, 38], core],
].map((p) => bendRoad(p));
const routes = [
  [0, 1, 4],
  [1, 2],
  [1, 2, 3],
];
export const airways = [[a, core], roads[4]];
export function startPond(hero = 0, wave = 1) {
  return startBoard(stages, hero, wave, 28, 9);
}
function plan(wave) {
  const round = planPacks(
    wave,
    wave < 4 ? [1, 0] : wave < 6 ? [1, 2] : [1, 2, 3],
    1.8,
  );
  // Only the forest column is in motion at either handover.
  for (const [i, e] of round.queue.entries()) {
    if (e.formation) continue;
    if (wave <= 3 && i % 12 === 10) {
      e.type = 7;
      e.route = 0;
    }
    if (wave <= 3 && (i % 12 === 3 || i % 12 === 4)) {
      e.type = 7;
      e.route = 4;
      e.lane = 2;
    }
    if (e.route === 2 && i % 6 === 1) e.type = 2;
    if (e.route === 3) e.type = [9, 0, 1, 0, 1, 4][i % 6];
  }
  for (const e of round.queue)
    if (e.type !== 3)
      e.health *= [1, 1.12, 1.18, 1.24, 1.18, 1.1, 0.95, 0.81][wave - 1];
  if (wave >= 4 && wave <= 7) {
    const route = wave < 6 ? 2 : 3;
    siegePacks(round, roads[route], route, route - 1);
  }
  return round;
}
export function spill(p) {
  const dx = p.x - dam.x,
    dz = p.z - dam.z;
  return { along: 0.6 * dx + 0.8 * dz, across: 0.8 * dx - 0.6 * dz };
}
export function washed(p) {
  const { along, across } = spill(p);
  return along >= -1 && Math.abs(across) < 3.8;
}
function inLake(p, margin = 0) {
  return (
    Math.hypot((p.x - lake.x) / (lake.w + margin), p.z / (lake.d + margin)) <
      1 && Math.hypot((p.x + 8) / (7 - margin), (p.z + 1) / (6 - margin)) > 1
  );
}
function bank(p) {
  // Timber walks join the raised island to both shores before drawdown.
  if (!this.stage && inLake(p)) {
    if (Math.abs(p.z + 1) < 2.6)
      p.z = -1 + Math.sign(p.z + 1) * Math.min(1.45, Math.abs(p.z + 1));
    else if (Math.hypot(p.x + 8, p.z + 1) < 11) {
      const a = Math.atan2((p.z + 1) / 6, (p.x + 8) / 7);
      p.x = -8 + 7 * Math.cos(a);
      p.z = -1 + 6 * Math.sin(a);
    } else {
      const a = Math.atan2(p.z / lake.d, (p.x - lake.x) / lake.w);
      p.x = lake.x + lake.w * Math.cos(a);
      p.z = lake.d * Math.sin(a);
    }
  }
  if (this.stage && washed(p)) pushOff(p);
}
function pushOff(p) {
  const { across } = spill(p);
  const shift = (across < 0 ? -4 : 4) - across;
  p.x += 0.8 * shift;
  p.z -= 0.6 * shift;
}
function blockSite(p, s) {
  const { along, across } = spill(p);
  if (!this.stage && inLake(p, 0.86)) return "Deep water · use the island";
  if (Math.abs(along) < 2 && Math.abs(across) < 10) return "Dam foundations";
  if ((this.stage || (s.wave === 4 && s.time >= impact - 1e-6)) && washed(p))
    return "Bridge gone · stay clear of the torrent";
  if (
    this.stage &&
    ruins.some(([x, z]) => Math.abs(p.x - x) < 2.25 && Math.abs(p.z - z) < 1.96)
  )
    return "Ruins · choose clear mud";
  if (distance(p, mill) < 4 || distance(p, winch) < 1.65)
    return "Keep the mill clear";
  if (distance(p, church) < 3.95 || distance(p, door) < 1.9)
    return "Keep the church doors clear";
  if (
    houses.some(
      ([x, z]) => Math.abs(p.x - x) < 2.65 && Math.abs(p.z - z) < 2.25,
    )
  )
    return "Cottage · choose open ground";
}
export const sailsOn = (s) =>
  s.phase === "Battle" && s.sailWave === s.wave && s.time < s.sailEnd;
export const shut = (s) =>
  s.phase === "Battle" && s.doorWave === s.wave && s.time < s.doorEnd;
export function operatePond(s, p) {
  if (s.phase !== "Battle" || p.dead) return "Use during battle";
  if (s.wave <= 3) {
    if (distance(p, winch) > 5) return "Stand at the mill winch";
    if (s.sailWave === s.wave) return "Sails already used this wave";
    s.sailWave = s.wave;
    delete s.sailEnd;
    return;
  }
  if (maps[s.map].stage !== 2) return "The parish is still sealed";
  if (distance(p, door) > 5) return "Stand by the church doors";
  if (s.doorWave === s.wave) return "Doors already braced this wave";
  // Delay only future church spawns. Keep other arrivals on their absolute
  // times, even when the held pack now overlaps the following column.
  const { queue, total } = s.round.plan,
    first = total - s.left;
  // The spawn clock rounds each gap separately. Preserve the exact ticks
  // it would consume, including fractional gaps and floating-point tails.
  const dt = 0.05;
  let ticks = 0,
    gap = s.next;
  const pending = queue.slice(first).map((entry) => {
    do {
      ticks++;
      gap -= dt;
    } while (gap > 0);
    gap = entry.gap;
    return { entry, at: ticks + (entry.route === 3 ? 8 / dt : 0) };
  });
  if (!pending.some((o) => o.entry.route === 3))
    return "The last column is already out";
  const occupied = new Set(
    pending.filter((o) => o.entry.route !== 3).map((o) => o.at),
  );
  for (const o of pending)
    if (o.entry.route === 3) {
      while (occupied.has(o.at)) o.at++;
      occupied.add(o.at);
    }
  pending.sort((a, b) => a.at - b.at);
  const seconds = (ticks) => ticks * dt - 1e-8;
  s.next = seconds(pending[0].at);
  pending.forEach(({ entry, at }, i) => {
    queue[first + i] = entry;
    if (i + 1 < pending.length) entry.gap = seconds(pending[i + 1].at - at);
  });
  s.doorWave = s.wave;
  s.doorEnd = s.time + 8;
}
function updateStage(s, hit) {
  if (s.wave === 4 && s.time >= impact - 1e-6 && maps[s.map].stage === 0) {
    for (let i = s.builds.length - 1; i >= 0; i--)
      if (washed(s.builds[i])) rescue(s, s.builds[i]);
    for (const p of s.players) if (washed(p)) pushOff(p);
  }
  advanceBoard(s, stages);
  if (
    s.sailWave === s.wave &&
    !s.sailEnd &&
    s.enemies.some((e) => e.type === 7 && e.hp > 0 && distance(e, mill) < 15)
  )
    s.sailEnd = s.time + 12;
  if (sailsOn(s))
    for (const e of s.enemies) {
      if (e.type === 7 && e.hp > 0 && distance(e, mill) < 15) {
        hit(s, s.players[0], e, e.max * 3);
        s.fx.push({ x: e.x, z: e.z, color: 0xffdf8a, r: 2 });
      }
    }
}
export const stages = routes.map((open, stage) => {
  const map = {
    stage,
    open,
    name: "Mill Pond",
    theme: 0,
    boss: "The Hollow King",
    paths: roads,
    capacity: 9,
    plan,
    updateStage,
    bank,
    blockSite,
    basins: [],
    perches: [],
    hill: [-8, -1, 5, 4],
    hillBonus: 4,
    shelves: [],
    marchPace: stage === 0 ? 2.3 : 2.12,
    dummy: { x: 45, z: -16 },
  };
  setCoast(map, [
    [-41.5, 62, 62],
    [41.5, 62, 62],
  ]);
  indexRoads(map);
  return map;
});
