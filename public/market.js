import { battlefields as maps, indexRoads } from "./campaign.js";
import { setCoast } from "./terrain.js";
import {
  startBoard,
  changing,
  advanceBoard,
  changeAt,
  rescue,
} from "./shift.js";
import { blocks, crossed, streets, onRoof, gap } from "./market-layout.js";
import { formations } from "./formations.js";

export const stageNames = ["Market day", "First breach", "Second breach"];
export const lockAt = 5,
  runAt = 5.75,
  retreat = 12;
export const waveNames = [
  "Market day",
  "Cross traffic",
  "Shield tax",
  "First collection",
  "Bailiffs",
  "Second collection",
  "Double levy",
  "Closing bell",
];
// The first two packs on a change wave use existing streets. X and Y
// get their first arrivals only after the breach and a short response window.
const turns = [
  [0, 2, 1, 3, 0, 2],
  [1, 3, 0, 2, 3, 1, 0],
  [3, 0, 1, 2, 0, 3, 2, 1],
  [0, 2, 4, 1, 3, 4, 0, 2],
  [4, 0, 3, 4, 2, 1, 4, 3, 0],
  [1, 4, 5, 0, 2, 4, 3, 5, 4, 0],
  [4, 5, 0, 1, 5, 4, 3, 2, 0, 5, 4],
  [4, 5, 1, 0, 3, 2, 4, 5, 0, 2, 4, 5],
];
// A collector's escort comes down each new street. Keep the other
// avenues active while the player chases their stolen defense.
const escort = [2, 2, 5, 9, 1, 1],
  levy = [2, 9, 1, 5, 1, 1];
const pressure = [2, 2.2, 2.2, 2.08, 1.53, 1.68, 1.58, 1.43];
const light = [0, 0, 1, 0, 0, 1],
  runners = [1, 0, 1, 1, 0, 1],
  guard = [2, 0, 0, 5, 1, 0],
  raid = [9, 0, 1, 0, 1, 1];
const packs = [
  [light],
  [light, runners],
  [guard, light, levy],
  [raid, light, escort, raid, levy, escort, raid, light],
  ["column", raid, guard, light],
  [guard, raid, escort, light, guard, raid, "demolition", escort, guard, raid],
  ["column", "demolition", raid, guard],
  [guard, "demolition", raid, "column"],
];
function plan(wave) {
  const queue = [],
    routes = turns[wave - 1],
    order = packs[wave - 1];
  for (const [i, route] of routes.entries()) {
    const pack = order[i % order.length],
      formation = typeof pack === "string" ? pack : null;
    const types = formation ? formations[formation].troops : pack;
    const seconds = 58 / routes.length;
    for (const [rank, t] of types.entries()) {
      const boss = wave === 8 && i === 6 && !rank;
      queue.push({
        type: boss ? 3 : t,
        route,
        lane: route,
        health: boss ? 1 : pressure[wave - 1],
        gap: seconds * (rank === 5 ? 0.6 : 0.08),
        ...(formation && !boss ? { formation, rank } : {}),
      });
    }
  }
  return { queue, total: queue.length, finale: 0 };
}
export function richest(s) {
  return s.builds.reduce(
    (a, b) =>
      !a || b.spent > a.spent || (b.spent === a.spent && b.id < a.id) ? b : a,
    null,
  );
}
export function mark(s) {
  const route = 4 + maps[s.map].stage;
  const b = richest(s),
    [x, z] = streets[route][0];
  return { route, x, z, tx: b?.x ?? 0, tz: b?.z ?? 0, id: b?.id };
}
export function collectorPosition(mark, time) {
  const advance = Math.min(1, Math.max(0, (time - runAt) / (changeAt - runAt)));
  const t =
    time < changeAt
      ? advance * advance
      : 1 - Math.min(1, (time - changeAt) / retreat);
  return {
    x: mark.x + (mark.tx - mark.x) * t,
    z: mark.z + (mark.tz - mark.z) * t,
  };
}
function blockSite(p) {
  const b = this.blocks.find(
    (b) => Math.abs(p.x - b.x) < 3.2 && Math.abs(p.z - b.z) < 2.86,
  );
  if (b && !onRoof(b, p))
    return b.roof
      ? "Aim at the gold roof"
      : b.kind === "stall"
        ? "Market stall · choose open ground"
        : "Building · choose open ground";
}
function bank(p) {
  for (const b of this.blocks) {
    const dx = p.x - b.x,
      dz = p.z - b.z;
    const w = 2.55 - Math.abs(dx),
      h = 2.17 - Math.abs(dz);
    if (w > 0 && h > 0) {
      if (w < h) p.x += Math.sign(dx || 1) * w;
      else p.z += Math.sign(dz || 1) * h;
    }
  }
}
function roof(x, z) {
  return this.blocks.find((b) => onRoof(b, { x, z }))?.top ?? 0;
}
function pickRoof(p, slope = 0.75) {
  const b = this.blocks.find(
    (b) =>
      b.roof &&
      Math.abs(p.x - b.x) < 2.33 &&
      Math.abs(p.z - b.z + slope * b.top) < 2.06,
  );
  if (b) Object.assign(p, { x: b.x, z: b.z, y: b.top });
  return p;
}
export function street(m) {
  const a = [m.x, m.z],
    b = [m.tx, m.tz],
    goal = [0, 0];
  // A column passing the crystal must stop there, even if the thief
  // continues on to a bait tower on the opposite side of the square.
  if (gap(a, b, { x: 0, z: 0 }) < 2.1 || Math.hypot(m.tx, m.tz) < 2.1)
    return [a, goal];
  return [a, b, goal];
}
export function board(stage, paths, standing) {
  const b = { ...stages[stage], paths, blocks: standing };
  indexRoads(b);
  return b;
}
function release(s) {
  const m = s.collector;
  if (!m?.loot) return;
  s.hand.push(m.loot);
  delete m.loot;
}
export function intercept(s, p) {
  const m = s.collector;
  if (!m?.loot || s.phase !== "Battle" || p.dead)
    return "Wait for the Collector to grab a tower";
  const pos = collectorPosition(m, s.time);
  if (Math.hypot(pos.x - p.x, pos.z - p.z) > 6)
    return "Get within the gold ring to knock it loose";
  s.watch.recovered = m.loot.id;
  release(s);
  m.caught = s.time;
  s.fx.push({ ...pos, r: 3, color: 0xffda68 });
}
export const canBait = (s) =>
  s.phase === "Battle" && changing(s) && s.time < lockAt && !s.collector;
function updateStage(s) {
  if (changing(s)) {
    if (!s.collector && s.time >= lockAt - 1e-6) s.collector = mark(s);
    if (s.time >= changeAt - 1e-8) {
      const m = s.collector;
      const target = s.builds.find((b) => b.id === m.id);
      if (target) {
        m.loot = target;
        s.builds.splice(s.builds.indexOf(target), 1);
      }
      const path = street(m);
      const lost = s.board.blocks.filter(
        (b) => crossed(path, b) || gap([m.x, m.z], [m.tx, m.tz], b) < 4.35,
      );
      const paths = s.board.paths.slice();
      paths[m.route] = path;
      const prior = s.board;
      s.board = board(
        prior.stage + 1,
        paths,
        prior.blocks.filter((b) => !lost.includes(b)),
      );
      for (const b of [...s.builds])
        if (prior.roof(b.x, b.z) && !s.board.roof(b.x, b.z)) rescue(s, b);
      s.fx.push({ x: m.tx, z: m.tz, r: 3.5, color: 0xfa994c });
    }
  }
  advanceBoard(s, stages);
  if (s.collector && s.time >= changeAt + retreat - 1e-8) {
    if (s.collector.loot) s.held = s.collector.loot;
    delete s.collector;
  }
}
function endWave(s) {
  release(s);
  if (s.held) s.hand.push(s.held);
  delete s.held;
  delete s.collector;
}
export const stages = stageNames.map((_, stage) => {
  const map = {
    name: "Market Cross",
    stage,
    theme: 0,
    paths: streets,
    boss: "The Hollow King",
    plan,
    updateStage,
    endWave,
    canBait,
    bank,
    blockSite,
    blocks,
    roof,
    pickRoof,
    capacity: 9,
    shelves: [],
    perches: [],
    basins: [],
    hillBonus: 4,
    marchPace: 1.32,
    dummy: { x: 5, z: -5 },
  };
  setCoast(map, [
    [-36, 54, 54],
    [36, 54, 54],
  ]);
  indexRoads(map);
  return map;
});
export function startMarket(hero = 0, wave = 1) {
  const s = startBoard(stages, hero, wave, 3, 4);
  const stage = maps[s.map].stage;
  s.board = board(
    stage,
    streets,
    blocks.filter(
      (b) => !streets.slice(4, 4 + stage).some((path) => crossed(path, b)),
    ),
  );
  return s;
}
