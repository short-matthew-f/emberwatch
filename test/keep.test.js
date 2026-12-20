import { gateForecast } from "../public/tactics.js";
import { pack, unpack } from "../public/net.js";
import test from "node:test";
import assert from "node:assert/strict";
import { maps } from "../public/campaign.js";
import { fresh, join, act, spot, tick } from "../public/game.js";
import {
  cameraFrame,
  clampCamera,
  dragPosition,
  followTarget,
} from "../public/camera.js";

test("Northern roads share a junction while three rear roads bypass it", () => {
  const keep = maps[0];
  const junction = keep.paths[0].at(-2);
  assert.equal(new Set(keep.paths.map((route) => route[0].join(","))).size, 6);
  for (const [i, route] of keep.paths.entries()) {
    if (i < 3) assert.deepEqual(route.at(-2), junction);
    else assert.ok(route.every(([, z]) => z > junction[1]));
    assert.deepEqual(route.at(-1), [keep.core.x, keep.core.z]);
  }
  assert.ok(keep.core.z - junction[1] >= 5);
  for (const map of maps.slice(1, 6))
    assert.deepEqual(map.core, { x: 0, z: 6 });
});
test("Keep healing, placement and travel use the active map's objective", () => {
  const s = fresh();
  join(s, 1, "Red");
  const p = s.players[0];
  const crystal = maps[0].core,
    old = maps[1].core;
  assert.equal(spot(s, crystal), false);
  assert.equal(spot(s, old), true);
  Object.assign(p, old, { hp: 50 });
  tick(s, {}, 0.05);
  assert.equal(p.hp, 50);
  Object.assign(p, crystal);
  tick(s, {}, 0.05);
  assert.ok(p.hp > 50);
  act(s, p, { op: "travel", map: 1, mode: 0 });
  assert.equal(spot(s, old), false);
  assert.equal(spot(s, crystal), true);
});
test("A ground enemy crosses the old crystal site before hitting the new one", () => {
  const s = fresh();
  join(s, 1, "Red");
  s.players[0].x = 14;
  act(s, s.players[0], { op: "ready" });
  s.left = 1;
  let crossed = false;
  for (let n = 0; n < 400 && s.hp === 1000; n++) {
    tick(s, {}, 0.05);
    if (s.enemies[0]?.z > 6.5 && s.hp === 1000) crossed = true;
  }
  assert.ok(crossed);
  assert.ok(s.hp < 1000);
  assert.ok(s.enemies[0].z >= maps[0].core.z - 1.65);
});
test("Overview contains the full routes at desktop, phone and ultrawide aspect ratios", () => {
  for (const [width, height] of [
    [1280, 800],
    [667, 375],
    [390, 844],
    [2560, 1080],
  ]) {
    for (const map of maps) {
      const frame = cameraFrame(width, height, 1, map);
      const center = clampCamera(frame, 18, 11);
      assert.equal(Math.abs(center.x) + Math.abs(center.z), 0);
      for (const path of map.paths)
        for (const [x, z] of path) {
          assert.ok(
            Math.abs(x) < frame.halfWidth && Math.abs(z) < frame.halfDepth,
          );
        }
    }
  }
});
test("Drags respect orthographic projection, bounds and zoom", () => {
  const frame = { ...cameraFrame(1280, 800, 2), x: 0, z: 0 };
  const pos = dragPosition(frame, 128, -80, 1280, 800);
  assert.ok(Math.abs(pos.x + frame.halfWidth * 0.2) < 1e-6);
  assert.ok(Math.abs(pos.z - frame.halfDepth * 0.2) < 1e-6);
  assert.deepEqual(dragPosition(frame, -5000, 5000, 1280, 800), {
    x: frame.limitX,
    z: -frame.limitZ,
  });
});
test("Camera dampens a network nudge, settles for caching and snaps on warps", () => {
  const hero = { x: 1, z: 1, id: 1 };
  const prior = { ...hero, x: 0.9 };
  let pose = followTarget(prior, hero, 1 / 60, true);
  assert.ok(pose.x > prior.x && pose.x < hero.x);
  const fine = followTarget(
    followTarget(prior, hero, 1 / 120, true),
    hero,
    1 / 120,
    true,
  );
  assert.ok(Math.abs(fine.x - pose.x) < 1e-8);
  for (let i = 0; i < 30; i++) pose = followTarget(pose, hero, 1 / 60, true);
  assert.equal(pose, hero);
  assert.equal(followTarget(prior, hero, 0.01, false), hero);
  assert.equal(followTarget({ ...prior, x: -15 }, hero, 0.01, true), hero);
  assert.equal(followTarget({ ...prior, dead: 1 }, hero, 0.01, true), hero);
});

test("The Keep opens six physical gates in stages with the same queue on clients and host", () => {
  for (const count of [1, 2, 3, 4])
    for (let roll = 0; roll < 9; roll++) {
      const s = fresh(0, 0, [], roll);
      for (let i = 1; i <= count; i++) join(s, i, "Keeper");
      for (let wave = 1; wave <= 8; wave++) {
        s.wave = wave;
        const plan = gateForecast(s);
        assert.deepEqual(gateForecast(unpack(JSON.parse(pack(s)))), plan);
        assert.equal(
          plan.gates.filter((g) => g.count).length,
          [1, 2, 4, 4, 5, 6, 3, 6][wave - 1],
        );
        assert.equal(
          plan.gates.reduce((n, g) => n + g.count, 0),
          plan.total,
        );
        for (const [i, g] of plan.gates.entries()) {
          assert.equal(g.queue.length, g.count);
          assert.ok(g.queue.every((e) => e.route === i));
        }
        if (wave === 7)
          assert.equal(
            plan.routes.slice(0, 3).reduce((a, b) => a + b),
            0,
          );
      }
    }
});

test("Every forecast gate spawns at its own entrance, including flyers, escorts and the boss", () => {
  for (const wave of [4, 5, 6, 7, 8]) {
    const s = fresh(0, 0, [], 2);
    join(s, 1, "Keeper");
    s.wave = wave;
    const queue = gateForecast(s)
      .gates.flatMap((g) => g.queue)
      .sort((a, b) => b.at - a.at);
    act(s, s.players[0], { op: "ready" });
    for (let i = 0; s.left && i < 2500; i++) {
      s.enemies = [];
      tick(s, {}, 0.05);
      if (!s.enemies.length) continue;
      const e = s.enemies[0],
        next = queue.pop();
      assert.equal(e.type, next.type);
      assert.equal(e.route, next.route);
      const [x, z] = maps[0].paths[next.route][0];
      assert.ok(Math.hypot(x - e.x, z - e.z) < 0.4);
    }
    assert.equal(queue.length, 0);
  }
});
