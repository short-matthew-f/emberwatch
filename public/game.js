import { discipline } from "./doctrines.js";
import { chapterStrength, chapterSlot } from "./fronts.js";
import {
  waveCount,
  bossWave,
  waveTheme,
  waveTier,
  themedSpawn,
} from "./waves.js";
import {
  earn as credit,
  spend,
  giveGold,
  invest,
  returnFunding,
  sellDefense,
  goldOf,
  resetWallets,
  openWallet,
  changeLoan,
  placementSlots,
  removeDefense,
} from "./economy.js";
import {
  stats,
  towerStats,
  heroStats,
  investment,
  breach,
  firstArrival,
  recordWave,
  finishReport,
} from "./playtest.js";
import { chooseWorks, ventBlocked, lavaHot, operate } from "./works.js";
import { eligible as divertible } from "./diversions.js";
import { pulse as infusionPulse, infuse } from "./infusion.js";
import {
  armedSwitch,
  passFork,
  reservedSite,
  setDiversion,
} from "./diversions.js";
import {
  highGround,
  reachBonus,
  slideAlongCut,
  bridgePad,
  onDeck,
  traverseBridge,
  keepOffRamps,
  deckHeight,
  upperRoad,
  separateLevels,
  bridgeHeight,
  roadHeight,
  inCut,
} from "./elevation.js";
import {
  constrain,
  inland,
  inBasin,
  directFire,
  onShelf,
  clearShot,
} from "./terrain.js";
import {
  CHARGER,
  HEXER,
  DISRUPT,
  HEX_DURATION,
  HEX_RADIUS,
  HEX_CAST,
  WINDUP,
  guarded,
  disruptRank,
  troop,
} from "./threats.js";
import {
  budgets,
  eliteAt,
  encounterScale,
  huntGold,
  huntRadius,
  huntShards,
  huntSlot,
  rushGold,
  rushSpeed,
  rushInterval,
  rushAgreed,
} from "./difficulty.js";
import { fields, fieldPing, fieldRadius, fieldDuration } from "./paths.js";
import { artCost, artCooldown } from "./arts.js";
import {
  encounters,
  CHALLENGE,
  CAVE_IN,
  FROST,
  SIPHON,
  STORM,
  BLOOM,
  SAFE_EYE,
  FROST_RADIUS,
  HERALD,
  BANNER_RANGE,
  isBoon,
  castDuration,
} from "./encounters.js";
import { itinerary, offers, pending, nightKit } from "./night.js";
import { validCall } from "./signals.js";
import {
  campaignRecord,
  chapters,
  chapterCount,
  partyChapter,
  canStart,
  nextChapter,
  recordVictory,
} from "./progression.js";
import { relics, awakenedHit } from "./forge.js";
import { maps, heroes, outfit, loot } from "./campaign.js";
export const ward = maps[5].ward;
export function objectiveFor(s, e) {
  const m = maps[s.map];
  if (e.spireTarget) return m.spire;
  if (e.wardTarget) return m.ward;
  return m.goals[e.route ?? e.lane] ?? m.core;
}
export function spawnPoint(map, slot) {
  if (!map.jumps)
    return { x: [-2, 2, -2, 2][slot], z: 7 + 2 * Math.floor(slot / 2) };
  const anchor =
    map.spire && slot === 2
      ? map.spire
      : map.ward && slot % 2
        ? map.ward
        : map.core;
  return {
    x: anchor.x + (slot % 2 ? 2 : -2),
    z: anchor.z - 2 + Math.floor(slot / 2) * 2,
  };
}
export const beaconTime = 1.5;
export const beaconReward = 20;

export const towers = [
  {
    name: "Bolt",
    price: 50,
    range: 7.2,
    life: 165,
    rate: 0.54,
    damage: 36,
    desc: "Rapid single shots",
  },
  {
    name: "Blaze",
    price: 75,
    range: 6.2,
    life: 150,
    rate: 1.35,
    damage: 50,
    desc: "Explosive area damage",
  },
  {
    name: "Frost",
    price: 60,
    range: 4,
    life: 190,
    rate: 1.1,
    damage: 11,
    desc: "Slows nearby foes",
  },
  {
    name: "Wall",
    price: 30,
    range: 1.7,
    life: 600,
    rate: 1,
    damage: 0,
    desc: "Blocks the path",
  },
];
for (const [name, price, range, life, rate, damage, desc, icon] of [
  [
    "Ballista",
    55,
    8.7,
    200,
    0.6,
    39,
    "Drag to aim. Bolts pierce ground troops and flyers",
    "bolt",
  ],
  [
    "Rotor",
    75,
    3.4,
    420,
    0.67,
    28,
    "Sweeps all nearby ground enemies",
    "blaze",
  ],
  [
    "Bulwark",
    55,
    1.8,
    850,
    1,
    18,
    "Blocks the lane and sweeps nearby ground foes",
    "wall",
  ],
  [
    "Arc",
    55,
    7.2,
    135,
    0.84,
    32,
    "Chains to three foes or surges against one",
    "bolt",
  ],
  ["Comet", 75, 6.7, 95, 1.5, 57, "Blast leaves a burning curse", "blaze"],
  ["Rift", 55, 4, 175, 1.2, 13, "Stuns enemies within its field", "frost"],
  [
    "Spirit",
    50,
    7.2,
    165,
    0.56,
    30,
    "Bolts hit harder against slowed targets",
    "bolt",
  ],
  [
    "Grove",
    65,
    4.5,
    165,
    1.25,
    29,
    "Damages enemies and heals allies",
    "blaze",
  ],
  [
    "Chill",
    55,
    4.7,
    180,
    1,
    10,
    "Slows foes · nearby defenses deal +12% damage",
    "frost",
  ],
  [
    "Spikes",
    25,
    2.1,
    115,
    1.85,
    42,
    "Reusable trap strikes all nearby ground foes",
    "spikes",
  ],
  [
    "Roost",
    145,
    10.2,
    230,
    0.55,
    71,
    "Falcon hunts flyers first and hits them 50% harder",
    "roost",
  ],
  [
    "Decoy",
    25,
    3.6,
    330,
    2.1,
    4,
    "Lures ordinary ground foes away from the lane",
    "decoy",
  ],
  [
    "Catapult",
    145,
    11.2,
    245,
    1.8,
    115,
    "Heavy ground splash · blind inside the inner ring",
    "catapult",
  ],
  [
    "Well",
    35,
    3.6,
    130,
    2.15,
    16,
    "Pulls smaller enemies together for area attacks",
    "well",
  ],
  [
    "Prism",
    135,
    8.2,
    200,
    0.3,
    23,
    "Focused beam ramps to 2.5× damage on one target",
    "prism",
  ],
  [
    "Bramble",
    30,
    3.1,
    145,
    1.85,
    15,
    "Roots ground foes briefly without silencing them",
    "bramble",
  ],
  [
    "Guardian",
    140,
    7.5,
    255,
    0.85,
    75,
    "Spirit sweeps ground mobs and mends one defense per hit",
    "guardian",
  ],

  [
    "Crypt",
    40,
    7.7,
    120,
    0.6,
    38,
    "Bolts deal 25% more to foes below half health",
    "crypt",
  ],
  [
    "Golem",
    55,
    2.6,
    520,
    1,
    24,
    "Blocks the lane, regenerates and slams ground foes",
    "golem",
  ],
  [
    "Wisp",
    65,
    8.2,
    145,
    0.48,
    29,
    "Hunts flyers first. Chills a cluster on impact",
    "wisp",
  ],
  [
    "Bones",
    20,
    4.8,
    135,
    0.65,
    25,
    "A skeleton intercepts ground foes near its grave",
    "bones",
  ],
  [
    "Lich",
    140,
    5.6,
    195,
    1.1,
    52,
    "Drains enemies in a circle and heals 4 HP per target",
    "lich",
  ],
  [
    "Flask",
    55,
    7.2,
    155,
    0.78,
    40,
    "Throws flasks that splash for half damage",
    "flask",
  ],
  [
    "Acid",
    55,
    6.2,
    150,
    1,
    29,
    "Corrodes a cluster for 2s, increasing damage taken by 12%",
    "acid",
  ],
  [
    "Still",
    70,
    4.5,
    170,
    1.45,
    32,
    "Sprays burning fuel, igniting oil in its radius",
    "still",
  ],
  [
    "Oil",
    25,
    3.4,
    130,
    1.6,
    9,
    "Coats ground foes in oil and slows them for 1.5s",
    "oil",
  ],
  [
    "Reactor",
    145,
    8.2,
    200,
    1.35,
    81,
    "Blasts a wide area. Ignites oil for double damage",
    "reactor",
  ],
])
  towers.push({ name, price, range, life, rate, damage, desc, icon });
// The original prices anchor the total investment through the path choice.
// Round the first two purchases to fives and put the difference into level 3.
const five = (n) => 5 * Math.round(n / 5);
for (const t of towers) {
  const base = t.price;
  t.basePrice = base;
  t.price = five(base * 0.7);
  const second = five(base * 0.9);
  t.upgrades = [
    second,
    base + Math.ceil(base * 0.8) + Math.ceil(base * 1.6) - t.price - second,
    five(base * 2.6),
    five(base * 3.8),
  ];
}
// Match each new defense's cast color to its model and build button.
for (const [i, tint] of [
  0xffac44, 0xffdc79, 0xff7570, 0xff853d, 0xaf7bff, 0xff72ed, 0xa3e750,
  0x64ffd0, 0x8fcfff, 0xc2b3ec, 0x58fff6, 0xffebbc, 0x9975ff, 0xc7eb53,
  0x91fa47, 0xff9245, 0xb790fc, 0xff573e,
].entries())
  towers[i + 13].tint = tint;
// Ground traps spend durability once per triggered pulse, even against a crowd.
export const trapWear = 8;
export const isTrap = (type) => type === 13 || type === 19 || type === 29;
const attackable = (b) => !isTrap(b.type);
for (const [type, t] of towers.entries())
  if (isTrap(type))
    t.desc += " · Untargetable · " + trapWear + " HP per trigger";
export const capacity = 18;
export const BALLISTA_CONE_COS = 0.15;
export const CATAPULT_MIN_RANGE = 3.25;
const groundOnly = new Set([5, 6, 13, 15, 16, 19, 20, 22, 24, 29]);
export const isBarrier = (type) => type === 3 || type === 6;
const ranged = new Set([0, 1, 4, 7, 8, 10, 14, 16, 18, 21, 23, 26, 27, 30]);
export const heightBonus = (map, b) =>
  map && ranged.has(b.type) && highGround(map, b.x, b.z) ? reachBonus : 0;
export const rangeOf = (b, map) =>
  (towers[b.type].range +
    (ranged.has(b.type) ? 0.45 * ((b.level ?? 1) - 1) : 0)) *
    (b.branch === 2 && !isBarrier(b.type) ? 1.2 : 1) +
  heightBonus(map, b);
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const lanes = (w) => (w === 1 ? [1] : w === 2 ? [0, 2] : [0, 1, 2]);
// Low-level simulations use Free Play. Game clients explicitly start a campaign
// with a record, and every subsequent map change stays in that room's ruleset.
export function fresh(map = 0, mode = 0, record = null, roll) {
  const campaign = record === null ? null : campaignRecord(record);
  if (campaign && !canStart(campaign, map, mode)) {
    map = nextChapter(campaign) ?? 0;
    mode = 0;
  }
  return {
    campaign,
    roll: roll ?? (campaign ? Math.floor(Math.random() * 9) : 0),
    hunt: 0,
    rush: 0,
    lastWave: null,
    diversion: null,
    works: map === 6 && campaign ? 1 : 0,
    engine: null,
    map: Number.isInteger(map) && maps[map] ? map : 0,
    mode: Number.isInteger(mode) && mode >= 0 && mode <= 3 ? mode : 0,
    time: 0,
    marks: [],
    ward: 850,
    spire: 850,
    beacons: [0, 0],
    ash: 5,
    players: [],
    enemies: [],
    builds: [],
    drops: [],
    fx: [],
    wave: 1,
    phase: "Build",
    hp: 1000,
    gold: campaign ? (budgets[map] ?? budgets[0]).gold : 170,
    kills: 0,
    defenseDamage: 0,
    heroDamage: 0,
    uid: 1,
    left: 0,
    next: 0,
  };
}
export function nightRun(
  seed = Math.floor(Math.random() * 0x100000000),
  stage = 0,
) {
  const { map, gold } = itinerary[stage];
  return { ...fresh(map), gold, night: { stage, seed } };
}
export const limit = (s) =>
  s.night
    ? itinerary[s.night.stage].cap
    : s.campaign
      ? budgets[s.map].cap
      : capacity;
function applyDraft(s, p) {
  const kit = nightKit(s, p);
  outfit(p, kit);
  // A drafted technique is available immediately regardless of campaign gates.
  p.boons = kit.boons || [];
  p.technique = kit.technique || 0;
  p.art = kit.art || 0;
  p.rune = kit.rune || 0;
}
export function join(
  s,
  id,
  name,
  load,
  cleared = s.campaign ? chapterCount(s.campaign) : 0,
) {
  const slot = [0, 1, 2, 3].find((i) => !s.players.some((p) => p.slot === i));
  if (slot === undefined) return;
  s.players.push({
    id,
    name,
    slot,
    ...(s.campaign
      ? {
          cleared:
            Number.isInteger(cleared) &&
            cleared >= 0 &&
            cleared <= chapters.length
              ? cleared
              : 0,
        }
      : {}),
    mana: 100,
    damage: 0,
    kills: 0,
    shots: 0,
    revives: 0,
    signal: 0,
    ...spawnPoint(maps[s.map], slot),
    warp: 0,
    hp: 120,
    ready: false,
    rushVote: false,
    cd: 0,
    skill: 0,
    dash: 0,
    angle: Math.PI,
    dead: 0,
  });
  if (s.night) {
    const p = s.players.at(-1);
    p.hero = Number.isInteger(load?.hero) && heroes[load.hero] ? load.hero : 0;
    p.picks = [];
    applyDraft(s, p);
  } else outfit(s.players.at(-1), load);
  if (s.personal) openWallet(s, s.players.at(-1));
}
export function placementBlock(s, b, movingId) {
  const map = maps[s.map];
  if (
    !Number.isFinite(b.x) ||
    !Number.isFinite(b.z) ||
    !inland(map, b.x, b.z, 2) ||
    Math.abs(b.z) > map.halfZ - 3
  )
    return "Too close to the island edge";
  if (ventBlocked(s, map, b)) return "Active lava vent";
  if (reservedSite(map, b)) return "Keep the switch clear";
  if (onShelf(map, b.x, b.z, 0.73))
    return "Solid rock · build on grass or gold terraces";
  if (inBasin(map, b.x, b.z, 0.82)) return "Pit or water · find dry ground";
  if (
    bridgeHeight(map, b.x, b.z) &&
    !bridgePad(map, b) &&
    !inCut(map, b.x, b.z, -0.6)
  )
    return "Use a teal bridge post or the lower road";
  if (map.jumps?.some((pt) => distance(b, pt) < 1.6))
    return "Jump point · keep clear";
  if (
    map.sites.some((v) => distance(b, v.point) <= (v.key === "hp" ? 2.1 : 1.8))
  )
    return "Too close to an objective";
  if (
    s.builds.some(
      (t) => (movingId == null || t.id !== movingId) && distance(b, t) <= 1.75,
    )
  )
    return "Too close to another defense";
  if (
    map.paths.some((path) => Math.hypot(path[0][0] - b.x, path[0][1] - b.z) < 3)
  )
    return "Entrance · leave 3 units clear";
}
export const spot = (s, b, movingId) => !placementBlock(s, b, movingId);
export const defenseInterval = (b) =>
  towers[b.type].rate * (b.branch === 1 && !isBarrier(b.type) ? 0.8 : 1);
export const defenseLife = ({ type, level, branch }) => {
  let max = towers[type].life;
  for (let n = 2; n <= level; n++)
    max = Math.round(
      max * (n === 3 && branch === 2 && isBarrier(type) ? 2.4 : 1.45),
    );
  return max;
};
// Adventure's last two steps add 82% and 100% of the original hit.
// Keep the existing linear curve in harder modes, Free Play and Game Night.
export function defenseHit(b, s) {
  const high = s?.campaign && s.mode === 0 ? Math.max(0, b.level - 3) : 0;
  const late = high ? 0.82 + (high === 2 ? 1 : 0) : 0;
  return towers[b.type].damage * (1 + 0.72 * (b.level - 1 - high) + late);
}
export const retrainCost = (b) => Math.ceil(towers[b.type].price * 0.5);
export const upgrade = (b) => towers[b.type].upgrades[b.level - 1],
  repair = (b) => Math.ceil((1 - b.hp / b.max) * 20);
function effect(s, a, color, r, b) {
  const f = { x: a.x, z: a.z, color, r, tx: b?.x, tz: b?.z };
  if (b?.lane != null && b.id != null) f.targetId = b.id;
  if (color === 0xff4555) f.attacker = a.id;
  if (maps[s.map].bridge) {
    if (onDeck(maps[s.map], a)) f.upper = true;
    if (b && onDeck(maps[s.map], b)) f.targetUpper = true;
  }
  s.fx.push(f);
  return f;
}
// Gameplay rewards exclude wallet transfers, refunds and starting budgets.
function earn(s, amount) {
  const r = stats(s);
  if (r) r.earned += amount;
  credit(s, amount);
}
function collect(s, d) {
  earn(s, d.value);
  effect(s, d, 0xffdb51, 0.7);
  d.value = 0;
}
const firstSpawn = 0.25;
const intervalOf = (w) => Math.max(0.39, 1.03 - w * 0.085);
// Allow for travel from the last gate. The wider maps need more time to
// resolve their flanks. Rush still compresses all intervals by 40%.
const firstGateSeconds = [57, 49, 54, 47, 56, 47, 46, 44];
const gateSeconds = [58, 41, 53, 30, 45, 38, 44, 40];
function wavePlan(s) {
  if (s.night)
    return {
      finale: null,
      total: Math.round(
        (52 + 6 * s.wave + 3 * s.night.stage + (s.players.length - 1) * 3) /
          intervalOf(s.wave),
      ),
    };
  const wave = Math.min(6, s.wave);
  const tier = waveTier(s);
  const finale = 7 + tier * 5 + Math.floor((s.players.length - 1) * tier * 1.5);
  const seconds =
    wave === 1
      ? firstGateSeconds[s.map]
      : (waveTheme(s)?.gateSeconds ?? gateSeconds[s.map]);
  // Twelve is a whole number of volleys at every party size. Measure it
  // once so a pair of six-troop pushes fits the existing wave budget.
  let tail = 0,
    pairSeconds = 0;
  for (let left = 1; left < finale; left++) {
    tail += assaultGap(s, left, false);
    if (left === 12 && s.campaign && s.mode === 0 && s.wave >= 6)
      pairSeconds = tail;
  }
  const duration = Math.max(0, seconds - tail);
  // Precede the original assault with groups of six. Rising density
  // adds pressure without making the boss a timer or delaying victory.
  const ranks = 6 * Math.round(duration / ((1.34 - 0.12 * wave) * 6));
  return {
    total: finale + ranks,
    pairSeconds,
    finale,
    interval: ranks ? duration / ranks : 0,
  };
}
const retries = new WeakMap();
export function canRetry(s) {
  if (s.phase !== "Defeat") return false;
  const saved = retries.get(s);
  return (
    !!saved &&
    saved.players.length === s.players.length &&
    saved.players.every((p, i) => p.id === s.players[i].id)
  );
}
// A party can also become ready when the last unready player leaves.
export function startIfReady(s) {
  if (
    s.phase !== "Build" ||
    !s.players.length ||
    !s.players.every((p) => p.ready && !p.offline)
  )
    return;
  // One bounded build snapshot per room. Never resend a reward or roll back saves.
  if ((s.night && !s.night.retried) || (!s.night && s.campaign && !s.mode)) {
    const {
      wave,
      hp,
      ward,
      spire,
      gold,
      kills,
      uid,
      defenseDamage,
      heroDamage,
      players,
      builds,
      diversion,
      bank,
      works,
    } = s;
    const saved = structuredClone({
      wave,
      hp,
      ward,
      spire,
      gold,
      kills,
      uid,
      defenseDamage,
      heroDamage,
      players,
      builds,
      diversion,
      bank,
      works,
    });
    for (const p of saved.players) {
      p.ready = p.rushVote = false;
      delete p.reward;
      delete p.find;
    }
    retries.set(s, saved);
  } else retries.delete(s);
  s.phase = "Battle";
  if (s.personal) s.bank.locked = true;
  if (s.works) s.engine = { next: 0 };
  for (const b of s.builds) {
    delete b.drill;
    delete b.nextPulse;
    delete b.mendAt;
  }
  // Lock the pace once. A late arrival or disconnect cannot change the wave.
  s.rush = +rushAgreed(s);
  s.lastWave = null;
  s.round = {
    equipment:
      s.players.reduce((sum, p) => sum + (p.bonus[0] + p.bonus[1]) / 150, 0) /
      s.players.length,
    defense: s.defenseDamage,
    hero: s.heroDamage,
    lost: 0,
    breaches: [0, 0, 0],
  };
  s.next = firstSpawn;
  s.round.plan = wavePlan(s);
  s.left = s.round.plan.total;
  if (s.night) {
    s.night.total = s.left;
    s.night.purse = 0;
  }
  for (const p of s.players) {
    p.ready = false;
    p.rushVote = false;
    delete p.find;
  }
}
export function act(s, p, a) {
  if (!p) return;
  if (["Victory", "Defeat"].includes(s.phase)) {
    if (p !== s.players[0]) return;
    if (a.op === "retryWave") {
      if (!canRetry(s)) return "The party changed. Restart this map.";
      const saved = retries.get(s);
      for (const [i, u] of s.players.entries()) {
        if (u.offline) saved.players[i].offline = true;
        else delete saved.players[i].offline;
        if (u.reward?.clear) saved.players[i].reward = u.reward;
      }
      Object.assign(s, saved, {
        phase: "Build",
        next: 0,
        left: 0,
        time: 0,
        enemies: [],
        marks: [],
        drops: [],
        fx: [],
        ash: 5,
        beacons: [0, 0],
        hunt: 0,
        rush: 0,
        engine: null,
        lastWave: null,
      });
      if (s.night) s.night.retried = true;
      retries.delete(s);
      return;
    }
    if (s.phase === "Victory" || a.op === "reset") retries.delete(s);
    if (s.night) {
      const next =
        a.op === "continue" &&
        s.phase === "Victory" &&
        itinerary[s.night.stage + 1];
      if (!next && a.op !== "reset") return "This expedition is over";
      const team = s.players;
      const destination = next
        ? nightRun(s.night.seed, s.night.stage + 1)
        : nightRun();
      if (next && s.night.retried) destination.night.retried = true;
      Object.assign(s, destination);
      if (s.personal) resetWallets(s);
      for (const u of team) {
        join(s, u.id, u.name, { hero: u.hero });
        const member = s.players.at(-1);
        if (next) {
          member.picks = u.picks;
          applyDraft(s, member);
        }
        if (u.offline) member.offline = true;
      }
      return;
    }
    let map = s.map,
      mode = s.mode;
    if (a.op === "together" && s.phase === "Victory" && s.campaign) {
      map = partyChapter(s);
      if (map === undefined || a.map !== map)
        return "Party changed. Check the suggested chapter.";
      mode = 0;
    } else if (a.op === "continue" && s.phase === "Victory" && s.campaign) {
      map = nextChapter(s.campaign);
      if (map === undefined) return "All chapters cleared";
      mode = 0;
    } else if (a.op === "harder" && s.phase === "Victory" && s.mode < 2) {
      mode++;
    } else if (a.op !== "reset") return;
    if (!canStart(s.campaign, map, mode)) return "Chapter or difficulty locked";
    const team = s.players;
    Object.assign(s, fresh(map, mode, s.campaign));
    if (s.personal) resetWallets(s);
    for (const u of team) {
      join(
        s,
        u.id,
        u.name,
        {
          hero: u.hero,
          level: u.level,
          spec: u.spec,
          stats: u.bonus,
          training: u.training,
          setCode: u.setCode,
          technique: u.technique,
          art: u.art,
          rune: u.rune,
          relic: u.relic,
          awakened: u.awakened,
          origin: u.origin,
        },
        u.cleared,
      );
      if (u.offline) s.players.at(-1).offline = true;
      // A reconnecting guest may still need the previous chapter's victory.
      // Claims remove the reward. Keep its identity so live sockets won't resend.
      if (u.reward?.clear) s.players.at(-1).reward = u.reward;
    }
    return;
  }
  if (s.night) {
    if (a.op === "travel" || a.op === "loadout")
      return "Game Night uses only this run’s choices";
    if (a.op === "draft") {
      if (
        !pending(s, p) ||
        p.ready ||
        a.step !== p.picks.length ||
        !Number.isInteger(a.pick) ||
        !offers(s.night, p.hero, p.picks)[a.pick]
      )
        return "Choice unavailable";
      p.picks.push(a.pick);
      applyDraft(s, p);
      return;
    }
    if (a.op === "ready" && pending(s, p))
      return "Choose a Game Night reward first";
  }
  if (a.op === "lendSlot" || a.op === "reclaimSlot")
    return changeLoan(s, p, limit(s), a);
  if (a.op === "giveGold") return giveGold(s, p, a.to, a.amount);
  if (a.op === "works") return chooseWorks(s, p, a);
  if (a.op === "divert") return setDiversion(s, p, a, maps[s.map]);
  if (a.op === "rush") {
    if (
      s.phase !== "Build" ||
      !rushGold(s.wave) ||
      a.wave !== s.wave ||
      a.map !== s.map ||
      typeof a.yes !== "boolean" ||
      p.offline
    )
      return "Rush unavailable";
    if (p.ready) return "Unready to change your vote";
    p.rushVote = a.yes;
    return;
  }
  if (a.op === "ready" && s.phase === "Build") {
    p.ready = !p.ready;
    startIfReady(s);
    return;
  }
  if (p.dead) return;
  if (
    a.op === "travel" &&
    p === s.players[0] &&
    s.phase === "Build" &&
    s.wave === 1 &&
    !s.builds.length
  ) {
    const map = a.map ?? s.map,
      mode = a.mode ?? s.mode;
    if (!canStart(s.campaign, map, mode)) return "Chapter or difficulty locked";
    if (s.campaign && !s.personal) s.gold = budgets[map].gold;
    if (s.personal && s.map !== map)
      resetWallets(s, s.campaign ? budgets[map].gold : 170);
    if (s.campaign && (s.map !== map || s.mode !== mode))
      s.roll = Math.floor(Math.random() * 9);
    if (s.map !== map) {
      s.diversion = null;
      s.works = map === 6 && s.campaign ? 1 : 0;
      s.engine = null;
    }
    s.map = map;
    s.mode = mode;
    for (const ally of s.players)
      Object.assign(ally, spawnPoint(maps[s.map], ally.slot), {
        ready: false,
        deck: false,
        warp: 0,
      });
    return;
  }
  if (a.op === "loadout" && s.phase === "Build" && !p.ready) {
    if (
      a.load?.hero !== p.hero &&
      (s.wave !== 1 || s.builds.some((b) => b.owner === p.id))
    )
      return "Sell your defenses before switching heroes";
    if (p.hero !== a.load?.hero || p.spec !== a.load?.spec) p.dash = 0;
    outfit(p, a.load);
    return;
  }
  if (a.op === "warp") {
    const pads = maps[s.map].jumps;
    if (!pads || !Number.isInteger(a.side) || !pads[a.side]) return;
    if (p.warp > 0) return "Jump recharging";
    const pt = pads[a.side];
    if (distance(pt, p) < 0.5) return;
    effect(s, p, 0xa5efff, 2);
    p.x = pt.x;
    p.z = pt.z;
    p.warp =
      s.phase === "Build"
        ? 0
        : s.players.filter((q) => !q.offline).length === 1
          ? 3
          : 6;
    effect(s, p, 0xffda7c, 2);
    return;
  }
  if (a.op === "pingMap") {
    const call = a.call === undefined ? 0 : a.call;
    if (
      !validCall(call) ||
      !Number.isFinite(a.x) ||
      !Number.isFinite(a.z) ||
      Math.abs(a.x) >= maps[s.map].halfX + 1 ||
      Math.abs(a.z) >= maps[s.map].halfZ + 1
    )
      return;
    if (p.signal > 0) return "Signal recharging";
    p.signal = 2;
    if (p.legion) p.rally = { x: a.x, z: a.z };
    // Each player can maintain one marker. Never discard boss warnings.
    s.marks = s.marks.filter((m) => m.kind !== 2 || m.slot !== p.slot);
    s.marks.push({
      x: a.x,
      z: a.z,
      r: 1.5,
      warning: call ? 5 : 3,
      kind: 2,
      slot: p.slot,
      ...(call ? { call } : {}),
    });
    return;
  }
  if (a.op === "place") {
    if (!heroes[p.hero].kit.includes(a.type)) return "Choose a class defense";
    const t = towers[a.type];
    if (!spot(s, a)) return placementBlock(s, a);
    const { error, lender } = placementSlots(s, p, limit(s), a.type);
    if (error) return error;
    if (goldOf(s, p) < t.price) return "Need more gold";
    if (p.mana < 10) return "Mana recharging";
    if (lender != null) s.players.find((u) => u.id === lender).offered--;
    spend(s, p, t.price);
    investment(s, a.type, t.price, true);
    p.mana -= 10;
    const heading = Number.isFinite(a.heading) ? a.heading : Math.PI;
    s.builds.push({
      id: s.uid++,
      owner: p.id,
      x: a.x,
      z: a.z,
      type: a.type,
      hp: t.life,
      max: t.life,
      level: 1,
      spent: t.price,
      ...(lender != null ? { lender } : {}),
      priority: 0,
      damage: 0,
      kills: 0,
      cd: 0,
      angle: heading,
      heading,
      branch: 0,
      delay: s.phase === "Battle" ? 1.5 : 0,
      ...([14, 20, 23, 24].includes(a.type) ? { pet: { x: a.x, z: a.z } } : {}),
    });
    effect(s, s.builds.at(-1), 0xffc865, 1);
    return;
  }
  const b = s.builds.find((b) => b.id === a.id);
  if (b) {
    const helping = s.personal && b.owner !== p.id;
    if (a.op === "fundPath") {
      if (!helping || b.level !== 2 || b.funding)
        return "Path funding unavailable";
      const amount = upgrade(b);
      if (p.gold < amount) return "Need more gold";
      spend(s, p, amount);
      b.funding = { id: p.id, amount };
      return;
    }
    if (a.op === "cancelFunding") {
      if (!helping || b.funding?.id !== p.id)
        return "Only the sponsor can withdraw funding";
      return returnFunding(s, b);
    }
    if (helping && a.op !== "upgrade" && a.op !== "repair")
      return "Only the builder can change this defense";
    if (a.op === "infuse") return infuse(s, p, b, a);
    if (a.op === "priority") {
      if (!priorities(b.type).includes(a.mode))
        return "Unsupported target priority";
      b.priority = a.mode;
      return;
    }
    // A teammate may have spent the shared gold while the panel was open.
    if (
      (a.op === "upgrade" || a.op === "retrain") &&
      ((a.fromLevel !== undefined && a.fromLevel !== b.level) ||
        (a.fromBranch !== undefined && a.fromBranch !== b.branch))
    )
      return "This defense has already changed";
    if (a.op === "retrain") {
      if (
        s.phase !== "Build" ||
        b.level < 3 ||
        ![1, 2, 3].includes(a.branch) ||
        b.branch === a.branch
      )
        return "Choose another path between waves";
      const cost = retrainCost(b);
      if (goldOf(s, p) < cost) return "Need more gold";
      spend(s, p, cost);
      investment(s, b.type, cost);
      b.branch = a.branch;
      // Keep damage proportional. The switch fee never increases resale value.
      const max = defenseLife(b);
      b.hp = Math.max(1, Math.floor((b.hp * max) / b.max));
      b.max = max;
      delete b.regen;
      effect(s, b, 0xffdd55, 1.5);
      return;
    }
    if (a.op === "upgrade" && b.level < 5) {
      const cost = upgrade(b);
      if (helping && (b.level === 2 || a.branch !== undefined))
        return "Only the builder can choose a path";
      // A withdrawal must never turn a funded click into a charge to the owner.
      if (a.fromSponsor !== undefined && a.fromSponsor !== (b.funding?.id ?? 0))
        return "Funding changed. Check the upgrade again";
      if (!b.funding && cost > goldOf(s, p)) return "Need more gold";
      if (p.mana < 5) return "Mana recharging";
      if (b.level === 2) {
        if (a.branch !== undefined && ![1, 2, 3].includes(a.branch))
          return "Choose a valid tower path";
        b.branch = a.branch ?? 1;
      }
      p.mana -= 5;
      invest(s, b, p, cost);
      investment(s, b.type, cost);
      b.level++;
      b.hp = b.max = defenseLife(b);
      effect(s, b, 0xffdd55, 1.5);
    }
    if (a.op === "repair") {
      const cost = repair(b);
      if (cost > goldOf(s, p)) return "Need more gold";
      spend(s, p, cost);
      investment(s, b.type, cost);
      b.hp = b.max;
      effect(s, b, 0x72ff90, 1);
    }
    if (
      b.type === 4 &&
      (a.op === "rotate" || a.op === "move") &&
      a.heading !== undefined &&
      !Number.isFinite(a.heading)
    )
      return "Choose a valid direction";
    if (a.op === "rotate" && b.type === 4)
      b.angle = b.heading = a.heading ?? b.heading + Math.PI / 4;
    if (a.op === "move" && s.phase === "Build") {
      if (!spot(s, a, b.id)) return placementBlock(s, a, b.id);
      if (b.type === 4 && a.heading !== undefined)
        b.angle = b.heading = a.heading;
      b.x = a.x;
      b.z = a.z;
      if (b.pet) b.pet = { x: b.x, z: b.z };
      effect(s, b, 0xffdd55, 1);
    }
    if (a.op === "sell" && s.phase === "Build") {
      sellDefense(s, b);
      removeDefense(s, b);
    }
  }
  if (a.op === "art" && s.phase === "Battle" && !p.offline)
    return castArt(s, p);
  if (a.op === "burst" && p.skill <= 0 && s.phase === "Battle") {
    p.skill = skillLength(p);
    const report = stats(s);
    if (report) heroStats(report, p.hero).burst++;
    if (p.sets[2]) {
      const damaged = s.builds
        .filter((b) => b.owner === p.id && b.hp > 0 && b.hp < b.max)
        .sort((a, b) => a.hp / a.max - b.hp / b.max);
      for (const b of damaged.slice(0, 2)) {
        heal(b, Math.ceil(b.max * 0.08));
        effect(s, b, 0xff9874, 1.4);
      }
      if (p.sets[2] === 4) {
        p.overdrive = 4;
        effect(s, p, 0xff9874, 2.2);
      }
    }
    if (p.path === 3) placeField(s, p);
    const assault = p.mastered && p.path === 1;
    const support = p.mastered && p.path === 2;
    if (p.hero === 4) {
      const banner = fieldPing(s, p);
      p.rally = banner ? { x: banner.x, z: banner.z } : undefined;
      effect(s, p.rally || p, heroes[4].color, 8);
      const count = assault ? 4 : 3;
      p.legion = Array.from({ length: count }, (_, j) => {
        const angle = (j * 2 * Math.PI) / count;
        const dx = Math.cos(angle),
          dz = Math.sin(angle);
        const point = p.rally || p.field || p;
        return {
          x: point.x + 1.45 * dx,
          z: point.z + 1.45 * dz,
          dx,
          dz,
          cd: 0,
        };
      });
      p.legionTime = p.spec === 5 ? 8 : 6;
      p.soulsSpent = p.essence || 0;
      p.essence = 0;
      if (support)
        for (const b of s.builds)
          if (b.owner === p.id && b.hp > 0) heal(b, Math.ceil(b.max * 0.12));
      return;
    }
    if (p.hero === 5) {
      const zone = fieldPing(s, p) || p;
      effect(s, zone, heroes[5].color, 11);
      for (const e of s.enemies)
        if (
          e.hp > 0 &&
          (distance(zone, e) < 11 ||
            (e.oil > 0 &&
              s.builds.some(
                (b) => b.hp > 0 && distance(b, e) < rangeOf(b, maps[s.map]),
              )))
        ) {
          const primed = coated(e);
          hit(s, p, e, (86 + s.wave * 9) * (primed ? (assault ? 2.7 : 2) : 1));
          if (primed) effect(s, e, 0xff6526, 1.7);
          e.acid = e.oil = 0;
          if (support) oil(e, 3);
        }
      s.marks.push({
        kind: 11,
        slot: p.slot,
        x: zone.x,
        z: zone.z,
        r: 4,
        warning: 4,
      });
      return;
    }
    const r = [assault ? 14 : 10, assault ? 8 : 6, 16, 40][p.hero];
    if (assault || support) effect(s, p, assault ? 0xffba55 : 0x70fcdc, 4);
    if (support && p.hero === 1) {
      for (const b of s.builds)
        if (
          b.owner === p.id &&
          b.hp > 0 &&
          b.hp < b.max &&
          distance(p, b) <= 8
        ) {
          heal(b, Math.ceil(b.max * 0.18));
          effect(s, b, 0x70fcdc, 1.2);
        }
    }
    if (support && p.hero === 2) {
      for (const b of s.builds)
        if (b.owner === p.id && b.hp > 0 && b.cd > 0) {
          b.cd = 0;
          effect(s, b, 0xe8adff, 1);
        }
    }
    if (support && p.hero === 3) {
      for (const ally of s.players)
        if (!ally.dead) {
          ally.guard = Math.max(ally.guard || 0, 1.5);
          effect(s, ally, 0x70fcdc, 1.6);
        }
    }
    effect(s, p, heroes[p.hero].color, Math.min(r, 8));
    if (p.hero === 2) {
      // Cursor aim is limited to the caster's reach. A team ping can call
      // the strike farther away. Touch and controllers use the nearest foe.
      const aim =
        Number.isFinite(a.x) && Number.isFinite(a.z) && distance(a, p) <= r
          ? a
          : nearest(s.enemies, p, r) || p;
      const target = fieldPing(s, p) || aim;
      s.marks.push({
        x: target.x,
        z: target.z,
        slot: p.slot,
        kind: 10,
        r: assault ? 6 : 5,
        warning: 0.85,
      });
      return;
    }
    if (p.hero === 1) {
      p.guard = 3;
      for (const b of s.builds)
        if (isBarrier(b.type) && b.hp > 0 && distance(b, p) < r)
          mend(s, b, Math.ceil(b.max * 0.18));
    }
    if (p.hero === 3) {
      const target = fieldPing(s, p) || p;
      for (const b of s.builds)
        if (b.hp > 0 && distance(b, target) < 7) {
          if (b.hex) clearHex(s, b);
          mend(s, b, 35);
        }
      if (distance(target, maps[s.map].core) < 5) {
        const healed = Math.min(16, 1000 - s.hp);
        s.hp += healed;
        if (s.round && healed) s.round.healed = (s.round.healed || 0) + healed;
      }
    }
    if (p.hero === 3) for (const ally of s.players) heal(ally, 55);
    for (const e of s.enemies)
      if (distance(e, p) < r) {
        if (p.hero === 0) {
          effect(s, p, 0xffcb54, 0, e);
          if (assault || support) e.slow = Math.max(e.slow, support ? 3 : 1.5);
          if (support && e.type !== 3) e.root = Math.max(e.root || 0, 1.5);
        }
        if (p.hero === 1 && e.type !== 3) {
          breakPlate(s, e);
          const angle = aim(p, e);
          e.x += Math.sin(angle) * 0.64;
          e.z += Math.cos(angle) * 0.64;
        }
        if (p.hero === 1 || p.hero === 3) stagger(e, p.hero === 3 ? 3 : 1.5);
        // A boss resists the full freeze but remains slowed for its duration.
        if (p.hero === 3 && e.type === 3) e.slow = Math.max(e.slow, 3);
        if (p.hero === 3 && assault) e.slow = Math.max(e.slow, 5);
        const damage = [92, 105, 86, 40][p.hero] + s.wave * 9;
        hit(s, p, e, p.hero === 1 && assault ? damage * 1.4 : damage);
      }
  }
  if (a.op === "dash" && p.dash <= 0) {
    p.dash = dashLength(p);
    if (s.phase === "Battle") {
      if (p.sets[1]) {
        p.volley = 3;
        effect(s, p, 0xffd06c, 1.4);
      }
      const trained = (i) => p.training[i] >= 5 || p.boons?.includes(i + 1);
      if (trained(0)) p.pierce = true;
      if (trained(1)) {
        const b = nearest(
          s.builds.filter((b) => b.cd > 0 && !b.hex && b.type !== 3),
          p,
          6,
        );
        if (b) {
          b.cd = 0;
          effect(s, b, 0xffde88, 1.5);
        }
      }
      if (trained(2))
        for (const ally of s.players)
          if (!ally.dead && distance(p, ally) < 6)
            ally.guard = Math.max(1, ally.guard || 0);
      if (s.night)
        for (const e of s.enemies)
          if (distance(p, e) < 4) {
            if (p.boons.includes(4)) stagger(e, 0.6);
            if (p.boons.includes(5)) {
              e.burn = 2;
              e.burnOwner = p.id;
              delete e.burnSource;
            }
            if (p.boons.includes(6)) breakPlate(s, e);
            if (p.boons.includes(7)) oil(e, 1.5);
          }
      if (p.technique === 1) heal(p, p.max * 0.06);
      if (p.technique === 2) {
        const b = s.builds
          .filter((b) => b.hp > 0 && b.hp < b.max && distance(p, b) <= 6)
          .sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
        if (b) heal(b, Math.ceil(b.max * 0.08));
      }
      if (p.technique === 3)
        for (const e of s.enemies)
          if (e.type !== 3 && distance(p, e) <= 5)
            e.slow = Math.max(e.slow, 1.2);
      if (p.technique === 4) p.skill = Math.max(0, p.skill - 0.6);
      if (p.technique === 5) p.mana = Math.min(100, p.mana + 8);
    }
    effect(s, p, 0xffcc66, 2);
  }
}

// Keep a gentle opening, then send enemies in short groups. The extra
// pressure ramps with party size. Short approaches and split objectives
// need less additional pressure than the long, converging roads.
// Added to the mode multiplier at wave four for a full room, indexed by
// stable map ID. In particular the flooded Citadel slows friendly towers.
const pressure = [0.14, 0.7, 0.96, 0.52, 0.91, 0, 1.25, 0.35];
// A few early armored enemies teach the tower counter while the lanes
// are still simple. Preserve spawn counts, hunt slots and kill income.
export const opening = (s) => !!s.campaign && s.mode === 0 && s.map <= 3;
const openingHealth = [0.22, 0.34, 0.43, 0.36];
// One ordinary slot becomes a siege Invoker. Measure from the crystal so
// different gate lengths and rounded turns share the same targeting rule.
export const siegeSlot = 13,
  siegeTime = 3,
  siegeLoss = 110;
const lateSiege = (s) =>
  s.map !== 0 && s.campaign && s.mode === 0 && s.wave >= 6;
export const siegeDamage = (s) => siegeLoss * (lateSiege(s) ? 2 : 1);
export function siegeRune(s) {
  if (s.map < 1 || (s.map > 4 && !lateSiege(s)) || s.wave < 3) return null;
  const lane = (s.map + s.wave + (s.night?.seed ?? s.roll ?? 0)) % 3;
  const path = maps[s.map].paths[lane];
  let left = lateSiege(s) ? 18 : s.map === 4 ? 16 : 12;
  for (let i = path.length - 1; i > 0; i--) {
    const [x, z] = path[i],
      [a, b] = path[i - 1],
      d = Math.hypot(a - x, b - z);
    if (left <= d)
      return { lane, x: x + ((a - x) * left) / d, z: z + ((b - z) * left) / d };
    left -= d;
  }
  return null;
}
// Three fronts keep breach reports and party roles stable. At the Keep
// each front has a second entrance that bypasses the northern junction.
// Route whole packs together, including the two named escort formations.
function scheduled(s, n, plan = s.round?.plan ?? wavePlan(s)) {
  const raw = formationSlot(s, n, plan);
  const entry = n === huntSlot(s) ? raw : chapterSlot(s, n, plan, raw);
  if (s.wave < 4 || entry.type === 3 || entry.siege || s.night || s.mode === 3)
    return entry;
  const { lane, formation } = entry;
  const column =
    s.map !== 0 && s.wave === 8 && plan.pairSeconds && n > plan.finale;
  const pack = Math.floor((n - 1 - (column ? plan.finale : 0)) / 6);
  const turn = s.roll + pack;
  // Side roads on the later islands take whole groups away from the
  // usual choke. A siege Invoker must still reach its forecast rune.
  const flanks = maps[s.map].rearFronts;
  if (flanks) {
    // Keep the west fork (route 3) on its way to the Ward, even when
    // the other half of the center column swings south to the Crystal.
    const side = flanks.indexOf(entry.route);
    if (side < 0 || !s.campaign) return entry;
    const switched = formation ? formation === "convoy" : turn % 2 === 0;
    const divert =
      s.wave === 4
        ? !formation && side === s.roll % flanks.length && pack % 3 === 0
        : s.wave === 5
          ? switched
          : s.wave === 6
            ? Math.floor(pack / 2) % 2 === 1
            : s.wave === 7
              ? true
              : !switched;
    if (divert) entry.route = maps[s.map].entrances[3 + side].routes[0];
    return entry;
  }
  let rear = false;
  switch (s.wave) {
    case 4:
      // The convoy has its own road. Introduce one unguarded flank.
      rear = lane === (s.roll % 2 ? 0 : 2) && !formation && pack % 3 === 0;
      break;
    case 5:
      rear = lane !== 1 && (formation === "vanguard" || turn % 2 === 0);
      break;
    case 6:
      // Each pair of air raids changes sides of the courtyard.
      rear = Math.floor(pack / 2) % 2 === 1;
      break;
    case 7:
      rear = true;
      break;
    default:
      rear = formation ? formation === "convoy" : (turn + lane) % 2 === 0;
  }
  if (rear) entry.route = lane + 3;
  return entry;
}
function formationSlot(s, n, plan) {
  const rune = n === siegeSlot && siegeRune(s);
  if (rune) return { lane: rune.lane, route: rune.lane, type: 8, siege: true };
  const w = s.wave;
  const boss = bossWave(s);
  if (waveTheme(s)) return themedSpawn(s, n, !!maps[s.map].jumps);
  // Pair existing slots. Move the pair together, even at the central fork.
  // Other gates keep their own escorts, bosses, hunt slots and flying routes.
  const convoy = w >= 4 && (n === 12 || n === 9);
  const vanguard = w >= 5 && (n === 17 || n === 16);
  if (convoy || vanguard) {
    const turn = (s.night?.seed ?? s.roll) + s.map + w;
    // Keep the Ward's Brute in the west. On a single-boss wave flank the
    // central boss instead of stacking both formations on its approach.
    const flank = maps[s.map].ward ? 0 : turn % 2;
    const lane =
      maps[s.map].ward || boss
        ? flank === Number(vanguard)
          ? 0
          : 2
        : (turn + Number(vanguard)) % 3;
    const route = maps[s.map].jumps && lane === 1 && turn % 2 ? 3 : lane;
    const type = convoy ? (n === 12 ? 2 : 5) : n === 17 ? HERALD : 6;
    return { lane, route, type, formation: convoy ? "convoy" : "vanguard" };
  }
  const // The active gate shifts during longer Game Night waves.
    list =
      s.night && w <= 2 && n > 18
        ? [[0], [1], [2], [0, 2]][Math.floor(n / 18) % 4]
        : lanes(w),
    leftBoss = maps[s.map].twins && boss && n === (s.map === 7 ? 27 : 19),
    // Brutes arrive every sixth spawn. Reverse the rotation on split maps
    // to send the final pair down opposite outside roads. Bosses have fixed gates.
    rotation = list.length === 3 && n > 0 ? Math.floor((n - 1) / 3) % 3 : 0,
    lane = leftBoss
      ? 0
      : boss && n === 7
        ? 1
        : list[
            (n + (maps[s.map].ward ? 3 - rotation : rotation)) % list.length
          ];
  // Alternate the fork independently of party size and enemy kind.
  const route =
    maps[s.map].jumps &&
    lane === 1 &&
    Math.floor(n / list.length) % 2 === 0 &&
    !(boss && n === 7)
      ? 3
      : lane;
  // Advance groups introduce the day's threats before the final formations.
  if (plan.finale != null && n > plan.finale) {
    // The boss's advance guard harasses the outer defenses before the
    // final escorts arrive. Use existing slots, with ordinary march pay.
    if (s.campaign && s.mode === 0 && w === 8) {
      const index = n - plan.finale - 1;
      const rank = index % 6;
      const escort = s.map === 0 && s.players.length === 1 ? 0 : HEXER;
      const type = [1, 6, 4, escort, HERALD, 2][rank];
      if (s.map === 0) return { lane, route, type };
      // On long approaches send a coherent column down each road.
      // Rotate the fork independently so the Ward gets its own escort.
      const group = Math.floor(index / 6);
      const front = (s.roll + s.map + group) % 3;
      const west = maps[s.map].jumps && front === 1 && group % 2;
      return { lane: front, route: west ? 3 : front, type };
    }
    const type =
      w >= 3 && n % (s.map === 0 ? 6 : 12) === 0
        ? 2
        : w >= 4 && n % 7 === 0
          ? 7
          : w >= 2 && n % 3 === 0
            ? 1
            : 0;
    return { lane, route, type };
  }
  if (opening(s)) {
    const armored =
      w === 1
        ? n === 5
        : w === 2 &&
          (n === 8 ||
            n === 5 ||
            (s.players.length >= 3 && (n === 14 || n === 13)));
    if (armored) return { lane, route, type: 2 };
  }
  // Later chapters replace two regular enemies per wave with escorts.
  // They use existing spawn slots and are visible in the wave forecast.
  if (w >= 4 && (n === 4 || n === 10)) {
    if (s.map === 5) return { lane, route, type: 2 };
    if (s.map === 6) return { lane, route, type: 6 };
    if (s.map === 7) return { lane, route, type: 4 };
  }
  // Rally an escort group in the middle of a long defense.
  if (s.night && w >= 3 && n >= 46 && n % 46 === 0)
    return { lane, route, type: HERALD };
  const type =
    boss && (n === 7 || leftBoss)
      ? 3
      : w >= 5 && (n === 17 || n === 34)
        ? HERALD
        : (w >= 4 || s.map === 4) && n % 7 === 0
          ? 7
          : (w >= 3 || s.map === 1) && n % 11 === 0
            ? 4
            : w >= 4 && n % 9 === 0
              ? 5
              : w >= 5 && n % 8 === 0
                ? 6
                : w >= 5 && n % 13 === 0
                  ? 8
                  : w >= 3 && n % 6 === 0
                    ? 2
                    : w >= 2 && n % 3 === 0
                      ? 1
                      : 0;
  // Two simultaneous bosses already demand coverage at both crystals.
  const twinBoss = maps[s.map].twins && boss;
  return { lane, type: troop(s, n, type, twinBoss), route };
}
// The client derives the same planned spawns as the server without sending a schedule.
// Summons made by a living boss are extra, and depend on how long it survives.
export function huntTarget(s) {
  const slot = huntSlot(s);
  if (!slot) return null;
  const plan = scheduled(s, slot);
  return { ...plan, goal: objectiveFor(s, plan) };
}
export function forecast(s) {
  const plan = wavePlan(s);
  const { total } = plan;
  const routes = maps[s.map].paths.map(() => 0);
  const gates = Array.from({ length: 3 }, () => ({
    count: 0,
    elites: [0, 0, 0, 0],
    types: Array(HEXER + 1).fill(0),
    queue: [],
  }));
  const rush = s.phase === "Build" ? rushAgreed(s) : !!s.rush;
  const marked = huntSlot(s);
  let ticks = 0,
    gap = firstSpawn;
  for (let n = total; n > 0; n--) {
    // Match the 20 Hz countdown, including the rounding of short party volleys.
    do {
      ticks++;
      gap -= 0.05;
    } while (gap > 0);
    const { lane, type, route, formation, siege } = scheduled(s, n, plan);
    gap = spawnGap(s, n - 1, rush, plan);
    routes[route]++;
    gates[lane].count++;
    gates[lane].types[type]++;
    const kind = eliteAt(s, n);
    if (kind) gates[lane].elites[kind]++;
    gates[lane].queue.push({
      slot: n,
      type,
      route,
      at: ticks / 20,
      elite: kind,
      marked: n === marked,
      siege,
      formation,
    });
  }
  return { total, gates, routes };
}
// A party shares a fixed number of sites. Scale their firepower along
// with wave health, locking both values when an enemy enters the map.
export const defensePower = (players) => 2 + 1.75 * (players - 1);
// Every hero hits at full strength anywhere on the road. Armor and
// encounter shields are explicit properties of the enemy.
function spawn(s, add) {
  const w = waveTier(s),
    plan = scheduled(s, s.left),
    lane = plan.lane,
    type = add || plan.type,
    elite = add ? 0 : eliteAt(s, s.left);
  const advance = !add && !s.night && s.left > s.round.plan.finale;
  const [x, z] = maps[s.map].paths[plan.route][0];
  const party = (s.players.length - 1) / 3;
  const ramp = Math.min(1, w / 4);
  // The Keep starts with three roads sharing a crossing. Split objectives
  // instead need lighter advance groups so heroes can travel between them.
  const strength = advance
    ? maps[s.map].ward
      ? 0.65
      : s.map === 0
        ? 1.35
        : 0.87
    : opening(s) && s.map === 0 && w >= 2 && type !== 3
      ? 1.3
      : 1;
  const max = Math.round(
    chapterStrength(s, type) *
      (waveTheme(s)?.health ?? 1) *
      strength *
      (42 + w * 17 + w * w * 2) *
      (1.75 + 1.5 * party) *
      (elite ? 2.25 : 1) *
      (opening(s)
        ? type === 3
          ? 1.16 + 0.1 * party
          : 1 + openingHealth[s.map] + 0.1 * party
        : 1) *
      (s.campaign
        ? [1, 1.11 + party * 0.1, 0.93 + party * 0.12, 1][s.mode]
        : 1) *
      (type === 3 ? encounterScale(s, party, maps[s.map].twins) : 1) *
      [1, 0.64, 2.7, 9, 1, 1.18, 0.85, 0.75, 1.7, 1.05, 1.45, 1.38][type] *
      (maps[s.map].twins && type === 3 ? 0.84 : 1) *
      // A solo player must cross between the Crown's two bosses. In a
      // group, distribute the added pressure over the earlier legs instead.
      (s.night
        ? s.map === 5 && !party
          ? 0.87
          : 1 + party * ramp * [0.2, 0.11, 0.08, 0.24, 0.05][s.night.stage]
        : 1) *
      (1 + 0.31 * (s.players.length - 1)) *
      ([1, 1.4, 1.95, 1][s.mode] + pressure[s.map] * party * ramp),
  );
  s.enemies.push({
    id: s.uid++,
    x,
    z,
    lane,
    route: plan.route,
    ...(advance ? { advance: true } : {}),
    ...(plan.freight && !add && s.works !== lane + 1 ? { freight: true } : {}),
    ...(s.campaign && s.mode !== 3 && type === 3 ? { towerGuard: true } : {}),
    ...(plan.siege && !add ? { siege: true, rune: siegeRune(s) } : {}),
    ...(elite ? { elite, marked: s.left === huntSlot(s) } : {}),
    defenseFactor: defensePower(s.players.length),
    shielded: s.map === 7 && type === 3,
    index: 1,
    angle: 0,
    type,
    plated: type === 2,
    hp: max,
    max,
    slow: 0,
    cd: 0,
    stun: 0,
    burn: 0,
    pulse: 2,
    stage: 1,
    speed:
      [1.65, 3, 1.22, 0.94, 2.45, 1.46, 2, 2, 1.16, 1.58, 2.05, 1.64][type] +
      0.075 * Math.min(18, w),
    offset: (Math.random() - 0.5) * 1.15,
  });
  if (add) return;
  if (s.rush) s.enemies.at(-1).speed *= rushSpeed;
  s.left--;
  s.next = spawnGap(s, s.left, s.rush);
}
function spawnGap(s, left, rush, plan = s.round.plan) {
  if (plan.finale != null && left >= plan.finale) {
    const interval = plan.interval * (rush ? rushInterval : 1);
    if (plan.pairSeconds)
      return interval * ((left - plan.finale) % 6 ? 0.36 : 4.2);
    return interval * ((left - plan.finale) % 6 ? 0.68 : 2.6);
  }
  // Eleven close arrivals, then a recovery gap. Leave incomplete
  // groups on their normal schedule.
  if (
    plan.pairSeconds &&
    left > 0 &&
    left <= Math.floor((plan.finale - 1) / 12) * 12
  )
    return plan.pairSeconds * (left % 12 === 1 ? 0.45 : 0.05);
  return assaultGap(s, left, rush);
}
function assaultGap(s, left, rush) {
  const interval =
    intervalOf(waveTier(s)) *
    (opening(s) ? (s.map === 0 && s.wave > 1 ? 0.55 : 0.84) : 1) *
    (rush ? rushInterval : 1);
  if (s.night) {
    // Send alternating bursts and respites without idle build timers.
    const group = 6 + s.players.length;
    return interval * (left % group ? 0.76 : 1 + 0.24 * (group - 1));
  }
  // A short volley followed by a gap, keeping the wave's total enemy count.
  // Split objectives already require simultaneous coverage.
  if (maps[s.map].ward || s.players.length < 2) return interval;
  const party = (s.players.length - 1) / 3;
  const ramp = Math.min(1, s.wave / 4);
  const pack = s.players.length;
  const pace =
    interval * (1 - (maps[s.map].jumps ? 0.23 : 0.16) * party * ramp);
  const gap = pace * 0.44;
  return left % pack === 0 ? pace * pack - gap * (pack - 1) : gap;
}
function nearest(arr, p, range) {
  let best;
  for (let e of arr) {
    let d = distance(e, p);
    if (e.hp > 0 && d < range) {
      best = e;
      range = d;
    }
  }
  return best;
}
export const skillLength = (p) =>
  [
    8,
    8,
    12,
    p.spec === 4 ? 12 : 14,
    p.spec === 6 ? 9 : 11,
    p.spec === 4 ? 8 : 10,
  ][p.hero];
export const dashLength = (p) => (p.hero === 0 && p.spec === 4 ? 2 : 3);
export const dashing = (p) => p.dash > dashLength(p) - 0.2;
function aim(a, b) {
  return Math.atan2(b.x - a.x, b.z - a.z);
}
export function move(p, i, dt, map = 0) {
  let x = +i?.x || 0,
    z = +i?.z || 0;
  let speed = (dt * (dashing(p) ? 23 : 6.8)) / Math.max(1, Math.hypot(x, z));
  p.moving = !!(x || z);
  if (p.moving) p.angle = Math.atan2(x, z);
  const oldX = p.x,
    oldZ = p.z;
  p.x += x * speed;
  p.z += z * speed;
  if (traverseBridge(maps[map], p, oldX, oldZ)) return;
  slideAlongCut(maps[map], p, oldX, oldZ);
  keepOffRamps(maps[map], p, oldZ);
  constrain(maps[map], p);
}
// Plated Brutes can take a full stun, then get three seconds to move.
// A defense breaking their armor immediately removes that protection.
function stagger(e, seconds) {
  if (e.plated) {
    if (e.recovery > 0) return;
    e.recovery = seconds + 3;
  } else if (e.type === 3) {
    if (e.recovery > 0) return;
    seconds = Math.min(0.6, seconds);
    e.recovery = seconds + 1.2;
  }
  e.stun = Math.max(e.stun, seconds);
}
function heal(p, dmg) {
  if (!p.dead) p.hp = Math.min(p.max, p.hp + dmg);
}
function breakPlate(s, e) {
  if (!e.plated) return;
  e.plated = false;
  e.recovery = 0;
  effect(s, e, 0x9df6ff, 1.45);
}
function hit(s, p, e, amount, crit = false, source, reaction = 0) {
  if (e.hp <= 0) return;
  if (source) {
    if (e.towerGuard || e.freight) return;
    if (e.oil > 0 && [1, 8, 16, 28].includes(source.type)) {
      e.oil = 0;
      amount *= 1.75;
      effect(s, e, 0xff8123, 1.6);
    }
    amount *= e.defenseFactor ?? 1;
    if (e.tag === 1 && e.tagUntil > s.time) amount *= 1.08;
    amount *= awakenedHit(p, source, e, s.time);
    // On the long roads an opening volley rewards first contact, including
    // a forward trap that will never see the enemy again.
    if (!e.engaged && e.type !== 3 && e.type !== 7 && maps[s.map].marchPace)
      amount *= 1.5;
    e.engaged = true;
    if (e.rune && !s.campaign) {
      effect(s, e, 0x82ffdf, 1.15);
      delete e.rune;
      delete e.channel;
    }
  }
  if (source && p?.path === 2) {
    if (p.hero === 0 && e.slow > 0) amount *= 1.18;
    if (p.hero === 2 && e.burn > 0) amount *= 1.2;
  }
  if (e.elite === 2 && !e.broken) amount *= 0.5;
  if (e.elite === 3) e.regen = 2;
  if (e.acid > 0) amount *= 1.12;
  if (e.markUntil > s.time) amount *= 1.1;
  if (source && p?.path === 2) {
    if (p.hero === 4 && p.legion) amount *= 1.15;
    if (p.hero === 5 && coated(e)) amount *= 1.18;
  }
  if (e.plated) {
    if (source) breakPlate(s, e);
    else
      amount *= opening(s)
        ? s.wave === 1
          ? 0.14
          : s.wave <= 3
            ? 0.1
            : 0.08
        : s.wave === 3
          ? 0.2
          : 0.08;
  }
  const multiplier =
    e.exposed > 0 ? 1.25 : e.type === 3 && e.stage === 2 ? 0.82 : 1;
  const dmg = Math.round(amount * multiplier * (e.shielded ? 0.35 : 1));
  // Count effective damage once at impact, even if a defense is later
  // destroyed, sold, or its owner leaves. Include lingering burn ticks.
  const dealt = Math.min(dmg, e.hp);
  if (source) {
    s.defenseDamage += dealt;
    source.damage = (source.damage || 0) + dealt;
    if (e.hp <= dmg) source.kills = (source.kills || 0) + 1;
  } else s.heroDamage += dealt;
  // Burn ticks keep their original owner for the scoreboard without
  // applying that player's on-hit bonuses a second time.
  const contributor =
    p ?? s.players.find((u) => u.id === (source?.owner ?? e.burnOwner));
  const report = stats(s);
  if (report) {
    if (source) towerStats(report, source.type).damage += dealt;
    else if (contributor) heroStats(report, contributor.hero).damage += dealt;
  }
  if (contributor) {
    contributor.damage += dealt;
    if (e.hp <= dmg) contributor.kills++;
  }
  e.hp -= dmg;
  if (crit || amount > 30 || reaction)
    s.fx.push({
      x: e.x,
      z: e.z,
      color: reaction || (crit ? 0xffd33d : 0xffffff),
      r: 0,
      ...(upperRoad(maps[s.map], e) ? { upper: true } : {}),
      num: dmg,
    });
}
function hurt(s, t, dmg, attacker) {
  if (t.owner !== undefined && isTrap(t.type)) return;
  const site = maps[s.map].sites.find((site) => site.point === t);
  if (site) {
    const key = site.key;
    const loss = Math.min(s[key], dmg);
    s[key] -= loss;
    if (s.round && attacker) {
      s.round.breaches[attacker.lane] += loss;
      // Front totals group northern and rear roads. The forecast needs
      // the actual entrance so players know where to rebuild.
      const map = maps[s.map];
      const gate = map.gateForRoute[attacker.route ?? attacker.lane];
      s.round.gateLoss ??= Array(map.entrances.length).fill(0);
      s.round.gateLoss[gate] += loss;
      if (loss) breach(s, attacker);
    }
    // Losing the bounty never slows the remaining spawns.
    if (loss && s.rush) s.rush = -1;
    return;
  }
  if (t.slot !== undefined) {
    if (dashing(t) || t.dead) return;
    dmg = Math.ceil(dmg * (t.hero === 1 ? 0.65 : 1) * (t.guard > 0 ? 0.5 : 1));
  }
  if (t.owner !== undefined) {
    if (
      s.builds.some(
        (v) =>
          v.type === 12 &&
          v.branch === 3 &&
          v !== t &&
          !v.hex &&
          v.hp > 0 &&
          distance(v, t) < rangeOf(v),
      )
    )
      dmg = Math.ceil(dmg * 0.8);
    if (
      isBarrier(t.type) &&
      s.players.some(
        (p) => p.hero === 1 && !p.offline && !p.dead && distance(p, t) < 5,
      )
    )
      dmg = Math.ceil(dmg * 0.7);
    const owner = s.players.find((v) => v.id === t.owner);
    if (owner?.hero === 1 && owner.path === 2) dmg = Math.ceil(dmg * 0.85);
  }
  if (covers(s, 1, t)) dmg = Math.ceil(dmg * 0.8);
  t.hp = Math.max(0, t.hp - dmg);
  if (!t.hp && t.slot !== undefined) t.dead = 6;
}
// Resolve the effect once per landed primary attack. Secondary hits cannot
// trigger another relic. Allies cannot stack one another's defensive perks.
function chargedRelic(s, p, e) {
  if (!p.relic || p.relicAt > s.time) return false;
  switch (p.origin) {
    case 0:
      return e.hp >= e.max * 0.8;
    case 1:
      return s.builds.some(
        (b) =>
          b.owner === p.id && b.hp > 0 && b.hp < b.max && distance(p, b) <= 8,
      );
    case 2:
      return e.slow <= 0;
    case 3:
      return p.hp < p.max * 0.75;
    case 4:
      return s.enemies.some((v) => v !== e && v.hp > 0 && distance(e, v) < 4);
    case 5:
      return e.type === 3 || !!e.elite;
    case 6:
      return p.skill > 0;
    case 7:
      return distance(e, p) <= 3;
  }
}
function relicStrike(s, p, target, base) {
  p.relicAt = s.time + 2;
  const color = relics[p.origin].color;
  effect(s, target, color, p.origin === 2 ? 3 : 1.6);
  if (p.awakened) {
    if (p.origin === 3) {
      const tower = s.builds
        .filter((b) => b.owner === p.id && b.hp > 0 && b.hp < b.max)
        .sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      if (tower) {
        heal(tower, Math.ceil(tower.max * 0.06));
        effect(s, tower, color, 1.4);
      }
    }
    if (p.origin === 4) p.overdrive = Math.max(p.overdrive || 0, 1.5);
    if (p.origin === 6) p.mana = Math.min(100, p.mana + 6);
    if (p.origin === 7)
      for (const e of s.enemies)
        if (e.hp > 0 && e.type !== 3 && distance(target, e) <= 3)
          stagger(e, 0.6);
  }
  switch (p.origin) {
    case 0:
      return 2;
    case 1: {
      let repair;
      for (const b of s.builds) {
        if (
          b.owner !== p.id ||
          b.hp <= 0 ||
          b.hp >= b.max ||
          distance(p, b) > 8
        )
          continue;
        if (!repair || b.hp / b.max < repair.hp / repair.max) repair = b;
      }
      if (repair) {
        repair.hp = Math.min(
          repair.max,
          repair.hp + Math.ceil(repair.max * 0.05),
        );
        effect(s, repair, color, 1.3);
      }
      break;
    }
    case 2:
      for (const e of s.enemies)
        if (e.hp > 0 && distance(e, target) <= 3)
          e.slow = Math.max(e.slow, 1.2);
      break;
    case 3:
      heal(p, p.max * 0.08);
      effect(s, p, color, 1.3);
      break;
    case 4: {
      let left = 2;
      for (const e of s.enemies)
        if (e !== target && e.hp > 0 && distance(e, target) <= 4) {
          effect(s, target, color, 0, e);
          hit(s, p, e, base * 0.5);
          if (!--left) break;
        }
      break;
    }
    case 5:
      return target.type === 3 ? 2.5 : 1.5;
    case 6:
      if (p.skill > 0) p.skill = Math.max(0, p.skill - 0.6);
      break;
    case 7:
      p.guard = Math.max(p.guard, 0.6);
      effect(s, p, color, 1.5);
      break;
  }
  return 1.5;
}
export const dummy = { x: 4, z: 8 };
// Evaluate Finisher and Hammerfall for each foe in a piercing shot or sweep.
function weaponBonus(p, e) {
  if (p.hero === 0 && p.spec === 3 && e.hp < e.max * 0.35) return 1.18;
  if (p.hero === 1 && p.spec === 4 && e.stun > 0) return 1.25;
  return 1;
}

function mend(s, b, amount) {
  const before = b.hp;
  if (before <= 0 || before >= b.max) return;
  heal(b, amount);
  s.fx.push({
    x: b.x,
    z: b.z,
    r: 0,
    color: 0x71ffbd,
    num: Math.ceil(b.hp - before),
  });
}
function commandLegion(s, p, dt) {
  if ((!p.rally && (p.legionTime -= dt) <= 0) || p.dead || p.offline) {
    delete p.legion;
    return;
  }
  const ping = p.rally || p.field || fieldPing(s, p);
  for (const unit of p.legion) {
    unit.cd -= dt;
    const target = nearest(s.enemies, ping || p, ping ? 6 : 11);
    const goal = target || ping || p;
    const radius = target ? 0.85 : 1.45;
    const dx = goal.x + radius * unit.dx - unit.x,
      dz = goal.z + radius * unit.dz - unit.z;
    const step = Math.min(1, (dt * 12) / (Math.hypot(dx, dz) || 1));
    unit.x += dx * step;
    unit.z += dz * step;
    if (target && distance(unit, target) < 1.5 && unit.cd <= 0) {
      unit.cd = 0.75;
      effect(s, unit, 0x9cd5ef, 0, target);
      const cleave =
        (14 + s.wave) * (1 + 0.15 * p.soulsSpent) * (1 + p.bonus[0] / 100);
      for (const v of s.enemies)
        if (distance(target, v) < 2)
          hit(s, p, v, v === target ? cleave : cleave * 0.6);
    }
  }
}
const coated = (e) => e.acid > 0 || e.oil > 0;
function oil(e, seconds) {
  e.oil = Math.max(e.oil || 0, seconds);
  e.slow = Math.max(e.slow, seconds);
}
function react(s, p, e, dmg, kind, source, crit = false) {
  if (e.hp <= 0) return;
  if (kind === 0 && !source && p?.hero === 5) breakPlate(s, e);
  if (kind === 0)
    e.acid = Math.max(e.acid || 0, !source && p?.spec === 5 ? 4 : 2);
  if (kind === 1) oil(e, !source && p?.spec === 6 ? 3 : 1.5);
  const ignite = kind === 2 && e.oil > 0;
  hit(
    s,
    p,
    e,
    ignite ? dmg * (source?.type === 30 && source.branch === 3 ? 3 : 2) : dmg,
    crit,
    source,
    ignite
      ? source?.type === 30 && source.branch === 3
        ? 0xff6942
        : 0xff973e
      : 0,
  );
  if (ignite) {
    e.oil = 0;
    effect(s, e, 0xff6526, 1.4);
  }
}
// Resolve the entire cast before committing mana. No-target casts are free,
// and all targeting is relative to authoritative positions, including touch.
function castArt(s, p) {
  if (!p.art) return "Unlock a second skill first";
  if (p.artTime > 0) return "Skill recharging";
  if (p.mana < artCost) return "Need " + artCost + " mana";
  const first = p.art === 1,
    color = heroes[p.hero].color,
    power = 60 + 6 * s.wave;
  const nearby = (list, center, r) =>
    list.filter((o) => o.hp > 0 && distance(center, o) < r);
  const byDistance = (a, b) => distance(p, a) - distance(p, b);
  const targets = nearby(
    s.enemies,
    p,
    p.hero === 0 ? 13 : p.hero === 1 || p.hero === 3 ? 8 : 10,
  ).sort(byDistance);
  const closest = targets[0],
    missing = "No foe in range";
  const allies = (r) =>
    s.players.filter((a) => !a.offline && distance(p, a) < r);
  const readyTowers = s.builds
    .filter((b) => b.hp > 0 && b.delay <= 0 && b.type !== 3)
    .sort(byDistance);
  switch (p.hero) {
    case 0: {
      if (!closest) return missing;
      if (first) {
        const e = targets.reduce((a, b) => (a.hp >= b.hp ? a : b));
        effect(s, p, color, 0, e);
        hit(s, p, e, power * (e.hp < e.max * 0.35 ? 4 : 2), true);
      } else {
        effect(s, closest, 0x80ef97, 3.5);
        for (const e of nearby(s.enemies, closest, 3.5)) {
          if (e.type === 3) e.slow = Math.max(e.slow, 2);
          else e.root = Math.max(e.root || 0, 2);
          hit(s, p, e, power * 0.55);
        }
      }
      break;
    }
    case 1: {
      if (first) {
        for (const a of allies(6))
          if (!a.dead) a.guard = Math.max(a.guard || 0, 2.5);
        for (const b of nearby(s.builds, p, 6))
          if (b.hp < b.max) {
            heal(b, Math.ceil(b.max * 0.12));
            effect(s, b, 0x70fcdc, 1.1);
          }
        effect(s, p, color, 6);
      } else {
        if (!closest) return missing;
        const angle = aim(p, closest);
        for (const e of targets)
          if (e === closest || Math.cos(aim(p, e) - angle) > 0.94) {
            effect(s, p, color, 0, e);
            stagger(e, 1);
            hit(s, p, e, power * 1.25);
          }
      }
      break;
    }
    case 2: {
      if (first) {
        if (!closest) return missing;
        effect(s, closest, 0xdf75ff, 4);
        for (const e of nearby(s.enemies, closest, 4)) {
          if (e.type !== 3 && e.type !== 7 && !(e.pullLock > 0)) {
            e.x += (closest.x - e.x) * 0.6;
            e.z += (closest.z - e.z) * 0.6;
            e.pullLock = 1.5;
          }
          if (!(e.burn >= 3)) {
            e.burn = 3;
            e.burnSource = undefined;
            e.burnOwner = p.id;
          }
          hit(s, p, e, power * 0.45);
        }
      } else {
        let struck = false;
        for (const b of readyTowers.slice(0, 3)) {
          const e = nearest(s.enemies, b, rangeOf(b, maps[s.map]));
          if (!e) continue;
          struck = true;
          effect(s, b, color, 0, e);
          hit(s, p, e, power * 0.85);
        }
        if (!struck) return "No targets near your defenses";
      }
      break;
    }
    case 3: {
      if (first) {
        const hurt = allies(7).filter((a) => a.dead || a.hp < a.max);
        const slowed = nearby(s.enemies, p, 7);
        if (!hurt.length && !slowed.length)
          return "No injured allies or foes in range";
        for (const e of slowed) e.slow = Math.max(e.slow, 2.5);
        for (const a of hurt) {
          if (a.dead) {
            a.dead = 0;
            a.hp = Math.ceil(a.max * 0.5);
            p.revives++;
          } else heal(a, Math.ceil(a.max * 0.25));
          effect(s, a, 0x70fcdc, 1.6);
        }
        effect(s, p, color, 7);
      } else {
        if (!closest) return missing;
        effect(s, p, 0x78eaff, 8);
        for (const e of targets)
          hit(s, p, e, power * (e.stun > 0 || e.slow > 0 ? 1.5 : 0.75));
      }
      break;
    }
    case 4: {
      if (first) {
        if (!closest) return missing;
        for (const e of targets.slice(0, 4)) {
          effect(s, e, color, 0, p);
          hit(s, p, e, power * 0.65);
          heal(p, p.max * 0.06);
          p.essence = Math.min(3, (p.essence || 0) + 1);
        }
      } else if (p.legion) {
        let struck = false;
        for (const unit of p.legion) {
          const e = nearest(s.enemies, unit, 8);
          if (!e) continue;
          struck = true;
          effect(s, unit, color, 0, e);
          hit(s, p, e, power * 0.75);
        }
        if (!struck) return "No targets near your legion";
      } else {
        if (p.skill <= 0 && p.essence === 3) return "Your legion is ready";
        p.skill = Math.max(0, p.skill - 5);
        p.essence = 3;
      }
      break;
    }
    case 5: {
      if (!closest) return missing;
      if (first) {
        effect(s, closest, 0xa780f0, 4);
        for (const e of nearby(s.enemies, closest, 4)) {
          oil(e, 4);
          hit(s, p, e, power * 0.4);
        }
      } else {
        effect(s, p, 0xff7730, 10);
        for (const e of targets) {
          react(s, p, e, power * 0.68, 2);
          e.acid = Math.max(e.acid || 0, 3);
        }
      }
      break;
    }
  }
  p.mana -= artCost;
  p.artTime = artCooldown;
  const r = stats(s);
  if (r) heroStats(r, p.hero).art++;
  effect(s, p, color, 2.3);
  if (p.rune === 1) p.dash = 0;
  if (p.rune === 2)
    for (const b of readyTowers
      .filter((b) => b.cd > 0 && distance(p, b) < 7)
      .slice(0, 2)) {
      b.cd = 0;
      effect(s, b, 0xffdd55, 1.25);
    }
  if (p.rune === 3)
    for (const a of allies(6))
      if (!a.dead) {
        heal(a, a.max * 0.1);
        effect(s, a, 0x70fcdc, 1);
      }
}
// Only landed basic attacks enter here. Cleave, relic strikes, legion
// attacks and secondary hits cannot advance or retrigger a set.
function gearStrike(s, p, e, dmg) {
  if (p.sets[3] && ++p.cycle === 6) {
    p.cycle = 0;
    const injured = s.players
      .filter(
        (a) =>
          a !== p &&
          !a.offline &&
          !a.dead &&
          a.hp < a.max &&
          distance(a, p) <= 7,
      )
      .sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
    for (const ally of injured ? [p, injured] : [p]) {
      heal(ally, Math.ceil(ally.max * 0.05));
      effect(s, ally, 0x76dfed, 1.3);
    }
    if (p.sets[3] === 4) {
      p.skill = Math.max(0, p.skill - 0.75);
      p.artTime = Math.max(0, p.artTime - 0.75);
      effect(s, e, 0x76dfed, 4);
      for (const v of s.enemies)
        if (v.hp > 0 && distance(v, e) <= 4) v.slow = Math.max(v.slow, 1);
    }
  }
  if (!(p.volley > 0)) return 1;
  p.volley = 0;
  effect(s, e, 0xffd06c, 1.5);
  if (p.sets[1] === 4) {
    e.slow = Math.max(e.slow, 1.5);
    const targets = s.enemies
      .filter((v) => v !== e && v.hp > 0 && distance(e, v) <= 5)
      .sort((a, b) => distance(e, a) - distance(e, b));
    for (const v of targets.slice(0, 2)) {
      effect(s, e, 0xffd06c, 0, v);
      hit(s, p, v, dmg * 0.75);
    }
  }
  return 1.6;
}
function hero(s, p, i, dt) {
  if (p.volley > 0) p.volley = p.dead ? 0 : Math.max(0, p.volley - dt);
  if (p.overdrive > 0) p.overdrive = Math.max(0, p.overdrive - dt);
  if (p.legion) commandLegion(s, p, dt);
  const h = heroes[p.hero];
  const reach = p.hero === 1 && p.path === 1 ? 5.7 : h.reach;
  p.artTime = Math.max(0, p.artTime - dt);
  p.skill -= dt;
  p.cd -= dt;
  p.dash = p.dash <= dt + 1e-8 ? 0 : p.dash - dt;
  p.signal -= dt;
  if (p.warp > 0) p.warp = p.warp <= dt + 1e-8 ? 0 : p.warp - dt;
  p.guard = Math.max(0, (p.guard || 0) - dt);
  p.mana = Math.min(100, p.mana + dt * (s.phase === "Build" ? 9 : 3));
  if (p.dead) {
    const helper = s.players.find(
      (u) =>
        u !== p &&
        !u.dead &&
        !u.offline &&
        distance(u, p) < 2 &&
        !separateLevels(maps[s.map], u, p),
    );
    p.dead = Math.max(0, p.dead - dt * (helper ? 4 : 1));
    if (!p.dead) {
      p.hp = p.max;
      if (helper) helper.revives++;
      else {
        p.deck = false;
        if (maps[s.map].jumps) {
          const m = maps[s.map],
            site = m.sites.reduce((a, b) =>
              distance(a.point, p) < distance(b.point, p) ? a : b,
            ).point;
          p.x = site.x;
          p.z = site.z - 2;
          return;
        }
        p.x = 0;
        p.z = s.map === 0 ? maps[s.map].core.z - 2.35 : maps[s.map].core.z + 2;
      }
    }
    return;
  }
  p.chilled = Math.max(0, (p.chilled || 0) - dt);
  move(
    p,
    i,
    p.chilled ? dt * 0.5 : s.map === 2 && p.z < 0 ? dt * 0.76 : dt,
    s.map,
  );
  for (const d of s.drops)
    if (d.value && distance(p, d) < 2.6 && !separateLevels(maps[s.map], p, d))
      collect(s, d);
  if (maps[s.map].sites.some((site) => distance(p, site.point) < 3))
    heal(p, dt * 13);
  if (p.hero === 3 && s.phase === "Battle" && s.time >= (p.mending ?? 1.5)) {
    p.mending = s.time + 1.5;
    for (const b of s.builds)
      if (b.hp > 0 && distance(p, b) < 5 && !isTrap(b.type)) mend(s, b, 9);
  }
  if (!i?.fire) return;
  const practice = maps[s.map].dummy ?? dummy;
  const training = s.phase === "Build";
  const targets =
    p.hero === 1 && maps[s.map].bridge
      ? s.enemies.filter((v) => !separateLevels(maps[s.map], p, v))
      : s.enemies;
  const e = training
    ? distance(p, practice) < reach
      ? practice
      : null
    : i.auto
      ? nearest(targets, p, reach)
      : nearest(
          targets.filter((e) => distance(p, e) < reach),
          { x: i.ax, z: i.az },
          3.3,
        );
  if (!e && i.auto) return;
  if (!e && (!Number.isFinite(i.ax) || !Number.isFinite(i.az))) return;
  p.angle = aim(p, e || { x: i.ax, z: i.az });
  if (p.cd > 0) return;
  p.cd = h.delay / (1 + p.bonus[3] / 100);
  effect(
    s,
    p,
    h.color,
    0,
    e || {
      x: p.x + reach * Math.sin(p.angle),
      z: p.z + reach * Math.cos(p.angle),
    },
  );
  if (!e) return;
  const crit =
    Math.random() < 0.06 + (p.hero === 0 ? 0.09 : 0) + p.bonus[4] / 100;
  let dmg = (h.power + 2 * s.wave) * (1 + p.bonus[0] / 100) * (crit ? 2 : 1);
  if (!training && p.hero === 0 && p.path === 1) {
    if (distance(p, e) >= 6) dmg *= 1.15;
  }
  if (training) {
    s.fx.push({
      ...practice,
      color: crit ? 0xffd33d : 0xffffff,
      r: 0,
      num: Math.round(dmg),
    });
    return;
  }
  p.shots++;
  if (e.channel > 0 || (p.hero === 0 && e.rune)) {
    delete e.rune;
    delete e.channel;
    effect(s, e, 0x71ffbd, 1.6);
  }
  if (p.hero === 0) {
    if (e.hexTarget) {
      delete e.hexTarget;
      delete e.windup;
      effect(s, e, 0x71ffbd, 1.6);
    }
    if (!i.auto || e.elite || e.type === 3 || e.type >= 8) {
      e.focusUntil = s.time + 2;
      effect(s, e, 0xffc35d, 0.65);
    }
  }
  const primary = gearStrike(s, p, e, dmg);
  if (chargedRelic(s, p, e)) {
    dmg *= relicStrike(s, p, e, dmg);
  }
  if (p.pierce) {
    delete p.pierce;
    breakPlate(s, e);
    const next = nearest(
      targets.filter((v) => v !== e),
      e,
      3,
    );
    if (next) {
      effect(s, e, h.color, 0, next);
      hit(s, p, next, dmg * 0.75);
    }
  }
  if (p.hero === 1) {
    if (e.plated) breakPlate(s, e);
    if (e.type === 7 || e.type === 8) dmg *= 1.5;
    if (p.guard > 0 && e.type === 3) dmg *= 1.5;
    if (p.spec === 3) heal(p, 3);
  }
  if (p.hero === 3) {
    if (p.path === 1 && p.shots % 3 === 0) e.slow = Math.max(e.slow, 1.2);
    if (e.slow > 0 || e.stun > 0) dmg *= p.spec === 3 ? 1.45 : 1.3;
    if (p.path === 2) {
      let injured;
      for (const b of s.builds) {
        if (
          b.owner !== p.id ||
          b.hp <= 0 ||
          b.hp >= b.max ||
          distance(p, b) > 6
        )
          continue;
        if (!injured || b.hp / b.max < injured.hp / injured.max) injured = b;
      }
      if (injured) {
        heal(injured, 5);
        effect(s, injured, 0x70fcdc, 0.8);
      }
    }
  }

  if (p.hero === 2 && e.burn > 0) dmg *= 1.35;
  if (p.hero === 4 && p.path === 1) dmg *= 1 + 0.15 * (p.essence || 0);
  if (p.hero === 5) {
    const kind = (p.shots - 1) % 3,
      r = p.spec === 3 ? 2.8 : 2;
    if (kind === 2 && p.path === 1) dmg *= 1.3;
    effect(s, e, [0x9afb42, 0xa780f0, 0xff7730][kind], r);
    for (const v of s.enemies)
      if (distance(v, e) < r)
        react(
          s,
          p,
          v,
          dmg * weaponBonus(p, v) * (v === e ? primary : 0.45),
          kind,
          undefined,
          crit && v === e,
        );
    return;
  }
  hit(s, p, e, primary * dmg * weaponBonus(p, e), crit);
  if (p.hero === 1) {
    effect(s, p, h.color, reach);
    for (const v of targets)
      if (v !== e && distance(v, p) < reach)
        hit(s, p, v, dmg * 0.8 * weaponBonus(p, v));
  }
  if (p.hero === 0 && p.shots % 3 === 0) {
    // Every third shot continues past the first target along the aiming line.
    const x = Math.sin(p.angle),
      z = Math.cos(p.angle);
    const d = distance(p, e);
    effect(s, e, h.color, 0, { x: p.x + x * reach, z: p.z + z * reach });
    for (const v of s.enemies) {
      const dx = v.x - p.x,
        dz = v.z - p.z,
        along = dx * x + dz * z;
      if (
        v !== e &&
        along >= d &&
        along <= reach &&
        Math.abs(dx * z - dz * x) < 0.95
      )
        hit(s, p, v, dmg * 0.85 * weaponBonus(p, v));
    }
  }
  if (p.hero === 2) chain(s, p, e, dmg * 0.64);
  if (p.hero === 3)
    for (const ally of s.players)
      if (distance(ally, p) < 6)
        heal(ally, p.spec === 6 && ally.hp < ally.max / 2 ? 8 : 4);
}
function chain(s, p, e, dmg, b) {
  const extra = p?.hero === 2 && (b ? p.spec === 5 : p.path === 1);
  const radius = !b && p?.hero === 2 && p.spec === 3 ? 6 : 4;
  let remaining = extra ? 3 : 2;
  let jumped = false;
  for (const v of s.enemies)
    if (v !== e && v.hp > 0 && distance(e, v) < radius) {
      jumped = true;
      effect(s, e, 0xc68cff, 0, v);
      hit(s, p, v, dmg, false, b);
      if (!--remaining) break;
    }
  // When there is no second target, discharge part of the arc into the first.
  if (!jumped)
    hit(
      s,
      p,
      e,
      dmg * (!b && p?.hero === 2 && p.spec === 4 ? 1.5 : 0.75),
      false,
      b,
    );
}
export const flooded = (s, b) =>
  s.map === 3 && s.phase === "Battle" && s.time % 14 > 7 && b.z > 3;
// Mode 0 preserves each tower's natural behavior. Ground-only towers cannot
// choose flyers, and the Roost already prioritizes flyers automatically.
const options = [0, 1, 2, 3, DISRUPT],
  basic = [0, 1, 2, DISRUPT],
  none = [];
export function priorities(k) {
  if ([14, 16, 20, 23, 24].includes(k)) return basic;
  return [0, 1, 4, 7, 8, 10, 18, 21, 26, 27, 30].includes(k) ? options : none;
}
// Compare distance still to travel, including switchbacks and the separate Ward lane.
function remainingRoute(s, e) {
  const goal = objectiveFor(s, e);
  if (e.type === 7) return distance(e, goal);
  const map = maps[s.map],
    route = e.route ?? e.lane;
  const next = map.roads[route][e.index];
  return next
    ? map.remaining[route][e.index] + Math.hypot(next[0] - e.x, next[1] - e.z)
    : distance(e, goal);
}
function preferred(s, b, candidates, r) {
  let best,
    rank = Infinity,
    tie = Infinity;
  for (const e of candidates) {
    if (e.hp <= 0) continue;
    const d = distance(b, e);
    if (d >= r) continue;
    const score =
      b.priority === DISRUPT
        ? disruptRank(e)
        : b.priority === 1
          ? remainingRoute(s, e)
          : b.priority === 2
            ? -e.max
            : e.type === 7
              ? 0
              : 1;
    // Keep a locked beam or pursuing companion on equally ranked enemies.
    const secondary = b.focus === e.id ? -1 : d;
    if (score < rank || (score === rank && secondary < tie)) {
      best = e;
      rank = score;
      tie = secondary;
    }
  }
  return best;
}
// Companions share their home tower's ownership, upgrades and build slot.
// The authority moves them, so clients never choose a victim independently.
function pursuit(s, b, r, dt) {
  const falcon = b.type === 14 || b.type === 23,
    pet = b.pet;
  let target,
    best = Infinity;
  if (b.priority)
    target = preferred(
      s,
      b,
      falcon ? s.enemies : s.enemies.filter((e) => e.type !== 7),
      r,
    );
  else
    for (const e of s.enemies) {
      if (e.hp <= 0 || (!falcon && e.type === 7) || distance(e, b) >= r)
        continue;
      const score =
        distance(pet, e) -
        (e.type === 7 ? 2 * r : 0) -
        (b.focus === e.id ? 1 : 0);
      if (score < best) {
        best = score;
        target = e;
      }
    }
  b.target = b.focus = target?.id;
  const goal = target || b,
    d = distance(pet, goal);
  if (d > 0.001) {
    const step = Math.min(1, (dt * (falcon ? 15 : 10)) / d);
    pet.x += (goal.x - pet.x) * step;
    pet.z += (goal.z - pet.z) * step;
  }
  return target && distance(target, pet) < (falcon ? 1.3 : 1.5) ? target : null;
}
function fieldPulse(s, b, p, candidates, r, dmg) {
  const k = b.type;
  effect(s, b, towers[k].tint, r);
  for (const v of candidates) {
    const d = distance(v, b);
    if (v.hp <= 0 || d >= r) continue;
    if (k === 13 && p?.hero === 0 && p.spec === 5)
      v.slow = Math.max(v.slow, 1.5);
    if (k === 15 && b.branch === 3) v.slow = Math.max(v.slow, 1.6);
    if (k === 15 && v.type !== 3) {
      v.lure = b.id;
      v.lured = 1.35;
    }
    if (k === 17 && v.type !== 3 && !(v.pullLock > 0) && d > 0.25) {
      const a = Math.min(b.branch === 3 ? 2.3 : 1.15, d - 0.25) / d;
      v.x += (b.x - v.x) * a;
      v.z += (b.z - v.z) * a;
      v.pullLock = 0.85;
    }
    if (k === 19 && !(v.rootLock > 0)) {
      v.root =
        b.branch === 3
          ? v.type === 3
            ? 0.45
            : 1.4
          : v.type === 3
            ? 0.25
            : 0.85;
      v.rootLock = v.root + 1;
    }
    const heavy =
      b.branch === 3 &&
      ((k === 13 && v.type === 2) || ((k === 13 || k === 17) && v.type === 3));
    hit(s, p, v, heavy ? 2 * dmg : dmg, false, b);
  }
}
function mostWounded(s, b, r) {
  return s.players
    .filter((a) => !a.dead && !a.offline && a.hp < a.max && distance(a, b) < r)
    .sort((a, c) => a.hp / a.max - c.hp / c.max)[0];
}
function mendNearby(s, b, r, count, amount) {
  const targets = s.builds
    .filter((v) => v.hp > 0 && v.hp < v.max && distance(v, b) < r)
    .sort((a, c) => a.hp / a.max - c.hp / c.max);
  for (const t of targets.slice(0, count)) {
    heal(t, amount);
    effect(s, b.pet || b, 0x83ffa3, 0, t);
  }
}
function drill(s, b, p, e, dmg, pool) {
  if (
    !p ||
    !e ||
    isBarrier(b.type) ||
    !(b.branch === 1 || b.branch === 2) ||
    b.drill > s.time
  )
    return;
  b.drill = s.time + 2;
  const first = b.branch === 1;
  switch (discipline(b.type)) {
    case 0:
      if (first) e.slow = Math.max(e.slow, 1);
      else e.focusUntil = s.time + 1.5;
      break;
    case 1:
      if (first) {
        const wall = nearest(
          s.builds.filter((v) => isBarrier(v.type) && v.hp < v.max),
          b,
          5,
        );
        if (wall) mend(s, wall, 24);
      } else if (e.type === CHARGER) stagger(e, 0.5);
      break;
    case 2:
      if (first) {
        e.burn = Math.max(e.burn, 2);
        e.burnSource = b;
        e.burnOwner = p.id;
      } else {
        const next = nearest(
          pool.filter((v) => v !== e),
          e,
          3,
        );
        if (next) {
          effect(s, e, 0xcb95ff, 0, next);
          hit(s, p, next, 0.5 * dmg, false, b);
        }
      }
      break;
    case 3:
      if (first) {
        const ally = nearest(
          s.players.filter((v) => !v.dead && !v.offline && v.hp < v.max),
          b,
          5,
        );
        if (ally) mend(s, ally, 15);
      } else {
        const target = nearest(
          s.builds.filter((v) => v.hex),
          b,
          6,
        );
        if (target) clearHex(s, target);
      }
      break;
    case 4:
      if (first) {
        if (e.hp < e.max * 0.5 && p.hero === 4)
          p.essence = Math.min(3, (p.essence || 0) + 1);
      } else
        for (const v of pool)
          if (distance(v, e) < 2.5) v.slow = Math.max(v.slow, 0.7);
      break;
    case 5:
      if (first) oil(e, 1);
      else {
        breakPlate(s, e);
        e.acid = 2;
      }
      break;
  }
}
function fire(s, b, dt) {
  const k = b.type,
    t = towers[k],
    r = rangeOf(b, maps[s.map]);
  if (b.hex > 0) {
    b.hex -= dt;
    if (b.hex > 1e-8 && !guarded(s, b)) return;
    clearHex(s, b);
  }
  b.cd -= dt;
  if (b.cd > 0 && covers(s, 3, b)) b.cd -= dt * 0.2;
  if (b.cd > 0 && s.players.some((p) => p.id === b.owner && p.overdrive > 0))
    b.cd -= dt * 0.25;
  b.delay = Math.max(0, b.delay - dt);
  if (b.delay > 0 || b.hp <= 0) return;
  if (b.element)
    infusionPulse(
      s,
      b,
      s.players.find((p) => p.id === b.owner),
      hit,
      effect,
      (e) => !separateLevels(maps[s.map], b, e),
    );
  const signature = b.branch === 3;
  if ((k === 22 || (k === 3 && signature)) && b.hp < b.max) {
    const regen = k === 3 ? b.max * 0.02 : signature ? 36 : 12;
    b.regen = (b.regen || 0) + regen * dt;
    const n = Math.floor(b.regen);
    heal(b, n);
    b.regen -= n;
  }
  if (k === 3) return;
  const petTarget = b.pet ? pursuit(s, b, r, dt) : null;
  if (b.cd > 0) return;
  if (b.pet && !petTarget) return;
  let candidates = s.enemies;
  if (directFire(k))
    candidates = candidates.filter(
      (v) =>
        v.type === 7 || (distance(b, v) < r && clearShot(maps[s.map], b, v)),
    );
  if (k === 4)
    candidates = candidates.filter(
      (e) =>
        e.type === 7 || Math.cos(aim(b, e) - b.heading) > BALLISTA_CONE_COS,
    );
  if (maps[s.map].bridge && (isTrap(k) || isBarrier(k) || k === 5))
    candidates = candidates.filter((v) => !separateLevels(maps[s.map], b, v));
  if (groundOnly.has(k)) candidates = candidates.filter((e) => e.type !== 7);
  // Only the Catapult's impact point has a minimum range.
  const pool =
    k === 16
      ? candidates.filter((v) => distance(b, v) >= CATAPULT_MIN_RANGE)
      : candidates;
  let e = petTarget;
  if (!b.pet) {
    if (b.priority) e = preferred(s, b, pool, r);
    else {
      if (k === 18)
        e = pool.find(
          (v) => v.id === b.focus && v.hp > 0 && distance(v, b) < r,
        );
      e ??= pool.find(
        (v) => v.focusUntil > s.time && v.hp > 0 && distance(b, v) < r,
      );
      e ??= nearest(pool, b, r);
    }
    if (k === 18) {
      b.charge = e && e.id === b.focus ? Math.min(6, b.charge + 1) : 0;
      b.focus = e?.id;
    }
    if (priorities(k).length) b.target = e?.id;
  }
  if (!e && k !== 11) return;
  if (isTrap(k)) b.hp = Math.max(0, b.hp - trapWear);
  if (e && k !== 4) b.angle = aim(b, e);
  b.cd = defenseInterval(b) * (flooded(s, b) ? 1.6 : 1);
  const p = s.players.find((v) => v.id === b.owner);
  const buff = s.builds.some(
    (v) => v.type === 12 && !v.hex && v !== b && distance(v, b) < rangeOf(v),
  )
    ? 1.12
    : 1;
  let dmg = defenseHit(b, s) * (1 + (p?.bonus[1] || 0) / 100) * buff;
  if (p && !p.dead && !p.offline) {
    if (p.hero === 0 && p.spec === 6 && distance(p, b) >= 6) dmg *= 1.1;
    if (
      ((p.hero === 1 && p.spec === 6) || (p.hero === 3 && p.spec === 5)) &&
      distance(p, b) <= 6
    )
      dmg *= 1.12;
  }

  drill(s, b, p, e, dmg, pool);
  // The signature replaces both kit-specific drills. Preserve
  // ownership and tower credit on every additional target.
  if (signature) {
    if (k === 0) {
      const second = nearest(
        candidates.filter((v) => v !== e),
        b,
        r,
      );
      if (second) {
        effect(s, b, 0xffcb54, 0, second);
        hit(s, p, second, dmg * 0.75, false, b);
      }
    } else if (k === 4) {
      if (e.type === 3) e.slow = Math.max(e.slow, 0.8);
      else if (!(e.rootLock > 0)) {
        e.root = Math.max(e.root || 0, 0.8);
        e.rootLock = 1.8;
      }
      effect(s, e, 0x78eaff, 0.8);
    } else if (k === 7) {
      effect(s, b, 0xffad42, 0, e);
      if (!(e.burn >= 2)) {
        e.burn = 2;
        e.burnSource = b;
      }
      // Concentrated fire gives a solo Arcanist a boss-killing option.
      hit(s, p, e, dmg * (e.type === 3 ? 2.6 : 2), false, b);
      return;
    } else if (k === 10) {
      const hurt = mostWounded(s, b, r);
      if (hurt) {
        heal(hurt, 6);
        effect(s, b, 0x70fcdc, 0, hurt);
      } else dmg *= 1.4;
    } else if (k === 21 && e.hp >= e.max / 2) {
      dmg *= 1.38;
    } else if (k === 21) {
      effect(s, e, 0xbe98ff, 2.5);
      for (const v of candidates)
        if (v !== e && distance(e, v) < 2.5) hit(s, p, v, dmg * 0.75, false, b);
    } else if (k === 26) {
      effect(s, e, 0x9afb42, 2);
      for (const v of candidates)
        if (distance(e, v) < 2) v.acid = Math.max(v.acid || 0, 2);
    }
  }
  if (k >= 21) {
    if (k === 21 || k === 23 || k === 24) {
      effect(s, b.pet || b, t.tint, 0, e);
      if (k === 23)
        for (const v of candidates)
          if (distance(v, e) < (signature ? 2.8 : 2)) {
            v.slow = Math.max(v.slow, 0.75);
            if (v !== e) hit(s, p, v, dmg * (signature ? 0.8 : 0.4), false, b);
          }
      if (k === 24 && signature && e.hp < e.max / 2) dmg *= 2;
      hit(s, p, e, k === 21 && e.hp < e.max / 2 ? dmg * 1.25 : dmg, false, b);
      return;
    }
    const projectile = k === 26 || k === 27 || k === 30;
    const center = projectile ? e : b;
    const radius = projectile ? (k === 30 ? 3 : 2) : r;
    if (projectile) effect(s, b, t.tint, 0, e);
    effect(s, center, t.tint, radius);
    let drained = 0;
    for (const v of candidates) {
      if (v.hp <= 0 || distance(v, center) >= radius) continue;
      if (k <= 26) {
        hit(s, p, v, k === 26 && v !== e ? dmg * 0.5 : dmg, false, b);
        if (k === 25) {
          heal(b, 4);
          drained++;
        }
      } else {
        const igniting = v.oil > 0;
        if (signature && k === 29) v.acid = Math.max(v.acid || 0, 2);
        react(s, p, v, dmg, k === 27 ? 0 : k === 29 ? 1 : 2, b);
        if (signature && k === 27) {
          v.acid = Math.max(v.acid, 4);
          v.slow = Math.max(v.slow, 1.25);
        }
        if (signature && k === 28 && !igniting) oil(v, 3);
      }
    }
    if (signature && drained) {
      const ally = mostWounded(s, b, r);
      if (ally) {
        heal(ally, Math.min(drained, 5) * 5);
        effect(s, b, 0x83ffa3, 0, ally);
      }
    }
    return;
  }
  if (k >= 13) {
    if (k === 14) {
      if (signature) e.markUntil = Math.max(e.markUntil || 0, s.time + 2);
      effect(s, b.pet, t.tint, 0, e);
      hit(s, p, e, dmg * (e.type === 7 ? 1.5 : 1), false, b);
    } else if (k === 16) {
      effect(s, b, t.tint, 0, e);
      effect(s, e, t.tint, 3);
      for (const v of candidates)
        if (distance(v, e) < 3) {
          if (signature) stagger(v, 0.7);
          hit(s, p, v, dmg, false, b);
        }
    } else if (k === 18) {
      effect(s, b, t.tint, 0, e);
      const charged = dmg * (1 + 0.25 * b.charge);
      hit(s, p, e, charged, false, b);
      if (signature && b.charge >= 3) {
        const second = nearest(
          candidates.filter((v) => v !== e),
          b,
          r,
        );
        if (second) {
          effect(s, b, t.tint, 0, second);
          hit(s, p, second, charged * 0.6, false, b);
        }
      }
    } else if (k === 20) {
      effect(s, b.pet, t.tint, 2.2);
      for (const v of candidates)
        if (distance(v, b.pet) < 2.2) hit(s, p, v, dmg, false, b);
      mendNearby(s, b, r, signature ? 3 : 1, 14);
    } else fieldPulse(s, b, p, candidates, r, dmg);
    return;
  }
  if ([2, 5, 6, 9, 11, 12].includes(k)) {
    if (k === 11) {
      for (const ally of s.players) if (distance(ally, b) < r) heal(ally, 18);
      if (signature) mendNearby(s, b, r, 1, 18);
    }
    if (
      signature &&
      k === 5 &&
      candidates.filter((v) => v.hp > 0 && distance(v, b) < r).length >= 3
    )
      dmg *= 1.75;
    if (!e) return;
    effect(
      s,
      b,
      k === 9 ? 0xdf75ff : k === 11 ? 0x53ff99 : k === 5 ? 0xffcc55 : 0x68eaff,
      r,
    );
    for (const v of candidates)
      if (distance(v, b) < r) {
        const freeze = signature && k === 2 && v.slow > 0;
        const priorStun = v.stun;
        if ((signature && k === 6) || freeze) stagger(v, 0.55);
        if ([2, 12].includes(k)) v.slow = Math.max(v.slow, 1.45);
        if (k === 9) stagger(v, 0.56);
        hit(
          s,
          p,
          v,
          signature && k === 9 && v.burn > 0 ? dmg * 2 : dmg,
          false,
          b,
          signature && k === 9 && v.burn > 0
            ? 0xf4a2ff
            : freeze && v.stun > priorStun
              ? 0x7bf6ff
              : 0,
        );
      }
  } else {
    effect(s, b, [1, 8].includes(k) ? 0xff6633 : 0x99ffee, 0, e);
    if (k === 1 || k === 8) {
      const blast =
        k === 1 && signature
          ? 3.3
          : k === 8 && p?.hero === 2 && p.spec === 6
            ? 3.2
            : 2.4;
      effect(s, e, 0xff6526, blast);
      for (const v of s.enemies)
        if (distance(v, e) < blast) {
          if (k === 8) {
            v.burn = 2;
            v.burnSource = b;
          }
          hit(
            s,
            p,
            v,
            k === 8 && signature && v === e ? dmg * 2 : dmg,
            false,
            b,
          );
        }
    } else {
      const spiritBoost = k === 10 && e.slow > 0;
      hit(
        s,
        p,
        e,
        dmg * (spiritBoost ? 1.65 : 1),
        false,
        b,
        spiritBoost ? 0x6ffac8 : 0,
      );
      if (k === 7) chain(s, p, e, dmg * 0.7, b);
      if (k === 4)
        for (const v of candidates)
          if (
            v !== e &&
            distance(v, b) < r &&
            Math.cos(aim(b, v) - aim(b, e)) > 0.95
          )
            hit(s, p, v, dmg * 0.72, false, b);
    }
  }
}
function warn(s, t, r, kind = 0, source) {
  s.marks.push({
    x: t.x,
    z: t.z,
    r,
    warning: castDuration(kind),
    kind,
    source,
  });
}
function signature(s, e, players) {
  const target = nearest(players, e, Infinity);
  if (!target) return;
  const kind = encounters[s.map].kind;
  e.casts = (e.casts || 0) + 1;
  switch (kind) {
    case CHALLENGE:
      warn(s, target, 2.6, kind, e.id);
      break;
    case CAVE_IN:
      warn(s, target, e.towerGuard ? 3.8 : 3.1, kind, e.id);
      break;
    case FROST:
      if (e.towerGuard) {
        const offset = 2.9 / Math.max(0.01, distance(target, e));
        const sign = e.casts % 2 ? 1 : -1;
        warn(
          s,
          {
            x: target.x + (e.x - target.x) * offset * sign,
            z: target.z + (e.z - target.z) * offset * sign,
          },
          FROST_RADIUS,
          kind,
          e.id,
        );
      } else warn(s, target, FROST_RADIUS, kind, e.id);
      break;
    case SIPHON: {
      // Place the pool a short walk toward the boss, even on the first cast.
      const d = Math.max(1, distance(e, target)),
        step = Math.min(1, 5 / d);
      warn(
        s,
        {
          x: target.x + (e.x - target.x) * step,
          z: target.z + (e.z - target.z) * step,
        },
        2.15,
        kind,
        e.id,
      );
      break;
    }
    case STORM: {
      const horizontal = e.casts % 2;
      for (const shift of [-4, 0, 4]) {
        const x = target.x + (horizontal ? shift : 0),
          z = target.z + (horizontal ? 0 : shift);
        if (
          Math.abs(x) <= maps[s.map].halfX &&
          Math.abs(z) <= maps[s.map].halfZ
        )
          warn(s, { x, z }, 2.2, kind, e.id);
      }
      break;
    }
    case BLOOM:
      warn(s, maps[s.map].jumps[(e.casts - 1) % 2], 2.65, kind, e.id);
      break;
  }
}
function bossVolley(s, e) {
  const twins = !!maps[s.map].twins;
  const players = s.players.filter((p) => !p.dead && !p.offline);
  if (twins) {
    for (const p of players) if (distance(e, p) < 17) warn(s, p, 2.5, 3, e.id);
  } else signature(s, e, players);
  if (e.stage < 2) return;
  if (twins) {
    // Each sovereign pressures its own approach, regardless of build order.
    const target = nearest(s.builds.filter(attackable), e, Infinity);
    if (target) warn(s, target, 2.3, 1);
  } else {
    for (const b of s.builds.filter(attackable).slice(0, 2)) warn(s, b, 2.3, 1);
  }
}
// Bucket structures for nearby melee and siege searches once the board fills.
function indexDefenses(builds) {
  if (builds.length < 8) return () => builds;
  const buckets = new Map();
  for (const b of builds) {
    const key = Math.floor(b.x / 5) + 20 * Math.floor(b.z / 5);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(b);
  }
  const regions = new Map();
  return (e) => {
    const key = Math.floor(e.x / 5) + 20 * Math.floor(e.z / 5);
    if (!regions.has(key)) {
      const nearby = [];
      for (const row of [-20, 0, 20])
        for (const col of [-1, 0, 1]) {
          const group = buckets.get(key + row + col);
          if (group) nearby.push(...group);
        }
      regions.set(key, nearby);
    }
    return regions.get(key);
  };
}
function clearHex(s, b) {
  delete b.hex;
  effect(s, b, 0x6fffd4, HEX_RADIUS);
}
// One cast per enemy. A successful interrupt uses up the cast too.
function counterMove(s, e, dt) {
  if (e.type === CHARGER) {
    if (!e.committed && distance(e, objectiveFor(s, e)) <= 14) {
      e.committed = true;
      e.windup = WINDUP;
    }
    if (!e.windup && !e.rushing) return false;
    if (e.slow > 0 || e.stun > 0 || e.root > 0) {
      delete e.windup;
      delete e.rushing;
      effect(s, e, 0x6fffd4, 1.5);
      return false;
    }
    if (e.windup) {
      e.windup -= dt;
      if (e.windup > 1e-8) return true;
      delete e.windup;
      e.rushing = true;
      effect(s, e, 0xff8148, 1.4);
    }
    return false;
  }
  if (e.type !== HEXER) return false;
  if (!e.committed && e.stun <= 0) {
    const b = nearest(
      s.builds.filter(
        (b) => b.type !== 3 && attackable(b) && !b.delay && !b.hex,
      ),
      e,
      8,
    );
    if (!b) return false;
    e.committed = true;
    e.windup = HEX_CAST;
    e.hexTarget = b.id;
    e.angle = aim(e, b);
  }
  if (!e.hexTarget) return false;
  const b = s.builds.find(
    (b) => b.id === e.hexTarget && attackable(b) && b.hp > 0,
  );
  if (b && e.stun <= 0 && distance(e, b) <= 9) {
    e.windup -= dt;
    if (e.windup > 1e-8) return true;
    if (!guarded(s, b)) {
      b.hex = HEX_DURATION;
      delete b.target;
      effect(s, e, 0xff86d6, 0, b);
    } else clearHex(s, b);
  } else effect(s, e, 0x6fffd4, 1.5);
  delete e.hexTarget;
  delete e.windup;
  return false;
}
// A Healer trails a living Brute on its own road. Use road progress to
// distinguish switchbacks. Never hard-stop a unit or bypass movement debuffs.
function escortPace(s, e) {
  const route = e.route ?? e.lane;
  for (const lead of s.enemies) {
    if (
      lead.type !== 2 ||
      lead.hp <= 0 ||
      (lead.route ?? lead.lane) !== route ||
      distance(lead, e) > 6
    )
      continue;
    const gap = remainingRoute(s, e) - remainingRoute(s, lead);
    if (gap < 0) continue;
    if (gap > 3.2) return 1.2;
    if (gap < 1.8) return 0.42;
    return Math.min(1, lead.speed / e.speed);
  }
  return 1;
}
const approach = 22;

export function roadTime(s, route) {
  const m = maps[s.map],
    d = m.remaining[route][0];
  const outer = m.marchPace ? Math.max(0, d - approach) : 0;
  const speed =
    (1.65 + 0.075 * Math.min(18, waveTier(s))) *
    (rushAgreed(s) ? rushSpeed : 1);
  return (d - outer + outer / (m.marchPace ?? 1)) / speed;
}
function march(s, e, dt, near, banners) {
  const k = e.type;
  if (e.elite === 3 && e.hp < e.max && (e.regen -= dt) <= 0) {
    heal(e, Math.ceil(e.max * 0.07));
    e.regen = 0.5;
    effect(s, e, 0xa8ff78, 1);
  }
  if (e.oil > 0) e.oil -= dt;
  if (e.acid > 0) e.acid -= dt;
  e.slow -= dt;
  if (e.root > 0) e.root -= dt;
  if (e.rootLock > 0) e.rootLock -= dt;
  if (e.pullLock > 0) e.pullLock -= dt;
  if (e.lured > 0) e.lured -= dt;
  e.cd -= dt;
  e.stun -= dt;
  if (e.recovery > 0) e.recovery -= dt;
  if (e.exposed > 0) e.exposed -= dt;
  e.pulse -= dt;
  if (e.burn > 0) {
    e.burn -= dt;
    hit(s, null, e, 1, false, e.burnSource);
  }
  if (e.hp <= 0 || (k >= CHARGER && counterMove(s, e, dt)) || e.stun > 0)
    return;
  if (e.rune && distance(e, e.rune) < 1.02) {
    const goal = objectiveFor(s, e);
    e.angle = aim(e, goal);
    e.channel = (e.channel ?? siegeTime) - dt;
    if (e.channel <= 1e-7) {
      hurt(s, goal, siegeDamage(s), e);
      effect(s, e, 0xff4555, 0, goal);
      effect(s, goal, 0xff562d, 1.5);
      delete e.rune;
      delete e.channel;
    }
    return;
  }
  if (k === 3) {
    e.stage = e.hp < e.max * 0.3 ? 3 : e.hp < e.max * 0.68 ? 2 : 1;
    if (e.pulse <= 0) {
      e.pulse = 5 - e.stage * 0.8;
      bossVolley(s, e);
      if (e.stage === 3) effect(s, e, 0xfa4040, 4);
      if (s.map === 1 || s.map === 4) spawn(s, s.map === 1 ? 4 : 7);
    }
  }
  // Save the heal until an ally in the circle has actually taken damage.
  if (
    k === 5 &&
    e.pulse <= 0 &&
    s.enemies.some((v) => v.hp > 0 && v.hp < v.max && distance(e, v) < 4)
  ) {
    e.pulse = 3;
    effect(s, e, 0x5fff94, 4);
    // Holding a pulse until damage lands makes the first heal reliable.
    // Leave a lone defender time to switch targets while covering the boss.
    const fraction = s.players.length === 1 ? 0.1 : 0.14;
    for (const v of s.enemies)
      if (v.hp > 0 && distance(e, v) < 4)
        v.hp = Math.min(v.max, v.hp + Math.ceil(v.max * fraction));
  }
  let target;
  const decoy =
    e.lured > 0 ? s.builds.find((b) => b.id === e.lure && b.hp > 0) : null;
  if (decoy) {
    if (distance(e, decoy) < 1.32) target = decoy;
  } else if (k !== 6 && k !== 7) {
    const nearby =
      maps[s.map].bridge && k !== 4
        ? near(e).filter((b) => !separateLevels(maps[s.map], b, e))
        : near(e);
    if (
      k !== 3 &&
      !nearby.some(
        (b) => isBarrier(b.type) && b.hp > 0 && distance(e, b) < 1.72,
      )
    )
      target = nearest(
        s.players.filter(
          (p) =>
            p.hero === 1 &&
            p.id !== e.bypass &&
            !p.offline &&
            !p.dead &&
            !dashing(p) &&
            !separateLevels(maps[s.map], p, e),
        ),
        e,
        2.9,
      );
    if (k === 4 && !target)
      target = nearby
        .filter((t) => distance(t, e) < 3.6 && t.hp > 0)
        .sort((a, b) => b.spent - a.spent)[0];
    target ??=
      nearest(
        nearby.filter((b) => b.type === 3 || b.type === 6 || b.type === 22),
        e,
        1.72,
      ) ||
      nearest(nearby, e, k === 8 ? 5 : 1.21) ||
      (!e.plated &&
        nearest(
          s.players.filter(
            (p) =>
              p.id !== e.bypass &&
              !p.offline &&
              !p.dead &&
              !dashing(p) &&
              !separateLevels(maps[s.map], p, e),
          ),
          e,
          k === 8 ? 5 : k === 3 ? 1.32 : 1.85,
        ));
  }
  const objective = objectiveFor(s, e);
  if (!target && !decoy && distance(objective, e) < (k === 8 ? 4.8 : 1.65))
    target = objective;
  if (target) {
    e.angle = aim(e, target);
    if (e.cd <= 0) {
      e.cd = k === 3 && e.stage === 3 ? 0.65 : 1;
      if (k === 8 || k === 4) effect(s, e, 0xff4555, 0, target);
      effect(s, target, 0xff4834, 0.8).attacker = e.id;
      if (target.type === 3 || target.type === 6 || target.type === 22) {
        breakPlate(s, e);
        const owner = s.players.find((v) => v.id === target.owner);
        if (owner?.hero === 1 && owner.spec === 5)
          hit(s, owner, e, 18 * target.level, false, target);
      }
      if (isBarrier(target.type) && target.branch === 1)
        hit(
          s,
          s.players.find((p) => p.id === target.owner),
          e,
          35 * target.level,
          false,
          target,
        );
      let damage = [14, 10, 32, 65, 27, 11, 10, 11, 24, 11, 16, 12][k] + s.wave;
      if (e.rushing) {
        delete e.rushing;
        if (
          target.hero === 1 ||
          target.type === 3 ||
          target.type === 6 ||
          target.type === 22
        ) {
          damage = 0;
          stagger(e, 1.6);
          effect(s, e, 0x6fffd4, 1.6);
        } else damage *= 2;
      }
      if (damage) hurt(s, target, damage, e);
      // A regenerating hero must not hold the last attacker forever.
      if (target.slot !== undefined && !s.left && s.enemies.length === 1) {
        if (e.duel?.id !== target.id || e.duel.hp !== e.hp)
          e.duel = { id: target.id, hp: e.hp, start: s.time };
        if (s.time - e.duel.start >= 5) e.bypass = target.id;
      }
    }
    return;
  }
  if (e.root > 0) return;
  if (decoy) {
    const step = Math.min(
      1,
      (dt * e.speed * (e.slow > 0 ? 0.48 : 1)) / distance(e, decoy),
    );
    e.angle = aim(e, decoy);
    e.x += (decoy.x - e.x) * step;
    e.z += (decoy.z - e.z) * step;
    return;
  }
  const rally =
    k !== HERALD &&
    k !== 3 &&
    banners.some(
      (b) => b.hp > 0 && !(b.stun > 0) && distance(b, e) < BANNER_RANGE,
    );
  // An early defense hit breaks a column's forced march for the rest of
  // the route. Measure by road distance so hairpins cannot end it early.
  const marchBonus =
    !e.engaged &&
    k !== 7 &&
    maps[s.map].marchPace &&
    remainingRoute(s, e) > approach
      ? maps[s.map].marchPace
      : 1;
  const stride =
    dt *
    e.speed *
    (s.map === 2 && e.route >= 3 && e.route <= 4 && s.diversion?.until > s.time
      ? 1.45
      : 1) *
    (s.mode >= 1 && s.mode <= 2 && e.type === 4 && e.hp < e.max / 2
      ? 1.55
      : 1) *
    marchBonus *
    (k === 5 ? escortPace(s, e) : 1) *
    (e.rushing ? 2.65 : 1) *
    (e.elite === 1 && e.hp < e.max / 2 ? 1.65 : 1) *
    (rally ? 1.18 : 1) *
    (e.slow > 0 ? 0.48 : 1) *
    (e.stage === 3 ? 1.6 : 1);
  // Spend the whole tick's travel budget, carrying the remainder around
  // bends. This keeps tight corners from acting like invisible slows.
  const map = maps[s.map];
  let budget = stride;
  while (budget > 0) {
    const route = e.route ?? e.lane;
    const waypoint = k !== 7 && map.roads[route]?.[e.index];
    const normal = waypoint && map.normals[route][e.index];
    const dx =
      (waypoint ? waypoint[0] + normal[0] * (e.offset || 0) : objective.x) -
      e.x;
    const dz =
      (waypoint ? waypoint[1] + normal[1] * (e.offset || 0) : objective.z) -
      e.z;
    // Spend real travel distance on the inclines, including a long
    // straight waypoint segment crossing an entire bridge.
    let d = Math.hypot(dx, dz);
    if (d && waypoint && map.trench) {
      const probe = Math.min(1, 0.15 / d);
      const climb =
        roadHeight(map, e, e.x + probe * dx, e.z + probe * dz) -
        roadHeight(map, e);
      if (climb) d = Math.hypot(d, climb / probe);
    }
    if (d > 0) {
      const step = Math.min(1, budget / d);
      e.x += dx * step;
      e.z += dz * step;
      e.angle = Math.atan2(dx, dz);
    }
    if (!waypoint || d > budget) break;
    if (s.diversion) passFork(s, map, e);
    e.index++;
    budget -= d;
  }
}
function expose(s, boss) {
  boss.towerGuard = false;
  boss.exposed = 2;
  boss.cd = Math.max(boss.cd, 2);
  effect(s, boss, 0x82ffdf, 2.2);
}

function resolveSignature(s, m) {
  const boss = s.enemies.find(
    (e) => e.id === m.source && e.type === 3 && e.hp > 0,
  );
  if (!boss) return;
  const inside = (radius) =>
    s.players.some((p) => !p.dead && !p.offline && distance(p, m) < radius);
  switch (m.kind) {
    case CAVE_IN:
      for (const e of s.enemies)
        if (distance(e, m) < m.r) {
          if (e === boss) expose(s, boss);
          else if (e.type !== 3) stagger(e, 1.6);
        }
      break;
    case FROST:
      if (inside(SAFE_EYE)) expose(s, boss);
      break;
    case SIPHON:
      if (inside(m.r)) expose(s, boss);
      else {
        for (const e of s.enemies) if (e !== boss && e.hp > 0) heal(e, 20);
        effect(s, boss, 0x5fff94, 4);
      }
      break;
    case STORM:
      for (const e of s.enemies)
        if (e.type === 7 && distance(e, m) < m.r) stagger(e, 2.5);
      break;
    case BLOOM:
      if (inside(m.r)) {
        expose(s, boss);
        for (const e of s.enemies)
          if (e.type !== 3 && distance(boss, e) < 8) stagger(e, 2);
      }
      break;
  }
}

function resolveWarnings(s, dt) {
  // Resolve the whole tick together so overlapping rings never stack damage.
  let impacts, missed;
  for (const m of s.marks) {
    m.warning = m.warning <= dt + 1e-8 ? 0 : m.warning - dt;
    if (m.kind === 11) {
      for (const e of s.enemies)
        if (e.hp > 0 && distance(e, m) < m.r && !(e.oil > 0)) oil(e, 0.65);
      continue;
    }
    if (m.warning > 0 || m.kind === 2) continue;
    if (m.kind === 10) {
      const caster = s.players.find((p) => p.slot === m.slot && p.hero === 2);
      if (caster) {
        effect(s, m, 0xff8434, m.r);
        for (const e of s.enemies)
          if (e.hp > 0 && distance(e, m) < m.r) {
            e.burn = 4;
            e.burnOwner = caster.id;
            delete e.burnSource;
            if (caster.mastered && caster.path === 1) stagger(e, 1);
            hit(
              s,
              caster,
              e,
              (205 + 24 * s.wave) * (1 + caster.bonus[0] / 100),
            );
          }
      }
      continue;
    }
    if (m.kind >= CHALLENGE) resolveSignature(s, m);
    if (isBoon(m.kind)) continue;
    effect(s, m, 0xff562d, m.r);
    const dodge = m.kind === 3 || m.kind === CHALLENGE || m.kind === STORM;
    if (dodge) {
      missed ??= new Map();
      if (!missed.has(m.source)) missed.set(m.source, true);
    }
    for (const t of [...s.players, ...s.builds]) {
      const d = distance(t, m);
      if (d >= m.r || (m.kind === FROST && d < SAFE_EYE)) continue;
      const player = t.slot !== undefined;
      if (player && (t.dead || t.offline || dashing(t))) continue;
      if (player && dodge) missed.set(m.source, false);
      if (player && m.kind === FROST) t.chilled = 2;
      impacts ??= new Map();
      impacts.set(t, Math.max(impacts.get(t) || 0, m.kind === 1 ? 45 : 32));
    }
  }
  if (missed)
    for (const [id, dodged] of missed) {
      const boss = s.enemies.find(
        (e) => e.id === id && e.type === 3 && e.hp > 0,
      );
      if (dodged && boss) expose(s, boss);
    }
  if (impacts) for (const [t, dmg] of impacts) hurt(s, t, dmg);
  s.marks = s.marks.filter((m) => m.warning > 0);
}
// One reward per side, regardless of how many heroes stand on it.
function chargeBeacons(s, dt) {
  maps[s.map].jumps.forEach((pt, i) => {
    if (s.beacons[i] >= beaconTime) return;
    const held = s.players.some(
      (p) => !p.dead && !p.offline && distance(p, pt) < 2,
    );
    s.beacons[i] = held ? Math.min(beaconTime, s.beacons[i] + dt) : 0;
    if (s.beacons[i] < beaconTime) return;
    earn(s, beaconReward);
    effect(s, pt, 0xffdb60, 10);
    for (const e of s.enemies) if (distance(e, pt) < 10) stagger(e, 3);
  });
}
// Field coordinates are captured once from the caster's own active ping.
// The normal signature still resolves at the hero, even across split lanes.
function placeField(s, p) {
  const point =
    fieldPing(s, p) ||
    (!fields[p.hero].home && nearest(s.enemies, p, heroes[p.hero].reach)) ||
    p;
  p.field = { x: point.x, z: point.z, remaining: fieldDuration, pulses: 0 };
}
function covers(s, hero, target) {
  return s.players.some(
    (p) =>
      p.hero === hero &&
      p.field &&
      !p.offline &&
      distance(p.field, target) <= fieldRadius(p),
  );
}
function pathPulse(s, p) {
  const f = p.field,
    radius = fieldRadius(p);
  const color = parseInt(fields[p.hero].color.slice(1), 16);
  const inside = (t) => t.hp > 0 && distance(f, t) <= radius;
  const foes = s.enemies
    .filter(inside)
    .sort((a, b) => distance(f, a) - distance(f, b));
  const power = (14 + 3 * s.wave) * (1 + p.bonus[0] / 100);
  const strike = (e, factor = 1) => {
    effect(s, f, color, 0, e);
    hit(s, p, e, power * factor);
  };
  const allies = s.players.filter((a) => !a.dead && !a.offline && inside(a));
  const mend = (targets, percent) => {
    for (const t of targets)
      if (t.hp < t.max) heal(t, Math.ceil(t.max * percent));
  };
  const slow = (e, time) => {
    e.slow = Math.max(e.slow, time);
  };
  f.pulses++;
  switch (p.hero) {
    case 0: {
      foes.sort((a, b) => b.hp - a.hp);
      const [first, second] = foes;
      if (!first) break;
      strike(first, 1.5);
      if (p.mastered)
        first.markUntil = Math.max(first.markUntil || 0, s.time + 1.25);
      if (p.spec === 9 && second) strike(second, 0.9);
      if (p.spec === 10) slow(first, 1.3);
      break;
    }
    case 1:
      if (p.spec === 9) mend(allies, 0.04);
      if (p.spec === 10) mend(s.builds.filter(inside), 0.03);
      if (p.mastered) for (const e of foes.slice(0, 3)) strike(e, 0.7);
      break;
    case 2: {
      const collapse = p.mastered && f.pulses === 4;
      for (const e of foes) {
        if (e.type === 3 || e.type === 7 || e.pullLock > 0) continue;
        const ratio = Math.min(0.45, 1.2 / (distance(f, e) || 1));
        e.x += (f.x - e.x) * ratio;
        e.z += (f.z - e.z) * ratio;
        e.pullLock = 0.85;
        if (p.spec === 10) slow(e, 1.05);
      }
      for (const e of foes.slice(0, collapse ? 6 : 4))
        strike(e, collapse ? 1.65 : 0.55);
      break;
    }
    case 3:
      if (p.spec === 10) mend(allies, 0.04);
      for (const a of allies) {
        if (p.spec === 9) a.mana = Math.min(100, a.mana + 4);
        // Four Oracles cannot refund one another's entire cooldown.
        if (p.mastered && !(a.dawnUntil > s.time)) {
          a.skill = Math.max(0, a.skill - 0.5);
          a.artTime = Math.max(0, a.artTime - 0.5);
          a.dawnUntil = s.time + 0.95;
        }
      }
      break;
    case 4:
      if (!foes.length) break;
      for (const e of foes.slice(0, p.mastered ? 3 : 2)) {
        strike(e, 0.68 * (p.mastered ? 1 + 0.15 * p.soulsSpent : 1));
        if (p.spec === 10) slow(e, 1.2);
      }
      p.essence = Math.min(3, (p.essence || 0) + 1);
      if (p.spec === 9 && p.hp > 0) heal(p, 6);
      break;
    case 5:
      for (const a of allies) heal(a, 6);
      if (p.spec === 10) mend(s.builds.filter(inside), 0.02);
      for (const e of foes) {
        e.acid = Math.max(e.acid || 0, 1.1);
        if (p.spec === 9 && e.type !== 3) slow(e, 1.05);
      }
      if (p.mastered) for (const e of foes.slice(0, 4)) strike(e, 0.48);
      break;
  }
}
function advanceField(s, p, dt) {
  const f = p.field;
  if (p.offline) {
    delete p.field;
    return;
  }
  // Four pulses at 0, 1, 2 and 3s, including the very first simulation tick.
  if (
    f.pulses < fieldDuration &&
    fieldDuration - f.remaining + 1e-8 >= f.pulses
  )
    pathPulse(s, p);
  f.remaining -= dt;
  if (f.remaining < 1e-8) delete p.field;
}
export function tick(s, inputs, dt) {
  s.fx = [];
  if (s.phase !== "Build" && s.phase !== "Battle") return;
  for (const p of s.players) if (p.field) advanceField(s, p, dt);
  for (const p of s.players) hero(s, p, inputs[p.id], dt);
  if (s.marks.length) resolveWarnings(s, dt);
  if (s.phase === "Build") return;
  s.time += dt;
  if (maps[s.map].beacons) chargeBeacons(s, dt);
  if (s.map === 5 && s.time >= (s.ash || 5)) {
    s.ash = s.time + 5;
    const clear = s.enemies.some((e) => e.type === 3 && e.exposed > 0);
    if (!clear)
      for (const p of s.players) if (!p.offline && !p.dead) warn(s, p, 2.1);
  }
  if (s.left && (s.next -= dt) <= 0) {
    firstArrival(s);
    spawn(s);
  }
  // The twins reach different fronts. One hero can visit each in turn.
  if (s.map === 7)
    for (const boss of s.enemies) {
      if (
        boss.shielded &&
        s.players.some((p) => !p.dead && !p.offline && distance(p, boss) <= 10)
      ) {
        boss.shielded = false;
        boss.towerGuard = false;
        for (const e of s.enemies)
          if (e.type !== 3 && distance(e, boss) < 7) stagger(e, 2);
        effect(s, boss, 0x9df6ff, 3.4);
      }
    }
  for (const e of s.enemies) {
    if (
      e.elite === 2 &&
      !e.broken &&
      s.players.some((p) => !p.dead && !p.offline && distance(e, p) <= 5)
    ) {
      e.broken = true;
      effect(s, e, 0xffab6b, 1.8);
    }
  }
  if (s.works) operate(s, maps[s.map], hit, effect, divertible);
  for (const b of s.builds)
    if (!lavaHot(s) || !ventBlocked(s, maps[s.map], b)) fire(s, b, dt);
  const near = indexDefenses(s.builds.filter(attackable));
  const banners = s.enemies.filter((e) => e.type === HERALD);
  for (const e of s.enemies) {
    if (e.hp > 0) march(s, e, dt, near, banners);
    if (e.marked && !s.hunt) {
      if (distance(e, objectiveFor(s, e)) <= huntRadius) s.hunt = -1;
      else if (e.hp <= 0) s.hunt = 1;
    }
    if (e.hp <= 0) {
      if (e.elite && s.mode === 2) warn(s, e, 3, 1);
      effect(s, e, 0xcd77ff, 1.1);
      for (const p of s.players)
        if (
          p.hero === 4 &&
          !p.dead &&
          !p.offline &&
          distance(p, e) < (p.spec === 3 ? 16 : 10)
        ) {
          p.essence = Math.min(3, (p.essence || 0) + 1);
          if (p.spec === 4) heal(p, 4);
        }
      s.kills++;
      if (s.night) {
        // Keep the wave economy independent of enemy density. A boss's adds
        // cannot generate an unlimited stream of upgrades.
        const budget = 60 + 29 * s.wave + 8 * (s.players.length - 1) * s.wave;
        const paid = Math.floor(
          Math.min(1, (s.night.total - s.left) / s.night.total) * budget,
        );
        if (paid > s.night.purse) {
          s.drops.push({
            id: s.uid++,
            x: e.x,
            z: e.z,
            ...(deckHeight(maps[s.map], e) ? { deck: true } : {}),
            value: paid - s.night.purse,
          });
          s.night.purse = paid;
        }
      } else if (!e.advance || s.map !== 0 || s.kills % 2 === 0)
        // Pay smaller coins for the extra troops, every other kill at
        // the Keep, so the longer opening cannot fund a full build.
        s.drops.push({
          id: s.uid++,
          x: e.x,
          z: e.z,
          ...(deckHeight(maps[s.map], e) ? { deck: true } : {}),
          value:
            s.campaign && s.map !== 0 && s.wave >= 5 && !e.advance
              ? e.type >= 2
                ? 4
                : 2
              : e.advance
                ? 1
                : e.type >= 2 &&
                    e.type < CHARGER &&
                    !(opening(s) && s.wave <= 2 && e.type === 2)
                  ? s.campaign && s.mode === 0 && s.wave >= 5
                    ? 6
                    : 8
                  : s.map === 0 && s.wave >= 2
                    ? 3
                    : 4,
        });
    }
  }
  s.enemies = s.enemies.filter((e) => e.hp > 0);
  const before = s.builds.length;
  for (let i = before - 1; i >= 0; i--) {
    const b = s.builds[i];
    if (b.hp > 0) continue;
    if (b.funding) returnFunding(s, b);
    removeDefense(s, b);
  }
  if (s.round) s.round.lost += before - s.builds.length;
  s.drops = s.drops.filter((d) => d.value);
  const defeated = maps[s.map].sites.some((site) => s[site.key] === 0);
  if (defeated || (!s.left && !s.enemies.length)) {
    if (s.round) {
      recordWave(s, !defeated);
      s.lastWave = {
        wave: s.wave,
        rush: s.rush,
        lost: s.round.lost,
        breaches: s.round.breaches,
        ...(s.round.gateLoss ? { gateLoss: s.round.gateLoss } : {}),
        ...(s.round.healed ? { healed: s.round.healed } : {}),
        defense: s.defenseDamage - s.round.defense,
        hero: s.heroDamage - s.round.hero,
      };
      delete s.round;
    }
    if (!defeated && s.rush === 1) earn(s, rushGold(s.wave));
    s.rush = 0;
    if (defeated) {
      s.phase = "Defeat";
      finishReport(s, "defeat");
      return;
    }
    for (const d of s.drops) collect(s, d);
    s.drops = [];
    s.marks = [];
    const bounty = s.hunt === 1;
    earn(s, 70 + (bounty ? huntGold : 0));
    s.hunt = 0;
    for (const b of s.builds) {
      delete b.hex;
      b.target = b.focus = undefined;
      if (b.pet) b.pet = { x: b.x, z: b.z };
    }
    s.engine = null;
    s.diversion = s.diversion?.auto ? armedSwitch(true) : null;
    s.time = 0;
    s.beacons = [0, 0];
    s.ash = 5;
    const won = s.wave === waveCount(s) && s.mode !== 3;
    if (!won && s.campaign && !s.mode && !s.night) {
      let repaired = 0;
      for (const site of maps[s.map].sites) {
        const amount = Math.min(site.max - s[site.key], 35);
        repaired += amount;
        s[site.key] += amount;
      }
      if (s.lastWave && repaired) s.lastWave.repaired = repaired;
    }
    const cleared = won && recordVictory(s.campaign, s.map, s.mode);
    for (const p of s.players) {
      if (!s.night) {
        p.reward = { ...loot(s.wave, s.mode, s.map), wave: s.wave };
        // The public showcase survives acknowledgement, but never grants gear.
        const { rarity, slot, stat, value, pattern, boss, origin } = p.reward;
        if (rarity >= 2)
          p.find = {
            rarity,
            slot,
            stat,
            value,
            pattern,
            boss,
            origin,
            ...(p.reward.awakened ? { awakened: true } : {}),
          };
      }
      if (bounty) p.reward.bounty = huntShards(s.mode);
      // Only participants receiving a victory reward can earn personal credit.
      if (cleared) {
        p.reward.clear = { map: s.map, mode: s.mode };
        if (s.mode === 0 && chapters[p.cleared] === s.map) p.cleared++;
      }
      p.mana = 100;
      p.warp = 0;
      p.dead = 0;
      p.hp = p.max;
      delete p.relicAt;
      delete p.pierce;
      delete p.legion;
      delete p.mending;
      delete p.rally;
      delete p.field;
      delete p.dawnUntil;
      delete p.essence;
      p.artTime = 0;
      p.volley = p.overdrive = p.cycle = 0;
      p.skill = 0;
      p.ready = false;
    }
    if (won) {
      s.phase = "Victory";
      finishReport(s, "victory");
    } else {
      s.wave++;
      s.phase = "Build";
      if (s.night) for (const p of s.players) applyDraft(s, p);
    }
  }
}
