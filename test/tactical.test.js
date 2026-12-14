import test from "node:test";
import assert from "node:assert/strict";
import { fresh, join, act, tick } from "../public/game.js";
import { maps } from "../public/campaign.js";
import { atlasScale } from "../public/atlas.js";
import { pack, unpack } from "../public/net.js";
import { sites, mapPoint, labelPosition } from "../public/tactical.js";
import { calls } from "../public/signals.js";
test("Tactical coordinates match gates, corners and both objectives on all eight maps", () => {
  for (const map of maps) {
    const scale = atlasScale(map);
    for (const [x, z] of map.paths.flat()) {
      const point = mapPoint(
        map,
        (112 + x * scale) / 224,
        (77 + z * scale) / 146,
      );
      assert.ok(Math.hypot(point.x - x, point.z - z) < 0.001, map.name);
    }
    assert.deepEqual(mapPoint(map, 1, 0), { x: map.halfX, z: -map.halfZ });
  }
});
test("The server validates the call, position, cooldown and caller slot", () => {
  const s = fresh(7);
  join(s, 1, "A");
  join(s, 2, "B");
  const [a, b] = s.players;
  const send = (p, call, x = 2) =>
    act(s, p, { op: "pingMap", x, z: 3, slot: 42, call });
  for (const bad of [null, false, -1, 8, 2.4, "Help", {}, []]) send(a, bad);
  for (const x of [
    Infinity,
    NaN,
    -maps[s.map].halfX - 1,
    maps[s.map].halfX + 1,
  ])
    send(a, 2, x);
  assert.equal(a.signal, 0);
  assert.deepEqual(s.marks, []);
  send(a, 1);
  assert.match(send(a, 2), /recharging/);
  send(b, 3);
  assert.deepEqual(
    s.marks.map((m) => [m.slot, m.call]),
    [
      [0, 1],
      [1, 3],
    ],
  );
  for (let i = 0; i < 41; i++) tick(s, {}, 0.05);
  const warning = { kind: 0, x: 0, z: 4, warning: 1.7, r: 2.5 };
  s.marks.push(warning);
  send(a, 4);
  assert.equal(s.marks.length, 3);
  assert.ok(s.marks.includes(warning));
  for (let i = 0; i < 102; i++) tick(s, {}, 0.05);
  assert.deepEqual(s.marks, []);
});
test("Only a named call grows a marker row. Every label round trips", () => {
  for (const index of calls.keys()) {
    const s = fresh();
    join(s, 17, "Ready");
    const p = s.players[0];
    act(s, p, { op: "pingMap", x: 0, z: 2, ...(index ? { call: index } : {}) });
    const data = JSON.parse(pack(s));
    assert.equal(data[15][0].length, index ? 7 : 6);
    const mark = unpack(data).marks[0];
    assert.equal(mark.slot, p.slot);
    assert.equal(mark.kind, 2);
    assert.equal(mark.call ?? 0, index);
    assert.equal(mark.warning, index ? 5 : 3);
  }
});
test("Objective totals count each nearby foe once on either side of a shared approach", () => {
  const s = fresh(5);
  s.enemies = [
    { x: -4, z: 5 },
    { x: -1, z: 5 },
    { x: 1, z: 12, type: 7 },
    { x: 0, z: -9 },
  ];
  assert.deepEqual(
    sites(s).map((v) => v.near),
    [1, 2],
  );
});
test("Four calls at the same offscreen point remain distinct and avoid the roster", () => {
  const taken = [{ left: 5, top: 40, right: 210, bottom: 200 }];
  for (let i = 0; i < 4; i++)
    labelPosition(-300, 150, 144, 25, 800, 500, taken);
  for (const [i, a] of taken.entries()) {
    assert.ok(a.left >= 0 && a.top >= 0 && a.right <= 800 && a.bottom <= 500);
    for (const b of taken.slice(i + 1))
      assert.ok(
        a.right <= b.left ||
          b.right <= a.left ||
          a.top >= b.bottom ||
          a.bottom <= b.top,
      );
  }
});
