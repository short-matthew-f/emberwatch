// Only Five Acts and Long Night assign these rules. No additions to classic
// room snapshots, the ordinary campaign or the legacy Game Night draft.
import { guardHit, guardSpawn } from "./road-guard.js";
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;
export const has = (p, n) => p?.cards?.includes(n);
const aura = (s, at, r, color) => s.fx.push({ x: at.x, z: at.z, r, color });
function pulse(s, p, at, hit, power, r, count = Infinity) {
  aura(s, at, r, 0xffcb53);
  for (const v of s.enemies) {
    if (v === at || v.hp <= 0 || !near(v, at, r)) continue;
    // Secondary hits don't start another chain of kill effects.
    hit(s, p, v, power, false, null, 0xfeb85e);
    if (--count === 0) break;
  }
}
function forHeroes(s, at, heal, mana) {
  for (const ally of s.players)
    if (!ally.dead && near(ally, at, 10)) {
      ally.hp = Math.min(ally.max, ally.hp + heal);
      ally.mana = Math.min(100, ally.mana + mana);
    }
}
function dashPath(s, p, hit) {
  if (has(p, 20)) p.hp = Math.min(p.max, p.hp + 10);
  if (!has(p, 14)) return;
  const evolved = has(p, 17);
  aura(s, p, 7, 0x76e9da);
  switch (p.hero) {
    case 1:
      for (const b of s.builds)
        if (b.hp > 0 && near(b, p, 7))
          b.hp = Math.min(
            b.max,
            b.hp + Math.ceil(b.max * (evolved ? 0.16 : 0.08)),
          );
      break;
    case 3:
      forHeroes(s, p, evolved ? 18 : 0, 14);
      break;
    case 4:
      for (const b of s.builds)
        for (const t of b.troops ?? [])
          if (t.hp > 0 && (evolved || near(t, p, 9)))
            t.hp = Math.min(t.max, t.hp + Math.ceil(t.max * 0.2));
      break;
    default: {
      let found = false;
      for (const e of s.enemies)
        if (e.hp > 0 && near(e, p, 7)) {
          found = true;
          if (p.hero === 0) {
            e.slow = Math.max(e.slow, 2);
            if (evolved) e.exposed = Math.max(e.exposed || 0, 3);
          }
          if (p.hero === 2 && evolved) e.stun = Math.max(e.stun, 0.8);
          if (p.hero === 5) e.oil = Math.max(e.oil || 0, 4);
        }
      if (found && p.hero === 2) p.skill = Math.max(0, p.skill - 2);
      if (found && p.hero === 5 && evolved) pulse(s, p, p, hit, 120, 7);
    }
  }
}
function pathKill(s, p, e, k, hit) {
  const evolved = has(p, 15);
  if (k === 1) pulse(s, p, e, hit, evolved ? 112 : 56, 7, evolved ? 6 : 3);
  if (k === 7) pulse(s, p, e, hit, 90, 6, evolved ? 5 : 2);
  if (k === 10) forHeroes(s, e, 6, evolved ? 4 : 0);
  if (k === 5 || k === 26 || (k === 23 && evolved)) pulse(s, p, e, hit, 90, 5);
  if (k === 23 || (evolved && (k === 5 || k === 26)))
    for (const v of s.enemies)
      if (v.hp > 0 && near(v, e, 5)) {
        if (k === 26) v.oil = Math.max(3, v.oil || 0);
        else v.stun = Math.max(v.stun, k === 5 ? 0.6 : 0.5);
      }
}
function pathDamage(s, p, e, source) {
  let mult = 1;
  if (has(p, 18) && source && e.hp > 0.9 * e.max) mult *= 1.2;
  if (has(p, 19) && e.hp < 0.25 * e.max) mult *= 1.25;
  if (!source && has(p, 21) && p.hp < p.max / 2) mult *= 1.4;
  if (!source && has(p, 22) && e.type === 3) mult *= 1.3;
  if (!has(p, 13)) return mult;
  const evolved = has(p, 16);
  if (source)
    return mult * (evolved && p.hero === 4 && e.exposed > 0 ? 1.25 : 1);
  const expose = (v) => (v.exposed = Math.max(2, v.exposed || 0));
  switch (p.hero) {
    case 0:
      if ([2, 3].includes(e.type)) {
        e.quarryUntil = s.time + (evolved ? 6 : 3);
        e.quarry = evolved ? 1.25 : 1.15;
      }
      break;
    case 1:
      if (near(e, p, 5)) {
        expose(e);
        if (evolved) for (const v of s.enemies) if (near(e, v, 4)) expose(v);
      }
      break;
    case 2:
      if (e.exposed > 0) mult *= evolved ? 1.65 : 1.35;
      break;
    case 3:
      if (e.slow > 0) {
        e.slow = Math.max(3, e.slow);
        if (evolved) expose(e);
      }
      break;
    case 4:
      expose(e);
      break;
    case 5:
      if (e.oil > 0 || e.venomUntil > s.time) {
        e.slow = Math.max(2, e.slow);
        if (evolved) expose(e);
      }
      break;
  }
  return mult;
}

export function ability(s, p, op, hit) {
  if (op === "burst") {
    if (has(p, 23)) forHeroes(s, p, 18, 0);
    if (!has(p, 8)) return;
    pulse(s, p, p, hit, 100, 6);
    for (const e of s.enemies)
      if (near(e, p, 6)) e.stun = Math.max(e.stun, 0.8);
    return;
  }
  dashPath(s, p, hit);
  if (s.realm.relics.includes(3)) p.mana = Math.min(100, p.mana + 12);
  if (has(p, 5)) {
    const b = s.builds
      .filter((b) => b.hp > 0 && b.hp < b.max)
      .sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
    if (b) {
      b.hp = Math.min(b.max, b.hp + b.max * 0.15);
      aura(s, b, 2, 0x6aebc8);
    }
  }
  if (!has(p, 2)) return;
  if (p.hero === 1) pulse(s, p, p, hit, 150, 6);
  if (p.hero === 3) p.skill = Math.max(0, p.skill - 3);
  if (p.hero === 2 || p.hero === 5) {
    aura(s, p, 6, p.hero === 2 ? 0x92e5ff : 0xedaa50);
    for (const e of s.enemies)
      if (near(e, p, 6)) {
        if (p.hero === 2) e.stun = Math.max(e.stun, e.type === 3 ? 0.35 : 1.5);
        else e.oil = 5;
      }
  }
}
// Per-owner overlap rewards a complementary placement, even in a four-hero
// party. Transient hit history is never serialized into room snapshots.
const crossfire = new WeakMap();
export function overlap(e, source, time) {
  let byOwner = crossfire.get(e);
  if (!byOwner) crossfire.set(e, (byOwner = new Map()));
  const last = byOwner.get(source.owner);
  const bonus = last && last.until > time && last.type !== source.type;
  if (last) {
    last.type = source.type;
    last.until = time + 2;
  } else byOwner.set(source.owner, { type: source.type, until: time + 2 });
  return bonus ? 1.25 : 1;
}
export function realmDamage(s, p, e, source) {
  if (!source && p) {
    e.pierced = true;
    e.engaged = true;
    if (has(p, 11)) e.exposed = 1.5;
    if (e.type === 3) e.brokenUntil = s.time + 2;
  }
  let mult = source && e.escortGuard && !e.pierced ? 0.42 : 1;
  if (
    s.realm.patron === 3 &&
    s.realm.aura &&
    e.type !== 3 &&
    near(e, s.realm.aura, 9)
  )
    mult *= 0.62;
  if (!source && p && s.realm.relics.includes(0)) mult *= 1.12;
  if (source && s.realm.kind === "story" && s.wave >= 4)
    mult *= overlap(e, source, s.time);
  if (source && s.realm.relics.includes(1)) {
    if (e.lastType !== source.type && e.chainUntil > s.time) mult *= 1.25;
    e.lastType = source.type;
    e.chainUntil = s.time + 1.5;
  }
  mult *= guardHit(s, e, source, !source && p);
  if (e.quarryUntil > s.time) mult *= e.quarry;
  if (!p && source && s.realm.kind === "long")
    p = s.players.find((u) => u.id === source.owner);
  if (!p?.cards) return mult;
  mult *= pathDamage(s, p, e, source);
  if (!source) mult *= 1 + (has(p, 4) ? 0.25 : 0) + (has(p, 7) ? 0.45 : 0);
  if (has(p, 2)) {
    if (p.hero === 0 && e.slow > 0 && (!source || source.type === 0)) mult *= 2;
    if (p.hero === 5 && e.oil > 0 && source?.type === 28) mult *= 2;
  }
  return mult;
}
export function realmImpact(s, p, e, b, dealt, hit, muster) {
  if (!p?.cards) return;
  if (e.hp <= 0 && has(p, 6) && !b && !p.dead) p.hp = Math.min(p.max, p.hp + 4);
  const k = b?.type;
  if (e.hp <= 0 && has(p, 12)) pathKill(s, p, e, k, hit);
  if (has(p, 0)) {
    if (k === 0 && e.hp <= 0) pulse(s, p, e, hit, 90, 7, 3);
    if (k === 5 || k === 7) {
      for (const v of s.enemies)
        if (v !== e && near(v, e, 4)) {
          if (k === 5) v.stun = Math.max(v.stun, 0.42);
          else v.exposed = Math.max(v.exposed || 0, 1.5);
        }
    }
    if (k === 10 && e.hp <= 0) {
      p.mana = Math.min(100, p.mana + 4);
      const tower = s.builds.find((v) => v.hp < v.max && near(b, v, 10));
      if (tower) tower.hp = Math.min(tower.max, tower.hp + 20);
    }
    if (p.hero === 4 && e.hp <= 0 && p.kills % 10 === 0) {
      const home = s.builds.find(
        (v) => v.owner === p.id && v.type >= 21 && v.type <= 25,
      );
      if (home?.troops && home.troops.length < 7) {
        const soldier = muster(home, 0, s.time + 10);
        home.troops.push(soldier);
        aura(s, home, 2, 0xc588ff);
      }
    }
    if (k === 30 && e.hp <= 0) pulse(s, p, e, hit, 155, 6);
  }
  if (has(p, 1)) {
    if (k === 8 && e.hp <= 0) pulse(s, p, e, hit, 125, 6, 4);
    if (k === 11 && e.slow > 0) e.stun = Math.max(0.8, e.stun);
  }
  if (has(p, 2) && p.hero === 4 && e.hp <= 0)
    for (const v of s.builds)
      if (v.type === 25 && v.owner === p.id && near(v, e, 14))
        v.fed = s.time + 4;
}
export function retaliation(s, target, enemy, dmg, hit) {
  const p = s.players.find((p) => p.id === target.owner);
  if (enemy?.frostborn && target.hp > 0 && !target.unit) target.cd += 0.35;
  if (!has(p, 1)) return;
  if (target.type === 6 && enemy?.hp > 0)
    hit(s, p, enemy, 80, false, null, 0xfeb85e);
  if (p.hero === 4 && target.unit && target.hp > 0 && target.hp <= dmg)
    pulse(s, p, target, hit, 160, 5);
}
export function realmSpawn(s, e) {
  const r = s.realm;
  if (r.hazard === 2 && s.left % 6 === 0 && e.type !== 3) {
    e.escortGuard = true;
    e.plated = true;
  }
  guardSpawn(s, e);
  if (r.gift === 3) e.speed *= 1.2;
  if (r.patron != null && e.type !== 3 && s.left % 9 === 0) {
    if (r.patron === 0) e.plated = true;
    if (r.patron === 1) e.frostborn = true;
    if (r.patron === 2) e.speed *= 1.14;
    if (r.patron === 3) e.hp = e.max = Math.round(e.max * 1.15);
    if (r.patron === 4) e.branded = true;
  }
}
export function realmTick(s, dt) {
  const r = s.realm;
  if (r.hazard === 4) {
    const t = Math.floor(s.time / 12);
    if (t !== s.watch.faultCycle) {
      s.watch.faultCycle = t;
      const b = s.builds[(r.seed + s.wave + t) % s.builds.length];
      s.watch.fault = b ? { x: b.x, z: b.z, at: t * 12 + 6 } : null;
    }
    const spot = s.watch.fault;
    if (spot && s.time >= spot.at) {
      for (const b of s.builds)
        if (near(spot, b, 5)) b.delay = Math.max(b.delay || 0, 2.5);
      aura(s, spot, 5, 0xff7146);
      delete s.watch.fault;
    }
  }
  if (r.patron == null) return;
  const boss = s.enemies.find(
    (e) => e.type === 3 && e.hp > 0 && !(e.brokenUntil > s.time),
  );
  r.aura = boss ? { x: boss.x, z: boss.z } : null;
  if (!boss) return;
  if (r.patron === 0 && s.time < 100)
    boss.hp = Math.min(boss.max, boss.hp + boss.max * 0.018 * dt);
  if (r.patron === 1)
    for (const b of s.builds) if (near(b, boss, 9)) b.cd += dt * 0.38;
  if (s.time >= (s.watch.auraAt || 0)) {
    aura(s, boss, 9, 0xff9d65);
    s.watch.auraAt = s.time + 1.5;
  }
}
