import test from "node:test";
import assert from "node:assert/strict";
import { act, fresh, join, tick } from "../public/game.js";
import { clock, controls, pack, timeline, unpack } from "../public/net.js";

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
  assert.equal(sample.builds[0].spent, 50);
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
