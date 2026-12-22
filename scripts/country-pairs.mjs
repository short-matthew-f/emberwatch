// Change only the pre-wave interaction. Start on a real Free Play wave,
// using one hero, the first tower, ordinary gold, no skills or hero attacks.
import assert from "node:assert/strict";
import {
  startHearth,
  startDye,
  rideRope,
  cutScreen,
  ropes,
  screens,
} from "../public/country.js";
import { act, tick } from "../public/game.js";
import { heroes } from "../public/campaign.js";
const saved = Math.random;
function trial(twin, h, seed, use, count) {
  let r = seed;
  Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const s = twin ? startHearth(h, 4) : startDye(h, 4),
    p = s.players[0];
  const top = [
    [51, -16],
    [51, -19],
    [51, -13],
    [54, -20],
    [54, -13],
  ];
  const sites = twin
    ? [
        [-43, -14],
        [-35, -14],
        [-40, -11],
        [-38, -18],
        [-45, -12],
        [-33, -12],
        [43, -14],
        [35, -14],
        [40, -11],
        [38, -18],
      ].slice(0, 6 + count)
    : [
        ...top.slice(0, count),
        [51, 16],
        [51, 19],
        [51, 13],
        [54, 20],
        [54, 12],
      ];
  for (const [x, z] of sites) {
    const heading = twin
      ? Math.atan2(Math.sign(x) * (Math.abs(x) > 39 ? 1 : -1), 0.4)
      : -Math.PI / 2;
    assert.equal(
      act(s, p, { op: "place", x, z, heading, type: heroes[h].kit[0] }),
      undefined,
    );
  }
  if (twin) {
    Object.assign(p, ropes[0]);
    if (use) assert.equal(rideRope(s, p), undefined);
    for (let n = 0; n < 50; n++) tick(s, {}, 0.05);
  } else {
    const rack = screens.find((c) => c.x > 40 && c.z < 0);
    Object.assign(p, { x: rack.x, z: rack.z });
    if (use) assert.equal(cutScreen(s, p), undefined);
    // The same rear position keeps the hero's scouting radius away from both front lines.
    Object.assign(p, { x: 15, z: 31 });
  }
  act(s, p, { op: "ready" });
  let n = 0;
  while (s.phase === "Battle") {
    tick(s, {}, 0.05);
    assert.ok(++n < 4800);
  }
  return [
    twin ? "hearths" : "dye",
    heroes[h].name,
    seed,
    count,
    +use,
    +(s.phase === "Build"),
    s.hp,
    s.spire,
    s.lastWave.lost,
    n / 20,
    s.lastWave.defense,
  ];
}
try {
  console.log(
    "map,hero,seed,weakSideTowers,interact,cleared,first,second,lost,seconds,damage",
  );
  for (const twin of [true, false])
    for (const [h] of heroes.entries())
      for (const seed of [1867, 3734, 5601, 7468])
        for (const count of twin ? [2, 3, 4] : [2, 3, 5])
          for (const use of [false, true])
            console.log(trial(twin, h, seed, use, count).join(","));
} finally {
  Math.random = saved;
}
