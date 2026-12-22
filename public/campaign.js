import { bossWave } from "./waves.js";
import { addDiversion } from "./diversions.js";
import { landscape, bendRoad } from "./terrain.js";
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
    role: "Hunter",
    skill: "Arrow storm",
    ability: "Rain arrows over nearby foes",
    style:
      "Mark the biggest threat. Cover long roads with bows and hunt casters yourself.",
    hp: 120,
    reach: 10,
    delay: 0.27,
    power: 29,
    kit: [0, 1, 2, 13, 14],
    color: 0xffb347,
  },
  {
    name: "Warden",
    role: "Engineer",
    skill: "Earthshatter",
    ability: "Stun Brutes, break armor and repair nearby walls",
    style:
      "Hold a choke with iron and pikes. Aim Ballistas down the road to cover flyers.",
    hp: 220,
    reach: 4.9,
    delay: 0.42,
    power: 50,
    kit: [4, 5, 6, 15, 16],
    color: 0x77bcff,
  },
  {
    name: "Arcanist",
    role: "Architect",
    skill: "Meteor shower",
    ability: "Aim or ping a road. Meteor lands after 0.85s",
    style:
      "Link Obelisks across roads. Pull enemies into delayed meteors and chain lightning.",
    hp: 95,
    reach: 8.5,
    delay: 0.52,
    power: 34,
    kit: [7, 8, 9, 17, 18],
    color: 0xd682ff,
  },
  {
    name: "Mystic",
    role: "Timekeeper",
    skill: "Time freeze",
    ability:
      "Freeze foes. Cleanse near you or a ping. Cast by the Crystal to mend it",
    style:
      "Rewind a rush and keep defenses standing. Chill groups for stronger Bell pulses.",
    hp: 135,
    reach: 9.5,
    delay: 0.36,
    power: 29,
    kit: [10, 11, 12, 19, 20],
    color: 0x75ffc7,
  },

  {
    name: "Summoner",
    role: "Commander",
    skill: "Raise legion",
    ability: "Raise skeletons for 6s. Ping to station them for the wave",
    style:
      "Drag from each tower to rally its troops. Stay near kills to collect souls.",
    hp: 120,
    reach: 9,
    delay: 0.34,
    power: 32,
    kit: [21, 22, 23, 24, 25],
    color: 0x63daff,
  },
  {
    name: "Alchemist",
    role: "Chemist",
    skill: "Catalyst",
    ability: "Detonate coated foes, then leave an oil pool. Ping to aim",
    style:
      "Strip armor with acid. Ignite oil and set off chain reactions in poison clouds.",
    hp: 115,
    reach: 8.5,
    delay: 0.42,
    power: 36,
    kit: [26, 27, 28, 29, 30],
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
export const maps = [
  {
    name: "Emberfall Keep",
    desc: "Hold the northern crossroads. Scout the rear gates before moving your defenses.",
    gateNames: ["Left", "Center", "Right", "SW", "South", "SE"],
    boss: "The Hollow King",
    tint: "#cf7434",
    base: 0x7eab59,
    road: 0xd6af76,
    paths: [
      [
        [-36, -7],
        [-29, -7],
        [-24, -4],
        [-21, -7],
        [-18, -3],
        [-14, -6],
        [-10, -3],
        [-9, 1],
        [-5, 3],
        [0, 3.5],
        [0, 9.25],
      ],
      [
        [0, -25],
        [0, -6],
        [0, 0],
        [0, 3.5],
        [0, 9.25],
      ],
      [
        [36, -7],
        [30, -7],
        [26, -4],
        [22, -7],
        [19, -3],
        [15, -6],
        [12, -2],
        [7, 0],
        [5, 3],
        [0, 3.5],
        [0, 9.25],
      ],
      [
        [-32, 13],
        [-27, 13],
        [-26, 6],
        [-15, 6],
        [-11, 11],
        [-8, 11],
        [-5, 8],
        [0, 9.25],
      ],
      [
        [0, 25],
        [0, 19],
        [0, 14],
        [0, 9.25],
      ],
      [
        [32, 13],
        [27, 13],
        [25, 6],
        [15, 6],
        [11, 11],
        [8, 11],
        [5, 8],
        [0, 9.25],
      ],
    ],
  },
  {
    name: "Hollow Mines",
    marchPace: 1.35,
    desc: "Guard the rail cutting, then cover both shafts south of the Crystal. The galleries block direct fire.",
    gateNames: ["Left", "Center", "Right", "SW", "SE"],
    rearFronts: [0, 2],
    boss: "Deepstone Tyrant",
    tint: "#bd85ff",
    base: 0x625770,
    road: 0xae8674,
    paths: [
      [
        [-31, -9],
        [-24, -9],
        [-22, -3],
        [-26, 3],
        [-22, 9],
        [-15, 10],
        [-11, 5],
        [-11, -5],
        [-5, -5],
        [-5, 1],
        [-3, 4],
        [0, 6],
      ],
      [
        [0, -20],
        [0, -15],
        [9, -15],
        [9, -10],
        [1, -7],
        [1, -2],
        [5, 1],
        [0, 6],
      ],
      [
        [31, 10],
        [25, 10],
        [25, -5],
        [20, -10],
        [14, -7],
        [14, 6],
        [7, 10],
        [0, 6],
      ],
      [
        [-34, 16],
        [-27, 16],
        [-20, 20],
        [-13, 19],
        [-10, 15],
        [-5, 15],
        [-1.85, 11.5],
        [-1.4, 8],
        [0, 6],
      ],
      [
        [34, 18],
        [26, 18],
        [22, 14],
        [13, 14],
        [9, 18],
        [8, 10],
        [3, 8],
        [0, 6],
      ],
    ],
  },
  {
    name: "Frostspire Pass",
    desc: "Lower the drawbridge to funnel the center west. The southern ice roads bypass the bridge and meet behind the Crystal.",
    gateNames: ["Left", "Center", "Right", "SW", "SE"],
    rearFronts: [0, 2],
    boss: "The Winter Maw",
    tint: "#7deaff",
    base: 0xb3d2e4,
    road: 0x719ac4,
    paths: [
      [
        [-27, -6],
        [-16, -6],
        [-11, -1],
        [0, -1],
        [0, 6],
      ],
      [
        [0, -25],
        [0, -12],
        [-5, -6],
        [0, -1],
        [0, 6],
      ],
      [
        [27, -6],
        [19, -6],
        [12, -9],
        [8, -4],
        [5, -1],
        [0, -1],
        [0, 6],
      ],
      [
        [-34, 11],
        [-26, 11],
        [-21, 6],
        [-15, 8],
        [-12, 15],
        [-6, 15],
        [-4, 10],
        [0, 6],
      ],
      [
        [34, 12],
        [26, 12],
        [21, 7],
        [16, 8],
        [14, 16],
        [6, 16],
        [4, 10],
        [0, 6],
      ],
    ],
  },
  {
    name: "Sunken Citadel",
    marchPace: 1.35,
    ward: { x: -11, z: 7 },
    desc: "Divert the center east with the floodgate. Leave cover for the western Ward when the southeast causeway opens.",
    gateNames: ["Left", "Center", "Right", "SE"],
    rearFronts: [2],
    boss: "The Drowned Crown",
    tint: "#4eead5",
    base: 0x419386,
    road: 0xc9b384,
    paths: [
      [
        [-36, -10],
        [-31, -10],
        [-25, -16],
        [-18, -16],
        [-16, -10],
        [-24, -4],
        [-24, 5],
        [-16, 10],
        [-11, 7],
      ],
      [
        [0, -25],
        [0, -20],
        [-9, -10],
        [-3, -10],
        [-2, -3],
        [0, 2],
        [0, 6],
      ],
      [
        [36, -3],
        [30, -3],
        [28, -11],
        [25, -16],
        [17, -17],
        [16, -10],
        [24, -7],
        [27, 2],
        [30, 12],
        [23, 18],
        [14, 18],
        [11, 11],
        [5, 9],
        [0, 6],
      ],
      [
        [32, 23],
        [23, 23],
        [12, 23],
        [6, 18],
        [5, 12],
        [0, 6],
      ],
    ],
  },
  {
    name: "Skyreach Temple",
    desc: "Cover both side gates from the teal crosses on the bridge. The north road runs underneath and the southwest stairs bypass it.",
    gateNames: ["Left", "Center", "Right", "SW"],
    rearFronts: [0],
    boss: "Stormwing",
    tint: "#ffda92",
    base: 0xa8a884,
    road: 0xe9ce98,
    paths: [
      [
        [-26, -6],
        [-21, -6],
        [-15, 0],
        [-7, -6],
        [7, -6],
        [14, 0],
        [7, 5],
        [0, 6],
      ],
      [
        [0, -23],
        [0, -11],
        [0, -6],
        [0, 6],
      ],
      [
        [21, 16],
        [21, 12],
        [24, 6],
        [23, -4],
        [18, -5],
        [15, 0],
        [7, -6],
        [-7, -6],
        [-14, 0],
        [-7, 5],
        [0, 6],
      ],
      [
        [-33, 13],
        [-26, 13],
        [-18, 9],
        [-14, 15],
        [-8, 17],
        [-4, 12],
        [0, 6],
      ],
    ],
  },
  {
    name: "The Ashen Crown",
    marchPace: 1.35,
    desc: "The Ward faces the spiral and the southwest gate. Hold the Crystal against the eastern column as well. Expect two bosses.",
    gateNames: ["Left", "Center", "Right", "SW"],
    rearFronts: [0],
    boss: "Ashen Sovereign",
    tint: "#ff6947",
    base: 0x70434b,
    road: 0xbc6146,
    paths: [
      [
        [-37, 7],
        [-31, 7],
        [-28, 15],
        [-21, 15],
        [-18, 9],
        [-23, 1],
        [-21, -7],
        [-15, -10],
        [-10, -6],
        [-6, -2],
        [-9, 2],
        [-12, 6],
      ],
      [
        [0, -26],
        [0, -20],
        [-10, -17],
        [-10, -12],
        [1, -8],
        [5, -3],
        [0, 1],
        [0, 6],
      ],
      [
        [28.74, -4.11],
        [30, -11],
        [25, -17],
        [17, -17],
        [13, -12],
        [22, -6],
        [26, 4],
        [23, 11],
        [14, 14],
        [7, 9],
        [6, 2],
        [0, 2],
        [0, 6],
      ],
      [
        [-33, 22],
        [-25, 22],
        [-16, 24],
        [-5, 21],
        [-9, 13],
        [-12, 6],
      ],
    ],
  },
];

maps[5].twins = true;
maps[5].ward = { x: -12, z: 6 };
// A route can share an entrance with another route. The fourth road is
// the western branch of the center gate, used by every other center spawn.
maps.push(
  {
    name: "Sunfall Vale",
    gateNames: ["Left", "Center", "Right", "SW", "SE"],
    rearFronts: [0, 2],
    marchPace: 1.6,
    ward: { x: -9, z: 8 },
    desc: "North forks between the Ward and Crystal. Watch the orchard trail from the southwest and the lakeshore from the southeast.",
    boss: "The Gilded Hart",
    tint: "#efb950",
    base: 0xb6a652,
    road: 0xe8be83,
    paths: [
      [
        [-52, 13],
        [-47, 13],
        [-40, 13],
        [-39, 5],
        [-43, -4],
        [-37, -11],
        [-30, -9],
        [-29, 3],
        [-24, 12],
        [-18, 14],
        [-13, 7],
        [-9, 8],
      ],
      [
        [0, -29],
        [0, -20],
        [10, -16],
        [10, -7],
        [10, 0],
        [13, 7],
        [7, 9],
        [0, 12],
        [0, 15],
      ],
      [
        [52, -8],
        [46, -8],
        [40, -8],
        [35, -1],
        [35, 6],
        [41, 13],
        [37, 20],
        [24, 20],
        [19, 14],
        [20, 8],
        [13, 7],
        [7, 9],
        [0, 12],
        [0, 15],
      ],
      [
        [0, -29],
        [0, -20],
        [-11, -15],
        [-11, -5],
        [-8, 2],
        [-9, 8],
      ],
      [
        [-44, 27],
        [-36, 27],
        [-28, 31],
        [-20, 26],
        [-15, 22],
        [-15, 14],
        [-8, 12],
        [-9, 8],
      ],
      [
        [48, 28],
        [38, 28],
        [30, 32],
        [22, 26],
        [14, 24],
        [4, 24],
        [1, 20],
        [0, 15],
      ],
    ],
    beacons: true,
    jumps: [
      { x: -16, z: 0, name: "West" },
      { x: 16, z: 0, name: "East" },
    ],
    dummy: { x: 4, z: 14 },
  },
  {
    name: "Moonrift Bastion",
    gateNames: ["Left", "Center", "Right", "SW", "SE", "NE"],
    rearFronts: [0, 1, 2],
    marchPace: 1.6,
    spire: { x: 18, z: -5 },
    twins: true,
    desc: "Three bases, six gates. Jump to the Ward, Crystal or Spire with Z, E or J.",
    boss: "The Starless Twins",
    tint: "#a694ff",
    base: 0x53658a,
    road: 0xa3a1c3,
    paths: [
      [
        [-58, -12],
        [-52, -12],
        [-43, -12],
        [-40, -22],
        [-30, -22],
        [-29, -10],
        [-39, -2],
        [-39, 12],
        [-31, 18],
        [-24, 16],
        [-22, 7],
        [-16, 6],
        [-16, 14],
      ],
      [
        [0, -33],
        [0, -24],
        [12, -20],
        [21, -24],
        [25, -18],
        [21, -10],
        [13, -6],
        [13, 1],
        [16, 6],
        [21, 9],
        [21, 17],
      ],
      [
        [58, 14],
        [52, 14],
        [45, 14],
        [40, 7],
        [43, -4],
        [39, -13],
        [32, -12],
        [30, -4],
        [25, -8],
        [18, -5],
      ],
      [
        [0, -33],
        [0, -24],
        [-13, -21],
        [-20, -17],
        [-19, -10],
        [-13, -5],
        [-13, 1],
        [-16, 6],
        [-16, 14],
      ],
      [
        [-48, 29],
        [-40, 29],
        [-34, 34],
        [-27, 31],
        [-31, 25],
        [-31, 18],
        [-24, 16],
        [-16, 14],
      ],
      [
        [53, 30],
        [44, 30],
        [36, 35],
        [26, 34],
        [24, 29],
        [28, 24],
        [26, 20],
        [21, 17],
      ],
      [
        [50, -28],
        [41, -28],
        [34, -24],
        [34, -19],
        [27, -15],
        [25, -8],
        [18, -5],
      ],
    ],
    ward: { x: -16, z: 14 },
    jumps: [
      { x: -16, z: 11, name: "Ward" },
      { x: 16, z: 11, name: "Crystal" },
      { x: 18, z: -2, name: "Spire" },
    ],
    dummy: { x: 25, z: 17 },
  },
);
// The end of the center road is the same objective in the simulation and renderer.
for (const [id, map] of maps.entries()) {
  landscape(map, id);
  map.paths = map.paths.map((path, route) =>
    bendRoad(
      path,
      map.jumps && route < 4 ? 3 : 1,
      path.length - (id === 0 ? 2 : 1),
    ),
  );
  indexRoads(map, id);
}
export function indexRoads(map, id) {
  // Roads sharing a start use one portal, marker and chronological queue.
  map.entrances = [];
  map.gateForRoute = map.paths.map(([start], route) => {
    let gate = map.entrances.findIndex(
      ({ start: [x, z] }) => start[0] === x && start[1] === z,
    );
    if (gate < 0) gate = map.entrances.push({ start, routes: [] }) - 1;
    map.entrances[gate].routes.push(route);
    return gate;
  });
  addDiversion(map, id);
  map.roads = map.diversion ? [...map.paths, map.diversion.path] : map.paths;
  // The same remaining distance drives targeting, outer-road pace and scouting.
  map.remaining = map.roads.map((path) => {
    const d = Array(path.length).fill(0);
    for (let i = path.length - 2; i >= 0; i--) {
      const [x, z] = path[i],
        [u, v] = path[i + 1];
      d[i] = d[i + 1] + Math.hypot(x - u, z - v);
    }
    return d;
  });
  // Signed offsets fan troops across a road, including east-west roads.
  map.normals = map.roads.map((path) =>
    path.map((_, i) => {
      if (!i || i === path.length - 1) return [0, 0];
      const dx = path[i + 1][0] - path[i - 1][0],
        dz = path[i + 1][1] - path[i - 1][1],
        d = Math.hypot(dx, dz) || 1;
      return [dz / d, -dx / d];
    }),
  );
  const [x, z] = map.paths[map.coreRoute ?? 1].at(-1);
  map.core = { x, z };
  // Road endpoints are the source of truth for ground troops and flyers.
  map.sites = map.objectives ?? [
    { key: "ward", name: "Ward", point: map.ward, max: 850, color: "#ffce7e" },
    {
      key: "hp",
      name: "Crystal",
      point: map.core,
      max: 1000,
      color: "#6ce4ff",
    },
    {
      key: "spire",
      name: "Spire",
      point: map.spire,
      max: 850,
      color: "#ff89de",
    },
  ].filter((site) => site.point);
  map.goals = map.roads.map((path) => {
    const [x, z] = path.at(-1);
    const site = map.sites.find(({ point }) => point.x === x && point.z === z);
    if (!site) throw Error("Missing destination on " + map.name);
    return site.point;
  });
}
// Isolated local playtests can register extra terrain without adding chapters,
// reward origins, travel destinations or server-supported maps.
export const battlefields = maps.slice();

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
  const boss = bossWave({ wave, mode }),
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
    ...(boss && (mode === 1 || mode === 2) ? { awakened: true } : {}),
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
  training: save.tree.slice(),
  setCode: layout(save.gear),
  art: activeArt(save.art, level(save.xp)),
  rune: level(save.xp) >= runeLevel ? validRune(save.gear[4]?.rune) : 0,
  technique: validTechnique(save.technique, level(save.xp)),
  level: level(save.xp),
  spec: validSpec(save.spec, level(save.xp)),
  relic: !!save.gear[0]?.boss,
  ...(save.gear[0]?.awakened ? { awakened: true } : {}),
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
  const tree = load?.training;
  p.training =
    Array.isArray(tree) &&
    tree.length === 3 &&
    tree.every((n) => Number.isInteger(n) && n >= 0 && n <= 10) &&
    tree[0] + tree[1] + tree[2] < p.level
      ? tree.slice()
      : [0, 0, 0];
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
  p.awakened = p.relic && load.awakened === true;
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
      ...(v.boss === true &&
      v.slot === 0 &&
      v.rarity === 4 &&
      v.awakened === true
        ? { awakened: true }
        : {}),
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
      ...(h.seenSkills
        ? { seenSkills: Math.min(level(xp), n(h.seenSkills, 30)) }
        : {}),
      ...(h.seenDash
        ? { seenDash: Math.min(level(xp), n(h.seenDash, 30)) }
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
