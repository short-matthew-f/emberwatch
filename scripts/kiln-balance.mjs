// Repeat each placement with the same seed and change just one condition.
import { returnTower } from "../public/shift.js";
import assert from "node:assert/strict";
import { startKiln, stages, fireRate } from "../public/kiln.js";
import { heroes } from "../public/campaign.js";
import { act, tick } from "../public/game.js";
const cluster = [
  [-5, 4],
  [-4, 7],
  [-6, 9],
  [-3, 10],
];
const south = [
  [13, 26],
  [16, 26],
  [19, 26],
  [22, 26],
];
const glass = [
  [9, 7],
  [12, 7],
  [15, 7],
  [18, 7],
];
const north = [
  [14, -15],
  [17, -15],
  [20, -14],
];
function trial(hero, seed, wave, adapt) {
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const s = startKiln(hero, wave);
  const p = s.players[0];
  p.x = 35;
  p.z = 0;
  stages[0].fireRate = wave === 3 && !adapt ? () => 1 : fireRate;
  const send = (op, data) =>
    assert.equal(act(s, p, { op, ...data }), undefined, JSON.stringify(data));
  const type = heroes[hero].kit[0];
  const starting = wave === 6 ? south : cluster;
  for (const [x, z] of [
    ...starting,
    ...north,
    ...(wave === 3
      ? []
      : [
          [30, 21],
          [34, 20],
        ]),
  ]) {
    send("place", {
      type,
      x,
      z,
      heading:
        x < 0
          ? Math.atan2(-16 - x, 16 - z)
          : x >= 30
            ? Math.atan2(24 - x, 29 - z)
            : -Math.PI / 2,
    });
  }
  const squad = s.builds.slice(0, 4);
  send("ready");
  let n = 0;
  while (s.phase === "Battle") {
    if (adapt && wave !== 3 && n >= 170 && n < 210 && n % 10 === 0) {
      const j = (n - 170) / 10,
        [x, z] = (wave === 4 ? south : glass)[j];
      const b = squad[j];
      if (s.hand.includes(b))
        assert.equal(returnTower(s, p, b, { x, z }, -Math.PI / 2), undefined);
      else send("move", { x, z, id: b.id, heading: -Math.PI / 2 });
      assert.equal(b.x, x);
    }
    tick(s, { 1: { fire: true, auto: true } }, 0.05);
    assert.ok(++n < 3600);
  }
  return [Number(s.phase === "Build"), s.hp, s.kills, s.hand.length, n / 20];
}
const original = Math.random;
try {
  console.log("hero,seed,wave,condition,clear,crystal,kills,rescued,seconds");
  for (const [hero, h] of heroes.entries())
    for (const seed of [1867, 3734, 5601, 7468])
      for (const wave of [3, 4, 6])
        for (const adapt of [false, true])
          console.log(
            [
              h.name,
              seed,
              wave,
              +adapt,
              ...trial(hero, seed, wave, adapt),
            ].join(","),
          );
} finally {
  Math.random = original;
  stages[0].fireRate = fireRate;
}
