// All actors buy through the real command path. No forced spawns or skipped combat.
import {
  createQuest,
  recruit,
  advance,
  command,
  pendingDraft,
} from "../public/quest.js";
import {
  catalog,
  campaignWaves,
  campaignXP,
  regionOf,
  chapter,
  forks,
  offersFor,
  roads,
  originals,
} from "../public/realm-data.js";
import { kit, loot, heroes, battlefields as maps } from "../public/campaign.js";
import {
  placementBlock,
  limit,
  distance,
  upgrade,
  repair,
  forecast,
} from "../public/game.js";
import { goldOf, slotsLeft } from "../public/economy.js";
import { start, receive, builds, random } from "./late-upgrades/profiles.mjs";
import { turns } from "../public/coast.js";
import assert from "node:assert/strict";
import { approaching } from "../public/trial-display.js";
const [, , worker = "0", count = "1"] = process.argv;
// Rebuild preceding chapter drops on their own RNG stream.
function loadout(seed, hero, ordinal, tier) {
  const saved = Math.random;
  Math.random = random(seed);
  const heroSave = start(builds[hero % 4]);
  for (let n = 0; n < ordinal + tier * roads.length; n++) {
    const stage = roads[n % roads.length],
      mode = Math.floor(n / roads.length);
    const core = originals.indexOf(stage.options[0]);
    for (const wave of campaignWaves(stage.options[0], mode))
      receive(heroSave, {
        ...loot(wave, mode, core < 0 ? stage.region + 1 : core),
        wave,
        xp: campaignXP(wave, mode, mode === 0),
      });
  }
  Math.random = saved;
  return kit(hero, heroSave);
}
function run(id, kind, team, seed) {
  const tier = Number(process.env.TIER ?? 0);
  const stage = regionOf(id),
    rseed = seed;
  Math.random = random(seed);
  if (kind === "long")
    while (!forks(seed, stage).some((o) => o.id === id)) seed++;
  const relics = Array.from(
    { length: stage },
    (_, i) => forks(seed, i)[i % 3].gift,
  );
  const s = createQuest({
    id,
    kind,
    tier,
    seed,
    stage,
    relics,
    online: team.length > 1,
  });
  const ordinal = chapter(id);
  for (const [i, n] of [...team].entries()) {
    const hero = +n,
      load =
        kind === "long" ? { hero } : loadout(seed + i, hero, ordinal, tier);
    const cards = [];
    if (kind === "long")
      for (let j = 0; j < stage * 2; j++)
        cards.push(offersFor(seed, { hero, cards })[j % 3]);
    recruit(s, i + 1, "P" + i, load, cards);
  }
  const results = [],
    pressure = [];
  const investment = new Map();
  const style = process.env.STYLE || "active";
  const send = (p, op, args = {}) => command(s, p, { op, ...args });
  while (s.phase === "Build") {
    const wave = s.wave;
    const map = () => maps[s.map];
    const goals = () => {
      const m = map();
      if (id === "shore")
        return m.sites.filter((v) => v.number > 1 && v.number < 5);
      if (id === "light" && m.stage !== 1) return m.sites.slice(0, 1);
      return m.trial
        ? m.sites.filter((v) => turns(s).some((i) => m.goals[i] === v.point))
        : m.sites;
    };
    for (const p of s.players)
      if (pendingDraft(s, p)) assert(!send(p, "pick", { index: 0 }));
    if (
      style === "active" &&
      !process.env.IGNORE &&
      [
        "glass",
        "palace",
        "roundhouse",
        "hill",
        "mines",
        "vale",
        "bastion",
        "crown",
      ].includes(id)
    )
      send(s.players[0], "operate");
    if (
      style === "active" &&
      !process.env.IGNORE &&
      id === "thaw" &&
      [4, 6].includes(s.wave)
    ) {
      const p = s.players[0],
        b = s.builds[0];
      for (let t = 0; b && distance(p, b) > 0.4 && t < 240; t++)
        advance(s, { [p.id]: { x: b.x - p.x, z: b.z - p.z } });
      if (!process.env.SKIP_POLE && send(p, "operate"))
        console.error("Pole unavailable", team, s.wave);
    }
    forecast(s);
    function place(p, held) {
      const sites = goals().slice(),
        num = (v) => s.builds.filter((b) => distance(b, v.point) < 12).length;
      const kit = heroes[p.hero].kit;
      const built = s.builds.filter((b) => b.owner === p.id).length;
      // Keep the opener, then add a second damage type and a control tower.
      const mix = [
        [0, 1, 3, 4],
        [0, 1, 3, 0],
        [0, 2, 1, 3],
        [0, 2, 1, 3],
        [0, 2, 3, 1],
        [0, 4, 3, 2],
      ][p.hero];
      const pick =
        process.env.MIXED && built >= sites.length
          ? mix[1 + ((built - sites.length) % 3)]
          : process.env.PAIR && built % 3 === 2
            ? [4, 1, 1, 2, 2, 4][p.hero]
            : 0;
      const v = sites.sort((a, b) => num(a) - num(b))[0];
      if (!v) return false;
      for (let j = 0; j < 48; j++) {
        const a = (j * Math.PI) / 4 + 0.19,
          r = 3 + 2 * Math.floor(j / 8);
        const q = {
          x: v.point.x + r * Math.sin(a),
          z: v.point.z + r * Math.cos(a),
          heading: a - Math.PI,
          type: held?.type ?? kit[pick],
          id: held?.id,
        };
        if (!placementBlock(s, q))
          return !send(
            p,
            held ? (s.hand.includes(held) ? "return" : "move") : "place",
            q,
          );
      }
      return false;
    }
    for (let n = 0; n < 60; n++) advance(s, {});
    for (const h of [...s.hand])
      place(
        s.players.find((p) => p.id === h.owner),
        h,
      );
    for (let n = 0; n < 12; n++)
      for (const p of s.players) if (slotsLeft(s, p, limit(s))) place(p);
    for (let lv = 1; lv < 5; lv++)
      for (const b of s.builds) {
        const p = s.players.find((p) => p.id === b.owner);
        if (b.hp < b.max * 0.55 && repair(b) <= goldOf(s, p))
          send(p, "repair", { id: b.id });
        if (b.level === lv && upgrade(b) <= goldOf(s, p))
          send(p, "upgrade", { id: b.id });
      }
    for (const p of s.players) assert(!send(p, "ready"));
    const sites = new Map(),
      priorHP = {},
      alarm = {};
    for (const site of maps[s.map].sites) priorHP[site.key] = s[site.key];
    for (const b of s.builds)
      investment.set(b.type, Math.max(investment.get(b.type) || 0, b.level));
    let damage = 0;
    assert.equal(s.phase, "Battle");
    let i = 0,
      inputs = {};
    while (s.phase === "Battle" && i++ < 4000) {
      if (style === "active" && i % 6 === 1) {
        if (!process.env.IGNORE && id === "thaw" && s.scrambleUntil > s.time) {
          const b = s.builds.find((b) =>
            goals().every((v) => distance(b, v.point) > 12),
          );
          if (b)
            place(
              s.players.find((p) => p.id === b.owner),
              b,
            );
        }
        for (const h of [...s.hand])
          place(
            s.players.find((p) => p.id === h.owner),
            h,
          );
        for (const p of s.players) {
          const site = goals()[p.slot % goals().length];
          const focus =
            i > 1900
              ? s.enemies[0]
              : (s.enemies.find(
                  (e) => e.type === 3 || e.rune || e.attackingSite,
                ) ??
                s.enemies.find((e) => site && distance(site.point, e) < 16));
          const aim = focus ?? site?.point ?? p;
          const d = distance(aim, p);
          inputs[p.id] = {
            x: d > 2 ? aim.x - p.x : 0,
            z: d > 2 ? aim.z - p.z : 0,
            fire: true,
            auto: true,
          };
          if (p.skill <= 0 && s.enemies.some((e) => distance(p, e) < 8))
            send(p, "burst");
          if (
            p.art &&
            p.artTime <= 0 &&
            s.enemies.some((e) => distance(p, e) < 8)
          )
            send(p, "art");
          if (
            !process.env.IGNORE &&
            !p.slot &&
            ["light", "yard", "harvest", "pans", "fair"].includes(id)
          )
            send(p, "operate", { x: aim.x, z: aim.z });
        }
      }
      if (style === "parked")
        for (const p of s.players)
          inputs[p.id] = { x: 0, z: 0, auto: true, fire: true };
      advance(s, inputs);
      // Simulation only. Measure each objective separately, including secondary crystals.
      for (const site of maps[s.map].sites) {
        const key = site.key;
        if (sites.has(key) || s.watch.hits[key]) continue;
        if (approaching(s, site)) alarm[key] ??= i;
        else delete alarm[key];
      }
      if ((s.watch.damage || 0) > damage) {
        damage = s.watch.damage;
        for (const site of maps[s.map].sites) {
          const key = site.key,
            hp = s[key],
            strike = s.watch.hits[key];
          if (!strike) continue;
          if (!sites.has(key))
            sites.set(key, {
              key,
              first: i / 20,
              warningSeconds: (i - (alarm[key] ?? i)) / 20,
              window: [],
              peak: 0,
            });
          const v = sites.get(key);
          if (v.last === strike) continue;
          v.last = strike;
          v.window.push([i, priorHP[key] ?? site.max]);
          priorHP[key] = hp;
          while (v.window[0][0] <= i - 100) v.window.shift();
          v.peak = Math.max(v.peak, v.window[0][1] - hp);
          if (!hp) v.fell = i / 20;
          if (hp <= site.max * 0.2) v.critical = true;
        }
      }
    }
    if (s.phase === "Battle") {
      console.error(
        id,
        kind,
        team,
        wave,
        s.left,
        JSON.stringify(s.enemies.slice(-2)),
      );
      break;
    }
    pressure.push(
      [...sites.values()].map(
        ({ key, first, peak, fell, critical, warningSeconds }) => ({
          warningSeconds,
          key,
          wave,
          peak,
          first,
          secondsToFall: fell === undefined ? null : +(fell - first).toFixed(2),
          rescued: !!critical && !fell && s.phase !== "Defeat",
        }),
      ),
    );
    results.push([
      wave,
      i / 20,
      s.watch.damage || 0,
      s.lastWave?.hero,
      s.lastWave?.defense,
    ]);
  }
  console.log(
    JSON.stringify({
      id,
      kind,
      tier,
      team,
      seed: rseed,
      route: seed,
      style,
      heroDamage: s.heroDamage,
      defenseDamage: s.defenseDamage,
      hp: s.hp,
      win: s.phase === "Victory",
      results,
      pressure,
      investment: Object.fromEntries(investment),
    }),
  );
}
let index = 0;
for (const seed of (process.env.SEEDS ?? "1867").split(",").map(Number))
  for (const kind of (process.env.KINDS ?? "story,long").split(","))
    for (const team of (
      process.env.TEAMS ?? "0,1,2,3,4,5,0123,2345,0145"
    ).split(","))
      for (const id of process.env.MAPS?.split(",") ?? catalog.keys())
        if (index++ % Number(count) === Number(worker))
          run(id, kind, team, seed);
