// Paired experiments on the first wave with two southern landings.
// Both sides use the same automatic attacks, placement, gold and seed.
import { startFerry } from "../public/ferry.js";
import { act, tick } from "../public/game.js";
import { heroes } from "../public/campaign.js";
import assert from "node:assert/strict";

function trial(hero, seed, count) {
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const s = startFerry(hero, 6);
  const p = s.players[0];
  p.x = 31;
  p.z = -6;
  const command = (op, props = {}) =>
    assert.equal(act(s, p, { op, ...props }), undefined);
  const arch = [
    [27, -5],
    [30, -2],
    [27, -8],
    [30, -10],
    [33, -5],
    [33, -8],
    [35, -6],
    [36, -3],
    [37, -7],
  ];
  const type = heroes[hero].kit[0];
  for (const [x, z] of arch)
    command("place", { x, z, type, heading: -Math.PI / 2 });
  command("ready");
  const south = [
    [48, 13],
    [48, 16],
    [46, 17],
  ];
  let steps = 0;
  while (s.phase === "Battle") {
    // Wait three seconds after the change and move one defense per second.
    const j = (steps - 220) / 20;
    if (Number.isInteger(j) && j >= 0 && j < count) {
      const [x, z] = south[j];
      command("move", {
        id: s.builds[8 - j].id,
        x,
        z,
        heading: Math.atan2(37 - x, 24 - z),
      });
    }
    tick(s, { 1: { auto: true, fire: true } }, 0.05);
    assert.ok(++steps < 3600);
  }
  return [s.phase === "Build" ? 1 : 0, s.hp, steps / 20, s.kills];
}
const random = Math.random;
try {
  console.log("hero,seed,moved,cleared,crystal,seconds,kills");
  for (const [i, h] of heroes.entries())
    for (const seed of [1867, 3734, 5601, 7468])
      for (const n of [0, 1, 2, 3])
        console.log([h.name, seed, n, ...trial(i, seed, n)].join(","));
} finally {
  Math.random = random;
}
