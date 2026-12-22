// One-lane comparison. 24 or 72 entrants from real solo wave-five HP at
// the Keep. No hero intervention or mid-wave repairs. Score the whole
// defense before the last 1.8 units, so a slow or pull can benefit others.
import { strict as assert } from "node:assert";
import { g, heroes, random } from "./lab.mjs";
const clustered = process.argv.includes("--clustered");
const endurance = process.argv.includes("--endurance");
const entrants = endurance ? 72 : 24;
const packs = {
  rush: [1, 1, 0, 1, 0, 1],
  armored: [2, 0, 5, 1, 0, 2],
  air: [7, 7, 0, 7, 1, 7],
  mixed: [1, 4, 0, 10, 2, 11],
};
function trial(hero, level, backed, seed, pack, choice) {
  const kit = heroes[hero].kit;
  const s = g.fresh(0, 0, Array(8).fill(7), 0);
  s.wave = 5;
  s.gold = 10000;
  g.join(s, 1, "guard", { hero });
  const p = s.players[0];
  // Use a different length of road ahead of the supporting wall.
  const gap = (((seed - 1) % 3) + 1) * 2;
  const place = (slot, x, z, lv) => {
    const type = kit[slot];
    assert(
      !g.act(s, p, { op: "place", type, x, z, heading: Math.atan2(-x, -6) }),
    );
    const b = s.builds.at(-1);
    while (b.level < lv) upgrade(b);
    return b;
  };
  function upgrade(b) {
    if (p.mana < 5) g.tick(s, {}, 1);
    assert(!g.act(s, p, { op: "upgrade", id: b.id, branch: 3 }));
  }
  if (backed) {
    place(0, -2, 1, level);
    place(3, 0, 4, level);
  }
  const initial = s.gold,
    parts = [];
  const heavyCost = g.towers[kit[5]].price;
  const cost =
    heavyCost +
    (level === 3 ? Math.ceil(heavyCost * 0.8) + Math.ceil(heavyCost * 1.6) : 0);
  const [unit, num] = choice.split("-");
  const light = unit === "light" || unit === "fund";
  if (unit.startsWith("heavy"))
    parts.push(seed > 3 ? place(5, 4, 2, level) : place(5, 2, 2 - gap, level));
  else if (unit === "duo" || unit === "boost") {
    parts.push(place(0, 2, 2 - gap, level));
    parts.push(place(4, hero === 1 ? 2 : 0, -1 - gap, level));
  } else if (unit !== "base")
    for (let i = 0; i < Number(num); i++) {
      // Lures sit off the road, traps, skeletons and wells along it.
      const x = light && hero !== 1 ? 0 : 2;
      parts.push(place(light ? 4 : 0, x, 2 - gap - i * 3, level));
    }
  if (unit === "fund" || unit === "boost" || unit === "invest") {
    for (let l = level + 1; l <= 5; l++)
      for (const b of parts)
        if (b.level === l - 1 && initial - s.gold + g.upgrade(b) <= cost)
          upgrade(b);
  }
  const spent = initial - s.gold;
  if (["fund", "boost", "invest"].includes(unit)) assert(spent <= cost);
  if (unit.startsWith("heavy")) assert.equal(spent, cost);
  Object.assign(p, { x: 22, z: 0 });
  g.act(s, p, { op: "ready" });
  const rng = random(713 * seed + 17),
    old = Math.random;
  Math.random = random(719 * seed + 13);
  let arrivals = 0,
    hp = 0,
    escaped = 0,
    tail = 0;
  try {
    const interval = level === 1 ? 21 : 12;
    s.left = 1;
    s.next = 1e6;
    for (let t = 0; t < (endurance ? 4800 : 2400); t++) {
      // Keep the same period per six enemies, but optionally group them
      // tightly to test splash damage and area control at a choke.
      const due = clustered
        ? Math.floor(arrivals / 6) * 6 * interval + 2 * (arrivals % 6)
        : arrivals * interval;
      if (arrivals < entrants && t === due) {
        const type = packs[pack][arrivals % 6];
        g.spawn(s, type);
        const e = s.enemies.at(-1);
        assert.equal(type, e.type);
        Object.assign(e, {
          x: 0,
          z: -20,
          lane: 1,
          route: 1,
          offset: (rng() - 0.5) * 1.15,
        });
        s.left = 1;
        s.next = 1e6;
        arrivals++;
        hp += e.max;
      }
      g.tick(s, {}, 0.05);
      s.enemies = s.enemies.filter((e) => {
        if (e.z < 7.45) return true;
        escaped++;
        tail += e.hp;
        return false;
      });
      if (arrivals === entrants && !s.enemies.length) break;
    }
    if (s.enemies.length) {
      console.error({
        hero,
        level,
        backed,
        seed,
        pack,
        choice,
        units: s.enemies.map((e) => [e.type, e.x, e.z, e.hp]),
        towers: s.builds.map((b) => [b.type, b.hp, b.hex]),
      });
      for (const e of s.enemies) {
        tail += e.hp;
        escaped++;
      }
    }
    assert.equal(arrivals, entrants);
  } finally {
    Math.random = old;
  }
  const dmg = parts.reduce((a, b) => a + b.damage, 0);
  return [
    hero,
    level,
    backed,
    seed,
    pack,
    choice,
    spent,
    hp,
    tail,
    entrants - escaped,
    dmg,
    s.defenseDamage,
    parts.filter((b) => b.hp <= 0).length,
  ].join(",");
}
console.log(
  "hero,level,backed,depth,pack,build,spent,incoming,escapedHP,killed,directDamage,teamDamage,destroyed",
);
for (let hero = 0; hero < 6; hero++)
  for (const level of [1, 3])
    for (const back of endurance ? [0] : [0, 1])
      for (let seed = 1; seed <= 6; seed++)
        for (const pack in packs) {
          const options = endurance
            ? ["boost", "heavy", "fund-3"]
            : clustered
              ? ["heavy", "boost", "fund-3", "main-2"]
              : [
                  "base",
                  "light-1",
                  "light-2",
                  "light-3",
                  "fund-3",
                  "main-1",
                  "main-2",
                  "heavy",
                  "duo",
                  "boost",
                  "invest-1",
                  "heavy150",
                  "heavy300",
                ];
          for (const choice of options) {
            const t = g.towers[heroes[hero].kit[5]],
              base = t.damage;
            const scale =
              choice === "heavy150" ? 1.5 : choice === "heavy300" ? 3 : 1;
            t.damage = base * scale;
            console.log(trial(hero, level, back, seed, pack, choice));
            t.damage = base;
          }
        }
