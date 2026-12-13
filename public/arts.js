// B complements the Q signature. All labels and unlocks are shared by the
// armory, draft and HUD. Only small integer selections cross the wire.
export const artLevels = [8, 14],
  runeLevel = 12,
  artCost = 25,
  artCooldown = 14;
export const arts = [
  [
    {
      name: "Heartseeker",
      text: "Hit the toughest foe within 13 units. Double damage below 35% health.",
    },
    {
      name: "Briar net",
      text: "Snare a pack around the nearest foe for 2s. Bosses slow instead.",
    },
  ],
  [
    {
      name: "Rally",
      text: "Guard nearby heroes for 2.5s and repair nearby defenses by 12% within 6 units.",
    },
    {
      name: "Fault line",
      text: "Strike through the nearest foe in a line. Stun targets for 1s.",
    },
  ],
  [
    {
      name: "Gravity well",
      text: "Pull a pack together around the nearest foe and burn it for 3s. Bosses and flyers hold position.",
    },
    {
      name: "Discharge",
      text: "Send a shock from each of the three closest attacking defenses to its nearest foe.",
    },
  ],
  [
    {
      name: "Springtide",
      text: "Within 7 units, heal your team by 25%, revive allies and slow foes for 2.5s.",
    },
    {
      name: "Ice echo",
      text: "Strike foes within 8 units. Frozen or slowed targets take double damage.",
    },
  ],
  [
    {
      name: "Soul harvest",
      text: "Drain up to four nearby foes. Each restores 6% health and grants a soul.",
    },
    {
      name: "Grave call",
      text: "Call a strike from each active skeleton, or cut 5s from Raise legion and gain three souls.",
    },
  ],
  [
    {
      name: "Pitch flood",
      text: "Coat a pack around the nearest foe in oil for 4s. Follow with fire or Catalyst.",
    },
    {
      name: "Flash boil",
      text: "Ignite oil on nearby foes, then coat them in acid for 3s.",
    },
  ],
];
export const runes = [
  { name: "Wind", text: "Casting B refreshes Dash." },
  {
    name: "Bell",
    text: "Casting B readies the two nearest recharging defenses within 7 units.",
  },
  {
    name: "Tide",
    text: "Casting B heals you and nearby heroes by 10% within 6 units.",
  },
];
export const forms = {
  0: {
    name: "Splitshot",
    text: "Bolt hits a second target in range for 75% damage.",
  },
  1: {
    name: "Wildfire",
    text: "Blaze reaches 3.3 units from impact instead of 2.4. Catches groups on adjacent roads.",
  },
  2: {
    name: "Deep freeze",
    text: "Stun already slowed enemies for 0.55s before refreshing the slow.",
  },
  3: {
    name: "Living stone",
    text: "Recover 2% of maximum HP per second during battle. Best against steady chip damage.",
  },
  4: {
    name: "Harpoon",
    text: "Ballista pins the lead target for 0.8s. Bosses slow instead.",
  },
  5: {
    name: "Whirlwind",
    text: "Deal 75% extra sweep damage when at least three ground enemies are in reach.",
  },
  6: {
    name: "Shield bash",
    text: "Every sweep stuns ground enemies for 0.55s. Stops charging foes.",
  },
  7: {
    name: "Sun arc",
    text: "Arc trades chains for a double hit and a 2s burn. Deals 30% extra impact damage to bosses.",
  },
  8: {
    name: "Meteor",
    text: "Direct hits deal double damage. Nearby enemies still take normal splash and burn.",
  },
  9: {
    name: "Rupture",
    text: "Deal double pulse damage to burning enemies. Pair with Comet or Sun arc.",
  },
  10: {
    name: "Bloom",
    text: "Spirit heals the most wounded nearby hero by 6 HP per shot, or hits 40% harder if nobody needs healing.",
  },
  11: {
    name: "Orchard",
    text: "Each healing pulse also repairs the most damaged defense in range for 18 HP.",
  },
  12: {
    name: "Winter veil",
    text: "Nearby defenses take 20% less damage from attacks. Multiple veils do not stack.",
  },
  13: {
    name: "Giant slayer",
    text: "Spikes deal double damage to Brutes and bosses. Wear stays at 8 HP per trigger.",
  },
  14: {
    name: "Talon",
    text: "The falcon marks its prey for 2s. Marked targets take 10% more damage from all sources.",
  },
  15: {
    name: "Siren",
    text: "Slow ground enemies for 1.6s with every lure. Bosses slow even though they resist the lure.",
  },
  16: {
    name: "Quake",
    text: "Stun every ground enemy caught in the blast for 0.7s. Bosses recover sooner.",
  },
  17: {
    name: "Vortex",
    text: "Pull twice as far toward the center. Deal double damage to bosses instead of moving them.",
  },
  18: {
    name: "Refraction",
    text: "At three or more charges, split a second beam to a nearby foe for 60% of the charged hit.",
  },
  19: {
    name: "Thicket",
    text: "Root ordinary enemies for 1.4s and bosses for 0.45s. Wear stays at 8 HP per trigger.",
  },
  20: {
    name: "Sanctuary",
    text: "Every sweep repairs up to three damaged defenses in reach for 14 HP each.",
  },
  21: {
    name: "Reaper",
    text: "Crypt hits 38% harder above half health, then splashes 75% damage below half.",
  },
  22: {
    name: "Granite",
    text: "Regenerate 36 HP per second during battle instead of 12. Holds long engagements.",
  },
  23: {
    name: "Frost nova",
    text: "Chill foes within 2.8 units of impact and splash 80% damage instead of 40%.",
  },
  24: {
    name: "Gravedigger",
    text: "The skeleton deals double damage to targets below half health.",
  },
  25: {
    name: "Soul link",
    text: "Each enemy drained also restores 5 HP to the most wounded hero in range, up to 25 HP per pulse.",
  },
  26: {
    name: "Vitriol",
    text: "Flask coats its whole splash in acid for 2s, amplifying follow-up hits.",
  },
  27: {
    name: "Solvent",
    text: "Acid slows targets for 1.25s and lasts 4s instead of 2s.",
  },
  28: {
    name: "Backdraft",
    text: "Coat unoiled targets for 3s after each hit. The next fire hit can ignite them for double damage.",
  },
  29: {
    name: "Caustic tar",
    text: "Also coat enemies in acid for 2s. They take 12% more damage while coated.",
  },
  30: {
    name: "Meltdown",
    text: "Igniting oil deals triple damage instead of double. Place Oil before the blast zone.",
  },
};
export function activeArt(id, level) {
  return level < artLevels[0] ? 0 : id === 2 && level >= artLevels[1] ? 2 : 1;
}
export const validRune = (id) =>
  Number.isInteger(id) && id > 0 && id <= runes.length ? id : 0;
