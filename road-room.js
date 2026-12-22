import { randomInt, randomUUID } from "node:crypto";
import {
  advance,
  command,
  createQuest,
  recruit,
  encodeState,
  vote,
} from "./public/quest.js";
import { catalog, forks } from "./public/realm-data.js";
import { outfit } from "./public/campaign.js";
import { closeWallet } from "./public/economy.js";
import { changes } from "./public/road-wire.js";
const rooms = new Map();
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const send = (c, x) => {
  if (c?.readyState === 1) c.send(JSON.stringify(x));
};
const coord = (x, d = 140) =>
  Number.isFinite(x) ? Math.max(-d, Math.min(d, x)) : 0;
const current = (room, id) => room.s.players.find((p) => p.id === id);
function snapshot(s) {
  const data = encodeState(s);
  // No raw loadouts, resume keys or private loot inside the shared delta.
  data.players = s.players.map(({ reward, find, ...p }) => p);
  return JSON.parse(
    JSON.stringify(data, (_, v) =>
      v instanceof Set
        ? [...v]
        : typeof v === "number" && !Number.isInteger(v)
          ? Math.round(v * 1000) / 1000
          : v,
    ),
  );
}
function publish(room) {
  const s = room.s;
  const next = snapshot(s);
  const delta = room.prev && changes(room.prev, next);
  // Retain a private receipt across slow sockets, travel and reconnect.
  for (const p of s.players) {
    if (p.reward && room.rewards.get(p.id)?.drop !== p.reward)
      room.rewards.set(p.id, {
        drop: p.reward,
        token: randomUUID(),
        hero: p.hero,
        road: s.realm.id,
        tier: s.mode,
        kind: s.realm.kind,
        clear: s.phase === "Victory",
      });
  }
  let packet, full;
  for (const [id, c] of room.clients) {
    if (c.readyState !== 1) continue;
    if (c.bufferedAmount > 32768) {
      c.reset = true;
      continue;
    }
    if (!room.prev || c.reset) {
      c.send((full ??= JSON.stringify({ frame: next })));
      c.reset = false;
    } else if (delta) c.send((packet ??= JSON.stringify({ delta })));
    const reward = room.rewards.get(id);
    if (reward && c.sent !== reward.token) {
      send(c, { reward });
      c.sent = reward.token;
    }
  }
  room.prev = next;
}
function travel(room, id) {
  const old = room.s,
    r = old.realm;
  const s = createQuest({
    id,
    kind: r.kind,
    stage: r.stage + 1,
    seed: r.seed,
    online: true,
    used: r.used,
    relics: [...r.relics, r.gift],
  });
  for (const p of old.players) {
    const member = recruit(s, p.id, p.name, room.loads.get(p.id), p.cards);
    member.offline = p.offline;
  }
  room.s = s;
  room.prev = null;
  room.inputs = {};
  for (const c of room.clients.values()) send(c, { travel: id });
}
function remove(room, id) {
  if (room.clients.has(id)) return;
  const p = current(room, id);
  if (!p) return;
  room.tokens.delete(id);
  room.loads.delete(id);
  room.rewards.delete(id);
  const s = room.s;
  s.players = s.players.filter((u) => u !== p);
  if (!s.players.length) {
    rooms.delete(room.code);
    return;
  }
  closeWallet(s, p);
  for (const b of [...s.hand, s.held, s.collector?.loot])
    if (b?.owner === id) b.owner = s.players[0].id;
  for (const u of s.players) {
    u.ready = false;
    delete u.vote;
  }
}
export function roadConnection(c) {
  let room,
    id,
    joined = false,
    requests = 0,
    alive = true;
  c.on("error", () => c.terminate());
  c.on("pong", () => {
    alive = true;
  });
  const heartbeat = setInterval(() => {
    if (!alive) return c.terminate();
    alive = false;
    c.ping();
    requests = 0;
  }, 10000);
  function fail(error) {
    send(c, { error });
    c.close();
  }
  c.on("message", (raw) => {
    if (++requests > 420) return;
    let a;
    try {
      a = JSON.parse(raw);
    } catch {
      return;
    }
    if (!a || typeof a.op !== "string") return;
    if (!joined) {
      if (a.op !== "join") return;
      let code = a.code;
      if (!code) {
        const { road, kind, tier, seed } = a;
        if (
          !catalog.has(road) ||
          !["free", "story", "long"].includes(kind) ||
          ![0, 1, 2].includes(tier) ||
          !Number.isSafeInteger(seed) ||
          (kind === "long" && !forks(seed, 0).some((v) => v.id === road))
        )
          return fail("Invalid starting road");
        do {
          code =
            "R" +
            Array.from({ length: 5 }, () => alphabet[randomInt(32)]).join("");
        } while (rooms.has(code));
        room = {
          s: createQuest({ id: road, kind, tier, seed, online: true }),
          code,
          serial: 0,
          clients: new Map(),
          tokens: new Map(),
          loads: new Map(),
          inputs: {},
          rewards: new Map(),
        };
        room.s.realm.lobby = true;
        rooms.set(code, room);
      } else room = rooms.get(code);
      if (!room) return fail("This expedition has ended.");
      const prior =
        a.token &&
        [...room.tokens.entries()].find(([, seat]) => seat.token === a.token);
      if (prior) {
        id = prior[0];
        clearTimeout(prior[1].timer);
        const old = room.clients.get(id);
        if (old) {
          room.clients.delete(id);
          old.close(4001);
        }
        const hero = current(room, id);
        hero.offline = false;
        if (
          room.s.realm.kind !== "long" &&
          room.s.phase === "Build" &&
          room.s.wave === 1 &&
          !room.s.builds.length &&
          a.load?.hero === hero.hero
        ) {
          room.loads.set(id, a.load);
          outfit(hero, a.load);
        }
        delete room.inputs[id];
      } else {
        if (!room.s.realm.lobby)
          return fail("Construction has begun. Ask the host for a new lobby.");
        if (room.s.realm.kind === "long" && room.s.realm.stage > 0)
          return fail("This night is already underway.");
        if (a.token) return fail("Your seat has expired.");
        id = ++room.serial;
        const name =
          String(typeof a.name === "string" ? a.name : "")
            .replace(/[^a-zA-Z0-9 _-]/g, "")
            .trim()
            .slice(0, 14) || "Ember";
        const load =
          a.load && typeof a.load === "object" ? a.load : { hero: 0 };
        const p = recruit(room.s, id, name, load);
        if (!p)
          return fail("Join before construction starts. Four heroes maximum.");
        room.loads.set(id, load);
        room.tokens.set(id, { token: randomUUID() });
        for (const u of room.s.players) u.ready = false;
      }
      joined = true;
      room.clients.set(id, c);
      c.reset = true;
      send(c, { code, id, token: room.tokens.get(id).token });
      publish(room);
      return;
    }
    if (room.clients.get(id) !== c) return;
    const s = room.s,
      p = current(room, id);
    if (a.op === "claim") {
      if (a.token === room.rewards.get(id)?.token) {
        room.rewards.delete(id);
        delete p.reward;
      }
      return;
    }
    if (a.op === "leave") {
      c.exit = true;
      c.close();
      return;
    }
    if (a.road !== s.realm.id) return;
    if (s.realm.lobby) {
      if (a.op === "begin" && s.players[0] === p) {
        if (s.players.some((u) => u.offline))
          return send(c, { notice: "Waiting for a hero to reconnect." });
        s.realm.lobby = false;
        publish(room);
      }
      return;
    }
    if (a.op === "input") {
      room.inputs[id] = {
        x: coord(a.x, 1),
        z: coord(a.z, 1),
        ax: coord(a.ax),
        az: coord(a.az),
        fire: !!a.fire,
        auto: !!a.auto,
        time: performance.now(),
      };
      return;
    }
    if (a.op === "vote") {
      const next = vote(s, p, a.index);
      if (next) travel(room, next);
      return;
    }
    const error = command(s, p, a);
    if (typeof error === "string") send(c, { notice: error });
  });
  c.on("close", () => {
    clearInterval(heartbeat);
    if (!joined || room.clients.get(id) !== c) return;
    delete room.inputs[id];
    room.clients.delete(id);
    const p = current(room, id);
    p.offline = true;
    p.ready = false;
    if (c.exit) return remove(room, id);
    room.tokens.get(id).timer = setTimeout(() => remove(room, id), 30000);
  });
}
export function stepRoads(steps, now, sequence) {
  for (const room of rooms.values()) {
    if (!room.clients.size) continue;
    const s = room.s;
    if (s.realm.lobby) {
      if (sequence % 5 === 0) publish(room);
      continue;
    }
    for (const id in room.inputs)
      if (now - room.inputs[id].time > 500) delete room.inputs[id];
    const fx = s.fx;
    for (let n = 0; n < steps; n++) {
      advance(s, room.inputs);
      fx.push(...s.fx);
    }
    s.fx = fx.slice(-90);
    if (
      sequence % 2 === 0 ||
      steps > 1 ||
      s.phase !== room.prev?.phase ||
      s.wave !== room.prev?.wave
    ) {
      publish(room);
      s.fx = [];
    }
  }
}
