import { payoff } from "./trial-actions.js";
import { battlefields as maps } from "./campaign.js";
import { distance, moveTower, placementBlock } from "./game.js";
import { changing, rescue } from "./shift.js";
import { iceAnchor, onIce, quadrant } from "./ice.js";

export function blackout(s) {
  return (
    maps[s.map].trial === "fair" &&
    s.phase === "Battle" &&
    s.wave === 4 &&
    s.time + 1e-8 >= 1.8 &&
    s.time + 1e-8 < 6.8
  );
}
export function divert(queue, first) {
  // Skip any partly spawned pack. Keep its formation and all spawn times.
  for (let i = Math.ceil(first / 6) * 6; i + 6 <= queue.length; i += 6) {
    if (queue[i].route !== 0) continue;
    for (const e of queue.slice(i, i + 6)) e.route = e.lane = 3;
    return true;
  }
  return false;
}
export const post = { x: 0, z: 5 };
export function rowing(e) {
  return e.route === 0 && e.index <= 4;
}
export function rappel(p, dt) {
  const r = p.ride;
  r.time += dt;
  const a = Math.sin(Math.PI * Math.min(1, r.time / 1.8));
  p.x = r.x + (-7 - r.x) * a;
  p.z = r.z + (16 - r.z) * a;
  if (r.time >= 1.8) {
    p.x = r.x;
    p.z = r.z;
    delete p.ride;
  }
}
function cutBoats(s,p) {
  const r = p.ride;
  if (!r || r.cut || r.time < 0.85) return;
  r.cut = true;
  let sunk = 0;
  for (const e of s.enemies) {
    if (!rowing(e) || distance(e, p) > 16) continue;
    if (e.type === 3) e.stun = Math.max(e.stun, 2);
    else if (e.hp > 0) {
      e.hp = 0;
      sunk++;
    }
    s.fx.push({ x: e.x, z: e.z, r: 3, color: 0x8afaff });
  }
  if (sunk >= 3) {
    s.ropeAt -= 6;
    payoff(s, p, "Grapnel · Rope ready 6s sooner", 0xffcb45, sunk);
  }
  s.fx.push({ x: p.x, z: p.z, r: 16, color: 0xffd668 });
}

export function useWonder(s, aim, book, p=s.players[0]) {
  const m = maps[s.map],
    battle = s.phase === "Battle";
  switch (m.trial) {
    case "roundhouse":
      if (s.points === s.wave) return "Points already thrown";
      if (
        battle &&
        !divert(s.round.plan.queue, s.round.plan.queue.length - s.left)
      )
        return "Last B column has left";
      s.points = s.wave;
      break;
    case "hill":
      if (battle || m.stage === 2 || s.lullaby)
        return "Ring once before a move";
      s.lullaby = m.changeWave;
      break;
    case "thaw": {
      if (battle || m.stage === 2) return "Choose a floe before the ice moves";
      const a = iceAnchor(p, book, m.stage, s.poles);
      if (!a) return "Stand on the floe you want to steer";
      (s.poles ??= {})[m.stage + 1] = quadrant(a.d, a.s);
      s.fx.push({ x: p.x, z: p.z, r: 5, color: 0x7aefff });
      break;
    }
    case "bridge":
      if (!m.stage || !battle || changing(s)) return "Wait for the boats";
      if (s.ropeAt > s.time) return "Rope returning";
      if (distance(p, post) > 10) return "Approach the gold rope at crystal 1";
      p.ride = { x: p.x, z: p.z, time: 0 };
      s.ropeAt = s.time + 12;
      break;
    case "palace": {
      if (!m.stage || s.sealed) return "Seal one door after the storm";
      s.sealed = (aim ?? p).x < 0 ? 2 : 3;
      if (battle && (m.stage === 2 || changing(s))) {
        const q = s.round.plan.queue;
        for (const e of q.slice(q.length - s.left))
          if (e.route === s.sealed) e.route = e.lane = 5 - s.sealed;
      }
      break;
    }
    case "fair": {
      if (!blackout(s) || s.lantern)
        return "Light one lane during the blackout";
      const nearest = book.stages[1].paths
        .filter((v) => v.gate)
        .map(({ gate, path: [[x, z]] }) => ({
          gate,
          d: distance(aim ?? p, { x, z }),
        }))
        .sort((a, b) => a.d - b.d)[0];
      s.lantern = nearest.gate;
      break;
    }
  }
}
export function beforeShift(s, m, book) {
  if (m.trial === "bridge" && m.stage) for(const p of s.players)cutBoats(s,p);
  if (m.trial === "palace" && s.sealed && m.stage === 2 && !s.watch.collapse) {
    const path = 5 - s.sealed;
    const pack = s.enemies.filter(
      (e) => e.route === path && e.hp > 0 && e.type !== 3,
    );
    if (pack.length >= 5) {
      s.watch.collapse = true;
      for (const e of pack) {
        e.stun = Math.max(e.stun, 3);
        e.hp = Math.max(1, e.hp - Math.round(e.max * 0.4));
      }
      payoff(
        s,
        pack[2],
        "Sandfall · Stair column buried",
        0xffb868,
        pack.length,
        9,
      );
    }
  }
  if (m.trial === "fair" && m.stage === 1 && s.lantern && !s.watch.finale) {
    const routes = book.stages[1].paths;
    const pack = s.enemies.filter(
      (e) => e.hp > 0 && (routes[e.route].gate || "A") === s.lantern,
    );
    if (pack.length >= 4) {
      s.watch.finale = true;
      for (const e of pack) {
        e.stun = Math.max(e.stun, 1.5);
        e.hp = Math.max(1, e.hp - Math.round(e.max * 0.55));
        s.fx.push({ x: e.x, z: e.z, color: 0xff60ca, r: 3 });
      }
      payoff(
        s,
        pack[1],
        "Fireworks · Gate " + s.lantern,
        0xff8ede,
        pack.length,
        8,
      );
    }
  }
  if (!changing(s) || s.time + 1e-8 < 8) return;
  if (m.trial === "thaw") {
    for (const b of s.builds) {
      const a = iceAnchor(b, book, m.stage, s.poles);
      if (a) {
        moveTower(b, onIce(a, book, (m.stage + 1) * 8, s.poles));
        if (s.poles?.[m.stage + 1] === quadrant(a.d, a.s)) {
          (s.watch.frost ??= new Set()).add(b.id);
          s.watch.frostUntil = s.time + 35;
        }
      }
    }
  }
}
export function afterShift(s, old, m) {
  // Newly opened entrances, crowded floes and dropped high ground can
  // strand an otherwise legal tower. Reserve the original instance.
  for (const b of [...s.builds]) {
    if (
      placementBlock(s, b, b.id) ||
      (["hill", "palace"].includes(m.trial) &&
        old.surface(b.x, b.z) - m.surface(b.x, b.z) > 2)
    )
      rescue(s, b);
  }
}
