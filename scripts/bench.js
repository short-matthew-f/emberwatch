// Reproducible first-wave WebSocket benchmark. Run against a dedicated test server.
import { WebSocket } from "ws";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
const url = process.argv[2] || "ws://localhost:3000/";
const clients = [];
let code,
  measuring = false,
  bytes = 0,
  sent = 0,
  frames = 0,
  gaps = [],
  latest = 0;
function send(c, msg) {
  const body = JSON.stringify(msg);
  if (measuring) sent += Buffer.byteLength(body);
  c.send(body);
}
for (let n = 0; n < 4; n++) {
  const c = new WebSocket(url);
  await once(c, "open");
  clients.push(c);
  send(c, { op: "join", code, binary: true, name: "Ranger" + n });
  const hello = JSON.parse((await once(c, "message"))[0]);
  if (!n) code = hello.code;
  assert.ok(code);
  assert.equal(hello.code, code);
  c.on("message", (raw) => {
    if (!measuring) return;
    bytes += raw.length;
    if (n === 0 && !raw.toString().includes('"rtt"')) {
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
  ax: 1.567,
  az: -4.728,
};
const timer = setInterval(
  () => {
    if (!process.env.LEGACY && !input.fire) return;
    for (const c of clients) send(c, input);
  },
  process.env.LEGACY ? 50 : 200,
);
async function measure(phase, ms) {
  latest = frames = bytes = sent = 0;
  gaps = [];
  let start = performance.now();
  measuring = true;
  await wait(ms);
  measuring = false;
  const duration = performance.now() - start;
  gaps.sort((a, b) => a - b);
  console.log({
    phase,
    downKBsPerPlayer: +(bytes / duration / 4).toFixed(3),
    upKBsPerPlayer: +(sent / duration / 4).toFixed(3),
    frames,
    p95GapMs: Math.round(gaps[Math.floor(gaps.length * 0.95)] || 0),
    maxGapMs: Math.round(gaps.at(-1) || 0),
  });
}
await wait(300);
await measure("idle", 4000);
for (const x of [-2, 2]) send(clients[0], { op: "place", type: 0, x, z: 1 });
send(clients[0], { op: "place", type: 2, x: 0, z: 3 });
for (const c of clients) send(c, { op: "ready" });
input.fire = input.auto = true;
for (const c of clients) send(c, input);
await measure("battle", 15500);
clearInterval(timer);
for (const c of clients) c.close();
