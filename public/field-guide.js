const pages = [
  [
    "First wave",
    "Protect the crystal",
    [
      [
        "1",
        "Scout",
        "Glowing arrows mark the incoming lanes. Open Scout wave to see what’s coming and ping a lane for your party.",
      ],
      [
        "2",
        "Build",
        "Choose a defense, then place it on open ground by a road. Cover the junctions first. Team gold and defense slots are shared. Check the map budget before starting.",
      ],
      [
        "3",
        "Fight",
        "Start the wave. Hold Space to attack the nearest enemy, or aim with the mouse. On touchscreens, move with the left stick and hold Fire.",
      ],
      [
        "3+",
        "Armored Brutes",
        "From wave three, armored Brutes push past heroes, resist most hero damage and ignore new stuns for 3s after one ends. One tower hit or a clash with a wall breaks the armor.",
      ],
      [
        "»",
        "Charger",
        "An orange windup signals a rush for double damage. Slow, root or stun the Charger to cancel it. A wall stops the rush without taking damage and stuns the Charger.",
      ],
      [
        "◇",
        "Hexer",
        "Stand in the pink ring when it closes, or stun or defeat the caster. If the defense falls silent, step inside to restore it early.",
      ],
      [
        "T",
        "Disrupt",
        "Select a tower and choose Disrupt to focus on casting Hexers and charging enemies, then Healers and Heralds.",
      ],
      [
        "4",
        "Recover",
        "Stand near a crystal to heal or a fallen ally to revive them faster. Uncollected gold goes to the team when the wave ends. Defeat the boss on wave six.",
      ],
    ],
  ],
  [
    "Controls",
    "Battlefield controls",
    [
      [
        "WASD",
        "Move",
        "Arrow keys also work. Hold Space for auto-aim or hold the mouse button to aim.",
      ],
      [
        "Q / B",
        "Hero skills",
        "Q casts your signature. B costs 25 mana and recharges in 14s. Choose it in Armory → Skills at levels 8 and 14, or draft it in Game Night.",
      ],
      [
        "Shift",
        "Dash",
        "Dodge an attack or close a gap. Jump west with Z and east with E on large maps.",
      ],
      [
        "1–6",
        "Build",
        "Wall is on 4. Your two specialist defenses are on 5 and 6. Rotate a Ballista with R. Right-click to cancel.",
      ],
      [
        "T",
        "Targeting",
        "Select a defense to change targeting, repair or upgrade it. Move or sell it between waves.",
      ],
      [
        "V",
        "Camera",
        "Scroll to zoom. Drag the minimap or middle-drag the ground to scout. Press X to follow your hero.",
      ],
      [
        "G",
        "Ready up",
        "Use N for a wave forecast. Press M or tap the wave number to scout or signal a spot. Press F for a quick ping.",
      ],
    ],
  ],
  [
    "Game night",
    "Campaign and co-op",
    [
      [
        "01",
        "Multiplayer",
        "Create a room, then click its code to copy the invitation. Friends can also enter the five-character code in Multiplayer.",
      ],
      [
        "C",
        "Party camp",
        "Check your party’s progress and swap heroes before building. Everyone can choose the same hero.",
      ],
      [
        "02",
        "Campaign",
        "Clear each chapter on Adventure to open the next. The Journal tracks shared progress across your heroes. Replay cleared maps on Veteran, Nightmare or Endless.",
      ],
      [
        "03",
        "Game Night",
        "Start fresh. Draft B after three waves, then choose a dash, relic and charm rune. Five maps, no permanent rewards.",
      ],
      [
        "04",
        "Free Play",
        "Try any map or difficulty. You earn gear and XP. Campaign progress stays unchanged.",
      ],
    ],
  ],
  [
    "Armory",
    "Build your hero",
    [
      [
        "I",
        "Equipment",
        "Open the Armory between waves before you ready up. Each wave brings gear. Your first item in each slot equips automatically.",
      ],
      [
        "◆",
        "Campaign hunts",
        "On waves 3 and 5, defeat the marked elite before it enters the gold circle. Clear the wave to earn 40 team gold and 2, 4 or 6 shards each by difficulty. Missing a hunt costs nothing.",
      ],
      [
        "N",
        "Elites",
        "Scout the wave for counters. Veteran sends elites every wave. Nightmare mixes traits and adds an explosion 1.7 seconds after each elite falls.",
      ],
      [
        "01",
        "Paths",
        "Choose a path at level 1, a perk at level 3 and gain a skill upgrade at level 6. Switch for free between waves.",
      ],
      [
        "02",
        "Talents",
        "Spend points through level 30. Unlock dash techniques from level 10. Each Renown rank after level 30 grants 6 shards.",
      ],
      [
        "2 / 4",
        "Gear sets",
        "Two matching pieces unlock a bonus at level 3. At level 5 you can imprint learned patterns in Armory → Sets. At level 10, choose a full set or keep two pairs. Your weapon stays separate.",
      ],
      [
        "03",
        "Forge",
        "Salvage spare gear for shards. Forge new equipment or temper a favorite piece. Lock items you want to keep.",
      ],
      [
        "04",
        "Relics",
        "Earn a unique legendary weapon from each map at wave six. Its effect triggers every fifth hit.",
      ],
    ],
  ],
  [
    "Bosses",
    "Reading the battlefield",
    [
      [
        "N",
        "Scout wave six",
        "Check the forecast for your boss’s special attack. Below 68% health, bosses gain armor and mark defenses. At 30% they accelerate.",
      ],
      [
        "✚",
        "Shelter",
        "Look for mint plus signs. Stand inside when the gold ring closes. Red strikes can still hurt you there.",
      ],
      [
        "Shift",
        "Dodge",
        "Step clear or dash at impact. Overlapping blasts count once if they land together. For violet volleys, everyone must dodge to expose the caster.",
      ],
      [
        "+25%",
        "Exposed",
        "A mint ring under a boss gives you two seconds to attack. Even an armored boss takes extra damage during this opening.",
      ],
      [
        "⚑",
        "Herald",
        "The gold circle around a flag bearer speeds up nearby troops. Stun or defeat the Herald to stop the boost.",
      ],
    ],
  ],
];

export function fieldGuide(root) {
  root.innerHTML = `<div class="guideTabs" role="group" aria-label="Guide topics">${pages.map(([name], i) => `<button data-page="${i}">${name}</button>`).join("")}</div><section aria-live="polite"></section>`;
  const buttons = root.querySelectorAll("[data-page]");
  function select(index) {
    const [, title, entries] = pages[index];
    buttons.forEach((button, i) =>
      button.setAttribute("aria-pressed", i === index),
    );
    root.querySelector("section").innerHTML =
      `<h3>${title}</h3>${entries.map(([key, name, text]) => `<article><kbd>${key}</kbd><div><strong>${name}</strong><p>${text}</p></div></article>`).join("")}`;
  }
  buttons.forEach((button, i) => (button.onclick = () => select(i)));
  select(0);
}
