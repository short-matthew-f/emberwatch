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
  4: {
    name: "Harpoon",
    text: "Ballista pins the lead target for 0.8s. Bosses slow instead.",
  },
  7: {
    name: "Sun arc",
    text: "Arc trades chains for a double hit and a 2s burn. Deals 30% extra impact damage to bosses.",
  },
  10: {
    name: "Bloom",
    text: "Spirit heals the most wounded nearby hero by 6 HP per shot, or hits 40% harder if nobody needs healing.",
  },
  21: {
    name: "Reaper",
    text: "Crypt hits 38% harder above half health, then splashes 75% damage below half.",
  },
  26: {
    name: "Vitriol",
    text: "Flask coats its whole splash in acid for 2s, amplifying follow-up hits.",
  },
};
export function activeArt(id, level) {
  return level < artLevels[0] ? 0 : id === 2 && level >= artLevels[1] ? 2 : 1;
}
export const validRune = (id) =>
  Number.isInteger(id) && id > 0 && id <= runes.length ? id : 0;
