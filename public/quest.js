import { battlefields as maps, outfit, heroes } from "./campaign.js";
import { act, tick, join, fresh, limit } from "./game.js";
import { earn, resetWallets } from "./economy.js";
import {
  roads,
  chapter,
  catalog,
  regionOf,
  originals,
  forks,
  offersFor,
  schedule,
  campaignWaves,
  shortCampaign,
  campaignXP,
  roll,
} from "./realm-data.js";
import { startFerry, cutRope } from "./ferry.js";
import { startKiln, stoke } from "./kiln.js";
import { startPond, operatePond } from "./pond.js";
import { startMarket, intercept, board as marketBoard } from "./market.js";
import { blocks } from "./market-layout.js";
import { startHearth, startDye, rideRope, cutScreen } from "./country.js";
import { coastIds, startCoast, useCoast, switchDike } from "./coast.js";
import { returnTower } from "./shift.js";
import { works } from "./works.js";

const land = {
  ferry: startFerry,
  kiln: startKiln,
  pond: startPond,
  market: startMarket,
  hearths: startHearth,
  dye: startDye,
};
const operate = {
  ferry: cutRope,
  kiln: stoke,
  pond: operatePond,
  market: intercept,
  hearths: rideRope,
  dye: cutScreen,
};
const baseIds = new Map();
function register() {
  if (baseIds.size) return;
  for (const id of [...Object.keys(land), ...coastIds]) {
    const s = land[id] ? land[id]() : startCoast(id);
    baseIds.set(id, s.map);
  }
}
export function choices(r) {
  if (r.kind === "long") return r.stage < 4 ? forks(r.seed, r.stage + 1) : [];
  if (r.kind === "story" && !r.replay)
    return (roads[chapter(r.id) + 1]?.options ?? []).map((id) => ({ id }));
  return [];
}
export function createQuest({
  id,
  kind = "story",
  tier = 0,
  seed = 1,
  stage = 0,
  online = false,
  used = false,
  relics = [],
}) {
  register();
  if (
    !catalog.has(id) ||
    !["story", "free", "long"].includes(kind) ||
    ![0, 1, 2].includes(tier)
  )
    throw Error("Unknown road");
  const long = kind === "long",
    origin = originals.indexOf(id),
    core = origin !== -1;
  const region = regionOf(id);
  if (long && region !== stage) throw Error("Invalid route");
  const option = long ? forks(seed, stage).find((v) => v.id === id) : null;
  if (long && !option) throw Error("Choose a listed road");
  const hazard = option?.hazard ?? 0,
    gift = option?.gift ?? -1;
  const s = core
    ? fresh(
        origin,
        long ? 0 : tier,
        kind === "story" ? Array(8).fill(1) : null,
        roll(seed, stage) % 9,
      )
    : land[id]
      ? land[id]()
      : startCoast(id);
  const spawn = core ? null : { x: s.players[0].x, z: s.players[0].z };
  s.players = [];
  s.watch = { hits: {} };
  s.hand = [];
  s.mode = long ? 0 : tier;
  const cap = core && kind !== "story" ? 10 + region : limit(s);
  const waves = long
    ? schedule(id)
    : kind === "story"
      ? campaignWaves(id, tier)
      : [1, 2, 3, 4, 5, 6, 7, 8];
  const r = (s.realm = {
    id,
    kind,
    replay: tier > 0,
    seed,
    stage,
    online,
    used,
    core,
    region,
    spawn,
    waves,
    gift,
    hazard,
    relics: long ? [...new Set(relics)] : [],
    patron: core || ["light", "glass"].includes(id) ? null : region,
    origin: core ? origin : [1, 2, 3, 4, 5][region],
    cap: cap + (gift === 4 ? 1 : gift === 1 ? -2 : 0),
    turn: 0,
    strength: 1,
    draft: long ? 1 : 0,
  });
  if (long) {
    // Convert a repeat on the previous road once, before splitting wallets.
    if (relics.length && relics.slice(0, -1).includes(relics.at(-1))) {
      r.salvage = 45;
    }
    s.gold += 25 + stage * 12 + (r.relics.includes(4) ? 30 : 0);
    if (gift === 0) s.gold += 55;
    if (gift === 1) s.gold = Math.floor(s.gold * 1.5);
    if (r.salvage) s.gold += r.salvage;
    if (gift === 2)
      for (const site of maps[s.map].sites)
        s[site.key] = Math.ceil(site.max / 2);
  }
  if (shortCampaign(r) && id === "keep") s.gold += 45;
  if (online) resetWallets(s);
  return s;
}
export function recruit(s, id, name, load, carry = []) {
  const r = s.realm;
  if (
    s.players.length >= 4 ||
    s.phase !== "Build" ||
    s.wave !== 1 ||
    s.builds.length
  )
    return;
  const hero =
    Number.isInteger(load?.hero) && heroes[load.hero] ? load.hero : 0;
  join(s, id, name, r.kind === "long" ? { hero } : load);
  const p = s.players.at(-1);
  if (r.spawn) Object.assign(p, r.spawn);
  // The banks are disconnected until the crossing appears. Give both
  // crystals a defender from the start, keeping the host on the west.
  if (r.id === "hearths") {
    if (p.slot % 2) p.x = -p.x;
    if (p.slot >= 2) p.z += 3.5;
  }
  if (r.kind === "long") {
    p.cards = carry.slice();
    train(p, r);
    // Joining resets all wallets until construction begins.
    for (const member of s.players) if (member.cards.includes(10)) earn(s, 40);
  }
  return p;
}
function train(p, r) {
  const n = r.stage * 2 + r.draft;
  outfit(p, {
    hero: p.hero,
    level: Math.min(30, 1 + n * 3),
    art: n >= 5 ? 2 : 1,
    stats: [n * 5, n * 4, n * 3, n, 0],
  });
  if (p.cards.includes(7)) p.hp = p.max = Math.round(p.max * 0.75);
}
export const pendingDraft = (s, p) =>
  s.realm.kind === "long" &&
  s.phase === "Build" &&
  p.cards.length < s.realm.stage * 2 + s.realm.draft;
export function award(s, p, index) {
  const r = s.realm;
  if (!pendingDraft(s, p) || !Number.isInteger(index) || index < 0 || index > 2)
    return "Choose an available card";
  p.cards.push(offersFor(r.seed, p)[index]);
  train(p, r);
}
export function operation(s, p, aim) {
  const { id, core } = s.realm ?? {};
  if (core) {
    const m = maps[s.map];
    if (m.diversion)
      return act(s, p, {
        op: "divert",
        map: s.map,
        wave: s.wave,
        phase: s.phase,
        ...(s.phase === "Build" ? { auto: !s.diversion?.auto } : {}),
      });
    if (works[s.map] && s.phase === "Build")
      return act(s, p, {
        op: "works",
        map: s.map,
        wave: s.wave,
        from: s.works,
        choice: (s.works + 1) % (works[s.map].options.length + 1),
      });
    if (m.jumps)
      return act(s, p, {
        op: "warp",
        side: m.jumps.reduce(
          (idx, v, i) =>
            Math.hypot(v.x - aim.x, v.z - aim.z) <
            Math.hypot(m.jumps[idx].x - aim.x, m.jumps[idx].z - aim.z)
              ? i
              : idx,
          0,
        ),
      });
    return "Scout with N before the next wave";
  }
  return operate[id] ? operate[id](s, p) : useCoast(s, aim, p);
}
// Serialize only dynamic Market Cross geometry. Rebind the original building
// references for the scenery flags. Map indices are local to each process.
export function encodeState(s) {
  const { board, map, ...data } = s;
  return {
    ...data,
    layout: maps[map].stage ?? 0,
    ...(board
      ? {
          town: {
            paths: board.paths,
            standing: board.blocks.map((b) => blocks.indexOf(b)),
          },
        }
      : {}),
  };
}
export function restoreState(data, previous) {
  register();
  const { layout, town, ...s } = data,
    id = s.realm.id;
  s.map = s.realm.core ? originals.indexOf(id) : baseIds.get(id) + layout;
  if (town)
    s.board =
      previous?.board?.stage === layout && previous.realm.id === id
        ? previous.board
        : marketBoard(
            layout,
            town.paths,
            town.standing.map((i) => blocks[i]),
          );
  return s;
}
const retries = new WeakMap();
export function retryQuest(s) {
  const saved = retries.get(s);
  if (
    s.phase !== "Defeat" ||
    !saved ||
    s.players.length !== saved.players.length ||
    !s.players.every((p, i) => p.id === saved.players[i].id)
  )
    return "Restart this map";
  for (const [i, p] of s.players.entries())
    saved.players[i].offline = p.offline;
  const restored = restoreState(saved);
  if (restored.realm.kind === "long") restored.realm.used = true;
  for (const p of restored.players) p.ready = false;
  for (const key of Object.keys(s)) delete s[key];
  Object.assign(s, restored);
  retries.delete(s);
}
const allowed = new Set([
  "place",
  "move",
  "rotate",
  "upgrade",
  "repair",
  "sell",
  "dash",
  "burst",
  "art",
  "ready",
  "pingMap",
  "lendSlot",
  "reclaimSlot",
  "fundPath",
  "cancelFunding",
  "giveGold",
  "rally",
  "priority",
  "infuse",
]);
export function command(s, p, a) {
  if (!p || p.offline || !a) return "Unavailable";
  const r = s.realm;
  if (a.op === "retry" && p === s.players[0]) return retryQuest(s);
  if (!["Build", "Battle"].includes(s.phase)) return "This battle is over";
  if (a.op === "pick") return award(s, p, a.index);
  if (a.op === "operate")
    return operation(s, p, {
      x: Number.isFinite(a.x) ? a.x : p.x,
      z: Number.isFinite(a.z) ? a.z : p.z,
    });
  if (
    a.op === "dike" &&
    r.id === "pans" &&
    Number.isInteger(a.index) &&
    a.index >= 0 &&
    a.index < 12
  )
    return switchDike(s, a.index);
  if (a.op === "return") {
    const b = s.hand.find((b) => b.id === a.id);
    return b ? returnTower(s, p, b, a, a.heading) : "Already returned";
  }
  if (!allowed.has(a.op)) return "Unavailable";
  if (a.op === "ready" && s.phase === "Build") {
    if (pendingDraft(s, p)) return "Choose your reward";
    if (s.players.every((u) => !u.offline && (u === p || u.ready))) {
      const mult = s.players.length - 1;
      const bonus =
        s.players.reduce((n, u) => n + u.bonus[1], 0) /
        (100 * s.players.length);
      const curve =
        r.kind === "long"
          ? 0.9 + 0.16 * r.stage + (r.hazard ? 0.12 : 0)
          : r.core
            ? 1
            : 1 + bonus * 0.52;
      r.strength =
        curve *
        (1 + (r.core ? 0 : mult * 0.11)) *
        (s.wave === 1 && !r.core ? 0.91 : 1);
      // Extra hands are most valuable once the party can cover every front.
      if (!s.mode && s.wave > 3) {
        // Limited sight lines in the dye halls and short approaches on the bridge
        // already punish teams that split their resources across lanes.
        const peak =
          r.id === "dye" && r.kind === "long"
            ? -0.15
            : r.id === "bridge"
              ? 0.025
              : r.id === "market" && r.kind === "long"
                ? 0.06
                : 0.22;
        r.strength *= 1 + ((peak * mult) / 3) * Math.min(1, (s.wave - 3) / 3);
      }
      // Move some replay pressure off the last wave.
      if (r.kind === "story" && s.mode && s.wave >= 5)
        r.strength *= s.wave === 8 ? 0.96 : 1.08;
      if (r.id === "thaw" && s.wave >= 6) r.strength *= 0.88;
      if (r.id === "bastion" && s.wave === 7) r.strength *= 0.85;
      if (r.id === "crown" && s.wave >= 6) r.strength *= 1.14;
      // Spread Adventure pressure over the changing roads before the finale.
      if (r.kind !== "free" && !s.mode && s.wave >= 4)
        r.strength *=
          s.wave === 8 ? 0.92 : r.kind === "story" && s.wave >= 5 ? 1.18 : 1.12;
      if (shortCampaign(r) && r.id === "keep")
        r.strength *= s.wave <= 3 ? 0.85 : 0.9;
      // With two fewer build phases, four wallets have less upgrade money
      // when the Glasshouse opens both tunnel and air approaches.
      if (shortCampaign(r) && r.id === "glass" && s.wave >= 4)
        r.strength *= 1 - mult * 0.045;
      if (!r.used && (!s.mode || r.kind === "long")) {
        const snap = structuredClone(encodeState(s));
        for (const u of snap.players) delete u.reward;
        retries.set(s, snap);
      }
    }
  }
  return act(s, p, a);
}
export function advance(s, inputs) {
  const phase = s.phase;
  tick(s, inputs, 0.05);
  if (s.realm.gift === 2)
    for (const site of maps[s.map].sites)
      s[site.key] = Math.min(s[site.key], Math.ceil(site.max / 2));
  if (phase !== "Battle" || s.phase === "Battle") return;
  const r = s.realm;
  if (s.phase === "Defeat") {
    r.retry = retries.has(s);
    return;
  }
  r.aura = null;
  r.turn++;
  if (!s.watch.damage) r.clean = (r.clean || 0) + 1;
  for (const [key, ward] of Object.entries(r.wards ?? {}))
    if (ward.wave === s.wave && s[key] > 0) r.saves = (r.saves || 0) + 1;
  if (s.phase === "Build") {
    const wave = r.waves[r.turn];
    // Compensate the skipped clear bonus and part of its kill income.
    if (wave > s.wave) earn(s, (shortCampaign(r) ? 145 : 85) * (wave - s.wave));
    s.wave = wave;
    if (r.kind === "long" && r.turn === 2) r.draft = 2;
    const repair =
      (r.gift === 2 ? 75 : r.kind === "story" && !s.mode ? 35 : 0) +
      (r.relics.includes(2) ? 40 : 0);
    for (const site of maps[s.map].sites)
      if (s[site.key] > 0)
        s[site.key] = Math.min(
          s[site.key] + repair,
          Math.ceil(site.max * (r.gift === 2 ? 0.5 : 1)),
        );
  }
  for (const p of s.players)
    if (p.reward) {
      if (r.kind === "story")
        p.reward.xp = campaignXP(p.reward.wave, s.mode, shortCampaign(r));
      delete p.reward.clear;
    }
}
export function vote(s, p, index) {
  const r = s.realm,
    options = choices(r);
  if (
    s.phase !== "Victory" ||
    !Number.isInteger(index) ||
    !options[index] ||
    p.offline
  )
    return;
  p.vote = index;
  const group = s.players.filter((u) => !u.offline);
  if (group.some((u) => u.vote === undefined)) return;
  const counts = options.map(
    (_, i) => group.filter((u) => u.vote === i).length,
  );
  const top = Math.max(...counts);
  const choice = group.find((u) => counts[u.vote] === top).vote;
  return options[choice].id;
}
