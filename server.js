import http from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { pipeline } from "node:stream";
import { readFile, stat } from "node:fs/promises";
import { randomInt, randomUUID } from "node:crypto";
import { WebSocketServer } from "ws";
import { campaignRecord, canStart } from "./public/progression.js";
import { maps } from "./public/campaign.js";
import {
  fresh,
  nightRun,
  join,
  act,
  tick,
  startIfReady,
  towers,
} from "./public/game.js";
import { resetWallets, closeWallet } from "./public/economy.js";
import { clock, STEP } from "./public/net.js";
import { readInput } from "./public/wire.js";
import { publish } from "./room-stream.js";
import { reporting } from "./reports.js";
import {
  startReport,
  stopReport,
  stats,
  buildIssue,
  finishReport,
} from "./public/playtest.js";
const reports = reporting(process.env);
const files = {
  "three.module.js": "three/build/three.module.js",
  "three.core.js": "three/build/three.core.js",
};
for (const [name, weight] of [
  ["cinzel", 900],
  ["cinzel", 700],
  ["nunito-sans", 700],
])
  files[name + weight + ".woff2"] =
    "@fontsource/" +
    name +
    "/files/" +
    name +
    "-latin-" +
    weight +
    "-normal.woff2";
const compressed = existsSync(new URL("./gz/index.html.gz", import.meta.url));
// Music players request byte ranges when resuming or seeking within a song.
function serveAudio(req, res, url, size) {
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Content-Type", "audio/mpeg");
  let start = 0,
    end = size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if (req.method === "GET" && range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else start = Math.max(0, size - Number(range[2]));
    if (start > end) {
      res.writeHead(416, { "Content-Range": "bytes */" + size });
      return res.end();
    }
    res.statusCode = 206;
    res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  res.setHeader("Content-Length", end - start + 1);
  if (req.method === "HEAD") return res.end();
  pipeline(createReadStream(url, { start, end }), res, () => {});
}
const server = http.createServer(async (req, res) => {
  if (req.url.startsWith("/api/")) return reports.handle(req, res);
  if (req.url === "/healthz") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("ok");
    return;
  }
  const file = req.url.split("?")[0].slice(1) || "index.html";
  try {
    if (!/^[\w.-]+$/.test(file)) throw Error();
    const acceptsGzip =
      compressed &&
      /\.(js|css|html)$/.test(file) &&
      /\bgzip\b(?!\s*;\s*q=0(?:\.0*)?(?:,|$))/.test(
        req.headers["accept-encoding"] || "",
      );
    // A local edit can outlive a precompressed build. Never mix an old
    // browser simulation with the current server or save format.
    const source = new URL(
      Object.hasOwn(files, file)
        ? "node_modules/" + files[file]
        : "public/" + file,
      import.meta.url,
    );
    const packed =
      acceptsGzip && new URL("gz/" + file + ".gz", import.meta.url);
    const [raw, cached] = await Promise.all([
      stat(source),
      packed && stat(packed).catch(() => null),
    ]);
    const gzip = cached && cached.mtimeMs >= raw.mtimeMs;
    const url = gzip ? packed : source;
    const info = gzip ? cached : raw;
    const etag = '"' + info.mtimeMs + "-" + info.size + '"';
    res.setHeader("Vary", "Accept-Encoding");
    res.setHeader("Cache-Control", "public, no-cache");
    res.setHeader("ETag", etag);
    if (req.headers["if-none-match"] === etag) {
      res.writeHead(304);
      res.end();
      return;
    }
    if (file.endsWith(".mp3")) return serveAudio(req, res, url, info.size);
    const data = await readFile(url);
    if (gzip) res.setHeader("Content-Encoding", "gzip");
    res.writeHead(200, {
      "Content-Length": data.length,
      "Content-Type":
        {
          js: "text/javascript",
          css: "text/css",
          html: "text/html",
          png: "image/png",
          webp: "image/webp",
          woff2: "font/woff2",
          svg: "image/svg+xml",
        }[file.split(".").pop()] || "application/octet-stream",
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
// The same drop may be resent after a refresh. A replay of the same wave
// produces a distinct reward object, including when the player retries.
const claims = new WeakMap();
const rooms = new Map(),
  ws = new WebSocketServer({ server, maxPayload: 1024 });
// Consent is per seat, including disconnected seats in the grace period.
// One opt-out discards the entire map, even if that player leaves.
function allowReports(room, id, enabled, creating = false) {
  if (enabled === true) room.consent.add(id);
  else {
    room.consent.delete(id);
    stopReport(room.state);
  }
  if (creating) beginReport(room);
  const r = stats(room.state);
  if (r) r.party = Math.max(r.party, room.state.players.length);
}
function beginReport(room) {
  if (
    reports.available() &&
    room.state.players.every((p) => room.consent.has(p.id))
  )
    startReport(room.state, reports.save);
}
let uid = 0;
function send(c, payload) {
  if (c.readyState === 1 && c.bufferedAmount < 150000)
    c.send(JSON.stringify(payload));
}
import { roadConnection, stepRoads } from "./road-room.js";
ws.on("connection", (c, req) => {
  if (req.url === "/road") return roadConnection(c);
  c.on("error", () => c.terminate());
  let room,
    id = ++uid,
    count = 0;
  // Protocol pongs are handled by the browser even if the render thread is busy.
  let pending = null;
  function probe() {
    if (c.readyState !== 1) return;
    const now = performance.now();
    if (pending !== null) {
      if (now - pending > 12000) c.terminate();
      return;
    }
    pending = now;
    c.ping(String(now));
  }
  const pulse = setInterval(() => {
    count = 0;
    probe();
  }, 3000);
  c.on("pong", (data) => {
    if (pending === null || String(pending) !== data.toString()) return;
    const rtt = Math.round(performance.now() - pending);
    pending = null;
    if (room) {
      const r = stats(room.state);
      if (r) {
        r.ping += rtt;
        r.samples++;
      }
      send(c, { rtt, simulationMs: Math.round((c.peakStep || 0) * 100) / 100 });
      c.peakStep = 0;
    }
  });
  c.on("message", (raw, binary) => {
    if (room && room.clients.get(id) !== c) return;
    if (++count > 300) return;
    let a;
    try {
      a = binary && c.compact ? readInput(raw) : JSON.parse(raw);
    } catch {
      return;
    }
    if (!a || typeof a.op !== "string") return;
    if (!room) {
      if (a.op !== "join") return;
      let code = a.code;
      c.binary = a.binary === true;
      c.compact = c.binary && a.compact === 1;
      if (a.resume) {
        const r = rooms.get(code),
          entry = r?.tokens.get(a.resume);
        if (!entry) {
          send(c, { error: "Session expired" });
          return;
        }
        id = entry.id;
        const old = r.clients.get(id);
        if (old) old.close(4001, "Seat resumed");
        delete r.inputs[id];
        room = r;
        c.token = a.resume;
        clearTimeout(entry.timer);
        r.clients.set(id, c);
        const p = r.state.players.find((v) => v.id === id);
        p.offline = false;
        allowReports(room, id, a.reports);
        send(c, {
          id,
          code,
          resume: c.token,
          compact: c.compact ? 1 : undefined,
          region: process.env.FLY_REGION || "local",
        });
        probe();
        return;
      }
      if (!code) {
        // The host seeds a room once. Guest saves and later travel messages
        // cannot change its progression or turn Free Play into Campaign.
        const record = a.freePlay === true ? null : campaignRecord(a.campaign);
        if (a.night !== true && !canStart(record, a.map ?? 0, a.mode ?? 0)) {
          send(c, { error: "Chapter or difficulty locked" });
          return;
        }
        do {
          code = Array.from(
            { length: 5 },
            () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)],
          ).join("");
        } while (rooms.has(code));
        const state =
          a.night === true
            ? nightRun()
            : fresh(a.map ?? 0, a.mode ?? 0, record);
        if (a.goldMode !== "shared") resetWallets(state);
        rooms.set(code, {
          code,
          state,
          tokens: new Map(),
          clients: new Map(),
          consent: new Set(),
          inputs: {},
        });
      }
      let r = rooms.get(code);
      if (!r || r.state.players.length >= 4) {
        send(c, { error: r ? "Room full" : "Room not found" });
        return;
      }
      room = r;
      r.clients.set(id, c);
      join(
        r.state,
        id,
        (typeof a.name === "string" ? a.name : "Ranger")
          .replace(/[^a-zA-Z0-9 _-]/g, "")
          .trim()
          .slice(0, 14) || "Ranger",
        a.load,
        r.state.players.length ? (a.cleared ?? 0) : undefined,
      );
      allowReports(r, id, a.reports, r.state.players.length === 1);
      if (a.reconnect === true) {
        c.token = randomUUID();
        room.tokens.set(c.token, { id });
      }
      send(c, {
        id,
        code,
        resume: c.token,
        compact: c.compact ? 1 : undefined,
        region: process.env.FLY_REGION || "local",
      });
      probe();
      return;
    }
    if (a.op === "reports") return allowReports(room, id, a.enabled);
    if (a.op === "buildIssue") {
      if (Number.isInteger(a.type) && towers[a.type])
        buildIssue(room.state, a.type, a.kind);
      return;
    }
    if (a.op === "leave") {
      c.exit = true;
      c.close();
      return;
    }
    if (a.op === "claim") {
      const p = room.state.players.find((v) => v.id === id);
      if (
        p?.reward &&
        p.reward.wave === a.wave &&
        (a.claim === undefined || claims.get(p.reward) === a.claim)
      )
        p.reward = null;
      return;
    }
    if (a.op === "input") {
      const map = maps[room.state.map];
      const num = (n, limit = 1) =>
        Number.isFinite(n) ? Math.max(-limit, Math.min(n, limit)) : 0;
      // A sequence identifies a control sample, never a duration or position.
      // Multiple changes in one tick collapse to the last one as before.
      if (a.seq !== undefined) {
        if (
          !Number.isSafeInteger(a.seq) ||
          a.seq <= (c.lastSeq || 0) ||
          a.seq > 0xffffffff
        )
          return;
        c.lastSeq = a.seq;
      } else if (c.lastSeq) return;
      room.inputs[id] = {
        seq: a.seq,
        x: num(a.x),
        z: num(a.z),
        fire: !!a.fire,
        auto: !!a.auto,
        ax: num(a.ax, map.halfX + 2),
        az: num(a.az, map.halfZ + 2),
        time: performance.now(),
      };
      return;
    }
    if (a.op === "place" && !Number.isInteger(a.type)) return;
    const s = room.state;
    const player = s.players.find((p) => p.id === id);
    if (a.op === "requestGold") {
      const target = room.clients.get(a.to);
      if (
        !s.personal ||
        !target ||
        a.to === id ||
        !["Build", "Battle"].includes(s.phase)
      )
        return send(c, { notice: "Request unavailable" });
      const now = performance.now();
      if (now < player.nextRequest)
        return send(c, { notice: "Wait before asking again" });
      player.nextRequest = now + 10000;
      send(target, {
        notice: player.name + " asks for gold. Select their portrait to give.",
      });
      return send(c, { notice: "Gold request sent" });
    }
    const prior = s.phase;
    const notice = act(s, player, a);
    if ((prior === "Defeat" || prior === "Victory") && s.phase === "Build")
      beginReport(room);
    if (
      notice &&
      (a.op === "place" || a.op === "move") &&
      Number.isInteger(a.type) &&
      towers[a.type]
    )
      buildIssue(s, a.type, "failed");
    if (notice) send(c, { notice });
    else if (prior === "Build" && s.personal && a.op === "lendSlot") {
      for (const client of room.clients.values())
        send(client, { notice: player.name + " offered a defense slot" });
    } else if (prior === "Build" && s.personal && a.op === "reclaimSlot") {
      send(c, { notice: "Slot returned" });
    } else if (a.op === "fundPath" && s.personal) {
      const b = s.builds.find((t) => t.id === a.id);
      const owner = room.clients.get(b?.owner);
      if (owner && b.funding?.id === id)
        send(owner, {
          notice:
            player.name +
            " funded your " +
            towers[b.type].name +
            ". Choose a level 3 path.",
        });
    } else if (
      a.op === "giveGold" &&
      s.personal &&
      ["Build", "Battle"].includes(s.phase)
    ) {
      const target = room.clients.get(a.to);
      if (target)
        send(target, {
          notice: player.name + " gave you " + a.amount + " gold",
        });
      send(c, { notice: "Sent " + a.amount + " gold" });
    }
  });
  c.on("close", () => {
    clearInterval(pulse);
    if (!room || room.clients.get(id) !== c) return;
    const report = stats(room.state);
    if (report && !c.exit) report.drops++;
    room.clients.delete(id);
    delete room.inputs[id];
    const remove = () => {
      room.tokens.delete(c.token);
      room.consent.delete(id);
      const departing = room.state.players.find((p) => p.id === id);
      const slot = departing.slot;
      room.state.marks = room.state.marks.filter(
        (m) => m.kind !== 2 || m.slot !== slot,
      );
      room.state.players = room.state.players.filter((p) => p.id !== id);
      closeWallet(room.state, departing);
      if (!room.state.players.length) {
        finishReport(room.state, "left");
        rooms.delete(room.code);
      } else startIfReady(room.state);
    };
    if (c.token && !c.exit) {
      const p = room.state.players.find((p) => p.id === id);
      p.offline = true;
      p.ready = false;
      p.rushVote = false;
      room.tokens.get(c.token).timer = setTimeout(remove, 20000);
    } else remove();
  });
});
const advance = clock(performance.now());
let sequence = 0;
function simulate() {
  const now = performance.now();
  const { steps, wait } = advance(now);
  setTimeout(simulate, wait);
  if (!steps) return;
  sequence += steps;
  stepRoads(steps,now,sequence);
  for (const r of rooms.values()) {
    if (!r.clients.size) continue;
    for (const id in r.inputs)
      if (now - r.inputs[id].time > 500) delete r.inputs[id];
    const fx = r.state.fx;
    let peakStep = 0;
    for (let n = 0; n < steps; n++) {
      const start = performance.now();
      if (r.state.phase === "Build" || r.state.phase === "Battle")
        for (const id in r.inputs)
          r.inputs[id].firstTick ??= sequence - steps + n + 1;
      tick(r.state, r.inputs, STEP / 1000);
      peakStep = Math.max(peakStep, performance.now() - start);
      fx.push(...r.state.fx);
    }
    r.state.fx = fx;
    for (const c of r.clients.values())
      c.peakStep = Math.max(c.peakStep || 0, peakStep);
    publish(r, sequence);
    r.state.fx = [];
    for (const [playerId, c] of r.clients) {
      if (c.sent !== r.sent || c.readyState !== 1 || c.bufferedAmount > 8192)
        continue;
      const player = r.state.players.find((p) => p.id === playerId);
      if (player.reward && c.reward !== player.reward) {
        c.reward = player.reward;
        if (!claims.has(player.reward)) claims.set(player.reward, randomUUID());
        send(c, {
          reward: player.reward,
          hero: player.hero,
          claim: claims.get(player.reward),
        });
      }
    }
  }
}
simulate();
server.listen(process.env.PORT || 3000, process.env.HOST || "0.0.0.0", () =>
  console.log(server.address().port),
);
