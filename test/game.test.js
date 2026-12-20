import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, join, tick, act } from "../public/game.js";
function party(count = 1) {
  let s = fresh();
  for (let i = 1; i <= count; i++) join(s, i, "Fox");
  return s;
}
test("placement, overlap, upgrade, repair, and sell use shared gold", () => {
  const s = party(2),
    [a, b] = s.players;
  let order = { op: "place", x: 4, z: 4, type: 0 };
  act(s, a, { ...order, x: NaN });
  act(s, a, { ...order, z: 100 });
  act(s, a, order);
  act(s, b, order);
  assert.equal(s.gold, 120);
  let t = s.builds[0],
    id = t.id;
  act(s, b, { op: "upgrade", id });
  assert.equal(t.level, 2);
  assert.equal(s.gold, 80);
  t.hp = t.max / 2;
  act(s, a, { op: "repair", id });
  assert.equal(s.gold, 70);
  assert.equal(t.hp, t.max);
  act(s, b, { op: "sell", id });
  assert.equal(s.gold, 142);
  assert.equal(s.builds.length, 0);
});
test("unprotected crystal falls and host may restart", () => {
  const s = party();
  act(s, s.players[0], { op: "ready" });
  for (let i = 0; i < 1000; i++) tick(s, {}, 0.05);
  assert.equal(s.phase, "Defeat");
  act(s, s.players[0], { op: "reset" });
  assert.deepEqual(s, party());
});
for (let count of [1, 2, 3, 4])
  test("defensible through boss with " + count + " ranger(s)", () => {
    let s = party(count);
    const plan = [
      [-2, 1, 0],
      [2, 1, 0],
      [0, 3, 2],
      [-4, 6, 0],
      [4, 6, 0],
      [-2, 4, 1],
      [2, 4, 1],
      [-5, 2, 2],
      [5, 2, 2],
    ];
    let team = Object.fromEntries(
      s.players.map((p) => [p.id, { fire: true, auto: true }]),
    );
    for (let w = 1; w <= 8; w++) {
      let p = s.players[0];
      if (w === 5) {
        // Re-form the northern battery when the south gates open.
        for (const b of s.builds.filter((b) => b.z === 1)) {
          const loc = plan.find((site) => site[0] === b.x && site[1] === b.z);
          loc[1] = 11;
          act(s, p, { op: "move", id: b.id, x: b.x, z: 11 });
        }
      }
      for (let [x, z, type] of plan) act(s, p, { op: "place", x, z, type });
      for (let b of s.builds) act(s, p, { op: "upgrade", id: b.id, branch: 1 });
      for (let p of s.players) {
        assert.equal(s.phase, "Build");
        act(s, p, { op: "ready" });
      }
      for (let i = 0; i < 4000 && s.phase === "Battle"; i++) {
        if (i % 165 === 20) for (let p of s.players) act(s, p, { op: "burst" });
        tick(s, team, 0.05);
      }
      assert.equal(s.phase, w === 8 ? "Victory" : "Build");
    }
  });
