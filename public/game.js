import { payoff, trailHit } from "./trial-actions.js";
import {
  directional,
  inArc,
  partner,
  onBeam,
  arcReach,
  HAMMER_SLAM,
  impactDelay,
  summons,
  rallyRange,
} from "./emplacements.js";
import { advanced, formationOrder, formationStrength } from "./formations.js";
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
  RAM_HIT,
  RAM_BLOCK,
  RAM_LAUNCH,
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
import { crystalLoss } from "./last-stand.js";
import { battlefields as maps, heroes, outfit, loot } from "./campaign.js";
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

// Stable IDs are also used by upgrades, combat reports and old saves.
// ID 3 is reserved for validating the investment of a retired Wall.
export const towers = [
  // name, tray label, investment basis, reach, health, interval, hit, description
  [
    "Longbow Perch",
    "Longbow",
    50,
    9,
    165,
    0.63,
    36,
    "Precision arrows gain up to 60% damage with distance.",
  ],
  [
    "Volley Platform",
    "Volley",
    75,
    7,
    150,
    1.32,
    48,
    "Drag to aim a fan of arrows. Hits every foe in the cone.",
  ],
  [
    "Hunter’s Blind",
    "Blind",
    60,
    7,
    190,
    1.1,
    17,
    "Marks the toughest nearby foe. Hits build up to 30% extra damage for everyone.",
  ],
  ["Wall", "Wall", 30, 1.7, 600, 1, 0, "Retired defense"],
  [
    "Great Ballista",
    "Ballista",
    55,
    8.7,
    200,
    0.6,
    39,
    "Drag to aim. Pierces rows of troops and can target flyers.",
  ],
  [
    "Warhammer",
    "Hammer",
    75,
    4.25,
    420,
    1.6,
    74,
    "Slams after 0.45s. Breaks armor and stuns. From campaign wave 4, targets take 25% more damage for 1.25s.",
  ],
  [
    "Iron Barricade",
    "Barricade",
    55,
    1.8,
    850,
    1,
    18,
    "Blocks the road, absorbs charges and sweeps nearby ground foes.",
  ],
  [
    "Arc Spire",
    "Arc",
    55,
    7.2,
    135,
    0.84,
    34,
    "Chains to three foes or surges against a single target.",
  ],
  [
    "Meteor Crucible",
    "Meteor",
    75,
    7.6,
    95,
    1.6,
    85,
    "Marks the crowd for a fiery impact after 0.7s. Pair with Gravity Well.",
  ],
  [
    "Leyline Obelisk",
    "Obelisk",
    55,
    12,
    175,
    0.52,
    27,
    `Link two stones. Each zaps one nearby foe within ${arcReach} units of the beam and hits every crossing twice as hard. Alone, pulses within 2 units.`,
  ],
  [
    "Spirit Lantern",
    "Lantern",
    50,
    7.2,
    165,
    0.56,
    29,
    "Homing shots punish slowed foes. Stores up to three extra shots while idle.",
  ],
  [
    "Resonance Bell",
    "Bell",
    65,
    5.8,
    165,
    1.1,
    36,
    "Pulses hit slowed foes 65% harder. Winter Shrine adds 45% per extra chill stack.",
  ],
  [
    "Winter Shrine",
    "Winter",
    55,
    4.7,
    180,
    1,
    10,
    "Deepening chill slows enemies. Nearby defenses deal 12% more damage.",
  ],
  [
    "Briar Snare",
    "Snare",
    25,
    2.1,
    115,
    1.85,
    42,
    "Roots ground enemies and exposes them to 20% more damage.",
  ],
  [
    "Falconry",
    "Falconry",
    145,
    10.2,
    230,
    0.55,
    71,
    "Falcon hunts flyers first, then support troops. +50% damage to flyers.",
  ],
  [
    "Pike Battery",
    "Pikes",
    25,
    4.6,
    330,
    0.82,
    32,
    "Drag to aim a narrow row of spears. Pierces ground troops.",
  ],
  [
    "Trebuchet",
    "Trebuchet",
    145,
    11.2,
    245,
    1.8,
    133,
    "Heavy ground blast after 0.8s. Cannot aim inside the inner ring.",
  ],
  [
    "Gravity Well",
    "Well",
    35,
    3.6,
    130,
    2.15,
    16,
    "Pulls smaller enemies inward. For 1.5s they move slowly and take 75% more Meteor Crucible damage.",
  ],
  [
    "Astral Lens",
    "Lens",
    135,
    8.2,
    200,
    0.3,
    23,
    "Focused beam ramps to 2.5× damage on one target.",
  ],
  [
    "Hourglass",
    "Hourglass",
    30,
    3.1,
    145,
    2.8,
    20,
    "Rewinds up to three ground troops along the road. Bosses slow instead.",
  ],
  [
    "Sanctuary",
    "Sanctuary",
    140,
    7.5,
    255,
    0.85,
    0,
    "Heals nearby heroes, repairs a defense and cleanses one nearby hex per pulse.",
  ],
  [
    "Grave Archers",
    "Archers",
    40,
    8.2,
    120,
    0.6,
    21,
    "Two archers fire independently at ground and air. Drag to rally.",
  ],
  [
    "Stone Titan",
    "Titan",
    55,
    2.6,
    520,
    1,
    34,
    "A regenerating giant blocks charges and sweeps the road. Drag to rally.",
  ],
  [
    "Hound Kennel",
    "Hounds",
    65,
    8.2,
    145,
    0.58,
    19,
    "Two hounds hunt ground foes closest to escape. Drag to rally.",
  ],
  [
    "Bone Garrison",
    "Garrison",
    20,
    4.8,
    135,
    0.85,
    11,
    "Three skeletons intercept ground troops and replenish after defeat. Drag to rally.",
  ],
  [
    "Necromancer’s Crypt",
    "Crypt",
    140,
    5.6,
    195,
    1.1,
    34,
    "Raises up to four temporary warriors from nearby kills. Drag to rally.",
  ],
  [
    "Venom Dispenser",
    "Venom",
    55,
    7.2,
    155,
    0.88,
    29,
    "Poison clouds hit ground and air. Venom stacks up to three times.",
  ],
  [
    "Acid Mortar",
    "Acid",
    55,
    6.2,
    150,
    1,
    29,
    "Strips plates and corrodes a cluster for 2s. +12% damage taken.",
  ],
  [
    "Flame Projector",
    "Flame",
    70,
    6.5,
    170,
    0.38,
    15,
    "Drag to aim a stream of fire. Ignites oiled foes and leaves burning ground.",
  ],
  [
    "Oil Sprayer",
    "Oil",
    25,
    4.2,
    130,
    1.6,
    9,
    "Oils and slows ground enemies for 1.5s. A Flame Projector ignites the spray for quadruple damage.",
  ],
  [
    "Volatile Cannon",
    "Cannon",
    145,
    8.2,
    200,
    1.35,
    81,
    "Coated, burning or poisoned enemies cause secondary explosions. Oil ignites for double damage.",
  ],
].map(([name, short, price, range, life, rate, damage, desc]) => ({
  name,
  short,
  price,
  range,
  life,
  rate,
  damage,
  desc,
}));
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
    five(base * 2.3),
    five(base * 3.2),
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
import { realmDamage,realmImpact,realmSpawn,realmTick,retaliation,ability,has } from "./realm-combat.js";
export const capacity = 18;
export const BALLISTA_CONE_COS = 0.15;
export const CATAPULT_MIN_RANGE = 3.25;
export function towerRole(type) {
  if (type === 20) return "Support";
  if (isBarrier(type)) return "Block";
  return groundOnly.has(type) ? "Ground" : "Air + ground";
}
const groundOnly = new Set([5, 6, 13, 15, 16, 19, 22, 23, 24, 25, 29]);
export const isBarrier = (type) => type === 3 || type === 6;
const ranged = new Set([0, 1, 4, 7, 8, 10, 14, 16, 18, 21, 23, 26, 27, 30]);
export const heightBonus = (map, b) =>
  map &&
  ranged.has(b.type) &&
  (map.roof?.(b.x, b.z) || highGround(map, b.x, b.z))
    ? (map.hillBonus ?? reachBonus)
    : 0;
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
  s.realm ? Math.max(0, s.realm.cap - s.hand.length - Number(!!(s.collector?.loot || s.held))) :
  s.night
    ? itinerary[s.night.stage].cap
    : s.campaign
      ? budgets[s.map].cap
      : (maps[s.map].capacity ?? capacity) -
        (s.hand?.length ?? 0) -
        Number(!!(s.collector?.loot || s.held));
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
  const map = s.board ?? maps[s.map];
  if (
    !Number.isFinite(b.x) ||
    !Number.isFinite(b.z) ||
    !inland(map, b.x, b.z, 2) ||
    Math.abs(b.z) > map.halfZ - 3
  )
    return "Too close to the island edge";
  if (map.blockSite) {
    const reason = map.blockSite(b, s);
    if (reason) return reason;
  }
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
  if (maps[s.map].plan) return maps[s.map].plan(s.wave,s);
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
  if (!s.realm && ((s.night && !s.night.retried) || (!s.night && s.campaign && !s.mode))) {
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
  if (s.watch) s.watch = { hits: {} };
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
    breaches: s.board ? s.board.entrances.map(() => 0) : Array(maps[s.map].fronts ?? 3).fill(0),
  };
  s.round.plan = wavePlan(s);
  s.next = s.round.plan.delay ?? firstSpawn;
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
export function moveTower(b, point) {
  if (directional(b.type) && point.heading !== undefined)
    b.angle = b.heading = point.heading;
  delete b.rally;
  b.x = point.x;
  b.z = point.z;
  if (b.pet) b.pet = { x: b.x, z: b.z };

  for (const u of b.troops ?? []) {
    u.x = b.x;
    u.z = b.z;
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
      ...(a.type === 14 ? { pet: { x: a.x, z: a.z } } : {}),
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
    if (a.op === "rally") {
      if (
        !summons(b.type) ||
        !Number.isFinite(a.x) ||
        !Number.isFinite(a.z) ||
        distance(a, b) > rallyRange + 0.001 ||
        Math.abs(a.x) > maps[s.map].halfX - 1 ||
        Math.abs(a.z) > maps[s.map].halfZ - 1 ||
        separateLevels(maps[s.map], b, a)
      )
        return "Rally on nearby ground within the ring";
      b.rally = { x: a.x, z: a.z };
      return;
    }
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
      directional(b.type) &&
      (a.op === "rotate" || a.op === "move") &&
      a.heading !== undefined &&
      !Number.isFinite(a.heading)
    )
      return "Choose a valid direction";
    if (a.op === "rotate" && directional(b.type))
      b.angle = b.heading = a.heading ?? b.heading + Math.PI / 4;
    if (a.op === "move") {
      if (
        s.phase !== "Build" &&
        !(s.scrambleUntil > s.time) &&
        !s.board?.canBait(s)
      )
        return "Free moves have ended";
      if (!spot(s, a, b.id)) return placementBlock(s, a, b.id);
      moveTower(b, a);
      effect(s, b, 0xffdd55, 1);
    }
    if (a.op === "sell" && (s.phase === "Build" || s.board?.canBait(s))) {
      sellDefense(s, b);
      removeDefense(s, b);
    }
  }
  if (a.op === "art" && s.phase === "Battle" && !p.offline)
    return castArt(s, p);
  if (a.op === "burst" && p.skill <= 0 && s.phase === "Battle") {
    p.skill = skillLength(p);
    if(s.realm) ability(s,p,"burst",hit);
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
                (b) =>
                  b.hp > 0 &&
                  distance(b, e) < rangeOf(b, s.board ?? maps[s.map]),
              )))
        ) {
          const primed = coated(e);
          hit(s, p, e, (86 + s.wave * 9) * (primed ? (assault ? 2.7 : 2) : 1));
          if (primed) effect(s, e, 0xff6526, 1.7);
          e.acid = e.oil = 0;
          e.sprayUntil = 0;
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
      const m = maps[s.map];
      const nearby = m.objectives?.find(v=>s[v.key]>0 && distance(target,v.point)<5);
      const key = m.objectives ? nearby?.key :
        m.coreRoute !== undefined && distance(target, m.spire) < 5
          ? "spire"
          : "hp";
      if (m.objectives ? nearby : key === "spire" || distance(target, m.core) < 5) {
        const healed = Math.min(16, 1000 - s[key]);
        s[key] += healed;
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
    p.dash = dashLength(p)*(has(p,9)?.7:1);
    if(s.realm && s.phase==="Battle")ability(s,p,"dash",hit);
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
  if (plan.queue) return plan.queue[plan.total - n];
  const raw = formationOrder(s, n, plan) ?? formationSlot(s, n, plan);
  const entry = n === huntSlot(s) ? raw : chapterSlot(s, n, plan, raw);
  if (s.wave < 4 || entry.type === 3 || entry.siege || s.night || s.mode === 3)
    return entry;
  const { lane, formation } = entry;
  // The escort pairs have their own flanking rules. Keep each column
  // together, including on the rear roads and the western fork.
  if (entry.rank !== undefined) {
    const map = maps[s.map];
    const side = map.rearFronts?.indexOf(lane);
    if (map.jumps && lane === 1 && s.roll % 2) entry.route = 3;
    else if (s.wave >= 5 && (s.wave === 7 || (s.roll + s.wave) % 2)) {
      if (side >= 0) entry.route = map.entrances[3 + side].routes[0];
      // The Keep's south gate stays shut until the air raid.
      else if (!map.rearFronts && (s.wave !== 5 || lane !== 1))
        entry.route += 3;
    }
    return entry;
  }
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
  const routes = Array(maps[s.map].fronts ?? maps[s.map].paths.length).fill(0);
  const gates = Array.from({ length: s.board?.entrances.length ?? maps[s.map].fronts ?? 3 }, () => ({
    count: 0,
    elites: [0, 0, 0, 0],
    types: Array(HEXER + 1).fill(0),
    queue: [],
  }));
  const rush = s.phase === "Build" ? rushAgreed(s) : !!s.rush;
  const marked = huntSlot(s);
  let ticks = 0,
    gap = plan.delay ?? firstSpawn;
  for (let n = total; n > 0; n--) {
    // Match the 20 Hz countdown, including the rounding of short party volleys.
    do {
      ticks++;
      gap -= 0.05;
    } while (gap > 0);
    const { lane, type, route, formation, siege } = scheduled(s, n, plan);
    gap = spawnGap(s, n - 1, rush, plan);
    routes[route]=(routes[route]||0)+1;
    if(!gates[lane])gates[lane]={count:0,elites:[0,0,0,0],types:Array(HEXER+1).fill(0),queue:[]};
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
  const mouth = !add && plan.mouth;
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
    (s.realm?.strength ?? 1) * (plan.health ?? 1) *
      chapterStrength(s, type) *
      (add ? 1 : formationStrength(s, plan, party)) *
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
      ([1, 1.4, 1.95, 1][s.mode] +
        pressure[maps[s.map].theme ?? s.map] * party * ramp),
  );
  s.enemies.push({
    id: s.uid++,
    x: mouth ? mouth.x : x,
    z: mouth ? mouth.z : z,
    lane,
    route: plan.route,
    ...(advance ? { advance: true } : {}),
    ...(!add && plan.rank !== undefined ? { formation: plan.formation } : {}),
    ...(plan.freight && !add && s.works !== lane + 1 ? { freight: true } : {}),
    ...(s.campaign && s.mode !== 3 && type === 3 ? { towerGuard: true } : {}),
    ...(plan.siege && !add
      ? { siege: true, rune: plan.rune ?? siegeRune(s) }
      : {}),
    ...(elite ? { elite, marked: s.left === huntSlot(s) } : {}),
    defenseFactor: defensePower(s.players.length),
    shielded: s.map === 7 && type === 3,
    index: mouth ? mouth.index : 1,
    ...(mouth ? { emerged: s.time } : {}),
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
  if(s.realm)realmSpawn(s,s.enemies.at(-1));
  if (add) return;
  // Server-only reference by ID. Faster escorts break away when
  // their own point unit meets opposition, never a different column.
  if (plan.formation === "column" || plan.formation === "demolition") {
    const unit = s.enemies.at(-1);
    if (!plan.rank) s.round.leader = unit.id;
    else if (type === 1 || type === HERALD || type === 4)
      unit.escort = s.round.leader;
  }
  if (s.rush) s.enemies.at(-1).speed *= rushSpeed;
  s.left--;
  s.next = spawnGap(s, s.left, s.rush);
}
function spawnGap(s, left, rush, plan = s.round.plan) {
  if (plan.queue) return plan.queue[plan.total - left - 1].gap;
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
// Keep manual aim, explicit priority and the weapon's legal candidate pool.
function urgent(s, pool, from, reach) {
  if (!s.watch) return;
  let best;
  for (const e of pool) {
    if (e.hp <= 0 || !(e.attackingSite || e.rune)) continue;
    const d = distance(e, from);
    if (d < reach) {
      best = e;
      reach = d;
    }
  }
  return best;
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
export const dashing = (p) => p.dash > dashLength(p)*(has(p,9)?.7:1) - 0.2;
function aim(a, b) {
  return Math.atan2(b.x - a.x, b.z - a.z);
}
export function move(p, i, dt, map = 0, field = maps[map]) {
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
  constrain(field, p);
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
  if (e.type === 3 && maps[s.map].bossHit) amount *= maps[s.map].bossHit(s,e,source);
  if (source) {
    if (e.towerGuard || e.freight) return;
    if (s.watch && (s.watch.frost || s.watch.glass)) trailHit(s, e, source);
    if (e.oil > 0 && [8, 16].includes(source.type)) {
      e.oil = 0;
      e.sprayUntil = 0;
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
      interruptSiege(s, e);
    }
  }
  if (source && p?.path === 2) {
    if (p.hero === 0 && e.slow > 0) amount *= 1.18;
    if (p.hero === 2 && e.burn > 0) amount *= 1.2;
  }
  if (e.elite === 2 && !e.broken) amount *= 0.5;
  if (e.elite === 3) e.regen = 2;
  if (e.acid > 0) amount *= 1.12;
  if (advanced(s)) {
    // A Wraith resists distant towers until chilled or rooted. Heroes,
    // summoned defenses and a last line at the objective always connect.
    if (
      e.type === 6 &&
      source &&
      !(e.slow > 0 || e.root > 0 || e.stun > 0) &&
      !(source.type >= 21 && source.type <= 25) &&
      distance(e, objectiveFor(s, e)) > 8
    )
      amount *= 0.55;
    if (e.pinnedUntil > s.time) amount *= 1.25;
  }
  // The announced column braces against ordinary tower fire until
  // the front is broken. Heroes and siege attacks always get through.
  if (
    (s.mode > 0 || s.map >= 4) &&
    e.formation === "column" &&
    e.type === 2 &&
    source &&
    !blocker(source) &&
    ![5, 16, 27].includes(source.type) &&
    !(
      e.slow > 0 ||
      e.stun > 0 ||
      e.root > 0 ||
      e.acid > 0 ||
      e.pinnedUntil > s.time
    )
  )
    amount *= 0.55;
  if (e.snaredUntil > s.time) amount *= 1.2;
  if (e.huntedUntil > s.time) {
    amount *= 1 + 0.05 * e.hunted;
    e.hunted = Math.min(e.huntCap, e.hunted + 1);
  }
  if (e.markUntil > s.time) amount *= 1.1;
  if (source && p?.path === 2) {
    if (p.hero === 4 && p.legion) amount *= 1.15;
    if (p.hero === 5 && coated(e)) amount *= 1.18;
  }
  if (e.plated) {
    if (source) {
      // The first ordinary shot still opens the plate for everyone.
      // Acid, snares, siege weapons and direct clashes go straight through.
      if (
        advanced(s) &&
        !(e.acid > 0) &&
        !blocker(source) &&
        source.type !== 13 &&
        source.type !== 16
      )
        amount *= 0.45;
      breakPlate(s, e);
    } else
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
  if(s.realm) amount*=realmDamage(s,p,e,source);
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
  if(s.realm && reaction!==0xfeb85e)realmImpact(s,contributor,e,source,dealt,hit,muster);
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
function interruptSiege(s, e) {
  if (s.watch) {
    let count = 0;
    for (const v of s.enemies) {
      if (v.hp <= 0 || distance(e, v) > 5) continue;
      const before = v.stun;
      stagger(v, 1.5);
      if (v.stun > before) count++;
    }
    s.watch.interrupted = { x: e.x, z: e.z, count };
    effect(s, e, 0x82ffdf, 5);
  }
  delete e.rune;
  delete e.channel;
}
function reclaimed(s, tower) {
  return s.watch?.prize != null && s.watch.prize === tower.id && s.time < s.watch.rapidUntil;
}
function hurt(s, t, dmg, attacker) {
  if (t.owner !== undefined && isTrap(t.type)) return;
  if (s.realm && t.owner !== undefined) {
    if(attacker?.branded || (s.realm.patron===4 && s.realm.aura && attacker && distance(s.realm.aura,attacker)<9)) dmg=Math.ceil(dmg*1.35);
    retaliation(s,t,attacker,dmg,hit);
  }
  const site = maps[s.map].sites.find((site) => site.point === t);
  if (site) {
    const key = site.key;
    const loss = crystalLoss(s, site, dmg, attacker);
    s[key] -= loss;
    if (loss && s.watch && attacker) {
      const strike = {
        key,
        type: attacker.type,
        wave: s.wave,
        hp: s[key],
      };
      s.watch.hits[key] = strike;
      s.watch.damage = (s.watch.damage ?? 0) + loss;
      if (!strike.hp && !s.watch.fallen && (maps[s.map].defeated?.(s) ?? true))
        s.watch.fallen = strike;
    }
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
    if (reclaimed(s, t)) dmg = Math.ceil(dmg / 2);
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
  if (kind === 1 && source?.type === 29) e.sprayUntil = s.time + 1.5;
  const ignite = kind === 2 && e.oil > 0;
  const flash = ignite && source?.type === 28 && e.sprayUntil > s.time;
  hit(
    s,
    p,
    e,
    flash
      ? dmg * 4
      : ignite
        ? dmg * (source?.type === 30 && source.branch === 3 ? 3 : 2)
        : dmg,
    crit,
    source,
    flash
      ? 0xff9941
      : ignite
        ? source?.type === 30 && source.branch === 3
          ? 0xff6942
          : 0xff973e
        : 0,
  );
  if (ignite) {
    e.oil = 0;
    e.sprayUntil = 0;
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
          const e = nearest(s.enemies, b, rangeOf(b, s.board ?? maps[s.map]));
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
  p.skill -= dt * (s.realm?.gift===3?2:1);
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
        if (maps[s.map].jumps || maps[s.map].coreRoute !== undefined) {
          delete p.ride;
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
  if (p.ride) return maps[s.map].ride(p, dt);
  p.chilled = Math.max(0, (p.chilled || 0) - dt);
  move(
    p,
    i,
    p.chilled ? dt * 0.5 : s.map === 2 && p.z < 0 ? dt * 0.76 : dt,
    s.map,
    s.board,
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
      ? urgent(s, targets, p, reach) ?? nearest(targets, p, reach)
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
  if (p.hero===0 && has(p,1) && !(p.shots%5)) { effect(s,p,0xffce68,0,e); hit(s,p,e,dmg); }
  if (e.channel > 0 || (p.hero === 0 && e.rune)) {
    interruptSiege(s, e);
    effect(s, e, 0x71ffbd, 1.6);
  }
  if (p.hero === 0) {
    if (advanced(s) && (e.type === 5 || e.type === HERALD || e.type === HEXER))
      dmg *= 1.35;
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
// choose flyers, and Falconry already prioritizes flyers automatically.
const options = [0, 1, 2, 3, DISRUPT],
  basic = [0, 1, 2, DISRUPT],
  none = [];
export function priorities(k) {
  if ([14, 16, 23, 24, 22, 25].includes(k)) return basic;
  return [0, 4, 7, 8, 10, 18, 21, 26, 27, 30].includes(k) ? options : none;
}
// Compare distance still to travel, including switchbacks and the separate Ward lane.
function remainingRoute(s, e) {
  const goal = objectiveFor(s, e);
  if (e.type === 7) return distance(e, goal);
  const map = s.board ?? maps[s.map],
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
  const pet = b.pet;
  let target,
    best = Infinity;
  const pool = s.screens
    ? s.enemies.filter((e) => maps[s.map].visible(s, b, e))
    : s.enemies;
  if (b.priority) target = preferred(s, b, pool, r);
  else target = urgent(s, pool, b, r);
  if (!target && !b.priority)
    for (const e of pool) {
      if (e.hp <= 0 || distance(e, b) >= r) continue;
      const score =
        distance(pet, e) -
        (e.type === 7
          ? 5 * r
          : [5, HERALD, HEXER].includes(e.type)
            ? 2 * r
            : 0) -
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
    const step = Math.min(1, (dt * 15) / d);
    pet.x += (goal.x - pet.x) * step;
    pet.z += (goal.z - pet.z) * step;
  }
  return target && distance(target, pet) < 1.3 ? target : null;
}
function fieldPulse(s, b, p, candidates, r, dmg) {
  const k = b.type;
  effect(s, b, towers[k].tint, r);
  let rewound = 0;
  for (const v of candidates) {
    const d = distance(v, b);
    if (v.hp <= 0 || d >= r) continue;
    if (k === 13) {
      if (!(v.rootLock > 0)) {
        v.root = v.type === 3 ? 0.24 : 1.15;
        v.rootLock = v.root + 1;
      }
    }
    if (k === 13 && p?.hero === 0 && p.spec === 5)
      v.slow = Math.max(v.slow, 1.5);

    if (k === 17 && v.type !== 3 && !(v.pullLock > 0) && d > 0.25) {
      const a = Math.min(b.branch === 3 ? 2.3 : 1.15, d - 0.25) / d;
      v.x += (b.x - v.x) * a;
      v.z += (b.z - v.z) * a;
      v.pullLock = 0.85;
      v.gravityUntil = s.time + 1.5;
      v.slow = Math.max(v.slow, 1.5);
    }
    if (k === 19 && !(v.rewindUntil > s.time)) {
      if (v.type === 3) v.slow = Math.max(v.slow, 1.2);
      else if (rewound < 3 && !v.rune) {
        const road = (s.board ?? maps[s.map]).roads[v.route ?? v.lane];
        const previous = road[Math.min(road.length, v.index) - 1];
        if (previous) {
          const [x, z] = previous,
            d = Math.hypot(v.x - x, v.z - z);
          const step = Math.min(
            1,
            (b.branch === 3 ? 4 : 2.4) / Math.max(0.01, d),
          );
          v.x += (x - v.x) * step;
          v.z += (z - v.z) * step;
          v.rewindUntil = s.time + 6;
          rewound++;
        }
      }
    }
    const heavy =
      b.branch === 3 &&
      ((k === 13 && v.type === 2) || ((k === 13 || k === 17) && v.type === 3));
    hit(s, p, v, heavy ? 2 * dmg : dmg, false, b);
    if (k === 13) v.snaredUntil = s.time + 2;
  }
}
function mostWounded(s, b, r) {
  return s.players
    .filter((a) => !a.dead && !a.offline && a.hp < a.max && distance(a, b) < r)
    .sort((a, c) => a.hp / a.max - c.hp / c.max)[0];
}
function mendNearby(s, b, r, count, amount) {
  const targets = s.builds
    .filter((v) => v !== b && v.hp > 0 && v.hp < v.max && distance(v, b) < r)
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
// Soldiers are combatants, never build sites. The structure owns the
// damage, wallet and slot, even if a teammate inherits it.
function muster(b, i, until) {
  const hp = [60, 340, 68, 65, 80][b.type - 21];
  const max = Math.round(hp * (1 + 0.35 * (b.level - 1)));
  return {
    x: b.x,
    z: b.z,
    unit: true,
    type: b.type,
    owner: b.owner,
    spent: 0,
    level: b.level,
    hp: max,
    max,
    cd: i * 0.08,
    until,
  };
}
function command(s, b, p, dt, r, dmg) {
  const k = b.type,
    archers = k === 21,
    titan = k === 22,
    hounds = k === 23,
    crypt = k === 25;
  const home = b.rally ?? b;
  const signature = b.branch === 3;
  b.troops ??= Array.from({ length: [2, 1, 2, 3, 0][k - 21] }, (_, i) =>
    muster(b, i),
  );
  if (has(p,0) && !crypt) b.troops=b.troops.filter(u=>!u.until || u.until>s.time);
  if (crypt) b.troops = b.troops.filter((u) => u.hp > 0 && u.until > s.time);
  if (!b.troops.length) return;
  const pool = s.enemies.filter(
    (e) =>
      e.hp > 0 &&
      distance(home, e) < r &&
      (!s.screens || maps[s.map].visible(s, home, e)) &&
      (archers
        ? e.type === 7 || clearShot(maps[s.map], home, e)
        : e.type !== 7 && !separateLevels(maps[s.map], home, e)),
  );
  const assigned = new Set();
  let primary;
  for (const [i, unit] of b.troops.entries()) {
    if (unit.hp <= 0) {
      unit.returnAt ??= s.time + (titan ? 7 : 4);
      if (unit.returnAt > s.time) continue;
      b.troops[i] = muster(b, i);
      continue;
    }
    unit.owner = b.owner;
    if (unit.level !== b.level) {
      const { max } = muster(b, i);
      unit.hp += max - unit.max;
      unit.max = max;
      unit.level = b.level;
    }
    if (titan)
      unit.hp = Math.min(unit.max, unit.hp + dt * (signature ? 36 : 12));

    let target = !b.priority && urgent(s, pool, unit, Infinity);
    if (b.priority)
      target = preferred(
        s,
        { x: home.x, z: home.z, priority: b.priority },
        pool,
        r,
      );
    else if (!target) {
      let best = Infinity;
      for (const e of pool) {
        if (e.hp <= 0) continue;
        const score = hounds
          ? remainingRoute(s, e)
          : distance(unit, e) +
            (assigned.has(e.id) ? 3 : 0) -
            (archers && e.type === 7 ? 6 : 0);
        if (score < best) {
          best = score;
          target = e;
        }
      }
    }
    const dest = (!archers && target) || {
      x: home.x + (i % 2 ? 1 : -1) * (titan ? 0 : 0.55),
      z: home.z + (i > 1 ? 0.65 : -0.18),
    };
    const gap = distance(unit, dest);
    if (gap > 0) {
      const step =
        Math.min(
          Math.max(0, gap - (!archers && target ? 0.7 : 0)),
          dt * (hounds ? 13 : titan ? 5 : 8),
        ) / gap;
      unit.x += (dest.x - unit.x) * step;
      unit.z += (dest.z - unit.z) * step;
    }
    unit.cd -= dt * (maps[s.map].fireRate?.(s, b) ?? 1);
    if (b.fed>s.time) unit.cd-=dt;
    if(has(p,3))unit.cd-=dt*.12;
    if (reclaimed(s, b)) unit.cd -= dt;
    if (!target) continue;
    assigned.add(target.id);
    primary ??= target.id;
    if (
      unit.cd > 0 ||
      distance(unit, target) > (archers ? r + 1 : titan ? 1.85 : 1.45)
    )
      continue;
    unit.cd =
      (defenseInterval(b) * (flooded(s, b) ? 1.6 : 1)) /
      (1 + (p?.overdrive > 0 ? 0.25 : 0) + (covers(s, 3, b) ? 0.2 : 0));
    drill(s, b, p, target, dmg, pool);
    effect(s, unit, towers[k].tint, 0, target);
    let amount = dmg * (archers && target.type === 7 ? 1.3 : 1);
    if (archers && signature) {
      if (target.hp >= target.max / 2) amount *= 1.38;
      else
        for (const v of pool)
          if (v !== target && distance(v, target) < 2.5)
            hit(s, p, v, dmg * 0.75, false, b);
    }
    if (hounds && signature)
      for (const v of pool)
        if (distance(target, v) < 2.8) {
          v.slow = Math.max(v.slow, 0.75);
          if (v !== target) hit(s, p, v, dmg * 0.8, false, b);
        }
    if (k === 24 && signature && target.hp < target.max / 2) amount *= 2;
    if (titan) {
      effect(s, unit, towers[k].tint, 2.35);
      for (const v of pool)
        if (v !== target && distance(unit, v) < 2.35)
          hit(s, p, v, dmg, false, b);
    }
    if (crypt && signature) {
      const ally = mostWounded(s, home, r);
      if (ally) heal(ally, 5);
    }
    hit(s, p, target, amount, false, b);
  }
  b.target = primary;
}
function raiseFallen(s, e) {
  for (const b of s.builds) {
    if (
      b.type !== 25 ||
      b.hp <= 0 ||
      b.hex > 0 ||
      b.delay > 0 ||
      distance(e, b.rally ?? b) > rangeOf(b, s.board ?? maps[s.map])
    )
      continue;
    b.troops ??= [];
    if (b.troops.length >= 4) continue;
    b.troops.push({ ...muster(b, 0, s.time + 10), x: e.x, z: e.z });
    effect(s, e, towers[25].tint, 1);
  }
}

function fire(s, b, dt) {
  const k = b.type,
    t = towers[k],
    r = rangeOf(b, s.board ?? maps[s.map]);
  if (b.hex > 0) {
    b.hex -= dt;
    if (b.hex > 1e-8 && !guarded(s, b)) return;
    clearHex(s, b);
  }
  b.cd -= dt * (maps[s.map].fireRate?.(s, b) ?? 1);
  if(s.realm && has(s.players.find(p=>p.id===b.owner),3)) b.cd-=dt*.12;
  if (reclaimed(s, b)) b.cd -= dt;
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
  if (k === 22 && b.hp < b.max) {
    const regen = signature ? 36 : 12;
    b.regen = (b.regen || 0) + regen * dt;
    const n = Math.floor(b.regen);
    heal(b, n);
    b.regen -= n;
  }
  if (!summons(k) && !b.pet && b.cd > 0) return;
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

  if (summons(k)) {
    command(s, b, p, dt, r, dmg);
    return;
  }
  const petTarget = b.pet ? pursuit(s, b, r, dt) : null;
  if (b.cd > 0) return;
  if (b.pet && !petTarget) return;
  let candidates = s.enemies;
  if (s.screens)
    candidates = candidates.filter((e) => maps[s.map].visible(s, b, e));
  if (directFire(k))
    candidates = candidates.filter(
      (v) =>
        v.type === 7 || (distance(b, v) < r && clearShot(maps[s.map], b, v)),
    );
  if (directional(k))
    candidates = candidates.filter(
      (v) =>
        (k === 4 && v.type === 7) || inArc(k, b.heading, v.x - b.x, v.z - b.z),
    );
  if (k === 2)
    candidates = candidates
      .filter((v) => v.hp > 0 && distance(b, v) < r)
      .sort((a, b) => b.max - a.max);
  const link = k === 9 && partner(s.builds, b, r);
  if (k === 9) {
    // The beam can be quiet while enemies approach. Each end covers
    // one nearby target, but only crossings receive the full sweep.
    const crossing = [];
    let zap,
      closest = Infinity;
    for (const v of candidates) {
      if (v.hp <= 0) continue;
      if (!link ? distance(b, v) < 2 : onBeam(b, link, v)) crossing.push(v);
      else if (link && onBeam(b, link, v, arcReach)) {
        const d = distance(b, v);
        if (d < closest) {
          closest = d;
          zap = v;
        }
      }
    }
    if (zap) crossing.push(zap);
    candidates = crossing;
  }
  if (maps[s.map].bridge && (isTrap(k) || isBarrier(k) || k === 5))
    candidates = candidates.filter((v) => !separateLevels(maps[s.map], b, v));
  if (groundOnly.has(k)) candidates = candidates.filter((e) => e.type !== 7);
  // Only the Trebuchet's impact point has a minimum range.
  const pool =
    k === 16
      ? candidates.filter((v) => distance(b, v) >= CATAPULT_MIN_RANGE)
      : candidates;
  let e = petTarget;
  if (!b.pet) {
    if (k === 2 || k === 9) e = urgent(s, pool, b, r) ?? candidates[0];
    else if (b.priority) e = preferred(s, b, pool, r);
    else {
      e = urgent(s, pool, b, r);
      if (k === 18)
        e ??= pool.find(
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
  if (!e && k === 10) {
    b.idle = (b.idle || 0) + dt;
    if (b.idle >= defenseInterval(b)) {
      b.reserve = Math.min(3, (b.reserve || 0) + 1);
      b.idle = 0;
    }
    return;
  }
  if (k === 10) b.idle = 0;
  if (!e && k !== 20) return;
  if (isTrap(k)) b.hp = Math.max(0, b.hp - trapWear);
  if (k === 2) b.target = e?.id;
  if (e && !directional(k)) b.angle = aim(b, e);
  b.cd = defenseInterval(b) * (flooded(s, b) ? 1.6 : 1);
  if (k === 4 && e.type === 7) dmg *= 1.15;
  if (k === 0) dmg *= 1 + (0.6 * Math.max(0, distance(e, b) - 3)) / (r - 3);
  drill(s, b, p, e, dmg, pool);
  if (k === 20) {
    const amount = Math.round(14 * (1 + 0.35 * (b.level - 1)));
    mendNearby(s, b, r, signature ? 3 : 1, amount);
    const cursed = nearest(
      s.builds.filter((v) => v.hex > 0),
      b,
      r,
    );
    if (cursed) clearHex(s, cursed);
    for (const ally of s.players)
      if (!ally.offline && !ally.dead && distance(ally, b) < r)
        heal(ally, amount);
    return;
  }
  if (impactDelay[k]) {
    const center = k === 5 ? b : e;
    const radius =
      k === 5
        ? r
        : k === 16
          ? 3.35
          : p?.hero === 2 && p.spec === 6
            ? 3.6
            : 2.95;
    s.marks.push({
      kind: 12,
      source: b.id,
      x: center.x,
      z: center.z,
      r: radius,
      warning: impactDelay[k],
      dmg,
      defense: b,
      victim: e.id,
    });
    return;
  }
  if (k === 2) {
    if (!(e.huntedUntil > s.time)) e.hunted = 0;
    e.huntCap = signature ? 9 : 6;
    e.huntedUntil = s.time + 2;
    effect(s, b, 0xffca57, 0, e);
    hit(s, p, e, dmg, false, b);
    return;
  }
  if (k === 9) {
    if (link) effect(s, b, 0xc884ff, 0, link);
    else effect(s, b, 0xc884ff, 2);
    for (const v of candidates) {
      const crossing = link && onBeam(b, link, v);
      if (link && !crossing) effect(s, b, 0xc884ff, 0, v);
      hit(
        s,
        p,
        v,
        dmg *
          (crossing ? 2.5 : link ? 1.25 : 0.5) *
          (signature && v.burn > 0 ? 2 : 1),
        false,
        b,
      );
    }
    return;
  }
  if (k === 1 || k === 15) {
    for (const v of candidates)
      if (v.hp > 0 && distance(v, b) < r) {
        if (k === 15 && signature) v.slow = Math.max(v.slow, 1.6);
        effect(s, b, k === 1 ? 0xffca57 : 0xff9483, 0, v);
        hit(s, p, v, dmg * (signature && k === 1 ? 1.4 : 1), false, b);
      }
    return;
  }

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
      if (e.root > 0 || e.pinnedUntil > s.time) dmg *= 1.3;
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
    } else if (k === 26) {
      effect(s, e, 0x9afb42, 2);
      for (const v of candidates)
        if (distance(e, v) < 2) v.acid = Math.max(v.acid || 0, 2);
    }
  }
  if (k >= 26) {
    if (k === 26) {
      effect(s, b, t.tint, 0, e);
      hit(s, p, e, dmg * 0.5, false, b);
      s.marks.push({
        kind: 13,
        x: e.x,
        z: e.z,
        r: 2.15,
        source: b.id,
        defense: b,
        dmg,
        warning: 1.4,
        pulse: 0,
      });
      return;
    }
    const lob = k === 27 || k === 30;
    const center = lob ? e : b;
    const radius = lob ? (k === 30 ? 3 : 2) : r;
    if (lob) effect(s, b, t.tint, 0, e);
    if (k !== 28) effect(s, center, t.tint, radius);
    const explosions = [];
    for (const v of candidates) {
      if (v.hp <= 0 || distance(v, center) >= radius) continue;
      const igniting = v.oil > 0;
      if (k === 30 && (coated(v) || v.burn > 0 || v.venomUntil > s.time))
        explosions.push(v);
      if (k === 27) breakPlate(s, v);
      if (signature && k === 29) v.acid = Math.max(v.acid || 0, 2);
      if (k === 28) {
        effect(s, b, t.tint, 0, v);
        if (igniting) {
          const fire = s.marks.find(
            (m) => m.kind === 14 && m.source === b.id && distance(m, v) < 1.9,
          );
          if (fire) fire.warning = 2.4;
          else if (
            s.marks.filter((m) => m.kind === 14 && m.source === b.id).length < 3
          )
            s.marks.push({
              kind: 14,
              source: b.id,
              defense: b,
              dmg,
              x: v.x,
              z: v.z,
              r: 1.95,
              warning: 2.4,
              pulse: 0,
            });
        }
      }
      react(s, p, v, dmg, k === 27 ? 0 : k === 29 ? 1 : 2, b);
      if (signature && k === 27) {
        v.acid = Math.max(v.acid, 4);
        v.slow = Math.max(v.slow, 1.25);
      }
      if (signature && k === 28 && !igniting) oil(v, 3);
    }
    // Cap secondary explosions. The secondary hit cannot trigger another.
    for (const origin of explosions.slice(0, 3)) {
      effect(s, origin, 0xff8c38, 1.85);
      for (const v of candidates)
        if (distance(origin, v) < 1.85) hit(s, p, v, dmg * 0.32, false, b);
    }
    return;
  }
  if (k >= 13) {
    if (k === 14) {
      if (signature) e.markUntil = Math.max(e.markUntil || 0, s.time + 2);
      effect(s, b.pet, t.tint, 0, e);
      hit(s, p, e, dmg * (e.type === 7 ? 1.5 : 1), false, b);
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
    } else fieldPulse(s, b, p, candidates, r, dmg);
    return;
  }
  if ([6, 11, 12].includes(k)) {
    if (k === 11 && signature) mendNearby(s, b, r, 1, 18);
    effect(s, b, k === 11 ? 0x53ff99 : k === 6 ? 0xffcc55 : 0x68eaff, r);
    for (const v of candidates)
      if (v.hp > 0 && distance(v, b) < r) {
        if (signature && k === 6) stagger(v, 0.55);
        if (k === 12) {
          v.frost = v.frostUntil > s.time ? Math.min(3, v.frost + 1) : 1;
          v.frostUntil = s.time + 1.55;
          v.slow = Math.max(v.slow, 1.45);
        }
        const chill = k === 11 && v.slow > 0;
        const extra = chill && v.frostUntil > s.time ? v.frost - 1 : 0;
        hit(
          s,
          p,
          v,
          chill ? dmg * (1.65 + 0.45 * extra) : dmg,
          false,
          b,
          extra ? 0x68eaff : 0,
        );
      }
  } else {
    if (k === 10 && b.reserve) {
      while (b.reserve > 0) {
        const extra = nearest(candidates, b, r);
        if (!extra) break;
        b.reserve--;
        effect(s, b, 0x99ffee, 0, extra);
        hit(s, p, extra, dmg, false, b);
      }
    }
    effect(s, b, 0x99ffee, 0, e);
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
  const kind = encounters[maps[s.map].theme ?? s.map].kind;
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
      effect(s, e, RAM_LAUNCH, 1.4);
    }
    return false;
  }
  if (e.type !== HEXER) return false;
  if (!e.committed && e.stun <= 0) {
    const b = nearest(
      s.builds.filter(
        (b) => !isBarrier(b.type) && attackable(b) && !b.delay && !b.hex,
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
const blocker = (b) => isBarrier(b.type) || b.type === 22;

export function roadTime(s, route) {
  const m = s.board ?? maps[s.map],
    d = m.remaining[route][0];
  const outer = m.marchPace ? Math.max(0, d - approach) : 0;
  const speed =
    (1.65 + 0.075 * Math.min(18, waveTier(s))) *
    (rushAgreed(s) ? rushSpeed : 1);
  return (d - outer + outer / (m.marchPace ?? 1)) / speed;
}
function march(s, e, dt, near, banners) {
  if (s.watch) e.attackingSite = false;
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
  e.cd -= dt;
  e.stun -= dt;
  if (e.recovery > 0) e.recovery -= dt;
  if (e.exposed > 0) e.exposed -= dt;
  e.pulse -= dt;
  if (e.venomUntil > s.time && !(e.venomTick > s.time)) {
    e.venomTick = s.time + 0.5;
    hit(s, null, e, e.venomHit * (0.34 + 0.19 * e.venom), false, e.venomSource);
  }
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
    !(s.realm && !s.left && s.time>100) &&
    e.pulse <= 0 &&
    s.enemies.some((v) => v.hp > 0 && v.hp < v.max && distance(e, v) < 4)
  ) {
    e.pulse = e.formation === "attrition" ? 2 : 3;
    effect(s, e, 0x5fff94, 4);
    // Holding a pulse until damage lands makes the first heal reliable.
    // Leave a lone defender time to switch targets while covering the boss.
    const fraction = s.players.length === 1 ? 0.1 : 0.14;
    for (const v of s.enemies)
      if (v.hp > 0 && distance(e, v) < 4) {
        let boost = 1;
        if (advanced(s)) {
          if (v.healedUntil > s.time) continue;
          v.healedUntil = s.time + 1.5;
          if (v.acid > 0 || v.burn > 0) boost = 0.25;
          else if (v.type === 2) boost = 1.5;
        }
        v.hp = Math.min(v.max, v.hp + Math.ceil(v.max * fraction * boost));
      }
  }
  let target;
  if (k !== 6 && k !== 7) {
    let nearby =
      maps[s.map].bridge && k !== 4
        ? near(e).filter((b) => !separateLevels(maps[s.map], b, e))
        : near(e);
    if (s.screens) nearby = nearby.filter((b) => maps[s.map].visible(s, e, b));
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
    // A screen needs to be on the attacker's road, not behind the tower.
    if (k === 4 && advanced(s) && !target)
      target = nearest(
        nearby.filter((b) => blocker(b) && !separateLevels(maps[s.map], b, e)),
        e,
        2.6,
      );
    if (k === 4 && !target)
      target = nearby
        .filter((t) => distance(t, e) < 3.6 && t.hp > 0)
        .sort((a, b) => b.spent - a.spent)[0];
    target ??=
      nearest(nearby.filter(blocker), e, 1.72) ||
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
  if (!target && distance(objective, e) < (k === 8 ? 4.8 : 1.65))
    target = objective;
  if (target) {
    if (s.watch && target === objective) e.attackingSite = true;
    e.angle = aim(e, target);
    if (e.cd <= 0) {
      e.cd = k === 3 && e.stage === 3 ? 0.65 : 1;
      if (k === 8 || k === 4) effect(s, e, 0xff4555, 0, target);
      const blocked = e.rushing && (target.hero === 1 || blocker(target));
      const contact = blocked ? RAM_BLOCK : e.rushing ? RAM_HIT : 0xff4834;
      effect(s, target, contact, 0.8).attacker = e.id;
      if (blocker(target)) {
        breakPlate(s, e);
        if (advanced(s) && k !== 3 && distance(target, e) <= 2.6) {
          e.pinnedUntil = s.time + 1.25;
          effect(s, e, 0xffcf72, 0.85);
        }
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
        if (blocked) {
          damage = 0;
          stagger(e, 1.6);
          effect(s, e, 0x6fffd4, 1.6);
        } else damage *= 2;
      }
      if (damage) {
        hurt(s, target, damage, e);
        if (target === objective) maps[s.map].onLeak?.(s, e);
      }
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
  let speed = e.speed;
  if(s.realm && !s.left && s.time>100) speed*=1.35;
  if(s.realm?.hazard===1 && !e.engaged && k!==7)speed*=1.55;
  if(s.realm?.patron===2 && s.realm.aura && k!==3 && distance(e,s.realm.aura)<9)speed*=1.35;
  if (e.escort) {
    const leader = s.enemies.find((v) => v.id === e.escort);
    if (
      !leader ||
      leader.hp < leader.max ||
      leader.engaged ||
      leader.committed ||
      leader.route !== e.route ||
      distance(leader, objective) < 12
    )
      delete e.escort;
    else speed = Math.min(speed, leader.speed);
  }
  const stride =
    dt *
    (maps[s.map].roadSpeed?.(e) ?? 1) *
    speed *
    (e.formation === "split" && k === 7 && !(e.slow > 0) ? 1.3 : 1) *
    (s.map === 2 && e.route >= 3 && e.route <= 4 && s.diversion?.until > s.time
      ? 1.45
      : 1) *
    (s.mode >= 1 && s.mode <= 2 && e.type === 4 && e.hp < e.max / 2
      ? 1.55
      : 1) *
    marchBonus *
    (k === 5 ? escortPace(s, e) : 1) *
    (k === 1 && advanced(s) && !(e.slow > 0) && distance(e, objective) < 8
      ? 1.5
      : 1) *
    (e.rushing ? 2.65 : 1) *
    (e.elite === 1 && e.hp < e.max / 2 ? 1.65 : 1) *
    (rally ? 1.18 : 1) *
    (e.slow > 0
      ? 0.48 - (e.frostUntil > s.time ? (e.frost - 1) * 0.075 : 0)
      : 1) *
    (e.stage === 3 ? 1.6 : 1);
  // Spend the whole tick's travel budget, carrying the remainder around
  // bends. This keeps tight corners from acting like invisible slows.
  const map = s.board ?? maps[s.map];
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
    if (m.kind === 13 || m.kind === 14) {
      m.pulse -= dt;
      if (m.pulse > 0) continue;
      m.pulse = 0.5;
      const b = m.defense;
      for (const e of s.enemies)
        if (e.hp > 0 && distance(e, m) < m.r) {
          if (m.kind === 13) {
            e.venom = e.venomUntil > s.time ? Math.min(3, e.venom + 1) : 1;
            e.venomUntil = s.time + 1.6;
            e.venomSource = b;
            e.venomHit = m.dmg;
            if (b.branch === 3) e.acid = Math.max(e.acid || 0, 2);
          } else {
            e.burn = Math.max(e.burn, 0.65);
            e.burnSource = b;
            hit(s, null, e, m.dmg * 0.65, false, b);
          }
        }
      continue;
    }
    if (m.kind === 12) {
      if (m.warning > 0) continue;
      const b = m.defense,
        p = s.players.find((v) => v.id === b.owner),
        k = b.type;
      if (k === 5 && (b.hp <= 0 || b.hex > 0)) continue;
      effect(s, m, k === 8 ? 0xff6526 : k === 5 ? HAMMER_SLAM : 0xffbc57, m.r);
      const victims = s.enemies.filter(
        (e) =>
          e.hp > 0 &&
          distance(e, m) < m.r &&
          (k === 8 || e.type !== 7) &&
          (k !== 5 || !separateLevels(maps[s.map], b, e)),
      );
      for (const v of victims) {
        if (k === 8) {
          v.burn = 2;
          v.burnSource = b;
        }
        if (k === 5) {
          breakPlate(s, v);
          stagger(v, 0.65);
          if (advanced(s))
            v.pinnedUntil = Math.max(v.pinnedUntil || 0, s.time + 1.25);
        }
        if (k === 16 && b.branch === 3) stagger(v, 0.7);
        const bonus =
          b.branch === 3
            ? k === 8 && v.id === m.victim
              ? 2
              : k === 5 && victims.length >= 3
                ? 1.75
                : 1
            : 1;
        const crushed = k === 8 && v.gravityUntil > s.time;
        hit(
          s,
          p,
          v,
          m.dmg * bonus * (crushed ? 1.75 : 1),
          false,
          b,
          crushed ? 0xc884ff : 0,
        );
      }
      continue;
    }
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
  if (s.phase === "Build") { maps[s.map].buildStep?.(s); return; }
  s.time += dt;
  maps[s.map].updateStage?.(s, hit, dt);
  if(s.realm)realmTick(s,dt);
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
  const defenders = s.builds.filter(attackable);
  for (const b of s.builds)
    if (b.troops && b.hp > 0 && !b.hex)
      for (const u of b.troops) if (u.hp > 0) defenders.push(u);
  const near = indexDefenses(defenders);
  const banners = s.enemies.filter((e) => e.type === HERALD);
  for (const e of s.enemies) {
    if (e.hp > 0) march(s, e, dt, near, banners);
    if (e.marked && !s.hunt) {
      if (distance(e, objectiveFor(s, e)) <= huntRadius) s.hunt = -1;
      else if (e.hp <= 0) s.hunt = 1;
    }
    if (e.hp <= 0) {
      if(s.realm?.hazard===3 && !e.shade && e.type!==3 && e.id%3===0){
        e.shade=true;e.hp=Math.ceil(e.max*.22);e.stun=.6;e.burn=0;
        effect(s,e,0xd183ff,2);continue;
      }
      if (
        maps[s.map].trial === "roundhouse" &&
        e.route === 3 &&
        e.index < maps[s.map].paths[3].length - 1 &&
        (s.watch.salvaged ?? 0) < 6
      ) {
        s.watch.salvaged = (s.watch.salvaged ?? 0) + 1;
        earn(s, 6);
        payoff(s, e, "Siding salvage · +" + s.watch.salvaged * 6 + " gold", 0xffce52);
      }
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
      raiseFallen(s, e);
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
    if (s.watch) s.watch.lost = { type: b.type, x: b.x, z: b.z };
    if (b.funding) returnFunding(s, b);
    removeDefense(s, b);
  }
  if (s.round) s.round.lost += before - s.builds.length;
  s.drops = s.drops.filter((d) => d.value);
  const defeated = maps[s.map].defeated?.(s) ?? maps[s.map].sites.some((site) => s[site.key] === 0);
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
    maps[s.map].endWave?.(s);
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
      delete b.troops;
      delete b.idle;
      delete b.reserve;
      delete b.hex;
      b.target = b.focus = undefined;
      if (b.pet) b.pet = { x: b.x, z: b.z };
    }
    s.engine = null;
    s.diversion = s.diversion?.auto ? armedSwitch(true) : null;
    s.time = 0;
    delete s.scrambleUntil;
    s.beacons = [0, 0];
    s.ash = 5;
    const won = s.wave === waveCount(s) && s.mode !== 3;
    if (!won && !s.realm && s.campaign && !s.mode && !s.night) {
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
      if (!s.night && s.realm?.kind!=="long") {
        p.reward = { ...loot(s.wave, s.mode, s.realm?.origin ?? s.map), wave: s.wave };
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
      if (bounty && p.reward) p.reward.bounty = huntShards(s.mode);
      // Only participants receiving a victory reward can earn personal credit.
      if (cleared && p.reward) {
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
