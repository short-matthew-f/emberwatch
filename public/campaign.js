import {
  layout,
  validLayout,
  bonuses,
  validPattern,
  eligible,
  dropPattern,
  learn,
} from "./sets.js";
import { activeArt, runeLevel, validRune } from "./arts.js";
import { validTechnique, renown } from "./watch.js";
import { validSpec, rootOf, mastered } from "./paths.js";
import { storeDrop, statCaps, relicId, relics, packSize } from "./forge.js";
export const heroes = [
  {
    name: "Ranger",
    role: "Marksman",
    skill: "Arrow storm",
    ability: "Rain arrows over nearby foes",
    style: "High crit chance. Every third hit pierces a line.",
    hp: 120,
    reach: 10,
    delay: 0.27,
    power: 29,
    kit: [0, 1, 2, 3, 13, 14],
    color: 0xffb347,
  },
  {
    name: "Warden",
    role: "Vanguard",
    skill: "Earthshatter",
    ability: "Stun enemies and gain armor",
    style: "Sweep whole groups in melee. Resist 35% of damage.",
    hp: 220,
    reach: 4.4,
    delay: 0.42,
    power: 50,
    kit: [4, 5, 6, 3, 15, 16],
    color: 0x77bcff,
  },
  {
    name: "Arcanist",
    role: "Spellcaster",
    skill: "Meteor shower",
    ability: "Ignite enemies across the field",
    style: "Chain to three foes or hit a lone target harder.",
    hp: 95,
    reach: 8.5,
    delay: 0.52,
    power: 34,
    kit: [7, 8, 9, 3, 17, 18],
    color: 0xd682ff,
  },
  {
    name: "Mystic",
    role: "Support",
    skill: "Time freeze",
    ability: "Freeze the horde and heal allies",
    style: "Heal nearby allies. Deal +30% to slowed or stunned foes.",
    hp: 135,
    reach: 9.5,
    delay: 0.36,
    power: 29,
    kit: [10, 11, 12, 3, 19, 20],
    color: 0x75ffc7,
  },

  {
    name: "Summoner",
    role: "Soulbinder",
    skill: "Raise legion",
    ability: "Summon three skeletons for 6s. Ping to direct them",
    style: "Nearby kills empower your next legion. Store up to 3 souls.",
    hp: 120,
    reach: 9,
    delay: 0.34,
    power: 32,
    kit: [21, 22, 23, 3, 24, 25],
    color: 0x63daff,
  },
  {
    name: "Alchemist",
    role: "Brewer",
    skill: "Catalyst",
    ability: "Blast foes. Acid or oil doubles damage",
    style: "Throw acid, oil and fire in turn. Fire ignites oil.",
    hp: 115,
    reach: 8.5,
    delay: 0.42,
    power: 36,
    kit: [26, 27, 28, 3, 29, 30],
    color: 0xb8ef4a,
  },
];
export const slots = ["Weapon", "Helm", "Armor", "Boots", "Charm"],
  qualities = ["Common", "Fine", "Rare", "Epic", "Legendary"],
  affixes = [
    "Hero damage",
    "Tower damage",
    "Vitality",
    "Attack speed",
    "Critical chance",
  ];
export const talents = ["Valor", "Craft", "Spirit"];
export const settings = ["Adventure", "Veteran", "Nightmare", "Endless"];
const lanes = (left, mid, approach = [[0, 6]]) => {
  const right = left.map(([x, z]) => [-x, z]);
  return [left, mid, right].map((path) => [...path, ...approach]);
};
export const maps = [
  {
    name: "Emberfall Keep",
    desc: "Hold the crossroads above the crystal courtyard.",
    boss: "The Hollow King",
    tint: "#cf7434",
    base: 0x7eab59,
    road: 0xd6af76,
    paths: lanes(
      [
        [-19, -6],
        [-12, -6],
        [-9, 1],
        [-5, 3],
      ],
      [
        [0, -13],
        [0, -6],
        [0, 0],
      ],
      [
        [0, 3.5],
        [0, 9.25],
      ],
    ),
  },
  {
    name: "Hollow Mines",
    desc: "Defend the switchbacks. Saboteurs hunt your defenses.",
    boss: "Deepstone Tyrant",
    tint: "#bd85ff",
    base: 0x625770,
    road: 0xae8674,
    paths: lanes(
      [
        [-19, -6],
        [-11, -6],
        [-11, 5],
        [-5, 5],
        [-5, 0],
      ],
      [
        [0, -13],
        [0, -4],
        [5, -4],
        [5, 0],
      ],
    ),
  },
  {
    name: "Frostspire Pass",
    desc: "Icy winds slow movement beyond the river crossing.",
    boss: "The Winter Maw",
    tint: "#7deaff",
    base: 0xb3d2e4,
    road: 0x719ac4,
    paths: lanes(
      [
        [-19, -6],
        [-15, -6],
        [-9, -1],
        [0, -1],
      ],
      [
        [0, -13],
        [0, -8],
        [-5, -5],
        [0, -1],
      ],
    ),
  },
  {
    name: "Sunken Citadel",
    desc: "At high tide the lower courtyards flood. Towers near water fire more slowly.",
    boss: "The Drowned Crown",
    tint: "#4eead5",
    base: 0x419386,
    road: 0xc9b384,
    paths: lanes(
      [
        [-19, -6],
        [-14, 2],
        [-10, 8],
        [-4, 8],
      ],
      [
        [0, -13],
        [0, -6],
        [-4, -2],
        [0, 2],
      ],
    ),
  },
  {
    name: "Skyreach Temple",
    desc: "Wyverns fly straight to the crystal. Bring ranged support.",
    boss: "Stormwing",
    tint: "#ffda92",
    base: 0xa8a884,
    road: 0xe9ce98,
    paths: lanes(
      [
        [-19, -6],
        [-10, -1],
        [-7, -7],
        [0, 0],
      ],
      [
        [0, -13],
        [0, 0],
      ],
    ),
  },
  {
    name: "The Ashen Crown",
    desc: "Defend both crystals. Dodge falling embers and face two bosses.",
    boss: "Ashen Sovereign",
    tint: "#ff6947",
    base: 0x70434b,
    road: 0xbc6146,
    paths: lanes(
      [
        [-19, -6],
        [-11, -6],
        [-6, -2],
        [-8, 5],
        [-5, 5],
      ],
      [
        [0, -13],
        [0, 1],
      ],
    ),
  },
];
maps[5].paths[0].pop();
maps[5].ward = { x: -5, z: 5 };
// A route can share an entrance with another route. The fourth road is
// the western branch of the center gate, used by every other center spawn.
const mirrored = (road) => road.map(([x, z]) => [x === 0 ? 0 : -x, z]);
const westVale = [
  [-31, -6],
  [-24, -6],
  [-21, 3],
  [-13, 5],
  [-8, 9],
  [0, 12],
  [0, 15],
];
const valeFork = [
  [0, -20],
  [0, -12],
  [9, -8],
  [13, -3],
  [13, 5],
  [8, 9],
  [0, 12],
  [0, 15],
];
const westMoon = [
  [-36, -6],
  [-29, -6],
  [-26, -12],
  [-20, -12],
  [-21, -3],
  [-16, 3],
  [-16, 14],
];
const moonFork = [
  [0, -23],
  [0, -15],
  [8, -10],
  [9, -1],
  [16, 3],
  [16, 14],
];
maps.push(
  {
    name: "Sunfall Vale",
    desc: "Large · Branching roads meet at one crystal. Hold the two sun beacons for bonus gold.",
    boss: "The Gilded Hart",
    tint: "#efb950",
    base: 0xb6a652,
    road: 0xe8be83,
    halfX: 31,
    halfZ: 20,
    paths: [westVale, valeFork, mirrored(westVale), mirrored(valeFork)],
    beacons: true,
    jumps: [
      { x: -16, z: 0, name: "West" },
      { x: 16, z: 0, name: "East" },
    ],
    dummy: { x: 4, z: 14 },
  },
  {
    name: "Moonrift Bastion",
    desc: "Large · Guard two distant crystals. Jump between them with Z and E, even solo.",
    boss: "The Starless Twins",
    tint: "#a694ff",
    base: 0x53658a,
    road: 0xa3a1c3,
    halfX: 36,
    halfZ: 23,
    paths: [westMoon, moonFork, mirrored(westMoon), mirrored(moonFork)],
    ward: { x: -16, z: 14 },
    jumps: [
      { x: -16, z: 11, name: "Ward" },
      { x: 16, z: 11, name: "Crystal" },
    ],
    dummy: { x: 20, z: 14 },
  },
);
// The end of the center road is the same objective in the simulation and renderer.
for (const map of maps) {
  map.halfX ??= 19;
  map.halfZ ??= 13;
  const [x, z] = map.paths[1].at(-1);
  map.core = { x, z };
}
export function profile() {
  return {
    xp: 0,
    shards: 0,
    spec: 0,
    gear: [null, null, null, null, null],
    bag: [],
    tree: [0, 0, 0],
    best: 0,
  };
}
export const level = (xp) => Math.min(30, 1 + Math.floor(xp / 100));
export function stats(save) {
  const values = [0, 0, 0, 0, 0];
  for (const item of save.gear) if (item) values[item.stat] += item.value;
  values[0] += save.tree[0] * 4;
  values[1] += save.tree[1] * 4;
  values[2] += save.tree[2] * 6;
  return values;
}
export function effectiveStats(save) {
  return stats(save).map((value, i) => Math.min(statCaps[i], value));
}
export function comparison(save, item) {
  const current = effectiveStats(save);
  const gear = save.gear.slice();
  gear[item.slot] = item;
  return effectiveStats({ ...save, gear }).map(
    (value, i) => value - current[i],
  );
}
export const itemName = (item, h) =>
  item.boss
    ? relicId(item)
      ? relics[relicId(item)].name
      : [
          "Sunfang",
          "Kingsguard",
          "Nightfall",
          "Heartwood",
          "Gravetide",
          "Dawnfire",
        ][h]
    : ["Pine", "Moon", "Storm", "Dawn", "Ember"][item.rarity] +
      " " +
      (item.slot === 0
        ? ["Bow", "Hammer", "Staff", "Wand", "Scepter", "Flask"][h]
        : slots[item.slot]);
export function loot(wave, mode, map) {
  const boss = wave % 6 === 0,
    roll = Math.random() + [0, 0.09, 0.17, 0.06][mode] + map * 0.015;
  const rarity = boss
    ? 4
    : roll > 0.996
      ? 4
      : roll > 0.91
        ? 3
        : roll > 0.68
          ? 2
          : roll > 0.36
            ? 1
            : 0;
  const slot = boss ? 0 : Math.floor(Math.random() * 5);
  const stat = boss ? 0 : Math.floor(Math.random() * 5);
  // The fractional part is independent of the integer bonus. Retain the
  // existing number of RNG draws so seeded waves and gear stay comparable.
  const qualityRoll = Math.random() * 3;
  return {
    slot,
    stat,
    rarity,
    boss,
    ...(boss ? { origin: map } : {}),
    ...(slot && rarity ? { pattern: dropPattern(map, qualityRoll % 1) } : {}),
    value:
      3 +
      rarity * 3 +
      Math.floor(qualityRoll) +
      Math.min(8, Math.floor(wave / 3)),
    xp: 30 + 5 * wave + mode * 5,
  };
}
export function grant(save, reward, wave) {
  const before = renown(save.xp);
  save.xp += reward.xp;
  save.shards =
    (save.shards ?? 0) + (reward.bounty ?? 0) + 6 * (renown(save.xp) - before);
  save.best = Math.max(save.best, wave);
  const { xp, wave: waveNumber, clear, bounty, ...item } = reward;
  learn(save, item);
  return storeDrop(save, item);
}
export const kit = (h, save) => ({
  hero: h,
  stats: stats(save),
  setCode: layout(save.gear),
  art: activeArt(save.art, level(save.xp)),
  rune: level(save.xp) >= runeLevel ? validRune(save.gear[4]?.rune) : 0,
  technique: validTechnique(save.technique, level(save.xp)),
  level: level(save.xp),
  spec: validSpec(save.spec, level(save.xp)),
  relic: !!save.gear[0]?.boss,
  origin: relicId(save.gear[0]) ?? 0,
});
export function outfit(p, load = {}) {
  if (p.hero !== load?.hero) {
    p.shots = 0;
    delete p.legion;
    delete p.essence;
  }
  p.hero = Number.isInteger(load?.hero) && heroes[load.hero] ? load.hero : 0;
  p.level = Math.max(1, Math.min(30, load?.level | 0));
  p.setCode = validLayout(load?.setCode);
  p.sets = bonuses(p.setCode, p.level);
  p.volley = p.overdrive = p.cycle = 0;
  p.art = activeArt(load?.art, p.level);
  p.rune = p.level >= runeLevel ? validRune(load?.rune) : 0;
  p.artTime = 0;
  p.technique = validTechnique(load?.technique, p.level);
  p.spec = validSpec(load?.spec, p.level);
  p.path = rootOf(p.spec);
  p.mastered = mastered(p.spec, p.level);
  p.bonus = Array.from({ length: 5 }, (_, i) =>
    Math.max(0, Math.min(statCaps[i], load?.stats?.[i] | 0)),
  );
  p.relic = load?.relic === true;
  p.origin =
    p.relic && Number.isInteger(load.origin) && relics[load.origin]
      ? load.origin
      : 0;
  p.hp = p.max = Math.round(heroes[p.hero].hp * (1 + p.bonus[2] / 100));
}

// Transfer only gameplay data. Ignore any additional fields in an imported file.
export function restore(text) {
  const data = JSON.parse(text);
  if (
    data?.version !== 1 ||
    !Array.isArray(data.heroes) ||
    ![4, heroes.length].includes(data.heroes.length)
  )
    throw Error("Unrecognized save");
  function n(v, max = 100000000) {
    if (!Number.isInteger(v) || v < 0 || v > max)
      throw Error("Invalid level or stat");
    return v;
  }
  function item(v) {
    return {
      slot: n(v.slot, 4),
      stat: n(v.stat, 4),
      value: n(v.value, 25),
      rarity: n(v.rarity, 4),
      boss: v.boss === true,
      ...(v.boss === true
        ? { origin: n(v.origin ?? 0, relics.length - 1) }
        : {}),
      ...(eligible(v) && validPattern(v.pattern)
        ? { pattern: v.pattern, ...(v.bound === true ? { bound: true } : {}) }
        : {}),
      ...(v.slot === 4 && validRune(v.rune) ? { rune: v.rune } : {}),
      ...(v.rank !== undefined ? { rank: n(v.rank, 3) } : {}),
      ...(v.locked === true ? { locked: true } : {}),
      ...(v.crafted === true ? { crafted: true } : {}),
    };
  }
  return data.heroes.map((h) => {
    if (
      h.gear?.length !== 5 ||
      h.tree?.length !== 3 ||
      !Array.isArray(h.bag) ||
      h.bag.length > packSize
    )
      throw Error("Invalid inventory");
    let tree = h.tree.map((x) => n(x, 10)),
      xp = n(h.xp);
    if (tree.reduce((a, b) => a + b, 0) > level(xp) - 1)
      throw Error("Too many talent points");
    const spec = h.spec ?? 0;
    if (spec !== validSpec(spec, level(xp)))
      throw Error("Invalid specialization");
    return {
      xp,
      spec,
      ...(h.art && activeArt(h.art, level(xp)) === h.art ? { art: h.art } : {}),
      ...(validTechnique(h.technique, level(xp))
        ? { technique: h.technique }
        : {}),
      ...(h.patterns ? { patterns: n(h.patterns, 7) } : {}),
      best: n(h.best),
      shards: n(h.shards ?? 0),
      tree,
      bag: h.bag.map(item),
      gear: h.gear.map((v, i) => {
        if (v === null) return null;
        if (v.slot !== i) throw Error("Invalid slot");
        return item(v);
      }),
    };
  });
}
