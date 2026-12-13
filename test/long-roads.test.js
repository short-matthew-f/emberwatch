import test from "node:test";
import assert from "node:assert/strict";
import { maps } from "../public/campaign.js";
import { battleZoom, maxZoom } from "../public/camera.js";
import {
  clearShot,
  constrain,
  inBasin,
  onShelf,
  inland,
} from "../public/terrain.js";
import {
  act,
  defensePower,
  fresh,
  heroFactor,
  join,
  roadTime,
  spot,
  tick,
  towers,
} from "../public/game.js";

test("The five long battlefields keep the whole road clear, including rounded bends", () => {
  for (const id of [1, 3, 5, 6, 7]) {
    const m = maps[id],
      s = fresh(id);
    assert.ok(battleZoom(m) <= maxZoom(m));
    for (const [r, path] of m.paths.entries()) {
      assert.ok(roadTime(s, r) > 20);
      assert.equal(m.remaining[r].at(-1), 0);
      for (let j = 1; j < path.length; j++) {
        const [x, z] = path[j - 1],
          [u, v] = path[j];
        assert.equal(
          m.remaining[r][j - 1],
          m.remaining[r][j] + Math.hypot(u - x, v - z),
        );
        for (let k = 0; k <= 20; k++) {
          const a = x + ((u - x) * k) / 20,
            b = z + ((v - z) * k) / 20;
          assert.ok(
            inland(m, a, b) &&
              !onShelf(m, a, b, 1.65) &&
              !inBasin(m, a, b, 1.65),
            m.name + " route " + r,
          );
        }
      }
    }
  }
});

test("The lake in Sunfall blocks feet and foundations but keeps crossfire open", () => {
  const m = maps[6],
    p = { x: 0, z: 0 };
  assert.equal(spot(fresh(6), p), false);
  assert.equal(clearShot(m, { x: -6, z: 0 }, { x: 6, z: 0 }), true);
  constrain(m, p);
  assert.equal(inBasin(m, p.x, p.z), false);
});

test("A tower at the fork breaks the march on impact and earns the opening bonus once", () => {
  const s = fresh(7);
  join(s, 1, "Keeper", { hero: 0 });
  const p = s.players[0];
  act(s, p, { op: "place", type: 0, x: 2, z: -27 });
  act(s, p, { op: "ready" });
  const b = s.builds[0];
  b.cd = 5;
  s.next = 0;
  tick(s, {}, 0.05);
  s.next = 99;
  const e = s.enemies[0];
  Object.assign(e, { x: 0, z: -27, hp: 1000, max: 1000, offset: 0 });
  assert.equal(heroFactor(s, e), 0.2);
  assert.equal(heroFactor(s, { ...e, marked: true }), 1);
  tick(s, {}, 0.05);
  const stride = e.speed * 0.05;
  assert.ok(Math.abs(e.z + 27 - stride * maps[7].marchPace) < 1e-6);
  const base = towers[0].damage * defensePower(1);
  for (const damage of [base * 1.5, base * 2.5]) {
    const z = e.z;
    b.cd = 0;
    tick(s, {}, 0.05);
    assert.equal(b.damage, damage);
    assert.equal(heroFactor(s, e), 1);
    assert.ok(Math.abs(e.z - z - stride) < 1e-6);
  }
});
