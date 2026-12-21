// Run with node scripts/slot-stress.js [rooms] [battle seconds].
// Use --departure to inspect a permanent departure and rebuilding locally.
// The optional --fly smoke check (with optional --departure) uses one four-seat game.
// All multi-room tests use a temporary local server with reporting off.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import { WebSocket } from "ws";
import { unpack } from "../public/net.js";
import { compactDecoder, inputPacket } from "../public/wire.js";
import { slotInfo } from "../public/economy.js";

const live = process.argv[2] === "--fly";
const departure = process.argv[live ? 3 : 2] === "--departure";
const rooms = live || departure ? 1 : Number(process.argv[2] ?? 1);
const seconds = live ? 15 : Number(process.argv[3] ?? 15);
assert(Number.isInteger(rooms) && rooms >= 1 && rooms <= 32);
assert(Number.isInteger(seconds) && seconds >= 5 && seconds <= 45);

const sockets = new Set();
const gaps = [],
  ticks = [],
  frameBytes = [],
  steps = [],
  stats = [];
const server = live
  ? null
  : spawn(process.execPath, ["server.js"], {
      env: { ...process.env, HOST: "127.0.0.1", PORT: "0", REPORT_DB: "" },
      stdio: ["ignore", "pipe", "inherit"],
    });
let url;
const times = () => performance.now();
const timeout = live ? 18000 : 7000;
async function until(name, cond) {
  const start = times();
  while (!cond()) {
    if (times() - start > timeout) throw Error("Timed out waiting for " + name);
    await wait(12);
  }
}
async function join(code, seat, resume) {
  const ws = new WebSocket(url, { handshakeTimeout: timeout });
  sockets.add(ws);
  const decode = compactDecoder();
  const c = {
    ws,
    seq: 0,
    notices: [],
    write: (a) => ws.send(JSON.stringify(a)),
  };
  ws.on("message", (raw, binary) => {
    if (!binary) {
      const data = JSON.parse(raw);
      assert.ok(!data.error, data.error);
      if (data.code) Object.assign(c, data);
      if (data.notice) c.notices.push(data.notice);
      if (c.measure && Number.isFinite(data.simulationMs))
        steps.push(data.simulationMs);
      return;
    }
    const { frame, tick } = decode(
      raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length),
    );
    const s = unpack(frame);
    assert.equal(
      s.gold,
      s.players.reduce((sum, p) => sum + p.gold, 0),
    );
    assert.ok(s.players.every((p) => p.gold >= 0));
    c.s = s;
    if (c.measure) {
      const now = times();
      if (c.last) {
        gaps.push(now - c.last);
        ticks.push(tick - c.tick);
      }
      c.last = now;
      c.tick = tick;
      frameBytes.push(raw.length);
    }
  });
  await once(ws, "open");
  c.write({
    op: "join",
    code,
    resume,
    reconnect: true,
    binary: true,
    compact: 1,
    name: "SlotTest" + seat,
    load: { hero: 4 },
    map: 0,
    reports: false,
  });
  await until("seat", () => c.code && c.s);
  assert.equal(c.compact, 1);
  return c;
}
const xy = [
  [-9, -3],
  [0, -3],
  [9, -3],
  [-9, 0],
  [-6, 0],
  [-3, 0],
  [0, 0],
  [3, 0],
  [6, 0],
  [9, 0],
  [-9, 3],
  [-6, 3],
  [-3, 3],
  [0, 3],
  [3, 3],
  [6, 3],
  [9, 3],
];
function place(c, type, index) {
  const [x, z] = xy[index];
  c.write({ op: "place", type, x, z });
}
const player = (s, c) => s.players.find((p) => p.id === c.id);
const slots = (s, c) => slotInfo(s, player(s, c), 9);
async function setup() {
  const group = [];
  for (let i = 0; i < 4; i++) group.push(await join(group[0]?.code, i));
  const all = async (name, predicate) => {
    await until(name, () => group.every((c) => predicate(c.s)));
    if (live) await wait(650);
  };
  await all(
    "four seats",
    (s) => s.players.length === 4 && s.players.every((p) => p.gold === 70),
  );
  for (let j = 0; j < 3; j++) {
    group.forEach((c, i) => place(c, j === 2 ? 3 : 24, i * 3 + j));
    await all("opening", (s) => s.builds.length === 4 * (j + 1));
  }
  for (const c of group) {
    assert.equal(slots(c.s, c).used, 8);
    assert.equal(slots(c.s, c).open, 1);
    assert.equal(player(c.s, c).gold, 20);
  }
  // Four different sites, enough gold for every actor but one team slot.
  group.forEach((c, i) => place(c, 3, 12 + i));
  await all("common slot", (s) => s.builds.length === 13 && s.gold === 60);
  const winner = group.find((c) => player(c.s, c).gold === 0);
  assert.ok(winner);
  const [lender, borrower, other] = group.filter((c) => c !== winner);
  for (const c of group) assert.equal(slots(c.s, c).open, 0);
  const half = other.s.builds.find(
    (b) => b.type === 24 && b.owner === other.id,
  );
  other.write({ op: "sell", id: half.id });
  await all(
    "one light sold",
    (s) => s.builds.length === 12 && slots(s, other).pairOpen,
  );
  const notices = borrower.notices.length;
  place(borrower, 24, 16);
  await until(
    "other player's reserved light",
    () => borrower.notices.length > notices,
  );
  assert.match(borrower.notices.at(-1), /limit/);
  other.write({ op: "place", type: 24, x: half.x, z: half.z });
  await all("pair replaced", (s) => s.builds.length === 13 && s.gold === 57);
  const wall = lender.s.builds.find(
    (b) => b.owner === lender.id && b.type === 3,
  );
  lender.write({ op: "sell", id: wall.id });
  await all(
    "protected slot freed",
    (s) => s.builds.length === 12 && slots(s, lender).held === 1,
  );
  lender.write({ op: "lendSlot", from: 0 });
  await all(
    "offered",
    (s) => slots(s, borrower).open === 1 && slots(s, lender).offered === 1,
  );
  place(borrower, 3, 16);
  await all(
    "loan filled",
    (s) => s.builds.length === 13 && slots(s, lender).lent === 1,
  );
  const loan = borrower.s.builds.find((b) => b.lender === lender.id);
  assert.equal(loan.owner, borrower.id);
  const seat = group.indexOf(lender);
  lender.ws.close();
  await until("disconnected lender", () => player(borrower.s, lender).offline);
  const back = (group[seat] = await join(lender.code, seat, lender.resume));
  assert.equal(back.id, lender.id);
  await all(
    "reconnected",
    (s) => !player(s, back).offline && slots(s, back).lent === 1,
  );
  borrower.write({ op: "sell", id: loan.id });
  await all(
    "returned",
    (s) =>
      slots(s, back).held === 1 &&
      slots(s, borrower).open === 0 &&
      s.gold === 69,
  );
  back.write({ op: "place", type: 3, x: wall.x, z: wall.z });
  await all("restored field", (s) => s.builds.length === 13 && s.gold === 49);
  for (const c of group) {
    assert.equal(slots(c.s, c).used, 9);
    assert.equal(slots(c.s, c).open, 0);
  }
  stats.push(group.indexOf(winner));
  return group;
}
// A permanent departure reassigns each defense. Inspect how reassignment
// changes capacity when everyone already has a pair of light defenses.
async function inspectDeparture(group) {
  const source = group[0],
    leaving = group[3];
  const describe = (stage) =>
    console.log(
      JSON.stringify({
        stage,
        objects: source.s.builds.length,
        used: slots(source.s, source).used,
        cap: 9,
        open: source.s.players.map((p) => slotInfo(source.s, p, 9).open),
      }),
    );
  describe("before");
  leaving.write({ op: "leave" });
  await until("permanent departure", () => source.s.players.length === 3);
  describe("permanent departure");
  group[3] = await join(source.code, 3);
  await until("replacement", () => source.s.players.length === 4);
  describe("new seat");
  const b = source.s.builds.find(
    (b) => b.type === 3 && player(source.s, { id: b.owner }).gold >= 4,
  );
  const builder = group.find((c) => c.id === b.owner);
  builder.write({ op: "sell", id: b.id });
  await until("wall sale", () => source.s.builds.length === 12);
  describe("wall sold");
  if (!live) {
    // The replacement's protected share gets the newly freed slot first.
    assert.equal(slots(source.s, source).used, 8);
    const next = group[3];
    assert.equal(slots(source.s, next).canLend, true);
    next.write({ op: "lendSlot", from: 0 });
    await until(
      "replacement lends slot",
      () => slots(source.s, builder).available === 1,
    );
    assert.equal(slots(source.s, next).open, 0);
  }
  const prior = builder.notices.length;
  builder.write({ op: "place", type: 3, x: b.x, z: b.z });
  await until(
    "rebuild result",
    () => source.s.builds.length === 13 || builder.notices.length > prior,
  );
  if (!live) {
    assert.equal(source.s.builds.length, 13);
    assert.equal(slots(source.s, builder).used, 9);
    assert.equal(slots(source.s, builder).borrowed, 1);
  }
  console.log(
    JSON.stringify({
      replaced: source.s.builds.length === 13,
      notice: builder.notices.slice(prior),
      gold: player(source.s, builder).gold,
    }),
  );
}
const quantile = (values, p) =>
  values.length
    ? +values
        .slice()
        .sort((a, b) => a - b)
        [Math.floor((values.length - 1) * p)].toFixed(3)
    : null;
let timer;
try {
  url = live
    ? "wss://emberwatch.fly.dev/"
    : "ws://127.0.0.1:" + parseInt((await once(server.stdout, "data"))[0]);
  const groups = await Promise.all(Array.from({ length: rooms }, setup));
  const peers = groups.flat();
  console.log(
    "Build, race, light replacement, loan, reconnect and return passed in",
    groups.length,
    "rooms",
  );
  if (departure) await inspectDeparture(peers);
  else {
    for (const c of peers) c.write({ op: "ready" });
    await until("battle", () => peers.every((c) => c.s.phase === "Battle"));
    const start = times();
    for (const c of peers) c.measure = true;
    timer = setInterval(() => {
      for (const c of peers) {
        const i = ++c.seq;
        c.ws.send(
          inputPacket({
            seq: i,
            fire: true,
            auto: true,
            x: Math.sin(i / 24),
            z: Math.cos(i / 24),
          }),
        );
      }
    }, 50);
    await wait(seconds * 1000);
    clearInterval(timer);
    const elapsed = (times() - start) / 1000;
    assert.ok(
      peers.every(
        (c) => c.ws.readyState === 1 && c.s.phase === "Battle" && c.last,
      ),
    );
    console.log(
      JSON.stringify({
        target: live ? "Fly" : "loopback",
        rooms,
        players: peers.length,
        seconds: elapsed,
        frames: frameBytes.length,
        framesPerPlayerSec: +(
          frameBytes.length /
          elapsed /
          peers.length
        ).toFixed(2),
        meanKBps: +(
          frameBytes.reduce((a, b) => a + b, 0) /
          1000 /
          elapsed /
          peers.length
        ).toFixed(2),
        p50ms: quantile(gaps, 0.5),
        p95ms: quantile(gaps, 0.95),
        p99ms: quantile(gaps, 0.99),
        maxGap: quantile(gaps, 1),
        jumps: ticks.filter((d) => d > 1).length,
        peakRoomMs: quantile(steps, 1),
        winningSeat: stats,
      }),
    );
  }
} finally {
  clearInterval(timer);
  for (const socket of sockets)
    if (socket.readyState === 1) {
      socket.send(JSON.stringify({ op: "leave" }));
      socket.close();
    }
  await wait(150);
  server?.kill();
}
