// Four normal seats in a temporary Long Night room. No client telemetry.
// node scripts/bench-road.mjs wss://emberwatch.fly.dev/road 2
import { WebSocket } from "ws";
import { setTimeout as wait } from "node:timers/promises";
import { patchFrame } from "../public/road-wire.js";
import { restoreState } from "../public/quest.js";
import { heroes, battlefields } from "../public/campaign.js";
import { towers, placementBlock, limit, upgrade } from "../public/game.js";
import { slotsLeft } from "../public/economy.js";
const url = process.argv[2] || "ws://localhost:3000/road";
const waves = Number(process.argv[3] || 2);
if (!(Number.isInteger(waves) && waves >= 1 && waves <= 4))
  throw Error("Specify 1–4 waves");
const now = () => performance.now();
const round = (x) => Math.round(100 * x) / 100;
function stats(list) {
  const a = list.slice().sort((a, b) => a - b);
  if (!a.length) return { n: 0 };
  const p = (f) => round(a[Math.ceil(f * a.length) - 1]);
  return { n: a.length, p50: p(0.5), p95: p(0.95), p99: p(0.99), max: p(1) };
}
let failure, code, phase, started, clock, ping;
const clients = [],
  road = "ferry";
async function until(fn, timeout = 6000) {
  const end = now() + timeout;
  while (!fn()) {
    if (failure) throw failure;
    if (now() > end) throw Error("Timeout waiting for " + fn.toString());
    await wait(10);
  }
}
function send(c, op, fields = {}) {
  const text = JSON.stringify({ ...fields, op, road });
  if (phase) c.up += Buffer.byteLength(text);
  c.ws.send(text);
}
async function connect(hero) {
  const start = now();
  const ws = new WebSocket(url, {
    handshakeTimeout: 30000,
    perMessageDeflate: false,
  });
  const c = { hero, ws, dir: 0 };
  clients.push(c);
  ws.on("error", (err) => (failure = err));
  ws.on("close", () => (failure ??= Error("Disconnected")));
  ws.on("open", () => {
    c.open = now() - start;
    send(c, "join", {
      kind: "long",
      tier: 0,
      seed: 305,
      code,
      load: { hero },
      name: "Bench" + hero,
    });
  });
  ws.on("pong", (buf) => {
    const t = Number(buf.toString());
    if (phase && t >= started) c.rtt.push(now() - t);
  });
  ws.on("message", (buf) => {
    const t = now();
    if (phase) {
      c.down += buf.length;
      const i = Math.floor((t - started) / 1000);
      c.bins[i] = (c.bins[i] || 0) + buf.length;
    }
    const m = JSON.parse(buf);
    if (m.error) failure = Error(m.error);
    if (m.notice) console.error("Notice", hero, m.notice);
    if (m.code) {
      code = m.code;
      c.id = m.id;
    }
    if (!m.frame && !m.delta) return;
    c.raw = m.frame || patchFrame(c.raw, m.delta);
    c.p = c.raw.players.find((p) => p.id === c.id);
    if (c.join === undefined) c.join = t - start;
    if (!phase) return;
    if (m.frame) c.full++;
    c.frames++;
    if (c.last) c.gaps.push(t - c.last);
    c.last = t;
    if (c.probe && (c.p.x - c.probe.x) * c.probe.dir > 0.02) {
      c.motion.push(t - c.probe.t);
      c.probe = null;
    }
    if (c.built != null && c.raw.builds.length > c.built) {
      c.placement.push(t - c.sentAt);
      c.built = null;
    }
    c.peak = Math.max(c.peak, c.raw.enemies.length);
    c.decode.push(now() - t);
  });
  await until(() => c.p, 33000);
}
function start(name) {
  for (const c of clients)
    Object.assign(c, {
      up: 0,
      down: 0,
      frames: 0,
      full: 0,
      last: 0,
      gaps: [],
      rtt: [],
      motion: [],
      placement: [],
      decode: [],
      peak: 0,
      bins: [],
      probe: null,
      attempts: 0,
    });
  started = now();
  phase = name;
}
function finish() {
  const seconds = (now() - started) / 1000;
  const sum = (k) => clients.reduce((a, c) => a + c[k], 0);
  const all = (k) => clients.flatMap((c) => c[k]);
  const rate = (k) => round(sum(k) / 4 / seconds / 1000);
  const bins = clients.flatMap((c) =>
    Array.from(
      { length: Math.floor(seconds) },
      (_, i) => (c.bins[i] || 0) / 1000,
    ),
  );
  console.log(
    JSON.stringify({
      phase,
      seconds: round(seconds),
      downKBps: rate("down"),
      upKBps: rate("up"),
      down1sKBps: stats(bins),
      roomOutKBps: round(sum("down") / seconds / 1000),
      updatesPerSecond: round(sum("frames") / 4 / seconds),
      rttMs: stats(all("rtt")),
      gapMs: stats(all("gaps")),
      over200ms: all("gaps").filter((t) => t > 200).length,
      placementMs: stats(all("placement")),
      movementMs: stats(all("motion")),
      attempts: sum("attempts"),
      parsePatchMs: stats(all("decode")),
      peakEnemies: Math.max(...clients.map((c) => c.peak)),
      extraFullFrames: sum("full"),
      towers: clients[0].raw.builds.length,
      phaseAtEnd: clients[0].raw.phase,
    }),
  );
  phase = null;
}
function input(c) {
  if (c.dir && c.pending) {
    c.pending = false;
    c.attempts++;
    c.probe = { x: c.p.x, t: now(), dir: c.dir };
  }
  send(c, "input", {
    x: c.dir,
    z: 0,
    fire: c.raw.phase === "Battle",
    auto: true,
    ax: 12.34251821837846,
    az: -3.915341292502834,
  });
}
async function build() {
  const host = clients[0];
  for (let n = 0; n < 4; n++)
    for (const c of clients) {
      const s = restoreState(host.raw),
        p = s.players.find((v) => v.id === c.id);
      if (
        p.gold < towers[heroes[c.hero].kit[0]].price ||
        !slotsLeft(s, p, limit(s))
      )
        continue;
      const site = battlefields[s.map].sites[0].point;
      for (let i = 0; i < 36; i++) {
        const a = (i * Math.PI) / 4 + 0.19,
          r = 3 + Math.floor(i / 8) * 2;
        const q = {
          x: site.x + r * Math.sin(a),
          z: site.z + r * Math.cos(a),
          heading: a - Math.PI,
          type: heroes[c.hero].kit[0],
        };
        if (placementBlock(s, q)) continue;
        const count = s.builds.length;
        c.built = count;
        c.sentAt = now();
        send(c, "place", q);
        await until(() => clients.every((v) => v.raw.builds.length > count));
        break;
      }
    }
  for (const c of clients) {
    let gold = c.p.gold;
    for (const b of c.raw.builds.filter((b) => b.owner === c.id)) {
      if (b.level < 5 && upgrade(b) <= gold) {
        gold -= upgrade(b);
        send(c, "upgrade", { id: b.id });
      }
    }
  }
}
try {
  for (const hero of [0, 2, 4, 3]) await connect(hero);
  const host = clients[0];
  console.log(
    JSON.stringify({
      url: new URL(url).host,
      websocketMs: clients.map((c) => round(c.open)),
      firstStateMs: clients.map((c) => round(c.join)),
      lobby: !!host.raw.realm.lobby,
    }),
  );
  if (host.raw.realm.lobby) {
    send(host, "begin");
    await until(() => !host.raw.realm.lobby);
  }
  ping = setInterval(() => {
    for (const c of clients)
      if (c.ws.readyState === 1) c.ws.ping(String(now()));
  }, 1000);
  clock = setInterval(() => {
    for (const c of clients) if (c.ws.readyState === 1) input(c);
  }, 50);
  for (let i = 0; i < waves; i++) {
    if (i === 0 || i === 2) {
      for (const c of clients) send(c, "pick", { index: 0 });
      await until(() => clients.every((c) => c.p.cards.length === (i ? 2 : 1)));
    }
    start("build " + host.raw.wave);
    await build();
    await wait(4000);
    finish();
    const wave = host.raw.wave;
    for (const c of clients) send(c, "ready");
    await until(() => clients.every((c) => c.raw.phase === "Battle"));
    start("combat " + wave);
    let next = now() + 400,
      dir = 1;
    while (host.raw.phase === "Battle") {
      if (failure) throw failure;
      if (now() - started > 220000) throw Error("Wave stalled");
      if (now() >= next) {
        for (const c of clients) {
          if (c.p.dead) continue;
          c.dir = dir;
          c.pending = !!dir;
          if (!dir) c.probe = null;
        }
        next = now() + (dir ? 420 : 655);
        dir = dir ? 0 : 1;
        // Alternate around the actual spawn, including off-center starting lanes.
        if (dir) dir = host.attempts % 2 ? -1 : 1;
      }
      await wait(10);
    }
    finish();
    for (const c of clients) {
      c.dir = 0;
      input(c);
    }
    if (host.raw.phase !== "Build") break;
    await until(() => clients.every((c) => c.raw.phase === "Build"));
  }
} finally {
  clearInterval(clock);
  clearInterval(ping);
  for (const c of clients)
    if (c.ws.readyState === 1) {
      send(c, "leave");
      c.ws.close();
    } else c.ws.terminate();
}
