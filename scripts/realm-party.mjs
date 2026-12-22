// Loopback transport harness. Drive the real room protocol without sleeping
// between 20 Hz ticks. Four independent patch consumers must stay identical.
import { EventEmitter } from "node:events";
import assert from "node:assert/strict";
import { roadConnection, stepRoads } from "../road-room.js";
import { patchFrame } from "../public/road-wire.js";
import { restoreState } from "../public/quest.js";
import { placementBlock, limit, upgrade } from "../public/game.js";
import { slotsLeft } from "../public/economy.js";
import { forks } from "../public/realm-data.js";
import { random } from "./late-upgrades/profiles.mjs";
import { battlefields, heroes } from "../public/campaign.js";
const seed = 305;
Math.random = random(seed);
const initial = forks(seed, 0)[0].id;
class Client extends EventEmitter {
  readyState = 1;
  bufferedAmount = 0;
  bytes = 0;
  send(text) {
    const m = JSON.parse(text);
    this.bytes += Buffer.byteLength(text);
    if (m.error) throw Error(m.error);
    if (m.code) Object.assign(this, m);
    if (m.travel) this.travel = m.travel;
    if (m.frame || m.delta) this.raw = m.frame ?? patchFrame(this.raw, m.delta);
    assert(!m.reward, "No permanent loot on this route");
  }
  close() {
    this.readyState = 3;
    this.emit("close");
  }
  act(op, args = {}) {
    this.emit(
      "message",
      JSON.stringify({ op, road: this.raw?.realm.id ?? initial, ...args }),
    );
  }
}
const seats = [];
function connect(hero, code, token) {
  const c = new Client();
  seats.push(c);
  roadConnection(c);
  c.act("join", { kind: "long", tier: 0, seed, code, token, load: { hero } });
  return c;
}
let ticks = 0;
function advance(n) {
  ticks += n;
  stepRoads(n, performance.now(), ticks);
}
try {
  const host = connect(0);
  for (const h of [2, 4, 3]) connect(h, host.code);
  host.act("begin");
  const team = seats.slice();
  for (let round = 0; round < 4; round++) {
    const s = restoreState(host.raw),
      site = battlefields[s.map].sites[0].point;
    for (const c of team) {
      const p = s.players.find((p) => p.id === c.id);
      if (round === 0 || round === 2) c.act("pick", { index: 0 });
      const dx = site.x - p.x,
        dz = site.z - p.z;
      c.act("input", {
        x: dx / Math.hypot(dx, dz),
        z: dz / Math.hypot(dx, dz),
      });
    }
    advance(80);
    for (let i = 0; i < 4; i++)
      for (const c of team) {
        const view = restoreState(host.raw);
        const p = view.players.find((u) => u.id === c.id);
        if (!slotsLeft(view, p, limit(view))) continue;
        for (let j = 0; j < 36; j++) {
          const a = (j * Math.PI) / 4 + 0.19,
            r = 3 + 2 * Math.floor(j / 8);
          const q = {
            x: site.x + r * Math.sin(a),
            z: site.z + r * Math.cos(a),
            heading: a - Math.PI,
            type: heroes[p.hero].kit[0],
          };
          if (!placementBlock(view, q)) {
            c.act("place", q);
            advance(2);
            break;
          }
        }
      }
    for (const c of team) {
      const p = host.raw.players.find((u) => u.id === c.id);
      for (const b of host.raw.builds.filter((b) => b.owner === p.id)) {
        if (b.level < 5 && upgrade(b) <= p.gold) c.act("upgrade", { id: b.id });
      }
      c.act("ready");
    }
    advance(2);
    assert.equal(host.raw.phase, "Battle");
    for (let tick = 0; tick < 3000 && host.raw.phase === "Battle"; tick += 2)
      advance(2);
    for (const c of team) assert.deepEqual(c.raw, host.raw);
    console.log(host.raw.lastWave?.wave, host.raw.phase, host.raw.hp);
    assert.equal(host.raw.phase, round === 3 ? "Victory" : "Build");
  }
  for (const c of team) c.act("vote", { index: c === host ? 1 : 0 });
  const next = forks(seed, 1)[0].id;
  assert(team.every((c) => c.travel === next));
  for (const c of team) c.close();
  for (const [i, c] of team.entries()) {
    const member = connect(i, c.code, c.token);
    assert.equal(member.id, c.id);
    assert.equal(member.raw.realm.id, next);
    assert.deepEqual(member.raw.realm.relics, [0]);
    assert(member.raw.players.every((u) => u.cards.length === 2));
  }
  console.log(
    "Party traveled to",
    next,
    "·",
    Math.round(host.bytes / (ticks / 20) / 1024),
    "KiB/s per player",
  );
} finally {
  for (const c of seats) if (c.readyState === 1) c.act("leave");
}
