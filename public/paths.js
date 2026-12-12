// One small selection per hero. 0 is the original kit, 1 and 2 are roots,
// 3/4 branch from 1 and 5/6 branch from 2. Never accept individual perks from
// a client. Derive the entire active path from this choice and hero level.
export const forkLevel = 3,
  masteryLevel = 6;
export const paths = [
  [
    {
      name: "Hawkeye",
      sigil: "arrow",
      text: "Deal 15% more damage when your primary target is at least 6 units away.",
      forks: [
        ["Finisher", "Arrows deal 18% more to targets below 35% health."],
        ["Windstep", "Dash recharges in 2 seconds instead of 3."],
      ],
      mastery: [
        "Skyfall",
        "Arrow storm reaches 14 units and slows targets for 1.5s.",
      ],
    },
    {
      name: "Trapper",
      sigil: "snare",
      text: "Your defenses deal 18% more damage to slowed enemies.",
      forks: [
        ["Barbed Trail", "Spikes slow every enemy they hit for 1.5s."],
        ["Outposts", "Defenses 6 or more units from you deal 10% more damage."],
      ],
      mastery: [
        "Net Volley",
        "Arrow storm roots ordinary foes for 1.5s and slows all targets for 3s.",
      ],
    },
  ],
  [
    {
      name: "Vanguard",
      sigil: "blade",
      text: "Your melee sweep reaches 5.2 units instead of 4.4.",
      forks: [
        ["Blood Oath", "Heal 3 HP per landed swing, once per attack."],
        ["Hammerfall", "Swings against stunned targets deal 25% more damage."],
      ],
      mastery: [
        "Aftershock",
        "Earthshatter reaches 8 units and deals 40% more damage.",
      ],
    },
    {
      name: "Bastion",
      sigil: "shield",
      text: "Your defenses take 15% less damage, even while you guard another lane.",
      forks: [
        [
          "Spite",
          "Foes striking your Wall or Bulwark take 18 damage per tower level.",
        ],
        [
          "Rampart",
          "Your defenses within 6 units of you deal 12% more damage.",
        ],
      ],
      mastery: [
        "Rebuild",
        "Earthshatter repairs 18% of each of your defenses’ max HP within 8 units.",
      ],
    },
  ],
  [
    {
      name: "Stormcaller",
      sigil: "bolt",
      text: "Your lightning can jump to a third extra enemy.",
      forks: [
        ["Long Arc", "Lightning jumps within 6 units instead of 4."],
        [
          "Overload",
          "An isolated enemy takes twice the usual discharge damage.",
        ],
      ],
      mastery: [
        "Thunderclap",
        "Meteor shower also stuns enemies for 1s. Boss stun resistance applies.",
      ],
    },
    {
      name: "Runesmith",
      sigil: "rune",
      text: "Your defenses deal 20% more damage to burning enemies.",
      forks: [
        ["Conduit", "Arc towers jump to one more enemy."],
        ["Fireburst", "Comet explosions reach 3.2 units instead of 2.4."],
      ],
      mastery: [
        "Ignition",
        "Meteor shower immediately readies all of your defenses to fire again.",
      ],
    },
  ],
  [
    {
      name: "Frostweaver",
      sigil: "frost",
      text: "Every third primary hit chills its target for 1.2s, triggering your damage bonus.",
      forks: [
        [
          "Shatter",
          "Your primary hit deals 45% extra damage to slowed or stunned foes instead of 30%.",
        ],
        ["Quick Thaw", "Time freeze recharges in 12 seconds instead of 14."],
      ],
      mastery: [
        "Icebound",
        "Time freeze also slows all targets for 5s, including bosses.",
      ],
    },
    {
      name: "Lifekeeper",
      sigil: "leaf",
      text: "Each primary hit repairs 5 HP on your most damaged defense within 6 units.",
      forks: [
        [
          "Sanctuary",
          "Your defenses within 6 units of you deal 12% more damage.",
        ],
        [
          "Renewal",
          "Your healing attacks restore 8 HP instead of 4 to nearby heroes below half health.",
        ],
      ],
      mastery: [
        "Safe Haven",
        "Time freeze also halves damage taken by all living heroes for 1.5s.",
      ],
    },
  ],

  [
    {
      name: "Soul Reaper",
      sigil: "skull",
      text: "Gain 15% more primary damage for each stored soul.",
      forks: [
        ["Harvest", "Collect souls at 16 units instead of 10."],
        ["Leech", "Heal 4 HP for each nearby kill, even at full souls."],
      ],
      mastery: ["Fourth Rider", "Raise an extra skeleton with every legion."],
    },
    {
      name: "Tomb Keeper",
      sigil: "tomb",
      text: "Your defenses deal 15% more damage while your legion is active.",
      forks: [
        ["Deep Sleep", "Legions last 8 seconds instead of 6."],
        ["Second Wind", "Raise legion recharges in 9 seconds instead of 11."],
      ],
      mastery: [
        "Grave Pact",
        "Raising a legion restores 12% of each of your defenses’ max HP.",
      ],
    },
  ],
  [
    {
      name: "Volcanist",
      sigil: "fire",
      text: "Fire flasks deal 30% more damage.",
      forks: [
        ["Wide Mouth", "Flask splashes reach 2.8 units instead of 2."],
        ["Quick Mix", "Catalyst recharges in 8 seconds instead of 10."],
      ],
      mastery: [
        "Flashpoint",
        "Catalyst deals 35% more damage to primed targets.",
      ],
    },
    {
      name: "Distiller",
      sigil: "flask",
      text: "Your defenses deal 18% more damage to foes coated with acid or oil.",
      forks: [
        ["Solvent", "Your primary acid lasts 4 seconds instead of 2."],
        ["Tar", "Your primary oil slows enemies for 3 seconds instead of 1.5."],
      ],
      mastery: [
        "Resin",
        "Catalyst coats all targets in fresh oil and slows them for 3 seconds.",
      ],
    },
  ],
];
export function validSpec(value, level) {
  return Number.isInteger(value) &&
    value >= 0 &&
    value <= (level >= forkLevel ? 6 : 2)
    ? value
    : 0;
}
export function rootOf(spec) {
  return spec >= 5 ? 2 : spec >= 3 ? 1 : spec;
}
export function specialty(hero, spec) {
  return paths[hero]?.[rootOf(spec) - 1];
}
export function perkOf(spec) {
  return spec >= 3 ? (spec - 3) % 2 : -1;
}
export function mastered(spec, level) {
  return spec >= 3 && level >= masteryLevel;
}
export function pathLabel(hero, spec) {
  const branch = specialty(hero, spec);
  return branch
    ? [branch.name, branch.forks[perkOf(spec)]?.[0]].filter(Boolean).join(" · ")
    : "";
}
