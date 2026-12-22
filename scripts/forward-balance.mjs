// Hold hero inputs, kit, setup budget and seed constant. Only the number
// of guards moved onto the marked approach changes between paired runs.
import assert from "node:assert/strict";
import { startPond } from "../public/pond.js";
import { startCoast } from "../public/coast.js";
import { battlefields as maps, heroes } from "../public/campaign.js";
import {
  act,
  tick,
  limit,
  placementBlock,
  towers,
  repair,
  upgrade,
  distance,
} from "../public/game.js";
import { returnTower } from "../public/shift.js";

function attempt(id, hero, seed, forward) {
  let r = seed;
  Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const s = id === "pond" ? startPond(hero) : startCoast("hill", hero);
  const p = s.players[0],
    home = maps[s.map].core;
  const send = (op, args = {}) => act(s, p, { op, ...args });
  const guards = [];
  function spot(center, except) {
    // The first viable offset is sometimes right on the marching column.
    // Compare that with placing beside the route and facing the rune.
    const side = center !== home && process.env.FLANK !== "0";
    const angle = side
      ? Math.atan2(home.x - center.x, home.z - center.z) + Math.PI / 2
      : 0.19;
    for (let i = 0; i < 96; i++) {
      const turn = side ? [0, 4, 2, 3, 1, 5, 6, 7][i % 8] : i % 8;
      const a = angle + (turn * Math.PI) / 4,
        d = (center === home ? 3 : 6) + Math.floor(i / 8) * 1.6;
      const q = {
        x: center.x + Math.sin(a) * d,
        z: center.z + Math.cos(a) * d,
        heading: a - Math.PI,
      };
      if (!placementBlock(s, q, except)) return q;
    }
  }
  function deploy() {
    while (s.hand.length || s.builds.length < limit(s)) {
      const q = spot(home);
      if (!q) break;
      if (s.hand.length)
        assert.equal(returnTower(s, p, s.hand[0], q, q.heading), undefined);
      else {
        const order = process.env.MIXED === "1" ? [0, 1, 4, 0] : [0];
        const type = heroes[hero].kit[order[s.builds.length % order.length]];
        if (s.gold < towers[type].price) break;
        assert.equal(send("place", { ...q, type }), undefined);
      }
    }
  }
  for (let w = 1; w <= 8; w++) {
    for (let i = 0; i < 240; i++)
      tick(s, { 1: { x: home.x - p.x, z: home.z - p.z } }, 0.05);
    if (w === 8)
      for (const b of guards) {
        if (!s.builds.includes(b)) continue;
        const q = spot(home, b.id);
        if (q) assert.equal(send("move", { id: b.id, ...q }), undefined);
      }
    deploy();
    for (const b of s.builds)
      if (b.hp < b.max * 0.55 && s.gold >= repair(b))
        send("repair", { id: b.id });
    for (let l = 1; l < 5; l++)
      for (const b of s.builds)
        if (b.level === l && s.gold >= upgrade(b))
          send("upgrade", { id: b.id });
    assert.equal(send("ready"), undefined);
    let elapsed = 0,
      damage = 0,
      moves = 0;
    const rune = s.round.plan.rune;
    const chosen = new Set();
    while (s.phase === "Battle") {
      if (
        s.scrambleUntil &&
        rune &&
        moves < forward &&
        elapsed === 200 + 60 * moves
      ) {
        const b = s.builds
          .filter((b) => !chosen.has(b))
          .sort(
            (a, b) =>
              Number(guards.includes(b)) - Number(guards.includes(a)) ||
              a.level - b.level,
          )[0];
        if (b) {
          const q = spot(rune, b.id);
          if (q) {
            assert.equal(send("move", { id: b.id, ...q }), undefined);
            chosen.add(b);
            if (!guards.includes(b)) guards.push(b);
            moves++;
          }
        }
      }
      if (p.skill <= 0 && s.enemies.some((e) => distance(p, e) < 7))
        send("burst");
      const hp = s.hp;
      tick(s, { 1: { x: 0, z: 0, fire: true, auto: true } }, 0.05);
      damage += Math.max(0, hp - s.hp);
      assert.ok(++elapsed < 5000);
    }
    console.log(
      [
        id,
        heroes[hero].name,
        seed,
        forward,
        w,
        moves,
        elapsed / 20,
        damage,
        s.hp,
        s.phase,
      ].join(","),
    );
    if (s.phase === "Defeat") break;
  }
}
console.log("board,hero,seed,guards,wave,moves,seconds,damage,hp,result");
const random = Math.random;
try {
  for (const id of (process.env.BOARD ?? "pond,hill").split(","))
    for (const guards of (process.env.GUARDS ?? "0,1,2").split(",").map(Number))
      for (const seed of [1867, 3734, 5601, 7468].slice(
        0,
        Number(process.env.SEEDS ?? 4),
      ))
        for (const hero of process.env.HERO
          ? [Number(process.env.HERO)]
          : heroes.keys())
          attempt(id, hero, seed, guards);
} finally {
  Math.random = random;
}
