import { maps } from "./campaign.js";
import { trials } from "./trial-list.js";

// Chapter IDs are permanent. Each row is one stop. Siblings stay playable.
export const acts = [
  [
    "The Borderlands",
    "Light the border fires before the King collects his tribute.",
    [["keep"], ["ferry", "kiln"], ["market"], ["mines"]],
  ],
  [
    "The Broken Roads",
    "Follow the grain carts through a valley coming apart.",
    [["harvest", "pond"], ["hearths", "dye"], ["pass"]],
  ],
  [
    "The Drowned Coast",
    "Escort the last coastal villages to high ground.",
    [["pans", "yard"], ["shore", "light"], ["citadel"]],
  ],
  [
    "The Shifting Kingdom",
    "Recover the old signal tower before winter closes the roads.",
    [["glass", "roundhouse"], ["hill", "thaw"], ["temple"]],
  ],
  [
    "The Last Watch",
    "Gather the remaining watches and carry the flame to the Crown.",
    [["bridge", "palace", "fair"], ["vale"], ["bastion"], ["crown"]],
  ],
];
export const originals = [
  "keep",
  "mines",
  "pass",
  "citadel",
  "temple",
  "crown",
  "vale",
  "bastion",
];
export const roads = acts.flatMap(([name, story, stops], region) =>
  stops.map((options) => ({ name, story, options, region })),
);
export const catalog = new Map([
  ...trials,
  ...originals.map((key, i) => [key, maps[i].name]),
]);
export const chapter = (id) => roads.findIndex((v) => v.options.includes(id));
export const regionOf = (id) => roads[chapter(id)].region;
export function progress(clears = {}) {
  let next = 0;
  while (roads[next]?.options.some((id) => clears[id] & 1)) next++;
  return next;
}
export const openRoad = (clears, id, tier = 0) =>
  catalog.has(id) &&
  chapter(id) <= progress(clears) &&
  (!tier || !!(clears[id] & 1));
export const weather = [
  ["Clear skies", "Standard march"],
  ["Stampede", "Ground troops sprint until hit"],
  ["Royal escort", "A plated vanguard resists tower fire until hit by a hero"],
  ["Blood moon", "Every third troop can rise as a fragile shade"],
  ["Fault lines", "Aftershocks stun defenses near the marked fault"],
];
export const treasures = [
  ["Traveling forge", "Carry an extra 55 starting gold"],
  ["Golden crown", "50% more starting gold, two fewer slots"],
  ["Last lantern", "Repair 75 per wave, half objective health"],
  ["Broken hourglass", "Skills recover twice as fast, enemies move 20% faster"],
  ["Builder’s seal", "One extra defense slot"],
];
// The gift lasts one battle. Its relic stays with the party after victory.
export const relics = [
  ["Firesteel", "Hero strikes hit 12% harder."],
  [
    "Signal horn",
    "Different tower types hitting the same target within 1.5s deal 25% extra damage.",
  ],
  ["Dawnstone", "Recover 40 crystal health after each wave."],
  ["Quickstep", "Dashing restores 12 mana."],
  ["Compass", "Start each battle with 30 extra gold."],
];
export const patrons = [
  [
    "Tithe Baron",
    "Defend against armored toll collectors. Strike the Baron to stop his regeneration.",
  ],
  [
    "Rime Matron",
    "Ice guards delay defenses on impact. The Matron chills nearby defenses. Hit her to melt the frost.",
  ],
  ["Tidecaller", "Her escort surges forward. Strike her to still the tide."],
  ["Heartwood", "A living shield protects nearby troops. Strike its bearer."],
  [
    "Cinder Marshal",
    "His escort burns through barricades. Strike him to extinguish the brand.",
  ],
];
// Draft names and ability IDs stay independent of translated card copy.
export const cards = [
  [
    ["Splinterwood", "Longbow kills scatter three splinters."],
    ["Endless quiver", "Every fifth shot hits twice."],
    ["Huntsman", "Slowed foes take double damage from you and your Longbows."],
  ],
  [
    ["Earthbreaker", "Hammer impacts stun nearby troops."],
    ["Ironwall", "Barricades retaliate for 80 damage per hit."],
    ["Aftershock", "Dashing shakes the ground and damages nearby foes."],
  ],
  [
    ["Thunderhead", "Arc hits expose nearby foes for 1.5 seconds."],
    ["Falling stars", "Meteor kills scatter smaller meteors."],
    ["Cold front", "Your dash freezes enemies."],
  ],
  [
    ["Second dawn", "Lantern kills restore mana and mend a nearby defense."],
    ["Echo chamber", "Bell blows stun chilled enemies."],
    ["Rewind", "Dashing shortens your skill cooldown by three seconds."],
  ],
  [
    [
      "Army of the fallen",
      "Every tenth kill adds a temporary soldier at a summoning tower.",
    ],
    ["Last rites", "Fallen soldiers explode."],
    ["Grave hunger", "Nearby kills accelerate the Crypt’s defenders."],
  ],
  [
    ["Chain reaction", "Cannon kills cause a second blast."],
    ["Flashpoint", "Oiled targets take double damage from your fire."],
    ["Acid trail", "Dashing coats nearby enemies in oil."],
  ],
];
export const common = [
  ["Clockwork", "Defenses fire 12% faster."],
  ["Wildfire", "Hero hits deal 25% more damage."],
  ["Stone and steel", "Repair the weakest defense on dash."],
  ["Blood price", "Hero kills restore 4 HP."],
  [
    "Glass edge",
    "Hero hits deal 45% more damage, lose a quarter of your health.",
  ],
  ["Emberheart", "Every skill cast releases a stunning pulse."],
  ["Storm boots", "Dash recovers 30% sooner."],
  ["Harvester", "Start each remaining battle with 40 more gold."],
  ["Sundering", "Hero attacks expose targets for 1.5 seconds."],
];
import { nightCard, nightExtras, chooseCalling } from "./night-paths.js";
export const card = (hero, k) =>
  k < 3 ? cards[hero][k] : k < 12 ? common[k - 3] : nightCard(hero, k);
export function roll(seed, salt) {
  let n = (seed + Math.imul(salt, 0x9e3779b1)) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x21f0aaad);
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97);
  return (n ^ (n >>> 15)) >>> 0;
}
function shuffle(xs, seed, salt) {
  const result = xs.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = roll(seed, salt + i) % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function forks(seed, stage) {
  const pool = acts[stage][2].flat();
  const ids = shuffle(pool, seed, stage * 100);
  const hazards = shuffle([1, 2, 3, 4], seed, stage * 100 + 20);
  const gifts = shuffle([1, 2, 3, 4], seed, stage * 100 + 40);
  return ids.slice(0, 3).map((id, i) => ({
    id,
    hazard: i ? hazards[i - 1] : 0,
    gift: i ? gifts[i - 1] : 0,
  }));
}
export function offersFor(seed, p) {
  const priority = chooseCalling(seed, p, shuffle);
  if (priority.length === 3) return priority;
  const available = Array.from(
    { length: 18 + nightExtras.length },
    (_, i) => i,
  ).filter(
    (i) =>
      (i < 12 || i >= 18) &&
      !p.cards.includes(i) &&
      !(i === 10 && p.cards.length >= 8),
  );
  const deck = shuffle(
    available,
    seed,
    800 + p.cards.length * 30 + p.hero * 211,
  );
  // Guarantee a hero option early, then let later drafts vary.
  const signature = deck.find((k) => k < 3);
  if (!priority.length && signature !== undefined && p.cards.length <= 2)
    priority.push(signature);
  return priority.concat(deck.filter((k) => !priority.includes(k))).slice(0, 3);
}
// Keep authored wave IDs for map triggers and bosses. The
// campaign presents consecutive numbers for the encounters actually played.
export function campaignWaves(id, tier) {
  if (tier) return [1, 2, 3, 4, 5, 6, 7, 8];
  // Both tunnelling waves and both possible bell delays must still exist.
  if (["glass", "palace", "hill"].includes(id)) return [1, 4, 5, 6, 7, 8];
  if (id === "dye") return [1, 2, 3, 5, 6, 8];
  if (id === "ferry") return [1, 2, 4, 5, 6, 8];
  return [1, 2, 3, 4, 6, 8];
}
export const shortCampaign = (r) =>
  r?.kind === "story" && r.waves?.length === 6;
export function waveNumber(s, wave = s.wave) {
  if (!shortCampaign(s.realm)) return wave;
  const index = s.realm.waves.indexOf(wave);
  return index < 0 ? wave : index + 1;
}
export function waveText(s, text) {
  if (!shortCampaign(s.realm)) return text;
  // Help and authored notices refer to the same event IDs as the maps.
  return text.replace(
    /(waves?\s+)(\d)(?:( and |–)(\d))?/gi,
    (_, label, first, join, last) =>
      label +
      waveNumber(s, Number(first)) +
      (last ? join + waveNumber(s, Number(last)) : ""),
  );
}
export const campaignXP = (wave, tier, short) =>
  short ? (wave === 8 ? 45 : 30) : (wave === 8 ? 41 : 22) + tier * 5;

export const schedule = (id) =>
  ["glass", "palace", "hill"].includes(id)
    ? [1, 4, 5, 6, 7, 8]
    : id === "dye"
      ? [1, 3, 5, 8]
      : originals.includes(id)
        ? [1, 4, 7, 8]
        : [1, 4, 6, 8];
export function modeName(kind) {
  return kind === "long"
    ? "The Long Night"
    : kind === "story"
      ? "Five Acts"
      : "Free Play";
}
