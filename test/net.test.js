import test from "node:test";
import assert from "node:assert/strict";
import { act, fresh, join, tick } from "../public/game.js";
import {
  clock,
  controls,
  pack,
  timeline,
  unpack,
  soloFrame,
} from "../public/net.js";

function match() {
  const s = fresh();
  join(s, 1, "Red");
  join(s, 2, "Blue");
  return s;
}

test("room frames can recover after skipped updates and preserve combat state", () => {
  const s = match();
  act(s, s.players[0], { op: "place", type: 0, x: 1.101, z: 2 });
  for (const p of s.players) act(s, p, { op: "ready" });
  for (let i = 0; i < 200; i++) tick(s, {}, 0.05);
  const wire = pack(s),
    sample = unpack(JSON.parse(wire));
  assert.ok(s.enemies.length);
  assert.equal(sample.enemies.length, s.enemies.length);
  assert.equal(sample.builds[0].spent, 35);
  assert.equal(sample.wave, s.wave);
  assert.equal(sample.gold, s.gold);
  assert.equal(sample.phase, s.phase);
  for (let [i, e] of s.enemies.entries()) {
    assert.ok(Math.abs(sample.enemies[i].x - e.x) <= 0.00501);
    assert.equal(sample.enemies[i].hp, e.hp);
  }
  assert.ok(wire.length < JSON.stringify(s).length * 0.35);
});
test("bounded fixed-step catch-up restores cadence after stalls", () => {
  let advance = clock(1000);
  assert.equal(advance(1049).steps, 0);
  assert.equal(advance(1051).steps, 1);
  assert.equal(advance(1221).steps, 3);
  assert.equal(advance(1250).steps, 1);
  assert.equal(advance(9999).steps, 4);
  assert.equal(advance(10000).steps, 1);
});
test("controls update on change, refresh held movement and suppress idle traffic", () => {
  const send = controls(),
    p = { x: 0, z: 0, auto: false, fire: false };
  assert.ok(send(p, 0));
  assert.equal(send({ ...p, ax: 23 }, 999), undefined);
  p.x = 1;
  assert.ok(send(p, 1000));
  assert.equal(send(p, 1199), undefined);
  assert.ok(send(p, 1200));
  p.x = 0;
  assert.ok(send(p, 1230));
  assert.equal(send(p, 1500), undefined);
});
test("local movement responds before the delayed server update, then resynchronizes", () => {
  const net = timeline(),
    s = match();
  net.receive(s, 1, 0);
  const start = s.players[0].x;
  const render = (x, t) => net.sample(1, { x, z: 0 }, t, 120).players[0].x;
  render(1, 0);
  assert.ok(render(1, 16) > start);
  assert.equal(s.players[0].x, start);
  render(0, 100);
  const stopped = structuredClone(s);
  stopped.players[0].x += 0.68;
  net.receive(stopped, 5, 220);
  for (let t = 220; t <= 720; t += 10) render(0, t);
  assert.ok(Math.abs(render(0, 721) - stopped.players[0].x) < 0.001);
});
test("100ms RTT with jitter and skipped frames never reverses steady remote movement", () => {
  const net = timeline();
  let last = -Infinity,
    idx = 0,
    between = 0;
  for (let t = 0; t <= 1200; t += 10) {
    while (idx < 20 && t >= idx * 50 + 50 + [15, -10, 10, -20][idx % 4]) {
      const f = match();
      f.players[1].x = idx * 0.34;
      if (idx !== 6 && idx !== 12) net.receive(f, idx, t);
      idx++;
    }
    if (!idx) continue;
    const x = net.sample(1, { x: 0, z: 0 }, t, 100).players[1].x;
    assert.ok(x >= last - 1e-6);
    if (x > last && x - last < 0.13) between++;
    last = x;
  }
  assert.ok(between > 65);
  assert.equal(last, 19 * 0.34);
  assert.equal(net.receive(match(), 15, 1300), false);
});

test("Solo camera and hero can share one smooth pose without modifying simulation or interpolating warps", () => {
  const s = fresh();
  join(s, 1, "Solo");
  const p = s.players[0],
    prior = { player: p, x: p.x, z: p.z };
  p.x += 0.34;
  for (let i = 0; i < 6; i++) {
    const pose = soloFrame(s, prior, i / 5);
    assert.ok(Math.abs(pose.players[0].x - prior.x - (0.34 * i) / 5) < 1e-6);
    assert.equal(p.x, prior.x + 0.34);
  }
  p.x += 5;
  assert.equal(soloFrame(s, prior, 0.5), s);
});
test("Jittered local movement follows the tick clock with no backward camera correction", () => {
  const net = timeline();
  let idx = 0,
    last;
  for (let t = 0; t < 1000; t += 10) {
    while (idx < 20 && t >= idx * 50 + 50 + [0, 20, -10, 10][idx % 4]) {
      const f = match();
      f.players[0].x = Math.max(0, idx * 50 - 125) * 0.0068;
      if (idx !== 6 && idx !== 12) net.receive(f, idx, t);
      idx++;
    }
    if (!idx) continue;
    const x = net.sample(1, { x: 1, z: 0 }, t, 100).players[0].x;
    if (last != null && t > 300)
      assert.ok(Math.abs(x - last - 0.068) < 0.006, "step " + (x - last));
    last = x;
  }
});

test("Only simulated commands are acknowledged and legacy snapshots stay compatible", () => {
  const s = match(),
    send = controls(),
    i = send({ x: 1, z: 0 }, 0);
  assert.equal(send({ x: 1, z: 0 }, 50), undefined);
  const next = send({ x: 0, z: 0 }, 100);
  assert.equal(next.seq, i.seq + 1);
  const inputs = { 1: i };
  assert.equal(pack(s, inputs), pack(s));
  inputs[1].firstTick = 34;
  const state = unpack(JSON.parse(pack(s, inputs)));
  assert.deepEqual(state.players[0].ack, [i.seq, 34]);
  assert.equal(state.players[1].ack, undefined);
  delete state.players[0].ack;
  assert.deepEqual(state, unpack(JSON.parse(pack(s))));
});
test("A consumed command replays only its remaining hold and the pending turn, independent of ping", () => {
  for (const ping of [10, 150, 280]) {
    const net = timeline(),
      s = match();
    const p = s.players[0];
    const east = { x: 1, z: 0, seq: 1 },
      north = { x: 0, z: -1, seq: 2 };
    net.sent(east, 0);
    net.sent(north, 125);
    p.ack = [1, 10];
    net.receive(s, 11, 150);
    const r = net.sample(1, north, 175, ping).players[0];
    assert.ok(Math.abs(r.x - p.x - 0.025 * 6.8) < 1e-6);
    assert.ok(Math.abs(r.z - p.z + 0.05 * 6.8) < 1e-6);
    assert.equal(net.stats().ack, 1);
  }
});
test("Commands skipped within a server tick cannot be replayed after a newer acknowledgement", () => {
  const net = timeline(),
    s = match(),
    keys = controls();
  for (const [n, x] of [1, -1, 0].entries())
    net.sent(keys({ x, z: 0 }, n * 32), n * 32);
  s.players[0].ack = [3, 7];
  net.receive(s, 7, 120);
  const r = net.sample(1, { x: 0, z: 0 }, 130, 180).players[0];
  assert.equal(r.x, s.players[0].x);
  assert.equal(net.stats().ack, 3);
});
test("Remote buffer grows under jitter, stays monotonic and recovers after stable delivery", () => {
  const net = timeline();
  let prev = -Infinity,
    time = 0,
    peak = 0;
  for (let tick = 1; tick <= 140; tick++) {
    const s = match();
    s.players[1].x = tick * 0.2;
    time = tick * 50 + (tick < 35 && tick % 2 ? 40 : 0);
    net.receive(s, tick, time);
    const r = net.sample(1, { x: 0, z: 0 }, time, 100);
    assert.ok(r.players[1].x >= prev);
    prev = r.players[1].x;
    peak = Math.max(peak, net.stats().delay);
  }
  assert.ok(peak > 130 && peak <= 175);
  assert.ok(net.stats().delay < 80);
});

test("An unacknowledged heartbeat cannot double-count steady movement during an upstream stall", () => {
  const net = timeline(),
    s = match(),
    p = s.players[0];
  const east = { x: 1, z: 0 };
  net.sent({ ...east, seq: 1 }, 0);
  net.sent({ ...east, seq: 2 }, 200);
  // Seven steps have consumed 350 ms of eastward movement already.
  p.ack = [1, 10];
  net.receive(s, 16, 400);
  const r = net.sample(1, east, 425, 150).players[0];
  assert.ok(Math.abs(r.x - p.x - 0.075 * 6.8) < 1e-6);
});

test("Corrections after a delayed turn cannot drag a walking player backward, warps still snap", () => {
  const net = timeline(),
    s = match(),
    east = { x: 1, z: 0 };
  const start = s.players[0].x;
  net.receive(s, 1, 0);
  net.sample(1, east, 0, 100);
  const delayed = structuredClone(s);
  delayed.players[0].x -= 1.25;
  net.receive(delayed, 2, 16);
  assert.ok(net.sample(1, east, 16, 100).players[0].x > start);
  const stats = net.stats();
  assert.ok(stats.error > 0.8 && stats.correction <= 0.048);
  assert.equal(stats.snaps, 0);
  const warp = structuredClone(s);
  warp.players[0].x += 8;
  net.receive(warp, 3, 32);
  assert.ok(net.sample(1, east, 32, 100).players[0].x > start + 7);
  assert.equal(net.stats().snaps, 1);
  assert.equal(net.stats().snaps, 0);
});

test("A delayed turn at Frostspire's southeast shelf settles on the blocked side without snapping", () => {
  const s = fresh(2),
    net = timeline(),
    south = { x: 0, z: 1 };
  join(s, 1, "Red");
  // Prediction cleared the corner, but the server hit the north face.
  Object.assign(s.players[0], { x: 5.68, z: 2.1 });
  net.receive(s, 0, 0);
  net.sample(1, south, 0, 100);
  const wall = structuredClone(s);
  Object.assign(wall.players[0], { x: 6.36, z: 1.68 });
  let hero;
  for (let f = 1; f <= 60; f++) {
    if (f % 3 === 1) net.receive(wall, Math.ceil(f / 3), (f * 1000) / 60);
    hero = net.sample(1, south, (f * 1000) / 60, 100).players[0];
  }
  const stats = net.stats();
  assert.equal(stats.snaps, 0);
  assert.ok(stats.correction <= 0.050001);
  assert.ok(Math.hypot(hero.x - 6.36, hero.z - 1.68) < 0.01);
});
