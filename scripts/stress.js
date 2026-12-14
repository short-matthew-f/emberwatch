// Deterministic boss wave load. Run four real snapshot decoders and prediction
// timelines against an ordered WebSocket-like link with latency and stalls.
import assert from "node:assert/strict";
import { maps } from "../public/campaign.js";
import { standardWaves } from "../public/waves.js";
import { diversionOpen, approachingFork } from "../public/diversions.js";
import { fresh, join, tick, act } from "../public/game.js";
import {
  controls,
  pack,
  unpack,
  snapshot,
  timeline,
  STEP,
} from "../public/net.js";

import { compactEncoder, compactDecoder } from "../public/wire.js";

const withWorks = process.argv.includes("--works");
const percentile = (list, p) =>
  +list
    .slice()
    .sort((a, b) => a - b)
    [Math.floor((list.length - 1) * p)].toFixed(3);
function run(map, rtt, acks) {
  const encode = compactEncoder();
  let seed = 461;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const state = fresh(map, 0, null, 1);
  state.wave = standardWaves;
  state.gold = 5000;
  const players = Array.from({ length: 4 }, (_, i) => {
    join(state, i + 1, "Player " + i, { hero: i, level: 6, spec: 3 });
    return {
      id: i + 1,
      net: timeline(),
      next: controls(),
      decode: compactDecoder(),
      up: [],
      down: [],
    };
  });
  const sites =
    map === 5
      ? [
          [-3, 1],
          [1, 1],
          [-2, 3],
          [-7, 3],
          [4, 5],
          [-4, 7],
          [2, 4],
          [-7, 6],
        ]
      : map === 6
        ? [
            [-10, 5],
            [3, 9],
            [0, 11],
            [-12, 8],
            [6, 10],
            [2, 13],
            [6, 8],
            [-1, 9],
            [1, 9],
          ]
        : map === 3
          ? [
              [-2, 1],
              [2, 1],
              [0, 3],
              [-13, 5],
              [-14, 8],
              [4, 7],
              [2, 7],
              [-5, 8],
              [6, 8],
            ]
          : map === 7
            ? [
                [-18, 7],
                [14, -8],
                [-14, 7],
                [20, -7],
                [-16, 8],
                [16, 8],
                [-18, 11],
                [20, 13],
                [-14, 11],
                [14, 11],
                [-16, 5],
                [16, 5],
              ]
            : [
                [-2, 1],
                [2, 1],
                [0, 3],
                [-4, 6],
                [4, 6],
                [-2, 4],
                [2, 4],
                [-5, 2],
                [5, 2],
              ];
  for (const [i, [x, z]] of sites.entries()) {
    const p = state.players[i % 4];
    const err = act(state, p, { op: "place", type: p.hero * 4, x, z });
    assert.ok(!err, err);
    const b = state.builds.at(-1);
    act(state, p, { op: "upgrade", id: b.id });
  }
  if (withWorks) {
    for (const [i, b] of state.builds.slice(0, 4).entries()) {
      const p = state.players[i];
      for (let k = 0; k < 2; k++)
        assert.equal(
          act(state, p, { op: "upgrade", id: b.id, branch: 3 }),
          undefined,
        );
      assert.equal(
        act(state, p, {
          op: "infuse",
          id: b.id,
          from: 0,
          element: (i % 2) + 1,
        }),
        undefined,
      );
    }
    assert.equal(
      act(state, state.players[0], {
        op: "works",
        wave: state.wave,
        map,
        from: 0,
        choice: 1,
      }),
      undefined,
    );
  }
  for (const p of state.players) act(state, p, { op: "ready" });
  assert.equal(state.phase, "Battle");
  const divergence = maps[map].diversion;
  const approaching = new Set(),
    diverted = new Set(),
    expired = new Set();
  if (divergence) {
    for (const p of state.players)
      act(state, p, {
        op: "divert",
        map,
        wave: state.wave,
        phase: state.phase,
      });
  }
  // Send one hero up the west ramp and one down the north trench.
  // Each client must see both pass through the crossing on different levels.
  if (map === 4) {
    Object.assign(state.players[0], { x: -9, z: -6 });
    Object.assign(state.players[1], { x: 0, z: -15 });
  }
  const crossingClients = new Set();
  const inputs = {},
    costs = [],
    corrections = [],
    errors = [],
    delays = [];
  // Establish each client before it can send the first input.
  for (const c of players) c.net.receive(unpack(JSON.parse(pack(state))), 0, 0);
  let prev,
    prevTick,
    snaps = 0,
    seq = 0,
    bytes = 0,
    peak = 0,
    samples = 0,
    confirmed = 0;
  const decks = new Set(),
    under = new Set();
  const output = (queue, item, now, stalled = false) => {
    const delay =
      rtt / 2 +
      (random() - 0.5) * (rtt === 150 ? 80 : 40) +
      (stalled ? 125 : 0);
    queue.push({ time: Math.max(queue.at(-1)?.time ?? 0, now + delay), item });
  };
  // Integer substeps at 60 renders per second. Only the server advances time.
  for (let f = 0; f < 60 * 180 && state.phase === "Battle"; f++) {
    const now = (f * 1000) / 60;
    for (const c of players) {
      const direction = Math.floor(f / 41 + c.id) % 4;
      const i = (c.input = {
        x: [0, 1, 0, -1][direction],
        z: [-1, 0, 1, 0][direction],
        auto: true,
        fire: true,
      });
      if (map === 4 && c.id <= 2 && f < 185) {
        i.x = +(c.id === 1);
        i.z = +(c.id === 2);
      }
      if (f % 2 === 0) {
        const msg = c.next(i, now);
        if (msg) {
          if (acks) c.net.sent(msg, now);
          output(c.up, msg, now, msg.seq % 17 === c.id);
        }
      }
      while (c.up.length && c.up[0].time <= now) {
        inputs[c.id] = { ...c.up.shift().item, firstTick: seq + 1 };
      }
    }
    if (f > 0 && f % 3 === 0) {
      const start = performance.now();
      tick(state, inputs, STEP / 1000);
      const data = snapshot(state, acks ? inputs : undefined);
      const packet = encode(seq + 1, data, prevTick, seq % 20 ? prev : null);
      costs.push(performance.now() - start);
      seq++;
      if (packet) {
        bytes += packet.byteLength;
        prevTick = seq;
        peak = Math.max(peak, state.enemies.length);
        prev = data;
        for (const c of players) output(c.down, packet, now, seq % 73 === c.id);
      }
    }
    for (const c of players) {
      while (c.down.length && c.down[0].time <= now) {
        const { item, time } = c.down.shift();
        const { frame, tick } = c.decode(item.slice().buffer);
        const stateView = unpack(frame);
        if (withWorks) {
          assert.equal(stateView.works, 1);
          if (tick === 1)
            assert.deepEqual(
              stateView.builds.slice(0, 4).map((b) => b.element),
              [1, 2, 1, 2],
            );
        }
        if (divergence) {
          if (stateView.enemies.some((e) => approachingFork(maps[map], e)))
            approaching.add(c.id);
          if (stateView.diversion.count) {
            if (!diversionOpen(stateView)) expired.add(c.id);
            else if (
              stateView.enemies.some((e) => e.route === divergence.route)
            )
              diverted.add(c.id);
          }
        }
        if (map === 4)
          for (const e of stateView.enemies) {
            if (
              e.type === 7 ||
              Math.abs(e.z + 6) > 1.64 ||
              Math.abs(e.x) > 2.15
            )
              continue;
            (e.upper ? decks : under).add(c.id);
          }
        c.net.receive(stateView, tick, time);
      }

      const render = c.net.sample(c.id, c.input, now, rtt);
      const p = render.players[c.id - 1];
      if (map === 4) {
        const [west, north] = render.players;
        if (Math.abs(west.x) < 2.1 && Math.abs(north.z + 6) < 2.1) {
          assert.ok(
            west.deck && !north.deck,
            "predicted and remote crossing layers",
          );
          crossingClients.add(c.id);
        }
      }
      assert.ok(Number.isFinite(p.x + p.z));
      const stats = c.net.stats();
      if (stats.ack) confirmed++;
      samples++;
      snaps += stats.snaps;
      corrections.push(stats.correction);
      errors.push(stats.error);
      delays.push(stats.delay);
    }
  }
  if (map === 4) {
    assert.equal(crossingClients.size, 4, "simultaneous hero crossing");
    assert.equal(decks.size, 4, "bridge traffic");
    assert.equal(under.size, 4, "lower traffic");
  }
  if (divergence) {
    assert.equal(approaching.size, 4, "center traffic before fork");
    assert.equal(diverted.size, 4, "redirected troops");
    assert.equal(expired.size, 4, "same activation ends");
  }
  assert.ok(peak > 10 && seq > 200 && (!acks || confirmed > samples * 0.95));
  return {
    map,
    rtt,
    acks,
    seconds: seq / 20,
    peakEnemies: peak,
    snaps,
    defenses: state.builds.length,
    perPlayerKBs: +(bytes / seq / 50).toFixed(2),
    serverStepP95: percentile(costs, 0.95),
    serverStepMax: percentile(costs, 1),
    bufferP95: percentile(delays, 0.95),
    errorP95: percentile(errors, 0.95),
    errorMax: percentile(errors, 1),
    correctionP95: percentile(corrections, 0.95),
    correctionMax: percentile(corrections, 1),
  };
}
const random = Math.random;
try {
  for (const map of withWorks ? [1, 5, 6, 7] : [0, 2, 3, 4, 7])
    for (const rtt of [100, 150]) {
      let baseline;
      for (const acks of [false, true]) {
        let seed = 1867;
        Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const result = run(map, rtt, acks);
        console.log(JSON.stringify(result));
        assert.equal(result.snaps, 0);
        if (!acks) baseline = result;
        else {
          assert.equal(result.seconds, baseline.seconds);
          assert.equal(result.peakEnemies, baseline.peakEnemies);
          assert.ok(result.correctionMax <= 0.05);
          assert.ok(
            result.errorP95 < baseline.errorP95,
            "Acknowledgements should reduce prediction error",
          );
        }
      }
    }
} finally {
  Math.random = random;
}
