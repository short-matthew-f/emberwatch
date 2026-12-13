import test from "node:test";
import assert from "node:assert/strict";
import { fresh, nightRun, join, act, tick } from "../public/game.js";
import { snapshot, pack, decoder, controls, timeline } from "../public/net.js";
import {
  compactEncoder,
  compactDecoder,
  inputPacket,
  readInput,
} from "../public/wire.js";
import { publish } from "../room-stream.js";

test("compact updates preserve nested rows, nulls, wide values, text and keyframe recovery", () => {
  const encode = compactEncoder(),
    decode = compactDecoder();
  const first = [
    0,
    10,
    125,
    65536,
    -1,
    NaN,
    null,
    true,
    false,
    "Ranger",
    [3, 8],
    1.2,
  ];
  const next = [
    -96,
    106,
    -500,
    0xffffffff,
    2 ** 42,
    ,
    -1,
    false,
    "雪",
    null,
    [],
    2.2,
    [4],
  ];
  const large = Array.from({ length: 600 }, (_, i) => [
    i,
    i * 100,
    i % 4,
    -3.7,
    "x",
  ]);
  const full = encode(1, first);
  const patch = encode(2, next, 1, first);
  const big = encode(3, large, 2, next);
  const initial = decode(full.buffer).frame;
  assert.deepEqual(
    decode(patch.buffer).frame,
    JSON.parse(JSON.stringify(next)),
  );
  assert.deepEqual(initial, JSON.parse(JSON.stringify(first)));
  assert.equal(encode(3, next, 2, next.slice()), null);
  assert.deepEqual(decode(big.buffer).frame, large);
  assert.equal(decode(encode(5, first, 4, large).buffer), null);
  assert.deepEqual(
    decode(encode(6, next).buffer).frame,
    JSON.parse(JSON.stringify(next)),
  );
});

test("retained snapshots don't alias mutable campaign and Game Night progress", () => {
  const campaign = fresh(0, 0, []);
  const night = nightRun(55);
  join(night, 1, "Blue");
  const a = snapshot(campaign),
    b = snapshot(night);
  campaign.campaign[0] = 1;
  night.players[0].picks.push(2);
  assert.equal(a[17][0], 0);
  assert.deepEqual(b[19][2][0], []);
});

test("a slow peer resynchronizes alone while old and new peers see identical combat", () => {
  const state = fresh(7, 0, Array(8).fill(7), 1);
  const clients = new Map(),
    inputs = {};
  const room = { state, inputs, clients };
  for (let id = 1; id <= 4; id++) {
    join(state, id, "Hero " + id, { hero: id + 1, level: 14 });
    inputs[id] = { fire: true, auto: true, x: 0.5, z: 0, seq: 1, firstTick: 1 };
    clients.set(id, {
      readyState: 1,
      bufferedAmount: 0,
      binary: id !== 4,
      compact: id <= 2,
      decode: id <= 2 ? compactDecoder() : decoder(),
      send(packet) {
        this.message =
          typeof packet === "string"
            ? JSON.parse(packet)
            : this.decode(packet.slice().buffer);
        this.packet = packet;
      },
    });
  }
  const [fast, slow] = clients.values();
  publish(room, 1);
  assert.equal(fast.packet, slow.packet);
  const initial = fast.message;
  publish(room, 2);
  assert.equal(fast.message, initial);
  state.wave = 6;
  for (const p of state.players) act(state, p, { op: "ready" });
  for (let i = 3; i <= 500; i++) {
    slow.bufferedAmount = i >= 12 && i < 17 ? 10000 : 0;
    tick(state, inputs, 0.05);
    publish(room, i);
    if (i === 16) assert.equal(slow.sent, 11);
    if (i === 17) {
      assert.equal(new DataView(fast.packet.buffer).getUint32(4), 16);
      assert.equal(new DataView(slow.packet.buffer).getUint32(4), 0);
    }
    if (i === 18) assert.equal(fast.packet, slow.packet);
    const expected = pack(state, inputs);
    for (const c of clients.values()) {
      if (c.bufferedAmount) continue;
      assert.equal(JSON.stringify(c.message.frame), expected);
    }
  }
});

test("movement and fire edges bypass aim throttling and compact input round trips", () => {
  const next = controls(),
    aim = { x: 0, z: 0, auto: false, fire: true, ax: -10.23, az: 31.77 };
  function check(i, time) {
    const command = next(i, time);
    const bytes = Buffer.from(inputPacket(command));
    assert.equal(bytes.length, i.fire && !i.auto ? 11 : 7);
    assert.deepEqual(readInput(bytes), command);
  }
  check(aim, 0);
  assert.equal(next({ ...aim, ax: 0 }, 10), undefined);
  check({ ...aim, x: 1 }, 11);
  check({ ...aim, x: 1, auto: true }, 14);
  check({ ...aim, fire: false }, 16);
  assert.equal(readInput(Buffer.alloc(6)), null);
  assert.equal(readInput(Buffer.alloc(11)), null);
});

test("a burst after a 125ms stall cannot jump the remote hero several ticks in one render", () => {
  const net = timeline();
  let last = 0,
    index = 0;
  for (let f = 0; f < 180; f++) {
    const now = (f * 1000) / 60;
    while (index < 45 && now >= index * 50 + 75 + (index === 12 ? 125 : 0)) {
      const remote = { id: 2, x: index * 0.3, z: 0 };
      net.receive(
        { players: [remote], enemies: [], map: 0, phase: "Battle" },
        ++index,
        now,
      );
    }
    if (!index) continue;
    const x = net.sample(1, { x: 0, z: 0 }, now, 150).players[0].x;
    assert.ok(x >= last && x - last <= 0.130001);
    last = x;
  }
  assert.equal(last, 44 * 0.3);
});
