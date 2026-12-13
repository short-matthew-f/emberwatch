import { RUSH_COLOR, HEX_COLOR, CHARGER, HEXER } from "./threats.js";
import { encounters, HERALD } from "./encounters.js";
import { maps } from "./campaign.js";
import { huntRadius, huntGold, huntShards, variants } from "./difficulty.js";
import {
  huntTarget,
  forecast,
  priorities,
  towers,
  beaconReward,
} from "./game.js";

const names = ["Auto", "First", "Heavy", "Flyers", "Disrupt"];
const advice = [
  "Nearest enemy in range",
  "Shortest remaining route to its crystal",
  "Highest maximum HP",
  "Flyers first, then nearest ground foe",
  "Casting Hexers, rushing Chargers, then Healers and Heralds",
];
export function targeting(b) {
  const choices = priorities(b.type);
  if (!choices.length) return "";
  const current = b.priority || 0;
  const note =
    current === 0 && [14, 23].includes(b.type)
      ? towers[b.type].name + " hunts flyers first"
      : current === 0 && b.type === 18
        ? "Stay on one target to build charge"
        : current === 0 && [20, 24].includes(b.type)
          ? "Nearest ground foe to the companion"
          : advice[current];
  return `<div class="orders"><div role="group" aria-label="Target priority"><strong>Target <kbd>T</kbd></strong>${choices.map((i) => `<button data-op="priority" data-mode="${i}" aria-pressed="${current === i}">${names[i]}</button>`).join("")}</div><small>${note}</small></div>`;
}
const gates = ["Left", "Center", "Right"];
const enemies = [
  [
    "Grunt",
    "Marches down the road",
    "#b2a3ff",
    "M4 8L2 3l6 3 4-2 4 2 6-3-2 5v8l-8 5-8-5zM7 11l2 1m8-1-2 1M9 16h6",
  ],
  [
    "Runner",
    "Fast on open roads",
    "#ffe095",
    "M3 7h6M2 12h4m-3 5h6M9 5l6 7-6 7m6-14 6 7-6 7",
  ],
  [
    "Brute",
    "Towers break armor",
    "#94e4ff",
    "M4 20V9h4V4h4v4h4V5h4v13l-5 3H9zM8 9v4m4-5v4m4-4v4",
  ],
  [
    "Boss",
    "Changes tactics as HP falls",
    "#ff8275",
    "M3 6l5 5 4-8 4 8 5-5-2 11H5zM6 21h12",
  ],
  [
    "Saboteur",
    "Hunts expensive defenses",
    "#ff9a78",
    "M14 6a8 8 0 1 1-5 0V4h5zM12 4l4-2m3 1v5m-2-2h5",
  ],
  [
    "Healer",
    "Restores nearby enemies",
    "#8cf7aa",
    "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
  ],
  [
    "Wraith",
    "Passes through barricades",
    "#9feaff",
    "M4 21V11a8 8 0 0 1 16 0v10l-4-3-4 3-4-3zM9 10v2m6-2v2",
  ],
  [
    "Wyvern",
    "Flies straight to its crystal",
    "#6ae8ff",
    "M12 10L8 5 2 3l3 10 5 2 2 6 2-6 5-2 3-10-6 2z",
  ],
  [
    "Invoker",
    "Strikes from a distance",
    "#ed97fa",
    "M5 20L17 8M13 6l3-4 6 1-1 6-4 2zM2 13l4-1m4 9 1-4",
  ],
  ["Herald", "Speeds up nearby troops", "#ffd26e", "M5 22V3m0 1h14l-3 5 3 5H5"],
  [
    "Charger",
    "Slow it or block with a wall",
    RUSH_COLOR,
    "M3 5l7 7-7 7m9-14 7 7-7 7",
  ],
  [
    "Hexer",
    "Guard the pink ring",
    HEX_COLOR,
    "M12 2 21 7v10l-9 5-9-5V7ZM7 9l10 6M7 15l10-6",
  ],
];
function chart(s, lanes, routes) {
  const map = maps[s.map];
  const scale = Math.min(7, 135 / map.halfX, 90 / map.halfZ);
  const pt = ([x, z]) => [164 + x * scale, (map.jumps ? 112 : 118) + z * scale];
  const gem = ({ x, z }, label, color) =>
    `<g transform="translate(${pt([x, z])})" fill="${color}"><path stroke="#082337" stroke-width="2" d="M0-12L9 0 0 12-9 0Z"/><path fill="#ffffffa0" d="M0-9L0 4-5-1Z"/><text x="${s.map !== 5 ? 0 : label === "Ward" ? -12 : 13}" y="24">${label}</text></g>`;
  const roads = map.paths.map(
    (p, i) =>
      `<g opacity="${routes[i] ? 1 : 0.22}"><polyline points="${p.map(pt).join(" ")}" stroke="#34485c" stroke-width="9"/><polyline class="route" points="${p.map(pt).join(" ")}" stroke="var(--gold)" stroke-width="2" stroke-dasharray="4 6"/></g>`,
  );
  const pads = map.beacons
    ? map.jumps
        .map(
          ({ x, z }) =>
            `<g transform="translate(${pt([x, z])})"><circle r="8" fill="#654124" stroke="#ffd759" stroke-width="2"/><circle r="3" fill="#fff1b8"/></g>`,
        )
        .join("")
    : "";
  const forks =
    map.jumps && lanes[1].count
      ? [3, 1]
          .map(
            (i) =>
              `<text x="${i === 3 ? 116 : 212}" y="57" fill="#ffe6ac">${routes[i]}</text>`,
          )
          .join("")
      : "";
  const target = huntTarget(s);
  const boundary = target
    ? `<circle cx="${pt([target.goal.x, target.goal.z])[0]}" cy="${pt([target.goal.x, target.goal.z])[1]}" r="${scale * huntRadius}" stroke="#ffd668" stroke-width="1.6" stroke-dasharray="3 5"/>`
    : "";
  const portals = lanes.map(
    (g, i) =>
      `<g transform="translate(${pt(map.paths[i][0])})" opacity="${g.count ? 1 : 0.4}"><circle r="16" stroke="${target?.lane === i ? "#ffd668" : "#bda0ff"}" stroke-width="${target?.lane === i ? 4 : 2}" fill="#432866"/><text y="5" fill="#fff">${g.count}</text><text x="${i === 1 ? 44 : 0}" y="${i === 1 ? 5 : -22}" fill="#dfceff">${gates[i]}</text></g>`,
  );
  const dots = s.builds.map(
    (b) =>
      `<circle cx="${pt([b.x, b.z])[0]}" cy="${pt([b.x, b.z])[1]}" r="3.8" fill="#ffd07d" stroke="#4c3524" stroke-width="1.4"><title>${towers[b.type].name}</title></circle>`,
  );
  const calls = s.marks
    .filter((m) => m.kind === 2)
    .map(
      (m) =>
        `<g transform="translate(${pt([m.x, m.z])})"><circle class="mapPing" r="19" stroke="#fff0a5" stroke-width="3"/><circle r="22" stroke="#ffc645" stroke-width="1"/></g>`,
    );
  return `<svg class="routeMap" viewBox="0 0 328 218" role="img" aria-label="Gate totals, roads, existing defenses and objectives" text-anchor="middle" fill="none" stroke-linecap="round" stroke-linejoin="round">
 <defs><pattern id="grid" width="21" height="21" patternUnits="userSpaceOnUse"><path d="M0 21V0H21" stroke="#91bbdc1a"/></pattern></defs>
 <rect width="100%" height="100%" fill="url(#grid)"/>${roads.join("")}${boundary}${dots.join("")}${portals.join("")}${pads}${forks}${map.ward ? gem(map.ward, "Ward", "#ffce72") : ""}${gem(map.core, "Crystal", "#7cedff")}${calls.join("")}</svg>`;
}
export function battlePlan(s) {
  const { total, gates: lanes, routes } = forecast(s);
  const rows = [3, HEXER, CHARGER, HERALD, 7, 4, 5, 6, 8, 2, 1, 0]
    .map((k) => {
      const [name, note, color, path] = enemies[k];
      if (!lanes.some((g) => g.types[k])) return "";
      return `<tr data-kind="${k}"><th scope="row"><div><svg viewBox="0 0 24 24" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${path}"/></svg><span style="color:${color}">${name}<small>${note}</small></span></div></th>${lanes.map((g) => `<td>${g.types[k] || "–"}</td>`).join("")}</tr>`;
    })
    .join("");
  const hunt = huntTarget(s);
  const traits = variants
    .map((v, kind) => {
      const count = lanes.reduce((n, gate) => n + gate.elites[kind], 0);
      if (!count) return "";
      return `<div><b style="color:${v.color}">${count} × ${v.name}</b> ${v.tip}</div>`;
    })
    .join("");
  const orders = traits
    ? `<div class="eliteBrief">${hunt ? `<div><b>◆ Optional hunt · ${gates[hunt.lane]} gate</b> Defeat the marked ${enemies[hunt.type][0]} before it enters the gold circle. Clear the wave for +${huntGold} team gold and +${huntShards(s.mode)} shards each.</div>` : ""}${traits}${s.mode === 2 ? "<div><b>Aftershock</b> Fallen elites explode after 1.7s. Dodge red circles and spread out defenses.</div>" : ""}</div>`
    : "";
  const escortTip =
    s.wave === 4 &&
    {
      5: "Armored Brutes attack both objectives. Put a damaging defense on each approach.",
      6: "Wraiths pass through walls. Cover the last junction with ranged defenses.",
      7: "Saboteurs attack both fronts. Keep costly defenses back from the roads.",
    }[s.map];
  const tips =
    escortTip ||
    (s.wave === 2
      ? "Chargers rush after a short windup. Slow or stun them, or let them crash into a wall."
      : s.wave === 4
        ? "A Hexer can silence a defense for 3s. Stand in the pink ring to protect it, or set a tower to Disrupt."
        : "") ||
    (s.wave === 3
      ? "Brutes resist repeated stuns. Break their blue armor with a tower hit or a wall across the road."
      : lanes.some((g) => g.types[3])
        ? encounters[s.map].tip
        : s.map === 6
          ? `Hold each gold beacon for 1.5s to stun nearby foes and earn ${beaconReward} gold. Both are optional.`
          : s.map === 7
            ? `Ward · ${routes[0] + routes[3]} enemies   ◆   Crystal · ${routes[1] + routes[2]} enemies. Jump with Z and E.`
            : lanes.some((g) => g.types[HERALD])
              ? "Stun or defeat the flag bearer to stop its allies speeding up."
              : lanes.some((g) => g.types[7])
                ? "Set a ranged tower to Flyers or build a Roost to intercept wyverns."
                : lanes.some((g) => g.types[4])
                  ? "Keep costly defenses back from the road. Saboteurs favor them."
                  : lanes.some((g) => g.types[1])
                    ? "Use First to catch runners slipping past the front line."
                    : "Place a ranged defense beside the center road. Save space near the crystal.");
  return `<div class="reportIntro">${maps[s.map].name} <span>◆</span> ${total} enemies <span>◆</span> ${s.players.length} ${s.players.length === 1 ? "hero" : "heroes"}</div>
 ${orders}<div class="planBody"><section>${chart(s, lanes, routes)}<div class="gatePings">${lanes.map((g, i) => `<button data-gate="${i}" ${g.count ? "" : "disabled"}>Ping ${gates[i].toLowerCase()}</button>`).join("")}</div></section>
 <table><thead><tr><th>Enemy</th>${gates.map((t) => `<th>${t}</th>`).join("")}</tr></thead><tbody>${rows}</tbody><tfoot><tr><th>Gate total</th>${lanes.map((g) => `<td>${g.count}</td>`).join("")}</tr></tfoot></table></div>
 <p class="planTip">${tips}</p>`;
}
