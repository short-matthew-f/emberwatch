import { addEruption } from "./eruption.js";
import { payoff } from "./trial-actions.js";
import { trials } from "./trial-list.js";
import {
  useWonder,
  divert,
  beforeShift,
  afterShift,
  rappel,
} from "./wonders.js";
import { atlas } from "./atlas-maps.js";
import { battlefields as maps, indexRoads } from "./campaign.js";
import { setCoast } from "./terrain.js";
import { distance } from "./game.js";
import { advanceBoard, changing, startBoard, planPacks } from "./shift.js";
import { land, dikes, saltTurns, saltRoads } from "./coast-land.js";

import { siegePacks } from "./trial-siege.js";
export const coastIds = trials.slice(6).map(([id]) => id);
export const books = atlas.slice(3);
const keys = ["hp", "spire", "ward", "east", "cape"];
const colors = ["#8afaff", "#ffb2df", "#ffda86", "#bbff96", "#dabaff"];
const settings = [
  // setup, capacity, march speed, enemy health by wave
  [265, 12, 4.9, [0.84, 1.12, 1.2, 1.1, 1.29, 1.14, 1.08, 1.04]],
  [190, 10, 2.7, [1.16, 1.52, 1.6, 1.64, 1.92, 1.63, 1.58, 1.5]],
  [245, 12, 3.9, [0.96, 1.25, 1.4, 1.25, 1.43, 1.45, 1.46, 1.35]],
  [245, 12, 3.35, [1.05, 1.18, 1.23, 1.28, 1.48, 1.34, 1.4, 1.29]],
  [235, 12, 2, [1.06, 1.4, 1.52, 1.37, 1.54, 1.46, 1.27, 1.19]],
  [200, 10, 2.5, [1.45, 2.1, 2.4, 2.05, 2.56, 2.76, 3.12, 3.42]],
  [200, 10, 3.6, [1.1, 1.5, 1.65, 1.52, 1.85, 1.6, 1.68, 1.66]],
  [155, 8, 2.55, [1.5, 2.35, 2.72, 2.6, 2.92, 2.72, 2.8, 2.5]],
  [210, 10, 2.55, [1.1, 1.45, 1.55, 1.4, 1.6, 1.24, 1.35, 1.28]],
  [200, 10, 3.25, [1.16, 1.56, 1.74, 1.58, 1.95, 1.88, 2.04, 2.05]],
  [155, 8, 3.2, [1.52, 2.1, 2.48, 2.26, 2.55, 2.27, 2.35, 2.36]],
  [200, 10, 3.2, [1.1, 1.45, 1.6, 1.45, 1.62, 1.53, 1.65, 1.68]],
];
import { earn } from "./economy.js";
const stagesById = new Map();
export function coastStages(id) {
  if (stagesById.has(id)) return stagesById.get(id);
  const index = coastIds.indexOf(id),
    book = books[index],
    [, capacity, pace] = settings[index];
  const stages = book.stages.map((layout, stage) => {
    const paths = layout.paths.map((l) => l.path.map(([x, z]) => [x, z]));
    if (id === "roundhouse") {
      const siding = [
        [-28, -28],
        [-25, -17],
        [-25, 17],
        [-12, 22],
        [5, 18],
        [16, 6],
      ].map(([x, z]) => [(x * book.width) / 120, (z * book.depth) / 80]);
      paths.push([paths[0][0], ...siding, paths[0].at(-1)]);
    }
    // The fair's branch forks on A. Never spawn at the fork.
    if (id === "fair" && stage)
      paths[4] = [...paths[0].slice(0, -2), ...paths[4]];
    if (id === "harvest" && stage === 2) {
      // Twelve independent files keep the formation spread until the farm.
      paths.length = 0;
      for (let i = 0; i < 12; i++) {
        const z = -11 + i * 2.5;
        paths.push(
          [[-58, z], [24, z], [44, z], layout.crystals[+(i >= 6)]].map(
            ([x, z]) => [x * 1.75, z * 1.75],
          ),
        );
      }
    }
    if (id === "pans" && !stage)
      paths.splice(0, paths.length, ...saltRoads(book));
    const objectives = layout.crystals.flatMap((pos, i) => {
      if (!pos) return [];
      const point = {
        x: (pos[0] * book.width) / 120,
        z: (pos[1] * book.depth) / 80,
      };
      return [
        {
          point,
          key: keys[i],
          number: i + 1,
          name: "Crystal " + (i + 1),
          max: 1000,
          color: colors[i],
        },
      ];
    });
    const map = {
      name: book.name,
      theme: 0,
      trial: id,
      stage,
      capacity,
      paths,
      objectives,
      coreRoute: 0,
      fronts: Math.max(
        paths.length,
        ...book.stages.map((l) => l.paths.length),
        id === "harvest" ? 12 : 0,
      ),
      perches: [],
      basins: [],
      shelves: [],
      boss:
        id === "light"
          ? "The Long Dark"
          : id === "glass"
            ? "Thorn Guard"
            : "The Hollow King",
      marchPace: id === "pans" && stage ? 2.5 : pace,
      changeWave: [4, 6, Infinity][stage],
      changeTime: 8,
      changing(s) {
        return (
          s.wave ===
          (id === "glass" && !stage && s.pruned
            ? 5
            : this.changeWave + Number(s.lullaby === this.changeWave))
        );
      },
      plan(w, s) {
        return waves(s, stages[stage + Number(changing(s))], w, index);
      },
      updateStage(s, hit, dt) {
        advance(s, stages, hit, dt);
      },
      endWave(s) {
        delete s.ropeAt;
        delete s.lantern;
        if (id === "bridge") for(const p of s.players) if(p.ride)rappel(p,2);
        delete s.bale;
        delete s.crack;
        delete s.broken;
        delete s.changeAt;
        delete s.shellAt;
        delete s.launched;
        delete s.breachChecked;
      },
      ...land(book, stage),
    };
    if (id === "bridge") map.ride = rappel;
    if (id === "shore") {
      map.defeated = (s) => map.sites.filter((v) => s[v.key] > 0).length < 2;
      map.buildStep = escort;
    }
    if (id === "light") {
      map.bossHit = (s, e, b) => (b && !lit(s, e) ? 0 : 1);
      map.onLeak = (s, e) => {
        const n = map.sites.findIndex((v) => v.point === map.goals[e.route]);
        if (n >= 0 && n + 1 < map.sites.length) {
          e.route = 2 + n;
          e.index = 1;
        }
      };
    }
    if (id === "glass")
      map.bossHit = (s, e, b) => {
        if (!b) return 0.55;
        const p = s.players[0];
        return (p.x - e.x) * (b.x - e.x) + (p.z - e.z) * (b.z - e.z) > 0
          ? 0.13
          : 1.4;
      };
    setCoast(map, [
      [-book.depth / 2, book.width / 2, book.width / 2],
      [book.depth / 2, book.width / 2, book.width / 2],
    ]);
    indexRoads(map);
    map.core = map.goals[0];
    return map;
  });
  stagesById.set(id, stages);
  return stages;
}
export function startCoast(id, hero = 0, wave = 1) {
  const stages = coastStages(id),
    i = coastIds.indexOf(id);
  const [x, z] = [
    [53, 6],
    [0, -7],
    [52, -5],
    [16, -15],
    [0, -21],
    [9, 1],
    [40, 5],
    [0, 5],
    [20, -12],
    [6, 0],
    [30, 6],
    [10, 1],
  ][i];
  const s = startBoard(stages, hero, wave, x, z);
  for (const v of stages[0].sites) s[v.key] = v.max;
  s.gold = settings[i][0] + 100 * (wave - 1);
  if (id === "pans") s.dikes = (1 << 1) | (1 << 5) | (1 << 7) | (1 << 10);
  if (id === "shore") s.saved = [];
  if (id === "light") s.beam = Math.PI / 2;
  return s;
}
export function turns(s, m = maps[s.map]) {
  const { trial: id, stage } = m;
  if (id === "pans" && !stage)
    return saltTurns(s.dikes & ~(1 << (s.broken ?? 15)));
  if (id === "roundhouse") return [0, 1, 2];
  if (id === "fair" && stage === 2) return [0, 4, 1, 4, 2, 3];
  if (id === "palace" && stage === 2)
    return [0, 2, 1, 3].map((i) => (i === s.sealed ? 5 - i : i));
  if (id === "light" && stage < 2) return [0, 1];
  if (id === "shore")
    return m.paths
      .map((_, i) => i)
      .filter((i) => s[m.sites.find((v) => v.point === m.goals[i]).key] > 0);
  if (id === "glass" && stage === 2)
    return [0, 3, 1, 4, 2, 5, 3, 0, 1, 5, 2, 3];
  return m.paths.map((_, i) => i);
}
function waves(s, m, w, index) {
  const { stage, trial: id } = m;
  const routes = turns(s, m),
    plan = planPacks(w, routes.length ? routes : [0], 1);
  const swap = changing(s),
    ship = id === "yard" && w === 4;
  if (swap) plan.delay = 8.25;
  if (id === "harvest") {
    plan.queue = plan.queue.flatMap((e) => [
      e,
      {
        ...e,
        type: e.type === 3 ? 1 : 0,
        rank: undefined,
        formation: undefined,
      },
    ]);
  }
  for (const [i, e] of plan.queue.entries()) {
    if (id === "harvest" && stage === 2)
      e.route = (i * 5 + Math.floor(i / 12)) % 12;
    if (id === "light" && stage === 1 && i % 12 === 5) e.route = 2;
    if (id === "light" && stage === 2 && e.type === 3) e.route = 0;
    if (id === "glass" && w === 8 && e.type === 3) e.route = 3;
    e.lane = e.route;
    const air = books[index].stages[stage].paths[e.route]?.kind === "air";
    if (air && e.type !== 3) {
      e.type = 7;
      delete e.formation;
      delete e.rank;
    }
    e.health =
      e.type === 3
        ? id === "light"
          ? 1.95
          : id === "glass"
            ? 1.3
            : 1
        : settings[index][3][w - 1];
    // Keep the spawn horizon independent of front width and transition length.
    const group = id === "harvest" ? 12 : 6;
    e.gap =
      ((swap ? 48 : 55) / plan.queue.length) *
      (i % group === group - 1 ? group - (group - 1) * 0.48 : 0.48);
  }
  if (id === "hill" && stage && w <= 7) {
    const route = stage === 1 ? 2 : 1;
    siegePacks(plan, m.paths[route], route, route);
  }
  if (id === "roundhouse" && s.points === w) divert(plan.queue, 0);
  if (ship) {
    // A column on C gives the player a target before E opens.
    plan.delay = 0.25;
    plan.queue.unshift(
      ...Array.from({ length: 12 }, (_, i) => ({
        type: i % 3 === 1 ? 2 : 0,
        lane: 3,
        route: 3,
        health: 1,
        gap: i === 11 ? 11.6 : 0.4,
      })),
    );
  }
  addEruption(plan, m, w);
  plan.total = plan.queue.length;
  return plan;
}
export const lamp = { x: (7 * 152) / 120, z: (-4 * 101) / 80 };
export function lit(s, e) {
  const d = distance(e, lamp);
  return (
    d < 0.5 ||
    (e.x - lamp.x) * Math.sin(s.beam) + (e.z - lamp.z) * Math.cos(s.beam) >
      d * 0.92
  );
}
export function switchDike(s, i) {
  if (
    maps[s.map].trial !== "pans" ||
    s.phase !== "Build" ||
    s.wave > 3 ||
    !dikes[i]
  )
    return "Sluices locked";
  if (
    !(s.dikes & (1 << i)) &&
    dikes.filter((_, n) => s.dikes & (1 << n)).length >= 4
  )
    return "Open a red sluice first";
  s.dikes ^= 1 << i;
}
export function canLaunch(s) {
  return (
    s.wave === 4 &&
    s.phase === "Battle" &&
    s.time < 8 &&
    s.launched === undefined
  );
}
function launch(s) {
  s.launched = s.time;
  s.changeAt = s.time + 8;
}
export function useCoast(s, aim, p=s.players[0]) {
  const m = maps[s.map],
    battle = s.phase === "Battle";
  if (p.dead || (!battle && s.phase !== "Build")) return "Hero unavailable";
  switch (m.trial) {
    default:
      return useWonder(s, aim, books[coastIds.indexOf(m.trial)],p);
    case "harvest": {
      if (!battle) return "Roll during combat";
      if (s.baleAt > s.time && s.baleWave === s.wave)
        return "Wait for a fresh bale";
      const a =
        aim && distance(aim, p) > 1
          ? Math.atan2(aim.x - p.x, aim.z - p.z)
          : -Math.PI / 2;
      s.bale = { x: p.x, z: p.z, a, start: s.time, hits: new Set() };
      s.baleAt = s.time + 13;
      s.baleWave = s.wave;
      break;
    }
    case "glass":
      if (battle || s.wave > 4 || s.pruned) return "Prune once before wave 4";
      s.pruned = true;
      break;
    case "pans":
      if (!battle || changing(s)) return "Use during combat on settled ground";
      if (!m.stage) {
        if (s.broken === undefined) return "No breach to patch";
        delete s.broken;
        replanSalt(s);
      } else if (m.stage === 2) {
        if (s.crack?.until > s.time) return "Crust already broken";
        s.crack = { x: p.x, z: p.z, until: s.time + 9 };
      } else return "Wait for the crust";
      break;
    case "yard":
      if (!canLaunch(s)) return "Launch in the first 8 seconds of wave 4";
      s.watch.manualLaunch = true;
      launch(s);
      break;
    case "shore": {
      if (s.party) {
        return "Lead the villagers to the marked fire";
      }
      const v = m.sites.find(
        (v) =>
          [1, 5].includes(v.number) &&
          s[v.key] &&
          distance(v.point, p) < 9 &&
          !s.saved.includes(v.number),
      );
      if (!v) return "Approach village 1 or 5 before the flood";
      s.party = { ...(s.realm ? {guide:p.id}:{}), from: v.number, to: v.number === 1 ? 2 : 4 };
      break;
    }
    case "light":
      if (!aim || distance(lamp, aim) < 0.5) return "Aim away from the lamp";
      s.watch.aimed = battle;
      s.beam = Math.atan2(aim.x - lamp.x, aim.z - lamp.z);
      break;
  }
}
function escort(s) {
  if (!s.party) return;
  const target = maps[s.map].sites.find((v) => v.number === s.party.to);
  if (!target || !s[target.key]) {
    delete s.party;
    return;
  }
  const p = s.players.find(v=>v.id===s.party.guide&&!v.offline)??s.players[0];
  if (!p.dead && distance(p, target.point) < 8) {
    s.saved.push(s.party.from);
    s[target.key] = Math.min(1000, s[target.key] + 220);
    earn(s,55);
    s.fx.push({ ...target.point, r: 6, color: 0xffdf74 });
    delete s.party;
  }
}
function replanSalt(s) {
  const routes = turns(s),
    q = s.round.plan.queue;
  for (let i = q.length - s.left; i < q.length; i++)
    q[i].lane = q[i].route = routes[Math.floor(q[i].route / 16)];
}
function overboard(s, e) {
  // An environmental kill still goes through normal loot and cleanup.
  // Splash instead of showing an artificial five-digit damage number.
  e.hp = 0;
  s.fx.push({ x: e.x, z: e.z, r: 2.4, color: 0x68dcea });
}
function advance(s, stages, hit, dt) {
  const old = maps[s.map],
    id = old.trial,
    t = s.time;
  if (id === "yard" && s.wave === 4 && !old.stage) {
    if (s.launched === undefined && t >= 8 - 1e-8) launch(s);
    if (s.launched === undefined) return;
    const f = Math.max(0, Math.min(1, (t - s.launched - 1.1) / 4.8)),
      a = f * f * (3 - 2 * f);
    const z = ((-8 + 39 * a) * 146) / 120;
    for (const e of s.enemies)
      if (e.hp > 0 && e.route === 3 && Math.abs(e.z - z) < 6) {
        overboard(s, e);
        if (s.watch.manualLaunch) {
          const w = s.watch;
          w.crushed = (w.crushed ?? 0) + 1;
          if (w.crushed === 6) {
            w.guns = 3;
            payoff(s, e, "Broadside · 3 salvos armed", 0xffcc6c, 6);
          }
        }
      }
  }
  const index = coastIds.indexOf(id);
  if (index >= 6) beforeShift(s, old, books[index]);
  advanceBoard(s, stages);
  const m = maps[s.map];
  if (index >= 6 && m !== old) afterShift(s, old, m);
  if (id === "glass" && s.pruned && m.stage === 1 && !s.watch.snared) {
    const tunnel = books[index].stages[m.stage].paths.findIndex(
      (p) => p.kind === "tunnel",
    );
    const pack = s.enemies.filter((e) => e.route === tunnel && e.hp > 0);
    if (pack.length >= 4) {
      s.watch.snared = true;
      for (const e of pack) {
        e.root = 5;
        e.exposed = 12;
        hit(s, s.players[0], e, e.max * 0.28);
      }
      payoff(
        s,
        pack[0],
        "Briars · Tunnel rush snared",
        0x84ea66,
        pack.length,
        9,
      );
    }
  }
  if (id === "light" && s.wave >= 4 && s.watch.aimed) {
    let first,
      count = 0;
    for (const e of s.enemies)
      if (e.type !== 3 && e.hp > 0 && lit(s, e)) {
        if (!(e.exposed > 0)) {
          count++;
          first ??= e;
        }
        e.exposed = 4;
      }
    if (count && !(s.watch.flashAt > t)) {
      payoff(s, first, "Afterglow · +25% damage", 0xffed97, count);
      s.watch.flashAt = t + 7;
    }
  }
  if (id === "yard") {
    if (m.stage === 1 && s.watch.guns > 0 && !(s.watch.reload > t)) {
      const leader = s.enemies.find((e) => e.route === 3 && e.hp > 0);
      if (leader) {
        const group = s.enemies.filter(
          (e) => e.hp > 0 && distance(e, leader) <= 10,
        );
        for (const e of group) hit(s, s.players[0], e, 170);
        s.watch.guns--;
        s.watch.reload = t + 6;
        payoff(
          s,
          leader,
          "Broadside · " + group.length + " hit",
          0xff974e,
          group.length,
          10,
        );
      }
    }
    for (const e of s.enemies) {
      if (e.type === 3 || e.type === 7 || e.z < 1) continue;
      if ((e.pullLock > 0 || e.rewindUntil > t) && m.overWater(e.x, e.z))
        overboard(s, e);
    }
  }
  if (id === "harvest" && s.bale) {
    const b = s.bale;
    b.x += Math.sin(b.a) * dt * 24;
    b.z += Math.cos(b.a) * dt * 24;
    for (const e of s.enemies)
      if (e.type !== 7 && !b.hits.has(e.id) && distance(e, b) < 4.7) {
        b.hits.add(e.id);
        if (b.hits.size === 3) {
          const neighbors = s.enemies.filter(
            (v) => v.hp > 0 && v.type !== 7 && distance(v, e) < 12,
          );
          for (const v of neighbors) v.burn = Math.max(v.burn, 5);
          payoff(
            s,
            e,
            "Firebreak · " + neighbors.length + " burning",
            0xff733c,
            neighbors.length,
            12,
          );
        }
        e.stun = Math.max(e.stun, e.type === 3 ? 0.3 : 1.4);
        e.burn = Math.max(e.burn, 2);
        hit(s, s.players[0], e, 140 + s.wave * 27);
      }
    if (t - b.start > 4.5) delete s.bale;
  }
  if (id === "pans") {
    if (!m.stage && !changing(s) && t >= 17 && !s.breachChecked) {
      s.breachChecked = true;
      const closed = dikes.map((_, i) => i).filter((i) => s.dikes & (1 << i));
      if (closed.length) {
        s.broken = closed[(s.wave - 1) % closed.length];
        replanSalt(s);
      }
    }
    if (s.crack?.until > t)
      for (const e of s.enemies)
        if (distance(e, s.crack) < 10 && e.type !== 7) {
          e.slow = 1;
          if (e.crust !== s.crack) {
            e.crust = s.crack;
            e.entered = t;
          }
          if (!s.crack.shattered && t - e.entered >= 2) {
            const group = s.enemies.filter(
              (v) => v.type !== 7 && v.hp > 0 && distance(v, s.crack) < 10,
            );
            if (group.length >= 2) {
              s.crack.shattered = true;
              for (const v of group) {
                v.acid = 5;
                if (v.type !== 3) v.stun = Math.max(v.stun, 1.5);
                hit(s, s.players[0], v, 135);
              }
              payoff(
                s,
                s.crack,
                "Salt shatter · Armor corroded",
                0xa2f4ff,
                group.length,
                10,
              );
            }
          }
        } else delete e.crust;
  }
  if (id === "shore") {
    if (m !== old && m.stage === 2) delete s.party;
    escort(s);
    if (t >= (s.shellAt ?? 14)) {
      s.shellAt = t + 13;
      if ((s.watch.doused ?? 0) < s.saved.length) {
        const home = s.saved[s.watch.doused ?? 0] === 1 ? 2 : 4;
        s.watch.doused = (s.watch.doused ?? 0) + 1;
        payoff(
          s,
          m.sites.find((v) => v.number === home)?.point ?? m.core,
          "Brigade · Shell doused",
          0x6af5f6,
        );
      } else {
        const target = s.builds.length
          ? s.builds[(Math.floor(t / 13) + s.wave) % s.builds.length]
          : s.players[0];
        s.marks.push({
          x: target.x,
          z: target.z,
          r: 3.7,
          warning: 1.6,
          kind: 0,
        });
      }
    }
    // A fallen fire no longer pins attackers. They leave the field without
    // dropping gold. Later columns are sent to surviving villages.
    const alive = turns(s, m);
    if (alive.length) {
      const q = s.round.plan.queue,
        next = q[q.length - s.left];
      if (!changing(s) && next && !alive.includes(next.route)) {
        const choices = alive.filter(
          (r) => books[4].stages[m.stage].paths[r].kind !== "air",
        );
        next.lane = next.route = choices[next.route % choices.length];
      }
      if (m.sites.some((v) => !s[v.key]))
        s.enemies = s.enemies.filter((e) => {
          if (alive.includes(e.route)) return true;
          if (e.type !== 3) return false;
          e.route = alive[0];
          e.index = m.roads[e.route].length - 1;
          return true;
        });
    }
  }
}
