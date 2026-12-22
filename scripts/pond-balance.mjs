// Paired checks on standalone wave starts. Use one kit slot and a fixed
// level-one hero position so each change tests one decision.
import assert from "node:assert/strict";
import { heroes } from "../public/campaign.js";
import { act, tick } from "../public/game.js";
import { startPond, operatePond } from "../public/pond.js";
import { returnTower } from "../public/shift.js";
const forest = [
  [30, -31],
  [34, -31],
  [37, -28],
  [40, -26],
];
const bridge = [
  [38.4, 28.2],
  [30, 33],
  [25, 33],
  [21, 32],
  [16, 33],
];
const bed = [
  [-14, -9],
  [-10, -10],
  [-7, -10],
  [0, -10],
  [6, -10],
];
const parish = [
  [16, 7],
  [19, 6],
  [23, 4],
];
function trial(hero, seed, wave, adapt) {
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const s = startPond(hero, wave),
    p = s.players[0];
  const type = heroes[hero].kit[0];
  const send = (op, data) =>
    assert.equal(act(s, p, { op, ...data }), undefined, JSON.stringify(data));
  const sites =
    wave === 1
      ? [
          [39, -14],
          [41, -15],
          [45, -9],
          [44, -13],
        ]
      : [...(wave === 4 ? bridge : bed), ...forest];
  for (const [x, z] of sites) {
    const heading =
      wave === 1 ? Math.atan2(42 - x, -11 - z) + Math.PI : -Math.PI / 2;
    send("place", { type, x, z, heading });
  }
  const squad = s.builds.slice(0, 5);
  const parishSquad = [squad[0], s.builds[5], s.builds[6]];
  if (wave === 6) for (let t = 0; t < 220; t++) tick(s, {}, 0.05);
  if (wave === 6)
    for (const i of [0, 2, 4, 5, 6, 7]) send("upgrade", { id: s.builds[i].id });
  send("ready");
  if (wave === 1 && adapt) assert.equal(operatePond(s, p), undefined);
  let n = 0;
  while (s.phase === "Battle") {
    const j = (n - 190) / 20;
    if (
      adapt &&
      wave > 1 &&
      Number.isInteger(j) &&
      j >= 0 &&
      j < (wave === 4 ? 5 : 3)
    ) {
      const [x, z] = wave === 4 ? bed[j] : parish[j];
      const b = wave === 6 ? parishSquad[j] : squad[j];
      const heading = wave === 4 ? -Math.PI / 2 : Math.atan2(9 - x, 11 - z);
      if (s.hand.includes(b))
        assert.equal(returnTower(s, p, b, { x, z }, heading), undefined);
      else send("move", { id: b.id, x, z, heading });
      assert.equal(b.x, x);
    }
    tick(s, { 1: { fire: true, auto: true } }, 0.05);
    assert.ok(++n < 5000);
  }
  return [Number(s.phase === "Build"), s.hp, s.kills, n / 20];
}
const original = Math.random;
try {
  console.log("hero,seed,wave,adapt,cleared,crystal,kills,seconds");
  for (const [hero, h] of heroes.entries())
    for (const seed of [1867, 3734, 5601, 7468])
      for (const wave of [1, 4, 6])
        for (const adapt of [0, 1])
          console.log(
            [h.name, seed, wave, adapt, ...trial(hero, seed, wave, adapt)].join(
              ",",
            ),
          );
} finally {
  Math.random = original;
}
