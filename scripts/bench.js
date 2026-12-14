// Four synthetic players in their own temporary room.
import { WebSocket } from "ws";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
import { inputPacket, compactDecoder } from "../public/wire.js";
import { decoder } from "../public/net.js";
const url = process.argv[2] || "ws://localhost:3000/";
const clients = [];
let code,
  measuring = false,
  bytes = 0,
  sent = 0,
  frames = 0,
  gaps = [],
  pings = [],
  peakStep = null,
  latest = 0;
function send(c, msg) {
  const body =
    c.compact && msg.op === "input" ? inputPacket(msg) : JSON.stringify(msg);
  if (measuring) sent += Buffer.byteLength(body);
  c.send(body);
}
for (let n = 0; n < 4; n++) {
  const c = new WebSocket(url, { handshakeTimeout: 30000 });
  await once(c, "open");
  clients.push(c);
  send(c, {
    op: "join",
    code,
    binary: true,
    compact: process.env.BYTE_DELTA ? 0 : 1,
    name: "Ranger" + n,
  });
  const hello = JSON.parse((await once(c, "message"))[0]);
  if (!n) code = hello.code;
  assert.ok(code);
  assert.equal(hello.code, code);
  c.region = hello.region;
  c.compact = hello.compact === 1;
  const decode = c.compact ? compactDecoder() : decoder();
  c.on("message", (raw, binary) => {
    if (binary) {
      const update = decode(
        raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length),
      );
      assert.ok(update, "missing base snapshot");
      c.phase = update.frame[1];
    }
    if (!measuring) return;
    if (!binary) {
      const msg = JSON.parse(raw);
      if (Number.isFinite(msg.rtt)) pings.push(msg.rtt);
      if (Number.isFinite(msg.simulationMs))
        peakStep = Math.max(peakStep ?? 0, msg.simulationMs);
    }
    bytes += raw.length;
    if (n === 0 && binary) {
      const now = performance.now();
      if (latest) gaps.push(now - latest);
      latest = now;
      frames++;
    }
  });
}
const input = {
  op: "input",
  x: 0,
  z: 0,
  fire: false,
  auto: false,
  seq: 0,
};
const timer = setInterval(
  () => {
    if (!process.env.LEGACY && !input.fire) return;
    input.seq++;
    for (const c of clients) send(c, input);
  },
  process.env.LEGACY ? 50 : 200,
);
async function measure(phase, ms) {
  latest = frames = bytes = sent = 0;
  peakStep = null;
  gaps = [];
  pings = [];
  let start = performance.now();
  measuring = true;
  await wait(ms);
  measuring = false;
  const duration = performance.now() - start;
  gaps.sort((a, b) => a - b);
  pings.sort((a, b) => a - b);
  console.log({
    phase,
    region: clients[0].region,
    compact: clients[0].compact,
    pingSamples: pings.length,
    medianPingMs: pings[Math.floor(pings.length / 2)] ?? null,
    maxPingMs: pings.at(-1) ?? null,
    serverPeakMs: peakStep,
    downKBsPerPlayer: +(bytes / duration / 4).toFixed(3),
    upKBsPerPlayer: +(sent / duration / 4).toFixed(3),
    frames,
    p95GapMs: Math.round(gaps[Math.floor(gaps.length * 0.95)] || 0),
    maxGapMs: Math.round(gaps.at(-1) || 0),
  });
}
await wait(300);
await measure("idle", 4000);
for (const [i, x] of [-2, 2].entries())
  send(clients[i], { op: "place", type: 0, x, z: 1 });
send(clients[2], { op: "place", type: 2, x: 0, z: 3 });
for (const c of clients) send(c, { op: "ready" });
input.fire = input.auto = true;
input.seq++;
for (const c of clients) send(c, input);
await measure("battle", 15500);
assert.ok(clients.every((c) => c.phase === "Battle"));
clearInterval(timer);
for (const c of clients) c.close();
