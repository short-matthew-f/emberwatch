import { maps } from "./campaign.js";
const pages = [
  ["First wave", "", []],
  [
    "Enemies",
    "Stop the threats",
    [
      [
        "!",
        "Siege rune",
        "Watch for the orange rune from wave 3 in the Mines, Pass, Citadel and Temple. A siege hit costs 110 HP. On Adventure, waves 6–8 bring siege to every map after the Keep for 220 HP per hit. Use a basic attack on the Invoker during its 3s cast. Rangers can interrupt on approach. Disrupt gives it priority.",
      ],
      [
        "◆",
        "Armored Brutes",
        "Watch for blue armor when Brutes arrive. A tower hit, a clash with an Iron Barricade or Stone Titan or the Warden’s Earthshatter breaks it. Until then, Brutes push past heroes and resist most hero damage.",
      ],
      [
        "»",
        "Charger",
        "An orange windup signals a rush for double damage. Slow, root or stun the Charger to cancel it. An Iron Barricade or Stone Titan stops the rush without taking damage and stuns the Charger.",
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
        "N",
        "Campaign formations",
        "From wave 4, scout the named attack and its gate time. Move defenses for free before readying up. Runners sprint over the last 8 units unless slowed.",
      ],
      [
        "4",
        "Hold the line",
        "From wave 4 in Campaign, Iron Barricades and Titans intercept nearby Saboteurs. Enemies striking a blocker at close range take 25% more damage for 1.25s. Bosses are immune.",
      ],
      [
        "◆",
        "Armored columns",
        "From Campaign wave 4, armor blunts the first ordinary tower shot. Warden strikes, acid, Briar Snares and Trebuchets bypass it. Rangers hit Healers, Heralds and Hexers 35% harder. Burn or acid cuts healing by 75%.",
      ],
      [
        "◇",
        "Divided assaults",
        "From Campaign wave 4, Wraiths resist distant towers until within 8 units of their objective. Slow, root or stun them. Heroes and Summoner defenses always hit at full strength.",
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
        "F",
        "Ping a target",
        "Point and press F, or open the tactical map, select Defend and tap a spot. While your marker is visible, Q can aim a meteor, cleanse, oil pool or summoned guard there. Ping again to move active skeletons.",
      ],
      [
        "Space",
        "Dash",
        "Dodge an attack or close a gap. Jump west with Z and east with E on large maps.",
      ],
      [
        "P",
        "Solo speed",
        "Press P or tap the speed beside the enemy count to switch between 1× and 2×. Your choice carries into the next wave. Co-op stays at 1×.",
      ],
      [
        "1–5",
        "Build",
        "Your light defense is on 4. Drag to aim Volley, Ballista, Pikes or Flame. Drag an existing tower to turn it, or drag from a Summoner tower to set a rally point during build or battle. Right-click cancels.",
      ],
      [
        "T",
        "Targeting",
        "Select a defense to repair or upgrade it. Snares, Hourglasses and Oil Sprayers are safe from attacks and spend 8 HP each time they trigger.",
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
        "♜",
        "Defense slots",
        "In Personal Gold, everyone has a protected share. The remainder is open to all. Your first two light defenses (key 4) share one slot. Select the slot count below your gold during Build to lend space. A borrowed slot returns when the defense or its last paired light is gone.",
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
        "Start fresh. Draft B after three waves, then choose a dash, relic and charm rune. Five maps, one wave retry for the entire run. Campaign progress stays separate.",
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
        "Earn a unique legendary weapon from each map on wave eight. Each relic rewards a particular target or position and recharges in 2s.",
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
        "Campaign bosses block tower fire until you answer their special attack. Scout with N. Below 68% health, bosses gain armor and mark defenses. At 30% they accelerate.",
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

export function fieldGuide(root, map = 0) {
  root.innerHTML = `<div class="guideTabs" role="group" aria-label="Guide topics">${pages.map(([name], i) => `<button data-page="${i}">${name}</button>`).join("")}</div><section aria-live="polite"></section>`;
  const buttons = root.querySelectorAll("[data-page]");
  function select(index) {
    let [, title, entries] = pages[index];
    if (index === 0) {
      title = maps[map].name;
      entries = [
        ["N", "Scout the next wave", maps[map].desc],
        [
          "1–5",
          "Build",
          "Each placement costs 10 mana plus gold. Upgrades cost 5 mana plus gold. Move for free between waves. Gold terraces extend ranged reach by 2. Grey rocks block construction.",
        ],
        [
          "Q",
          "Fight",
          "Auto-attack starts on for keyboard players. Tap Shift to toggle, hold left click to aim or hold Fire on touch. Use Q on groups. Dash with Space.",
        ],
        [
          "G",
          "Ready",
          "All players must ready. Rush is optional on waves 2 and 4. Try standard speed on your first clear. Protect every base. Adventure restores 35 HP between waves. Retry a failed wave with the same party.",
        ],
      ];
    }
    buttons.forEach((button, i) =>
      button.setAttribute("aria-pressed", i === index),
    );
    root.querySelector("section").innerHTML =
      `<h3>${title}</h3>${entries.map(([key, name, text]) => `<article><kbd>${key}</kbd><div><strong>${name}</strong><p>${text}</p></div></article>`).join("")}`;
  }
  buttons.forEach((button, i) => (button.onclick = () => select(i)));
  select(0);
}
