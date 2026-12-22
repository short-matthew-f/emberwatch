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
        ["Barbed Trail", "Briar Snares slow every enemy they hit for 1.5s."],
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
      text: "Your melee sweep reaches 5.7 units instead of 4.9.",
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
          "Foes striking your Iron Barricade take 18 damage per tower level.",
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
// Each third path places one field in addition to the hero's normal Q.
// Keep the existing root and perk IDs stable in saves and live rooms.
export const pathCodes = [
  [1, 3, 4],
  [2, 5, 6],
  [8, 9, 10],
];
export const fieldDuration = 4;
export const fields = [
  {
    name: "Falconer",
    sigil: "falcon",
    color: "#ffe396",
    radius: 7,
    text: "Q calls a falcon to strike the enemy with the most HP once a second.",
    forks: [
      ["Rake", "Strike a second foe for 60% damage."],
      ["Pinion", "Slow the main target for 1.3s."],
    ],
    mastery: [
      "Hunting Cry",
      "Falcon hits mark the main target for 1.25s. Everyone deals 10% more damage to it.",
    ],
  },
  {
    name: "Marshal",
    sigil: "banner",
    color: "#72dbff",
    radius: 6,
    home: true,
    text: "Q plants a banner. Heroes and defenses inside take 20% less damage.",
    forks: [
      ["Rally", "Heroes inside recover 4% HP per second."],
      ["Fortify", "Defenses inside recover 3% HP per second."],
    ],
    mastery: [
      "Last Stand",
      "The banner strikes the three closest foes every second.",
    ],
  },
  {
    name: "Starbinder",
    sigil: "orbit",
    color: "#c6a1ff",
    radius: 5,
    text: "Q opens a rift that pulls ordinary ground foes inward and hits four nearby enemies each second.",
    forks: [
      ["Wide Orbit", "Extend the rift radius from 5 to 7."],
      ["Gravity", "Each pull slows affected foes for 1s."],
    ],
    mastery: [
      "Collapse",
      "The last pulse hits up to six foes for triple damage.",
    ],
  },
  {
    name: "Oracle",
    sigil: "clock",
    color: "#7bedff",
    radius: 6,
    home: true,
    text: "Q creates a time field. All defenses inside recharge 20% faster.",
    forks: [
      ["Clarity", "Give heroes inside 4 mana each second."],
      ["Rewind", "Restore 4% of nearby heroes’ HP per second."],
    ],
    mastery: [
      "Second Dawn",
      "Every second, heroes inside recover 0.5s on both skill cooldowns.",
    ],
  },
  {
    name: "Ferryman",
    sigil: "lantern",
    color: "#afbaff",
    radius: 6,
    text: "Q sends your legion to a lantern that drains two foes each second. A successful pulse grants one soul.",
    forks: [
      ["Tribute", "Heal 6 HP per successful pulse."],
      ["Undertow", "Slow drained enemies for 1.2s."],
    ],
    mastery: [
      "Soul Passage",
      "The lantern drains a third target. Each soul spent on this legion adds 15% drain damage.",
    ],
  },
  {
    name: "Botanist",
    sigil: "bud",
    color: "#a2f99b",
    radius: 6,
    text: "Q grows a garden that heals heroes for 6 HP each second and coats nearby foes in acid.",
    forks: [
      ["Briars", "The garden slows ordinary enemies."],
      ["Graft", "Restore 2% HP to defenses inside each second."],
    ],
    mastery: [
      "Full Bloom",
      "Garden pulses also damage up to four nearby enemies.",
    ],
  },
];
fields.forEach((field, h) => paths[h].push(field));
export function fieldRadius(p) {
  return p.hero === 2 && p.spec === 9 ? 7 : fields[p.hero].radius;
}
export function fieldPing(s, p) {
  return s.marks.find(
    (m) => m.kind === 2 && m.slot === p.slot && m.warning > 0,
  );
}
export function validSpec(value, level) {
  const branch = pathCodes.find((ids) => ids.includes(value));
  return branch && (value === branch[0] || level >= forkLevel) ? value : 0;
}
export function rootOf(spec) {
  return pathCodes.findIndex((ids) => ids.includes(spec)) + 1;
}
export function specialty(hero, spec) {
  return paths[hero]?.[rootOf(spec) - 1];
}
export function perkOf(spec) {
  const codes = pathCodes[rootOf(spec) - 1];
  return codes ? codes.indexOf(spec) - 1 : -1;
}
export function mastered(spec, level) {
  return perkOf(spec) >= 0 && level >= masteryLevel;
}
export function pathLabel(hero, spec) {
  const branch = specialty(hero, spec);
  return branch
    ? [branch.name, branch.forks[perkOf(spec)]?.[0]].filter(Boolean).join(" · ")
    : "";
}
