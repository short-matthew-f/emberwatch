import { routesFor, gateColors, ALL } from "./routes.js";
import { nightEvent, eventPrize } from "./night.js";
import { landmarks, works } from "./works.js";
import { diversionOpen } from "./diversions.js";
import { elevationSymbols } from "./atlas.js";
import { RUSH_COLOR, HEX_COLOR, CHARGER, HEXER } from "./threats.js";
import { encounters, HERALD } from "./encounters.js";
import { maps } from "./campaign.js";
import {
  rushAgreed,
  rushGold,
  rushInterval,
  rushSpeed,
  huntRadius,
  huntGold,
  huntShards,
  variants,
} from "./difficulty.js";
import {
  siegeRune,
  siegeLoss,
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
  "Casting Hexers and siege Invokers, rushing Chargers, then Healers and Heralds",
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
export const gates = ["Left", "Center", "Right"];
export const enemies = [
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
    "Targets costly, hurt towers",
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
export function chart(s, lanes, routes, focus = ALL) {
  const map = maps[s.map];
  const scale = Math.min(7, 135 / map.halfX, 90 / map.halfZ);
  const pt = ([x, z]) => [164 + x * scale, (map.jumps ? 112 : 118) + z * scale];
  const gem = ({ x, z }, label, color) =>
    `<g transform="translate(${pt([x, z])})" fill="${color}"><path stroke="#082337" stroke-width="2" d="M0-12L9 0 0 12-9 0Z"/><path fill="#ffffffa0" d="M0-9L0 4-5-1Z"/><text x="${s.map !== 5 ? 0 : label === "Ward" ? -12 : 13}" y="24">${label}</text></g>`;
  const tracks = routesFor(map, lanes, focus);
  const roads = map.paths.map(
    (p) =>
      `<polyline points="${p.map(pt).join(" ")}" stroke="#526878" opacity=".68" stroke-width="7"/>`,
  );
  for (const t of tracks)
    roads.push(
      `<polyline points="${t.path.map(pt).join(" ")}" stroke="#112334" stroke-width="5.5"/>`,
    );
  for (const t of tracks.sort((a, b) => Number(!!a.air) - Number(!!b.air))) {
    const pts = t.path.map(pt).join(" ");
    const dash = t.air ? "1 6" : t.turn ? "3 5" : "6 4";
    const opacity = t.turn && !diversionOpen(s) ? 0.68 : 1;
    roads.push(
      `<g opacity="${opacity}"><polyline class="route" points="${pts}" stroke="${t.color}" stroke-width="${t.air ? 2.4 : 3.8}" stroke-dasharray="${dash}"/></g>`,
    );
  }
  if (focus !== ALL) {
    const [x, z] = pt(map.paths[focus][0]);
    return `<svg viewBox="0 0 328 224" role="img" aria-label="${gates[focus]} gate routes" fill="none" stroke-linecap="round" stroke-linejoin="round"><polygon points="${map.outline.map(pt).join(" ")}" fill="#335266" stroke="#76909f" stroke-width="2"/>${roads.join("")}<circle cx="${x}" cy="${z}" r="10" stroke="#0e1929" fill="${gateColors[focus]}" stroke-width="4"/>${map.sites.map((site) => `<path transform="translate(${pt([site.point.x, site.point.z])})" d="M0 -13L10 0L0 13L-10 0Z" fill="${site.color}" stroke="#15213c" stroke-width="3"/>`).join("")}</svg>`;
  }
  if (s.works)
    for (const a of landmarks(s, map)) {
      for (const point of [a, a.end].filter(Boolean))
        roads.push(
          '<circle transform="translate(' +
            pt([point.x, point.z]) +
            ')" r="6" fill="' +
            works[s.map].color +
            '" stroke="#142238"/>',
        );
    }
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
  const rune = siegeRune(s);
  const seal = rune
    ? `<g transform="translate(${pt([rune.x, rune.z])})"><circle r="9" stroke="#ff9862" stroke-width="2" fill="#552537"/><text y="5" fill="#ffd493">!</text></g>`
    : "";
  const target = huntTarget(s);
  const boundary = target
    ? `<circle cx="${pt([target.goal.x, target.goal.z])[0]}" cy="${pt([target.goal.x, target.goal.z])[1]}" r="${scale * huntRadius}" stroke="#ffd668" stroke-width="1.6" stroke-dasharray="3 5"/>`
    : "";
  const portals = lanes.map(
    (g, i) =>
      `<g transform="translate(${pt(map.paths[i][0])})" opacity="${g.count ? 1 : 0.4}">${s.lastWave?.breaches[i] ? `<circle class="breachedGate" r="20" stroke="#ff9176" stroke-width="2.5"><title>${gates[i]} gate cost ${s.lastWave.breaches[i]} HP last wave</title></circle>` : ""}<circle r="16" stroke="${target?.lane === i ? "#ffd668" : gateColors[i]}" stroke-width="${target?.lane === i ? 4 : 2}" fill="#432866"/><text y="5" fill="#fff">${g.count}</text><text x="${i === 1 ? 44 : 0}" y="${i === 1 ? 5 : -22}" fill="#dfceff">${gates[i]}</text></g>`,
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
 <rect width="100%" height="100%" fill="url(#grid)"/><polygon points="${map.outline.map(pt).join(" ")}" fill="#35506755" stroke="#89acd96b"/>${map.basins.map(([x, z, a, b]) => `<ellipse cx="${pt([x, z])[0]}" cy="${pt([x, z])[1]}" rx="${a * scale}" ry="${b * scale}" fill="#060c18" stroke="#5f91a2"/>`).join("")}${map.shelves.map(([w, n, e, s]) => `<rect x="${pt([w, n])[0]}" y="${pt([w, n])[1]}" width="${(e - w) * scale}" height="${(s - n) * scale}" fill="#081121" stroke="#a4b9ca"/>`).join("")}${roads.join("")}${elevationSymbols(map, pt, scale)}${boundary}${dots.join("")}${seal}${portals.join("")}${pads}${forks}${map.sites.map(({ point, name, color }) => gem(point, name, color)).join("")}${calls.join("")}</svg>`;
}
export function waveRecap(s) {
  const r = s.lastWave;
  if (!r) return "";
  const total = r.hero + r.defense;
  const damage = r.breaches
    .map((loss, i) =>
      loss ? `<span class="breach">${gates[i]} −${loss} HP</span>` : "",
    )
    .join("");
  const bonus = eventPrize(s.night, r);
  const result =
    r.rush === 1
      ? `<b>Rush +${rushGold(r.wave)} gold</b>`
      : r.rush === -1
        ? '<span class="breach">Rush missed</span>'
        : "";
  return `<div class="waveRecap" aria-label="Previous wave report">
    <strong>Wave ${r.wave}</strong>
    ${bonus ? "<b>Challenge +" + bonus + " gold</b>" : ""}${result}${damage || "<span>No breaches</span>"}
    ${total ? `<span>${Math.round((100 * r.defense) / total)}% by defenses</span>` : ""}
    ${r.lost ? `<span>${r.lost} ${r.lost === 1 ? "defense" : "defenses"} lost</span>` : ""}
  </div>`;
}

function rushOffer(s, id) {
  const payout = rushGold(s.wave);
  const p = s.players.find((p) => p.id === id);
  if (!payout || !p || s.phase !== "Build") return "";
  const active = rushAgreed(s);
  const party = s.players.length > 1;
  const count = s.players.filter((u) => u.rushVote).length;
  const action = p.rushVote
    ? party
      ? "Withdraw vote"
      : "Cancel Rush"
    : party
      ? "Vote for Rush"
      : "Enable Rush";
  const status = p.ready
    ? "Unready to vote"
    : active
      ? "Rush selected"
      : party
        ? `${count}/${s.players.length} votes`
        : "Optional";
  return `<div class="rushOffer ${active ? "agreed" : ""}">
    <svg viewBox="0 0 48 54" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round">
      <path d="M24 2 45 14v25L24 52 3 39V14Z" stroke-width="1.5" fill="#131b2c"/>
      <path d="M24 7 41 17v20L24 47 7 37V17Z" opacity=".38"/>
      <path fill="currentColor" d="M12 34 24 24l12 10-12-4zm0-9 12-11 12 11-12-5z"/>
      <path d="m21 37 3-3 3 3-3 3Z" fill="currentColor"/>
    </svg>
    <div><strong>Rush</strong> <b>+${payout} team gold</b>
      <p>${Math.round((1 - rushInterval) * 100)}% shorter spawn gaps, ${Math.round((rushSpeed - 1) * 100)}% faster enemies and extra Bastions.</p>
      <p>${party ? "All must agree. " : ""}Earn gold if ${maps[s.map].spire ? "all three bases take" : maps[s.map].ward ? "both objectives take" : "the crystal takes"} no damage.</p>
    </div>
    <div class="rushChoice"><button id="voteRush" type="button" aria-pressed="${p.rushVote}" ${p.ready ? "disabled" : ""}>${action}</button><small role="status">${status}</small></div>
  </div>`;
}
export function eventBrief(s, lane) {
  const e = nightEvent(s.night, s.wave);
  if (!e || (lane != null && lane !== e.lane)) return "";
  return (
    '<div class="eliteBrief"><div><b>' +
    e.name +
    " · " +
    gates[e.lane] +
    " gate</b> " +
    e.text +
    " Keep all bases unharmed this wave for +" +
    e.gold +
    " team gold.</div></div>"
  );
}
export function battlePlan(s, id) {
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
      6: "Wraiths pass through walls. Cover both bases with ranged defenses.",
      7: "Saboteurs can reach any base. Keep costly defenses back from the roads.",
    }[s.map];
  const rune = siegeRune(s);
  const tips =
    escortTip ||
    (s.wave === 1 && lanes.some((g) => g.types[2])
      ? "A Brute is coming. Break its blue armor with a tower hit or a wall across the road."
      : "") ||
    (s.wave === 2
      ? "Chargers rush after a short windup. Slow or stun them, or let them crash into a wall."
      : s.wave === 4
        ? "Hexers silence exposed upgrades for 3s. Guard the pink ring or use Disrupt."
        : "") ||
    (s.wave === 3
      ? "Brutes resist repeated stuns. Break their blue armor with a tower hit or a wall across the road."
      : lanes.some((g) => g.types[3])
        ? encounters[s.map].tip
        : s.map === 6
          ? `Hold each gold beacon for 1.5s to stun nearby foes and earn ${beaconReward} gold. Both are optional.`
          : s.map === 7
            ? `Ward · ${routes[0] + routes[3]} enemies   ◆   Crystal · ${routes[1]}   ◆   Spire · ${routes[2]}. Jump with Z, E and J.`
            : lanes.some((g) => g.types[HERALD])
              ? "Stun or defeat the flag bearer to stop its allies speeding up."
              : lanes.some((g) => g.types[7])
                ? "Set a ranged tower to Flyers or build a Roost to intercept wyverns."
                : lanes.some((g) => g.types[4])
                  ? "Keep costly defenses back from the road. Saboteurs favor them."
                  : lanes.some((g) => g.types[1])
                    ? "Use First to catch runners slipping past the front line."
                    : "Place a ranged defense beside the center road. Save space near the crystal.");
  return `<div class="reportIntro">${maps[s.map].name} <span>◆</span> ${total} enemies <span>◆</span> ${s.players.length} ${s.players.length === 1 ? "hero" : "heroes"} <button type="button" class="allRoutes" data-trace="-1">All routes</button></div>
 ${eventBrief(s)}${rushOffer(s, id)}${orders}<div class="planBody"><section>${chart(s, lanes, routes)}<div class="gatePings">${lanes.map((g, i) => `<button data-gate="${i}" ${g.count ? "" : "disabled"}>Ping ${gates[i].toLowerCase()}</button>`).join("")}</div></section>
 <table><thead><tr><th>Enemy</th>${gates.map((t, i) => `<th>${lanes[i].count ? `<button class="gateLink" style="color:${gateColors[i]}" data-inspect="${i}" aria-label="Inspect ${t} gate">${t} ›</button>` : t}</th>`).join("")}</tr></thead><tbody>${rows}</tbody><tfoot><tr><th>Gate total</th>${lanes.map((g) => `<td>${g.count}</td>`).join("")}</tr></tfoot></table></div>
 <p class="planTip">${works[s.map] ? "<b>" + works[s.map].name + " · " + (works[s.map].options[s.works - 1] || "Off") + "</b> " + works[s.map].tip + " Press Y while building to cycle. " : ""}${maps[s.map].diversion && lanes[1].count ? `<b>${maps[s.map].diversion.name} · ${s.diversion?.auto ? "Auto on" : "Manual"}</b> Teal dashes show the center detour. Toggle Auto with E while building or arm once during combat. ` : ""}${rune ? `<b>Siege · ${gates[rune.lane]} gate.</b> Hit the Invoker with any defense before its 3s cast ends at the orange rune or lose ${siegeLoss} base HP. ` : ""}${tips}</p>${waveRecap(s)}`;
}
