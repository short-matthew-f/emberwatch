const pages = [
  [
    "First wave",
    "Protect the crystal",
    [
      [
        "1",
        "Scout",
        "Select a gate marker to see the spawn order and destinations. Press N to compare gates. Choose View gate to inspect the terrain, then X to return. On waves 2 and 4, vote for Rush before readying up. Everyone must opt in. Keep all bases safe for bonus team gold.",
      ],
      [
        "2",
        "Build",
        "Move your towers for free between waves. On Adventure, damage gains taper after level 3. Cover new roads before maxing out a tower. Selling returns 80% of the investment. Mint dashes show ground coverage. Red crosses mark shots blocked by tall terrain. Shoot across pits and pools. Gold terraces add 2 range to ranged towers. On Skyreach, walk up either ramp. Teal + marks hold one defense each. Traps hit their own level. Beyond 11 units from the goal, heroes deal 35% damage (20% on long roads) until a defense hits. Hunts are exempt.",
      ],
      [
        "3",
        "Fight",
        "Catch leaks. Heroes deal 75% extra damage to enemies within 4.5 units of their target base. Tap Shift to toggle auto-attack, aim with the mouse or hold Fire on touch.",
      ],
      [
        "N",
        "Six gates at Emberfall Keep",
        "The first three roads meet north of the crystal. From wave 4 the rear gates open in stages and bypass that junction. Check the forecast before upgrading. On wave 7 all the pressure shifts south, then the King returns through the center.",
      ],
      [
        "E",
        "Divert the center gate",
        "On Frostspire and Citadel, press E or tap the switch while building to toggle automatic use every wave. In combat, arm it once from anywhere. The first eligible troop at the fork starts a 10s detour. Bosses, flyers and siege Invokers keep their normal routes.",
      ],
      [
        "Y",
        "Battlefield controls",
        "During building, cycle the minecart track, Sun shrine, return rift or lava vent. Each runs automatically until you switch it off. Check N for details.",
      ],
      [
        "!",
        "Siege rune",
        "Watch for the orange rune from wave 3 in the Mines, Pass, Citadel and Temple. A siege hit costs 110 HP. On Adventure, waves 6–8 bring siege to every map after the Keep for 220 HP per hit. Land a defense hit on the approach or during its 3s cast. Disrupt gives it priority.",
      ],
      [
        "◆",
        "Armored Brutes",
        "Expect blue armor from the first wave in the opening Adventure chapters. A tower hit, a clash with a wall or the Warden’s Earthshatter breaks it. Until then, Brutes push past heroes and resist most hero damage.",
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
        "Stand near a crystal to heal or a fallen ally to revive them faster. Uncollected gold goes to the team when the wave ends. The boss arrives on wave eight in standard play and wave six in Game Night.",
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
        "Arrow keys also work. Tap Shift to toggle auto-attack. Hold the left mouse button to take over aiming. Release it to resume auto-attack.",
      ],
      [
        "Q / B",
        "Hero skills",
        "Q casts your signature. B costs 25 mana and recharges in 14s. Choose it in Armory → Skills at levels 8 and 14, or draft it in Game Night.",
      ],
      [
        "Space",
        "Dash",
        "Dodge an attack or close a gap. Jump west with Z and east with E on large maps.",
      ],
      [
        "P",
        "Solo speed",
        "Press P or tap the speed beside the enemy count to switch between 1× and 2×. Each wave starts at 1×. Co-op stays at 1×.",
      ],
      [
        "1–6",
        "Build",
        "Wall is on 4. Your two specialist defenses are on 5 and 6. Drag from a Ballista’s base to aim, then release. Drag it again to turn it or press R. Right-click to cancel.",
      ],
      [
        "T",
        "Targeting",
        "Select a defense to repair or upgrade it. Spikes, Bramble and Oil are safe from attacks and spend 8 HP each time they trigger.",
      ],
      [
        "3",
        "Tower paths",
        "At level 2, select Choose path to compare three level 3 upgrades. Change paths between waves for half the original build price. Switching preserves your health percentage. From level 4, select Infuse for free. Pair Cinder and Rime defenses to trigger steam damage.",
      ],
      [
        "V",
        "Camera",
        "Scroll to zoom. Drag the minimap or middle-drag the ground to scout. Press X to follow your hero.",
      ],
      [
        "G",
        "Ready up",
        "Every player must press G or tap Ready. Press G again to withdraw before everyone is ready. Use N for a wave forecast.",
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
        "Open Party and select the room code to copy an invitation. Friends can also enter the five-character code in Multiplayer.",
      ],
      [
        "●",
        "Personal Gold",
        "Invite everyone before spending. Earnings split evenly. Open Party and select a teammate to send 10, 25 or 50 gold or ask for help. Hosts can choose Shared Gold when creating a room.",
      ],
      [
        "Lv 3",
        "Helping a builder",
        "Spend your gold to repair or upgrade a teammate’s defense. Fund Lv 3 reserves gold until the builder chooses a path or you withdraw. Only the builder can sell. The 80% refund is split by build and upgrade spending. Repairs add no resale value.",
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
        "Tap your glowing portrait to spend points or choose abilities. I opens equipment. Compare weapons side by side before you equip or temper them.",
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
        "Earn a unique legendary weapon from each map on wave eight. Its effect triggers every fifth hit.",
      ],
    ],
  ],
  [
    "Bosses",
    "Reading the battlefield",
    [
      [
        "N",
        "Scout the boss wave",
        "Check the forecast for your boss’s special attack. Below 68% health, bosses gain armor and mark defenses. At 30% they accelerate.",
      ],
      [
        "✚",
        "Shelter",
        "Look for mint plus signs. Stand inside when the gold ring closes. Red strikes can still hurt you there.",
      ],
      [
        "Space",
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
