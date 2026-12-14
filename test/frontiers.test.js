import { coast } from "../public/terrain.js";
import test from "node:test";
import assert from "node:assert/strict";
import { maps } from "../public/campaign.js";
import {
  act,
  fresh,
  join,
  move,
  spot,
  tick,
  forecast,
  objectiveFor,
  beaconTime,
  towers,
  defensePower,
} from "../public/game.js";
import { pack, unpack, timeline } from "../public/net.js";
import { cameraFrame, clampCamera } from "../public/camera.js";
function game(map, count = 1) {
  const s = fresh(map);
  for (let i = 0; i < count; i++) join(s, i + 1, "Tester", { hero: i });
  return s;
}
const ticks = (s, n) => {
  for (let i = 0; i < n; i++) tick(s, {}, 0.05);
};
const start = (s) => s.players.forEach((p) => act(s, p, { op: "ready" }));
const warp = (s, side, p = s.players[0]) => act(s, p, { op: "warp", side });
const wire = (s) => unpack(JSON.parse(pack(s)));
test("Distinct road forks share a gate and actually deliver the forecast to their assigned objectives", () => {
  for (const id of [6, 7]) {
    const map = maps[id],
      s = game(id);
    assert.deepEqual(map.paths[1].slice(0, 2), map.paths[3].slice(0, 2));
    assert.notDeepEqual(map.paths[1][2], map.paths[3][2]);
    assert.ok(map.halfX * map.halfZ > 2 * 19 * 13);
    const { routes, total } = forecast(s);
    assert.deepEqual(routes.slice(0, 4), [0, total / 2, 0, total / 2]);
    assert.ok(routes.slice(4).every((n) => !n));
    start(s);
    s.players[0].x = 27;
    // Observe the first twelve arrivals before they reach either objective.
    for (let step = 0; step < 500 && s.left > total - 12; step++) ticks(s, 1);
    assert.equal(s.left, total - 12);
    for (const j of [1, 3]) {
      const group = s.enemies.filter((e) => e.route === j);
      assert.equal(group.length, 6);
      assert.ok(group.some((e) => (j === 1 ? e.x > 4 : e.x < -4)));
      const goal = objectiveFor(s, group[0]);
      assert.deepEqual(map.paths[j].at(-1), [goal.x, goal.z]);
    }
    ticks(s, 650);
    assert.ok(s.hp < 1000);
    assert.ok(s.ward < 850);
  }
});
test("A single hero can jump to both fronts, and cannot choose arbitrary coordinates", () => {
  const s = game(7),
    p = s.players[0];
  warp(s, 0);
  assert.equal(p.x, -16);
  warp(s, 1);
  assert.equal(p.x, 16);
  assert.equal(p.warp, 0);
  start(s);
  warp(s, 0);
  assert.equal(wire(s).players[0].warp, 3);
  assert.equal(warp(s, 1), "Jump recharging");
  ticks(s, 60);
  warp(s, 9);
  assert.equal(p.x, -16);
  warp(s, 1);
  assert.equal(p.x, 16);
  assert.equal(s.gold, 170);
  const team = game(7, 2);
  start(team);
  warp(team, 0);
  assert.equal(team.players[0].warp, 6);
  assert.equal(team.players[1].warp, 0);
});
test("Solo can take both optional rewards. Multiple allies cannot double collect one beacon", () => {
  for (const n of [1, 2]) {
    const s = game(6, n);
    for (const p of s.players) warp(s, 0, p);
    start(s);
    ticks(s, 29);
    assert.equal(s.gold, 170);
    assert.equal(wire(s).beacons[0], 1.45);
    ticks(s, 1);
    assert.equal(s.gold, 190);
    warp(s, 1);
    ticks(s, 30);
    assert.deepEqual(s.beacons, [beaconTime, beaconTime]);
    assert.equal(s.gold, 210);
    ticks(s, 100);
    assert.equal(s.gold, 210);
    s.left = 0;
    s.enemies = [];
    ticks(s, 1);
    assert.deepEqual(s.beacons, [0, 0]);
    assert.ok(s.players.every((p) => p.warp === 0));
  }
});
test("Beacon capture requires a continuous hold by a living connected player and stuns local enemies", () => {
  const s = game(6),
    p = s.players[0];
  warp(s, 0);
  start(s);
  ticks(s, 26);
  p.offline = true;
  ticks(s, 8);
  assert.equal(s.beacons[0], 0);
  p.offline = false;
  ticks(s, 29);
  const e = s.enemies[0];
  e.x = -16;
  e.z = 1;
  ticks(s, 1);
  assert.ok(e.stun > 2 && e.stun <= 3);
  assert.ok(s.enemies[1].stun <= 0);
});
test("Moonrift bosses come from separate fronts and each crystal can be lost independently", () => {
  for (const side of [0, 1]) {
    const s = game(7);
    s.wave = 8;
    assert.deepEqual(
      forecast(s).gates.map((g) => g.types[3]),
      [1, 1, 0],
    );
    start(s);
    s.players[0].x = 0;
    let bosses = [];
    while (s.left) {
      s.next = 0;
      ticks(s, 1);
      if (s.enemies.at(-1).type === 3) bosses.push(s.enemies.at(-1));
      s.enemies = [];
    }
    assert.deepEqual(
      bosses.map((b) => b.lane),
      [0, 1],
    );
    const boss = bosses[side];
    Object.assign(boss, objectiveFor(s, boss), { cd: 0 });
    s.enemies = [boss];
    s.hp = s.ward = 1;
    ticks(s, 1);
    assert.equal(s.phase, "Defeat");
    assert.equal(s.ward, side);
    assert.equal(s.hp, 1 - side);
  }
});
test("Travel resets positions, protected pads, map limits, distant pings and local prediction agree", () => {
  const s = game(0),
    p = s.players[0];
  for (const id of [6, 7]) {
    act(s, p, { op: "travel", map: id, mode: 0 });
    const m = maps[id];
    assert.ok(spot(s, { x: 34, z: 0 }));
    for (const pt of [...m.jumps, m.core, ...(m.ward ? [m.ward] : [])])
      assert.ok(!spot(s, pt));
    const [x, z] = m.paths[0][0];
    p.signal = 0;
    act(s, p, { op: "pingMap", x, z });
    assert.equal(s.marks.at(-1).x, x);
    move(p, { x: 1, z: 1 }, 20, id);
    assert.deepEqual([p.x, p.z], [coast(m, m.halfZ - 2)[1] - 1, m.halfZ - 2]);
    const net = timeline();
    net.receive(wire(s), 1, 0);
    const predicted = net.sample(1, { x: 1, z: 0 }, 5, 20).players[0];
    assert.equal(predicted.x, Math.round(p.x * 100) / 100);
    const frame = cameraFrame(1280, 800, 2, m);
    assert.ok(clampCamera(frame, 36, 23).x > 16);
  }
  act(s, p, { op: "travel", map: 0 });
  assert.equal(p.x, -2);
  assert.equal(p.z, 7);
  warp(s, 0);
  assert.equal(p.x, -2);
});
test("Moonrift shields reduce distant damage and break permanently for any living hero", () => {
  const s = game(7);
  const p = s.players[0];
  s.wave = 8;
  act(s, p, { op: "place", x: -14, z: 4, type: 0 });
  start(s);
  s.left = 27;
  s.next = 0;
  ticks(s, 1);
  const boss = s.enemies[0],
    bolt = s.builds[0];
  assert.equal(boss.type, 3);
  assert.equal(wire(s).enemies[0].shielded, 1);
  Object.assign(boss, { x: -16, z: 4, speed: 0 });
  ticks(s, 1);
  const base = towers[bolt.type].damage * defensePower(1);
  const shielded = Math.round(base * 0.35);
  assert.equal(bolt.damage, shielded);
  warp(s, 0);
  ticks(s, 1);
  assert.equal(wire(s).enemies[0].shielded, 0);
  p.x = 16;
  bolt.cd = 0;
  ticks(s, 1);
  assert.equal(bolt.damage, shielded + base);
  assert.equal(boss.shielded, false);
});

test("Split maps distribute Brutes across objectives without moving the bosses", () => {
  for (const id of [5, 7])
    for (const n of [1, 2, 3, 4])
      for (const w of [3, 4, 5, 8]) {
        const s = game(id, n);
        s.wave = w;
        const { gates } = forecast(s);
        assert.ok(gates[0].types[2] > 0 && gates[2].types[2] > 0);
        if (w === 3) assert.ok(gates[1].types[2] > 0);
        if (w === 8)
          assert.deepEqual(
            gates.map((g) => g.types[3]),
            [1, 1, 0],
          );
      }
});
test("Late chapter escorts replace grunts without adding spawns", () => {
  for (const [map, type] of [
    [6, 6],
    [7, 4],
    [5, 2],
  ]) {
    const s = game(map);
    s.wave = 4;
    const count = forecast(s).total;
    assert.ok(count > 27);
    start(s);
    assert.equal(s.left, count);
    for (const left of [10, 4]) {
      s.left = left;
      s.next = 0;
      ticks(s, 1);
      assert.equal(s.enemies.at(-1).type, type);
    }
    if (map !== 6)
      assert.equal(new Set(s.enemies.map((e) => objectiveFor(s, e))).size, 2);
  }
});

test("A rallied Runner in late Endless clears the corner even at half a stride", () => {
  const s = game(6);
  s.mode = 3;
  s.wave = 18;
  start(s);
  s.left = 3;
  s.next = 0;
  ticks(s, 1);
  const runner = s.enemies[0];
  assert.equal(runner.type, 1);
  const [x, z] = maps[6].paths[runner.route][1];
  Object.assign(runner, { x: x - 0.18, z, offset: 0 });
  s.enemies.push({ ...runner, id: s.uid++, type: 9, speed: 0 });
  ticks(s, 3);
  assert.ok(runner.index > 1);
});
