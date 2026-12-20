import { HERALD } from "./encounters.js";
import { CHARGER, HEXER } from "./threats.js";
// Game Night's draft milestones and Endless boss cycle stay six waves long.
export const standardWaves = 8;
export const waveCount = (s) => (s.night || s.mode === 3 ? 6 : standardWaves);
export const bossWave = (s) => s.wave % waveCount(s) === 0;

// Standard endgame difficulty comes from troop composition. Only Endless
// continues increasing the quadratic health curve beyond the sixth tier.
export const waveTier = (s) => (s.mode === 3 ? s.wave : Math.min(s.wave, 6));

const themes = {
  6: {
    name: "Air Raid",
    health: 0.95,
    gateSeconds: 58, // Flyers bypass the winding ground routes.
    tip: "Wyverns sweep in from alternating sides while Runners rush the middle. Set a ranged tower to Flyers and slow the center road.",
  },
  7: {
    name: "Royal Guard",
    health: 0.76,
    tip: "Brutes lead groups with Healers or Hexers. Watch the gate order for back-to-back attacks. Use Disrupt and move with the procession.",
  },
};
// Final approach and rear attack use each chapter's own escorts.
const assaults = [
  [],
  [
    [
      "Pit raiders",
      "Watch for Saboteurs among the flyers. Protect your highest investment.",
    ],
    [
      "Demolition crew",
      "Saboteurs follow the armored line. Move your expensive towers back.",
    ],
  ],
  [
    [
      "Icebreakers",
      "Chargers join the air assault. The drawbridge speeds up the ice roads.",
    ],
    ["Winter escort", "Healers trail Brutes on both southern roads."],
  ],
  [
    [
      "Ghost fleet",
      "Wraiths slip through the southern walls under cover of flyers.",
    ],
    [
      "Silent court",
      "Hexers follow the Brutes. Protect the Ward during high tide.",
    ],
  ],
  [
    [
      "Sky swarm",
      "Wyverns alternate sides. Keep ranged coverage off the bridge too.",
    ],
    [
      "High guard",
      "Wyverns fly over the Brute escort. Cover stairs and deck together.",
    ],
  ],
  [
    [
      "Ash raiders",
      "Saboteurs close in behind the flyers. Check the vent before moving towers.",
    ],
    [
      "Cinder march",
      "Invokers strike from behind the armored line. Step out to meet them.",
    ],
  ],
  [
    [
      "Sun chase",
      "Runners split the defense behind the flyers. Hold a beacon to stall them.",
    ],
    [
      "Bright banners",
      "Heralds accelerate the escort. Stun them before they pass the shrine.",
    ],
  ],
  [
    ["Eclipse", "Hexers join the flyers. Jump to restore silenced towers."],
    [
      "Rift raiders",
      "Saboteurs follow the rear guard. Use the rift on your weakest front.",
    ],
  ],
].map((row) =>
  row.map(([name, tip], index) => ({ ...themes[index + 6], name, tip })),
);
export const waveTheme = (s) =>
  waveCount(s) === standardWaves
    ? (s.campaign && assaults[s.map]?.[s.wave - 6]) || themes[s.wave]
    : undefined;

// Spawn slots count down. Every six arrivals shift the pressure.
// Keep each escort on the same route at forks.
export function themedSpawn(s, n, fork) {
  const group = Math.floor((n - 1) / 6);
  const slot = (n - 1) % 6;
  const turn = group + s.map + s.roll;
  const flank = turn % 2 ? 2 : 0;
  const sky = s.wave === 6;
  const reinforced = s.campaign && s.mode === 0 && n > 12;
  // On split maps pin one objective with two successive escorts, then
  // switch. The center column alternates branches between pushes.
  const paired = reinforced && fork && !sky;
  const push = paired ? Math.floor(group / 2) : group;
  const lane = sky ? (slot % 2 ? flank : 1) : (push + s.map + s.roll) % 3;
  const route = fork && lane === 1 && push % 2 ? 3 : lane;
  // Alternate a Wyvern with a center runner or escort. Royal Guard
  // opens with a Brute, then brings a Healer or Hexer behind it.
  const type = sky
    ? [1, 7, group % 3 === 0 ? HERALD : 0, 7, 1, 7][slot]
    : [1, 0, 0, group % 2 ? HEXER : 5, 0, 2][slot];
  if (reinforced) {
    // Force a response on the ground during each flight. Then send a
    // wall-breaking party behind the guard on the following wave.
    if (sky && slot === 2 && type === 0 && (s.players.length > 1 || fork))
      return { lane, route, type: 2 };
    if (sky && slot === 4) return { lane, route, type: CHARGER };
    if (!sky && slot === 2 && (s.players.length > 1 || fork))
      return { lane, route, type: 2 };
    if (!sky && slot === 4) return { lane, route, type: 4 };
    if (!sky && slot === 1) return { lane, route, type: 6 };
  }
  return { lane, route, type };
}
