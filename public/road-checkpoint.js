import { soloSlot } from "./recovery.js";
import { encodeState, restoreState } from "./quest.js";
import {
  catalog,
  originals,
  schedule,
  waveNumber,
  campaignWaves,
} from "./realm-data.js";
import { saveKey } from "./road-save.js";
const keyFor = (kind) => saveKey("emberRoadSave." + kind);
export function clearCheckpoints(hero) {
  for (const kind of ["story", "free", "long"]) {
    if (
      hero === undefined ||
      (kind !== "long" && pendingRoad(kind)?.hero === hero)
    )
      localStorage.removeItem(keyFor(kind));
  }
}
const version = 1;
function decode(text, kind) {
  try {
    const { v, run, state: s } = JSON.parse(text);
    const r = s.realm,
      p = s.players[0];
    if (
      v !== version ||
      typeof run !== "string" ||
      !/^[0-9-]+$/.test(run) ||
      r.online ||
      r.kind !== kind ||
      !catalog.has(r.id) ||
      r.core !== originals.includes(r.id) ||
      s.phase !== "Build" ||
      s.players.length !== 1 ||
      p.id !== 1 ||
      !Number.isInteger(p.hero) ||
      p.hero < 0 ||
      p.hero > 5 ||
      !Number.isInteger(s.layout) ||
      s.layout < 0 ||
      s.layout > 2 ||
      s.mode < 0 ||
      s.mode > 2 ||
      !Array.isArray(s.builds) ||
      s.builds.length > 60 ||
      !Array.isArray(s.hand) ||
      !Number.isInteger(s.wave) ||
      s.wave < 1 ||
      s.wave > 8 ||
      !Array.isArray(r.waves) ||
      (kind === "story" &&
        r.waves.join() !== campaignWaves(r.id, s.mode).join()) ||
      r.waves[r.turn] !== s.wave
    )
      return null;
    if (
      kind === "long" &&
      (!Array.isArray(p.cards) || schedule(r.id)[r.turn] !== s.wave)
    )
      return null;
    return { run, s };
  } catch {
    return null;
  }
}
export function pendingRoad(kind) {
  const check = decode(localStorage.getItem(keyFor(kind)), kind);
  if (!check) return;
  const { s, run } = check,
    hero = s.players[0].hero;
  const args = new URLSearchParams({
    kind,
    map: s.realm.id,
    seed: s.realm.seed,
    hero,
    tier: s.mode,
    resume: run,
  });
  return {
    hero,
    wave: waveNumber(s),
    id: s.realm.id,
    url: "ferry.html?" + args,
  };
}
export function roadSlot(kind) {
  const slot = soloSlot(localStorage, keyFor(kind));
  const checkpoint = decode(slot.read(), kind);
  return {
    restore(run, args) {
      const s = checkpoint?.s;
      if (
        !s ||
        checkpoint.run !== run ||
        s.realm.id !== args.road ||
        s.realm.seed !== args.seed ||
        s.mode !== args.tier ||
        s.players[0].hero !== args.load.hero
      )
        throw Error("This checkpoint has changed. Resume from the War Table.");
      return restoreState(s);
    },
    write(run, s) {
      try {
        if (s.phase === "Battle") return true;
        if (s.phase !== "Build") return slot.write(null);
        // Omit transient feedback, battle queues, reward receipts and stale references.
        const state = encodeState(s);
        state.watch = { hits: {} };
        state.fx = [];
        state.round = null;
        state.players = s.players.map(({ reward, find, ...p }) => ({
          ...p,
          ready: false,
        }));
        return slot.write(JSON.stringify({ v: version, run, state }));
      } catch {
        return false;
      }
    },
  };
}
