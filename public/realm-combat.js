// Only Five Acts and Long Night assign these rules. No additions to classic
// room snapshots, the ordinary campaign or the legacy Game Night draft.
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
export function ability(s, p, op, hit) {
  if (op === "burst") {
    if (!has(p, 8)) return;
    pulse(s, p, p, hit, 100, 6);
    for (const e of s.enemies)
      if (near(e, p, 6)) e.stun = Math.max(e.stun, 0.8);
    return;
  }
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
  if (source && s.realm.relics.includes(1)) {
    if (e.lastType !== source.type && e.chainUntil > s.time) mult *= 1.25;
    e.lastType = source.type;
    e.chainUntil = s.time + 1.5;
  }
  if (!p?.cards) return mult;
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
