// IDs 0–11 belong to the original journal. 12–14 are mutually exclusive
// callings, 15–17 their evolutions, and 18+ shared discoveries.
export const callings = [
  [
    ["Briar flight", "Volley kills scatter three thorns into nearby foes."],
    [
      "Quarry",
      "Your hits mark brutes and bosses for 3s. Everyone deals 15% more to them.",
    ],
    ["Outrider", "Dashing slows enemies within 7 for 2s."],
  ],
  [
    ["Anvil", "Hammer kills send a shock through the crowd."],
    ["Vanguard", "Your hits inside 5 expose enemies for 2s."],
    ["Shield line", "Dashing mends nearby defenses by 8%."],
  ],
  [
    ["Stormglass", "Arc kills send a spark to two nearby enemies."],
    ["Conduit", "Your strikes deal 35% more to exposed enemies."],
    ["Blink", "Dash near enemies to recover 2s of skill cooldown."],
  ],
  [
    ["Beacon", "Lantern kills heal nearby living heroes for 6 HP."],
    ["Stillness", "Your hits on slowed enemies extend their slow to 3s."],
    ["Sanctum", "Dashing restores 14 mana to nearby allies and you."],
  ],
  [
    [
      "Pack leader",
      "Hound kills stun the pack’s next victims for half a second.",
    ],
    ["Grave seal", "Your strikes expose targets for nearby allies for 2s."],
    ["Shepherd", "Dash to heal friendly soldiers within 9 by 20%."],
  ],
  [
    ["Volatile", "Venom kills burst across nearby enemies."],
    ["Solvent", "Your strikes slow poisoned or oiled targets for 2s."],
    ["Distiller", "Dash to coat nearby foes in oil for 4s."],
  ],
];
const upgrades = [
  [
    ["Bramble storm", "Thorns strike six foes at double strength."],
    ["King’s hunt", "Marks last 6s and grant 25% bonus damage."],
    ["Run them down", "Dash also exposes the slowed group for 3s."],
  ],
  [
    ["Fault hammer", "Shockwaves also stun for 0.6s."],
    ["Break ranks", "Expose the entire crowd within 4 of the target."],
    ["Rampart", "Double dash repairs to 16%."],
  ],
  [
    ["Forked storm", "Sparks now hit five foes."],
    ["Overcharge", "The bonus rises to 65%."],
    ["Afterimage", "Also stun nearby enemies for 0.8s."],
  ],
  [
    ["Hearthfire", "Also restore 4 mana to each healed hero."],
    ["Quiet winter", "Also expose slowed targets for 2s."],
    ["Deep well", "Also heal nearby heroes for 18 HP."],
  ],
  [
    ["Wild hunt", "Hound kills also inflict a burst of damage."],
    ["Death warrant", "Exposed enemies take 25% more damage from your troops."],
    ["Undying", "Heal soldiers anywhere on the field."],
  ],
  [
    ["Flash boil", "The blast also coats nearby enemies in oil."],
    ["Corrosion", "Also expose those targets for 2s."],
    ["Fire trail", "Dash also ignites an immediate blast."],
  ],
];
export const nightExtras = [
  ["Head start", "Defenses deal 20% more to enemies above 90% health."],
  ["Finisher", "Deal 25% more damage below 25% enemy health."],
  ["Second wind", "Dash restores 10 health."],
  ["Last stand", "Your attacks deal 40% more while below half health."],
  ["Regicide", "Hero strikes deal 30% more to bosses."],
  ["Field medic", "Skill casts heal living heroes within 10 for 18 HP."],
];
export const nightCard = (h, k) =>
  k < 15
    ? callings[h][k - 12]
    : k < 18
      ? upgrades[h][k - 15]
      : nightExtras[k - 18];
export const journalId = (h, k) =>
  k < 3 || (k >= 12 && k <= 17) ? h + "-" + k : "*" + k;
export const journalSize = 6 * 9 + 9 + nightExtras.length;
export function chooseCalling(seed, p, shuffle) {
  const n = p.cards.length;
  if (!n) return shuffle([12, 13, 14], seed, 211 * p.hero + 37);
  const chosen = p.cards.find((k) => k >= 12 && k < 15);
  if (n >= 4 && chosen !== undefined && !p.cards.includes(chosen + 3))
    return [chosen + 3];
  return [];
}
