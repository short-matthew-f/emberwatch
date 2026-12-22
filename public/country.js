import { payoff } from "./trial-actions.js";
import { battlefields as maps, indexRoads } from "./campaign.js";
import { startBoard, advanceBoard, planPacks } from "./shift.js";
import { setCoast } from "./terrain.js";
import { distance } from "./game.js";
import {
  hearthBook,
  dyeBook,
  groves,
  homes,
  cloths,
  vats,
  halls,
  lamps,
} from "./country-layout.js";

const scale = hearthBook.width / 120,
  dyeScale = dyeBook.width / 120;
export const ropes = [-1, 1].flatMap((side) =>
  [-1, 1].map((end) => ({ x: side * 22 * scale, z: end * 17 * scale })),
);
export const screens = cloths.map((c) => ({
  ...c,
  x: c.x * dyeScale,
  z: c.z * dyeScale,
}));
const nearProp = (list, x, z, w, d = w) =>
  list.some(([u, v]) => Math.abs(u - x) < w && Math.abs(v - z) < d);
function hearthSite(p) {
  const x = p.x / scale,
    z = p.z / scale;
  if (Math.abs(x) < 19 && !(this.stage === 2 && Math.abs(z - 4) < 2.6))
    return "Ravine · build on either bank";
  if (nearProp(homes, x, z, 3.5, 3.2)) return "Cottage · choose open grass";
  if (groves.some(([u, v, h]) => Math.hypot(u - x, v - z) < h * 0.33 + 0.85))
    return "Trees · choose open grass";
  if (ropes.some((r) => distance(r, p) < 2.8))
    return "Keep the rope landing clear";
}
function hearthBank(p) {
  if (p.ride) return;
  const z = p.z / scale;
  if (this.stage === 2 && Math.abs(z - 4) < 3) return;
  if (Math.abs(p.x) < 19 * scale) {
    // On the new crossing, hold the player on the bridge until they reach a bank.
    if (this.stage === 2 && Math.abs(p.x) < 18 * scale)
      p.z = Math.max(1, Math.min(7, z)) * scale;
    else p.x = Math.sign(p.x || 1) * 19 * scale;
  }
}
export function rideRope(s, p) {
  if (p.dead || p.ride) return "Wait for the landing";
  const r = ropes.find((o) => distance(p, o) < 6.5);
  if (!r) return "Stand by a gold rope post";
  if (
    s.phase === "Battle" &&
    s.forkUntil > s.time &&
    s.watch.relay !== s.forkUntil
  ) {
    s.watch.relay = s.forkUntil;
    p.dash = 0;
    p.skill = 0;
    p.mana = Math.min(100, p.mana + 25);
    payoff(s, r, "Relay · Skill and dash ready", 0xffe079);
  }
  p.ride = { from: r.x, z: r.z, progress: 0 };
  p.x = r.x;
  p.z = r.z;
}
function ride(p, dt) {
  const r = p.ride;
  r.progress = Math.min(1, r.progress + dt / 1.25);
  p.x = r.from * Math.cos(Math.PI * r.progress);
  p.z = r.z;
  if (r.progress === 1) delete p.ride;
}
function onLeak(s, e) {
  if (e.crossed || e.route > 3) return;
  e.crossed = true;
  e.route = maps[s.map].goals[e.route] === maps[s.map].core ? 4 : 5;
  e.index = 1;
  s.fx.push({ x: e.x, z: e.z, r: 3, color: 0xffb85d });
}
function hearthPlan(wave) {
  const plan = planPacks(wave, [0, 1, 2], 1.2);
  for (const [i, e] of plan.queue.entries()) {
    // The north column uses the same six slots regardless of the chosen exit.
    if (e.route === 2) e.fork = true;
    e.health =
      e.type === 3
        ? 1
        : [0.93, 1.21, 1.25, 1.18, 1.27, 1.26, 1.16, 1.03][wave - 1];
    if (i % 18 === 12 && wave > 2 && !e.formation) e.type = 2;
  }
  return plan;
}
// Read the same ordered queue used for spawning. Round up each gap the way
// the 20 Hz countdown does. Decide exactly once per group, at first arrival.
export function fork(s) {
  if (!s.round || !s.left) return;
  const q = s.round.plan.queue;
  let delay = s.next;
  for (let i = q.length - s.left; i < q.length; i++) {
    if (q[i].fork && i % 6 === 0)
      return { index: i, delay, route: s.players[0].x < 0 ? 3 : 2 };
    delay += Math.ceil(q[i].gap * 20 - 1e-8) / 20;
  }
}
function updateHearth(s) {
  advanceBoard(s, hearthStages);
  if (s.time < 0.1) delete s.forkUntil;
  if (s.next > 0.05 || !s.left) return;
  const q = s.round.plan.queue,
    i = q.length - s.left;
  if (i % 6 || !q[i].fork) return;
  const route = s.players[0].x < 0 ? 3 : 2;
  for (let j = i; j < i + 6; j++) q[j].route = route;
  s.forkTarget = route;
  s.forkUntil = s.time + 3;
}
function dyeBank(p) {
  const x = p.x / dyeScale,
    z = p.z / dyeScale;
  if (x <= 2 || x >= 10) return;
  const bridge = [-18, 0, 17].find((v) => Math.abs(z - v) <= 2.6);
  if (bridge === undefined) p.x = (x < 6 ? 2 : 10) * dyeScale;
}
function dyeSite(p, s) {
  const x = p.x / dyeScale,
    z = p.z / dyeScale;
  if (x > 0.1 && x < 11.9) return "Canal · build on the drying decks";
  if (nearProp(vats, x, z, 4, 4.1)) return "Dye vat · choose open ground";
  if (nearProp(halls, x, z, 3.6, 3.3) || nearProp(lamps, x, z, 1.45))
    return "Keep the works clear";
  if (
    s.screens?.some(
      (c) => Math.abs(c.x - p.x) < 5.7 && Math.abs(c.z - p.z) < 2.5,
    )
  )
    return "Hanging cloth · cut it down first";
}
function dyePlan(wave) {
  const plan = planPacks(wave, [0, 3, 1, 2], 1.16);
  for (const [i, e] of plan.queue.entries()) {
    e.lane = [0, 1, 1, 2][e.route];
    if (wave === 5 && i % 12 === 1) e.type = 4;
    e.health =
      e.type === 3
        ? 1
        : [1.17, 1.47, 1.57, 1.48, 1.66, 1.67, 1.53, 1.42][wave - 1];
  }
  return plan;
}
export function nextScreen(s, p) {
  let target,
    best = 8;
  for (const c of s.screens ?? []) {
    const d = distance(c, p);
    if (d < best) {
      best = d;
      target = c;
    }
  }
  return target;
}
export function cutScreen(s, p) {
  if (p.dead) return "Wait to respawn";
  if (!s.screens) return "The halls are clear";
  if (s.cutWave === s.wave) return "One cloth per wave";
  const c = nextScreen(s, p);
  if (!c) return "Move within 8 of a cloth rack";
  s.cutWave = s.wave;
  s.dyePool = {
    x: c.x,
    z: c.z,
    wave: s.wave,
    until: Infinity,
  };
  (s.cutIds ??= []).push(c.id);
  s.screens.splice(s.screens.indexOf(c), 1);
  s.fx.push({ x: c.x, z: c.z, r: 3, color: 0xffc178 });
}
// A rank of cloth hides the lane alongside it. A hero inside the shroud
// scouts for nearby defenses. Traps and adjacent attackers can always engage.
function covered(s, e) {
  return s.screens.some(
    (c) => Math.abs(e.x - c.x) < 8.5 && Math.abs(e.z - c.z) < 10.6,
  );
}
export function hidden(s, e) {
  return (
    !(e.inkedUntil > s.time) &&
    !!s.screens &&
    s.players.every(p=>p.dead || p.offline || distance(e,p)>9) &&
    covered(s, e)
  );
}
export function visible(s, eye, target) {
  if (!s.screens) return true;
  if (distance(eye, target) <= 4.5) return true;
  // Enemy archers cannot acquire a screened defense from outside, either.
  if (target.owner !== undefined ? covered(s, target) : hidden(s, target))
    return false;
  return !s.screens.some((c) => {
    if ((eye.z - c.z) * (target.z - c.z) >= 0) return false;
    const x = eye.x + ((target.x - eye.x) * (c.z - eye.z)) / (target.z - eye.z);
    return Math.abs(x - c.x) < 4.8;
  });
}
function updateDye(s) {
  const pool = s.dyePool;
  if (pool?.wave === s.wave && pool.until > s.time) {
    for (const e of s.enemies)
      if (distance(e, pool) < 14) {
        e.inkedUntil = s.time + 7;
        e.exposed = Math.max(e.exposed || 0, 7);
        if (!s.watch.ink) {
          pool.until = s.time + 20;
          s.watch.ink = true;
          payoff(s, e, "Stained · +25% damage", 0xf399ff);
        }
      }
  }
  if (s.wave === 5 && s.screens) {
    for (let i = s.screens.length - 1; i >= 0; i--)
      if (s.time >= s.screens[i].start + 1.95) s.screens.splice(i, 1);
    if (s.time >= 20 - 1e-8) delete s.screens;
  }
  advanceBoard(s, dyeStages);
}
function buildStages(book) {
  const twin = book === hearthBook;
  return book.stages.map((layout, stage) => {
    const paths = layout.paths.map((l) => l.path.map(([x, z]) => [x, z]));
    if (twin && stage === 2) paths.push([...paths[4]].reverse());
    const [x, z] = layout.crystals[1].map((n) => (n * book.width) / 120);
    const m = {
      name: book.name,
      stage,
      theme: 0,
      paths,
      coreRoute: 0,
      spire: { x, z },
      capacity: 10,
      perches: [],
      basins: [],
      shelves: [],
      boss: "The Hollow King",
      dummy: { x: 0, z: 0 },
      marchPace: twin ? (stage ? 1.8 : 2.45) : 2.25,
      plan: twin ? hearthPlan : dyePlan,
      updateStage: twin ? updateHearth : updateDye,
      changeWave: twin ? [4, 6, Infinity][stage] : stage ? Infinity : 5,
      changeTime: twin ? 8 : 20,
      blockSite: twin ? hearthSite : dyeSite,
      ...(twin
        ? { bank: hearthBank, ride, ...(stage === 2 ? { onLeak } : {}) }
        : { visible, bank: dyeBank }),
    };
    setCoast(m, [
      [-book.depth / 2, book.width / 2, book.width / 2],
      [book.depth / 2, book.width / 2, book.width / 2],
    ]);
    indexRoads(m);
    m.sites[1].max = 1000;
    return m;
  });
}
export const hearthStages = buildStages(hearthBook),
  dyeStages = buildStages(dyeBook);
export function startHearth(hero = 0, wave = 1) {
  const s = startBoard(hearthStages, hero, wave, -29, -18);
  // Two basic + two secondary defenses, even for the costliest pairing.
  s.gold += 20;
  s.spire = 1000;
  return s;
}
export function startDye(hero = 0, wave = 1) {
  const s = startBoard(dyeStages, hero, wave, 20, -8);
  s.spire = 1000;
  if (wave <= 5) s.screens = screens.slice();
  return s;
}
