import { standardWaves } from "../public/waves.js";
// Same game state across three formats, no network or idle time between waves.
import { fresh, join, act, tick } from "../public/game.js";
import { snapshot, binaryFrame, decoder } from "../public/net.js";
import { compactEncoder, compactDecoder } from "../public/wire.js";
import assert from "node:assert/strict";

let seed = 42;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const s = fresh();
for (let i = 1; i <= 4; i++) join(s, i, "Ranger" + i);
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
const inputs = Object.fromEntries(
  s.players.map((p) => [p.id, { fire: true, auto: true }]),
);
const decode = decoder(),
  encode = compactEncoder(),
  read = compactDecoder();
let prev,
  base,
  baseTick,
  totalCompact = 0,
  lastFull = 0,
  totalOld = 0,
  totalNew = 0,
  seconds = 0,
  seq = 0;
for (let w = 1; w <= standardWaves; w++) {
  let old = 0,
    compact = 0,
    current = 0;
  for (const [x, z, type] of plan)
    act(s, s.players[0], { op: "place", x, z, type });
  for (const b of s.builds) act(s, s.players[0], { op: "upgrade", id: b.id });
  for (const p of s.players) act(s, p, { op: "ready" });
  let i = 0;
  while (i < 4000 && s.phase === "Battle") {
    if (i % 165 === 20) for (const p of s.players) act(s, p, { op: "burst" });
    const fx = s.fx;
    tick(s, inputs, 0.05);
    s.fx.push(...fx);
    const frame = snapshot(s),
      encoded = JSON.stringify(frame),
      bytes = Buffer.from(encoded);
    const packet = binaryFrame(
      ++seq,
      bytes,
      seq - 1,
      seq - lastFull >= 20 ? null : prev,
    );
    if (!new DataView(packet.buffer).getUint32(4)) lastFull = seq;
    prev = bytes;
    assert.equal(JSON.stringify(decode(packet.slice().buffer).frame), encoded);
    old += Buffer.byteLength('{"tick":' + seq + ',"frame":' + encoded + "}");
    current += packet.length;
    const update = encode(seq, frame, baseTick, seq % 20 === 1 ? null : base);
    if (update) {
      assert.equal(JSON.stringify(read(update.buffer).frame), encoded);
      compact += update.length;
      baseTick = seq;
      base = frame;
    } else assert.equal(JSON.stringify(base), encoded);
    s.fx = [];
    i++;
  }
  assert.equal(s.phase, w === standardWaves ? "Victory" : "Build");
  totalCompact += compact;
  totalOld += old;
  totalNew += current;
  seconds += i / 20;
  console.log(
    "Wave",
    w,
    "mean KB/s per player JSON / byte delta / compact",
    (old / (50 * i)).toFixed(1),
    (current / (50 * i)).toFixed(1),
    (compact / (50 * i)).toFixed(1),
  );
}
console.log({
  seconds,
  json: totalOld,
  byteDelta: totalNew,
  compact: totalCompact,
  savedVsByteDeltaPercent: 100 * (1 - totalCompact / totalNew),
});
