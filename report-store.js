// Run SQLite and aggregation away from the 20 Hz game loop.
import { parentPort, workerData } from "node:worker_threads";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { maps, heroes } from "./public/campaign.js";
import { towers } from "./public/game.js";
import { waveCount } from "./public/waves.js";

const digest = createHash("sha256");
for (const name of ["game", "waves", "campaign", "app", "playtest"])
  digest.update(
    readFileSync(new URL("./public/" + name + ".js", import.meta.url)),
  );
const build = digest.digest("hex").slice(0, 10);
const day = () => Math.floor(Date.now() / 86400000);
const db = new DatabaseSync(workerData);
// Keep the connection reachable for the whole worker lifetime. In some
// Node versions a prepared statement alone doesn't retain its database.
parentPort.once("close", () => db.close());
db.exec(`PRAGMA secure_delete=ON;
CREATE TABLE IF NOT EXISTS matches (
 id INTEGER PRIMARY KEY, day INTEGER, build TEXT, source TEXT, data TEXT
)`);
const insert = db.prepare(
  "INSERT INTO matches(day, build, source, data) VALUES(?,?,?,?)",
);
const prune = db.prepare(
  "DELETE FROM matches WHERE day <= ? OR id <= (SELECT max(id) FROM matches)-5000",
);
// Read bounded batches so a slow summary never holds an open SQLite
// iterator across garbage collections or loads every report into memory.
const batch = db.prepare(
  "SELECT id,build,source,data FROM matches WHERE id > ? AND day > ? ORDER BY id LIMIT 128",
);
function* recentRows(since) {
  let after = 0;
  for (;;) {
    const rows = batch.all(after, since);
    if (!rows.length) return;
    yield* rows;
    after = rows.at(-1).id;
  }
}
function expire() {
  prune.run(day() - 30);
}
expire();
setInterval(expire, 3600000).unref();

const uint = (x, limit = 1000000000) =>
  Number.isSafeInteger(x) && x >= 0 && x <= limit;
const fields = (x, keys) =>
  !!x &&
  typeof x === "object" &&
  !Array.isArray(x) &&
  Object.keys(x).length === keys.length &&
  keys.every((k) => Object.hasOwn(x, k));
const typed = (rows, max, keys) =>
  Array.isArray(rows) &&
  rows.length <= max &&
  rows.every(
    (x) =>
      fields(x, ["type", ...keys]) &&
      uint(x.type, max - 1) &&
      keys.every((k) => uint(x[k])),
  ) &&
  new Set(rows.map((x) => x.type)).size === rows.length;
const costs = ["placed", "cost", "damage", "failed", "canceled"];
const actions = ["damage", "burst", "art"];
// Reject unexpected fields at every depth. Neither strings from gameplay
// nor request metadata are persisted. Solo clients are untrusted.
function valid(m, source) {
  if (
    !fields(m, [
      "schema",
      "map",
      "mode",
      "game",
      "party",
      "personal",
      "result",
      "earned",
      "spent",
      "drops",
      "ping",
      "waves",
      "towers",
      "heroes",
    ]) ||
    m.schema !== 1 ||
    !uint(m.map, maps.length - 1) ||
    !uint(m.mode, 3) ||
    !["campaign", "free", "night"].includes(m.game) ||
    !uint(m.party, 4) ||
    !m.party ||
    typeof m.personal !== "boolean" ||
    !["victory", "defeat", "left"].includes(m.result) ||
    !uint(m.earned) ||
    !uint(m.spent) ||
    !uint(m.drops) ||
    !(m.ping === null || uint(m.ping, 120000)) ||
    (source === "solo" &&
      (m.party !== 1 || m.personal || m.drops || m.ping !== null)) ||
    !typed(m.towers, towers.length, costs) ||
    !typed(m.heroes, heroes.length, actions) ||
    !Array.isArray(m.waves) ||
    !m.waves.length ||
    m.waves.length > 64
  )
    return false;
  const end =
    m.mode === 3
      ? 10000
      : waveCount({ mode: m.mode, night: m.game === "night" });
  const last = m.waves.at(-1);
  if (
    !m.waves.every(
      (w, i) =>
        fields(w, [
          "wave",
          "seconds",
          "losses",
          "breaches",
          "defense",
          "hero",
          "rush",
          "cleared",
        ]) &&
        uint(w.wave, end) &&
        w.wave > 0 &&
        (!i || w.wave === m.waves[i - 1].wave + 1) &&
        uint(w.seconds, 86400) &&
        [w.losses, w.breaches].every(
          (lanes) =>
            Array.isArray(lanes) &&
            lanes.length === 3 &&
            lanes.every((n) => uint(n, 100000)),
        ) &&
        uint(w.defense) &&
        uint(w.hero) &&
        typeof w.rush === "boolean" &&
        typeof w.cleared === "boolean" &&
        (w.cleared || w === last),
    )
  )
    return false;
  return (
    m.result === "left" ||
    (m.result === "defeat"
      ? !last.cleared
      : last.cleared && last.wave === end && m.mode !== 3)
  );
}

function summarize(filters) {
  const builds = new Set([build]);
  const totals = {
    matches: 0,
    victory: 0,
    defeat: 0,
    left: 0,
    earned: 0,
    spent: 0,
    drops: 0,
    ping: null,
  };
  let samples = 0,
    ping = 0;
  const waves = new Map(),
    towerRows = new Map(),
    heroRows = new Map();
  const days = [1, 7, 14, 30].includes(+filters.days) ? +filters.days : 30;
  for (const row of recentRows(day() - days)) {
    builds.add(row.build);
    if (
      (filters.build && filters.build !== row.build) ||
      (filters.source && filters.source !== row.source)
    )
      continue;
    const m = JSON.parse(row.data);
    if (
      ["map", "party", "mode", "game", "personal"].some(
        (k) => filters[k] && filters[k] !== String(m[k]),
      )
    )
      continue;
    totals.matches++;
    totals[m.result]++;
    for (const k of ["earned", "spent", "drops"]) totals[k] += m[k];
    if (m.ping !== null) {
      ping += m.ping;
      samples++;
    }
    for (const w of m.waves) {
      const key = w.wave * 2 + Number(w.rush);
      if (!waves.has(key))
        waves.set(key, {
          wave: w.wave,
          rush: w.rush,
          attempts: 0,
          clears: 0,
          seconds: 0,
          losses: [0, 0, 0],
          breaches: [0, 0, 0],
          left: 0,
          defeats: 0,
          defense: 0,
          hero: 0,
        });
      const target = waves.get(key);
      target.attempts++;
      if (w === m.waves.at(-1)) {
        if (m.result === "left") target.left++;
        if (m.result === "defeat") target.defeats++;
      }
      w.breaches.forEach((n, i) => (target.breaches[i] += n));
      if (w.cleared) {
        target.clears++;
        target.seconds += w.seconds;
      }
      w.losses.forEach((n, i) => (target.losses[i] += n));
      target.defense += w.defense;
      target.hero += w.hero;
    }
    for (const [entries, table, labels, keys] of [
      [m.towers, towerRows, towers, costs],
      [m.heroes, heroRows, heroes, actions],
    ]) {
      for (const v of entries) {
        if (!table.has(v.type))
          table.set(v.type, { name: labels[v.type].name, matches: 0 });
        const dest = table.get(v.type);
        dest.matches++;
        for (const k of keys) dest[k] = (dest[k] || 0) + v[k];
      }
    }
  }
  if (samples) totals.ping = Math.round(ping / samples);
  return {
    build,
    builds: [...builds],
    maps: maps.map((m) => m.name),
    days,
    totals,
    waves: [...waves.values()]
      .sort((a, b) => a.wave - b.wave)
      .map((w) => ({
        ...w,
        seconds: w.clears ? Math.round(w.seconds / w.clears) : null,
      })),
    towers: [...towerRows.values()],
    heroes: [...heroRows.values()],
  };
}
parentPort.on("message", ({ id, source, match, filters }) => {
  try {
    if (filters)
      return parentPort.postMessage({ id, body: summarize(filters) });
    if (!valid(match, source))
      return parentPort.postMessage({ id, status: 400 });
    insert.run(day(), build, source, JSON.stringify(match));
    expire();
    parentPort.postMessage({ id, status: 204 });
  } catch {
    parentPort.postMessage({ id, status: 503 });
  }
});
parentPort.postMessage({ ready: true });
