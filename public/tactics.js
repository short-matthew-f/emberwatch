import { formations, waveFormation } from "./formations.js";
import { slotsUsed, slotInfo } from "./economy.js";
import { chapterTip } from "./fronts.js";
import { waveTheme, waveCount } from "./waves.js";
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
  siegeDamage,
  huntTarget,
  forecast,
  limit,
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
    current === 0 && [14, 21].includes(b.type)
      ? towers[b.type].name + " hunts flyers first"
      : current === 0 && b.type === 18
        ? "Stay on one target to build charge"
        : current === 0 && b.type === 23
          ? "Hunt ground foes closest to their goal"
          : current === 0 && [22, 24, 25].includes(b.type)
            ? "Nearest ground foe to the companion"
            : advice[current];
  return `<div class="orders"><div role="group" aria-label="Target priority"><strong>Target <kbd>T</kbd></strong>${choices.map((i) => `<button data-op="priority" data-mode="${i}" aria-pressed="${current === i}">${names[i]}</button>`).join("")}</div><small>${note}</small></div>`;
}
export const gates = ["Left", "Center", "Right"];
export function gateNames(s) {
  return maps[s.map].gateNames;
}
// The simulation tracks three fronts for damage reports. Split their queues
// by actual entrance here, leaving the existing shared-gate forks intact.
export function gateForecast(s) {
  const plan = forecast(s);
  const map = maps[s.map];
  const entrances = map.entrances.map(() => ({
    count: 0,
    queue: [],
    types: Array(HEXER + 1).fill(0),
    elites: [0, 0, 0, 0],
  }));
  for (const front of plan.gates)
    for (const e of front.queue) {
      const gate = entrances[map.gateForRoute[e.route]];
      gate.count++;
      gate.queue.push(e);
      gate.types[e.type]++;
      if (e.elite) gate.elites[e.elite]++;
    }
  return { ...plan, gates: entrances };
}
export function huntGate(s, hunt) {
  return gateNames(s)[maps[s.map].gateForRoute[hunt.route]];
}
function buildAdvice(s, lanes, id) {
  const map = maps[s.map];
  if ((map.rearFronts && !s.campaign) || s.mode === 3 || s.night) return "";
  const rear = lanes.slice(3).reduce((n, g) => n + g.count, 0);
  const next =
    s.wave < waveCount(s)
      ? gateForecast({ ...s, wave: s.wave + 1 }).gates
      : null;
  const opening = next?.flatMap(({ count }, i) =>
    count && !lanes[i].count ? [map.gateNames[i]] : [],
  );
  const notice = opening?.length
    ? `Next wave opens ${opening.join(", ")}. `
    : "";
  const warning = map.jumps
    ? lanes
        .slice(3)
        .flatMap(({ count }, i) => {
          if (!count) return [];
          const route = map.entrances[i + 3].routes[0];
          const site = map.sites.find((a) => a.point === map.goals[route]);
          return [`<b>${map.gateNames[i + 3]} → ${site.name} · ${count}</b> `];
        })
        .join(" ")
    : rear
      ? `<b>${rear} from the rear</b> · ${map.rearFronts ? map.desc : "These roads bypass the crossroads."} `
      : "";
  const player = s.personal && s.players.find((p) => p.id === id);
  const slots = player && slotInfo(s, player, limit(s));
  const space = slots
    ? `${slots.open} open for you · Team ${slots.used}/${limit(s)} used${slots.pairOpen ? " · Second light fits" : ""}`
    : `${Math.max(0, limit(s) - slotsUsed(s))} of ${limit(s)} tower slots free`;
  return `<div class="rotationTip">${warning}${notice}<span>${space} · Move for free or sell for 80% between waves.</span></div>`;
}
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
    "Slow it or block with a Barricade or Titan",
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
  const gates = gateNames(s);
  const map = maps[s.map];
  const scale = Math.min(7, 135 / map.halfX, 84 / map.halfZ);
  const pt = ([x, z]) => [164 + x * scale, (map.jumps ? 112 : 118) + z * scale];
  const gem = ({ x, z }, label, color) =>
    `<g transform="translate(${pt([x, z])})" fill="${color}"><path stroke="#082337" stroke-width="2" d="M0-12L9 0 0 12-9 0Z"/><path fill="#ffffffa0" d="M0-9L0 4-5-1Z"/><text x="${s.map !== 5 ? 0 : label === "Ward" ? -12 : 13}" y="24">${label}</text></g>`;
  const roads = map.paths.map(
    (p, i) =>
      `<g opacity="${routes[i] ? 1 : 0.22}"><polyline points="${p.map(pt).join(" ")}" stroke="#34485c" stroke-width="9"/><polyline class="route" points="${p.map(pt).join(" ")}" stroke="var(--gold)" stroke-width="2" stroke-dasharray="4 6"/></g>`,
  );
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
  if (map.diversion)
    roads.push(
      `<polyline points="${map.diversion.spur.map(pt).join(" ")}" stroke="#66ffdf" stroke-width="2.7" stroke-dasharray="4 3" opacity="${diversionOpen(s) ? 1 : 0.65}"/>`,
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
  const rune = siegeRune(s);
  const seal = rune
    ? `<g transform="translate(${pt([rune.x, rune.z])})"><circle r="9" stroke="#ff9862" stroke-width="2" fill="#552537"/><text y="5" fill="#ffd493">!</text></g>`
    : "";
  const target = huntTarget(s);
  const boundary = target
    ? `<circle cx="${pt([target.goal.x, target.goal.z])[0]}" cy="${pt([target.goal.x, target.goal.z])[1]}" r="${scale * huntRadius}" stroke="#ffd668" stroke-width="1.6" stroke-dasharray="3 5"/>`
    : "";
  // Older checkpoints only recorded the front, not the exact entrance.
  const gateLoss = s.lastWave?.gateLoss;
  const previous =
    !gateLoss && s.lastWave?.wave >= 4 && s.lastWave.breaches.some(Boolean)
      ? forecast({ ...s, wave: s.lastWave.wave }).routes
      : null;
  const portals = lanes.map((g, i) => {
    const [x, y] = pt(map.entrances[i].start);
    // Separate the two close eastern markers at the Mines.
    const dy = s.map === 1 && i === 2 ? -12 : 0;
    const center = i === 1 || gates[i] === "South";
    const labelY = center
      ? 5
      : i >= 3 && map.rearFronts && gates[i] !== "NE"
        ? 29
        : -22;
    const marked = map.gateForRoute[target?.route] === i;
    const front = i < 3 ? i : (map.rearFronts?.[i - 3] ?? i - 3);
    const active = previous
      ? map.entrances[i].routes.some((r) => previous[r])
      : i < 3;
    const breach = gateLoss
      ? gateLoss[i]
      : active && s.lastWave?.breaches[front];
    return `<g transform="translate(${x},${y + dy})" opacity="${g.count ? 1 : 0.4}">
      ${breach ? `<circle class="breachedGate" r="20" stroke="#ff9176" stroke-width="2.5"><title>${gateLoss ? map.gateNames[i] + " gate" : gates[front] + " front"} lost ${breach} HP last wave</title></circle>` : ""}
      <circle r="16" stroke="${marked ? "#ffd668" : "#bda0ff"}" stroke-width="${marked ? 4 : 2}" fill="#432866"/>
      <text y="5" fill="#fff">${g.count}</text>
      <text x="${center ? 44 : 0}" y="${labelY}" fill="#dfceff">${gates[i]}</text></g>`;
  });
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
  const damage = (r.gateLoss ?? r.breaches)
    .map((loss, i) =>
      loss
        ? `<span class="breach">${r.gateLoss ? gateNames(s)[i] + " gate" : gates[i] + " front"} −${loss} HP</span>`
        : "",
    )
    .join("");
  const result =
    r.rush === 1
      ? `<b>Rush +${rushGold(r.wave)} gold</b>`
      : r.rush === -1
        ? '<span class="breach">Rush missed</span>'
        : "";
  return `<div class="waveRecap" aria-label="Previous wave report">
    <strong>Wave ${r.wave}</strong>
    ${result}${damage || "<span>No breaches</span>"}
    ${r.healed ? `<b>Healing +${r.healed} HP</b>` : ""}
    ${r.repaired ? `<b>Repair +${r.repaired} HP</b>` : ""}
    ${damage && maps[s.map].sites.length === 1 ? `<span>Crystal ${s.hp}/1000</span>` : ""}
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
export function siegeBriefing(s) {
  const rune = siegeRune(s);
  if (!rune) return "";
  const crossing =
    s.map === 4 && rune.lane !== 1
      ? ` → ${rune.x < 0 ? "left" : "right"} side of the bridge`
      : "";
  return `<b>Siege · ${gateNames(s)[rune.lane]} gate${crossing}.</b> Use a basic attack during the Invoker’s 3s cast at the orange rune to save ${siegeDamage(s)} base HP. `;
}
// Derive gate names and departure times from the physical entrance
// queues, including rear roads, rather than the three logical fronts.
function formationGroups(s, lanes) {
  const key = waveFormation(s);
  if (!key) return [];
  const units = lanes
    .flatMap((g, gate) =>
      g.queue
        .filter((e) => e.formation === key)
        .map((e) => ({ gate, slot: e.slot, at: e.at })),
    )
    .sort((a, b) => b.slot - a.slot);
  const groups = [];
  for (let i = 0; i < units.length; i += formations[key].troops.length) {
    const group = units.slice(i, i + formations[key].troops.length);
    groups.push({
      slots: group.map((e) => e.slot),
      gates: [...new Set(group.map((e) => e.gate))],
      at: Math.ceil(group[0].at),
    });
  }
  return groups;
}
function formationBrief(s, lanes) {
  const key = waveFormation(s);
  if (!key) return "";
  const group = formations[key];
  const orders = formationGroups(s, lanes).map(({ gates, at }) => {
    const links = gates
      .map(
        (i) =>
          `<button class="gateLink" data-inspect="${i}">${gateNames(s)[i]} ›</button>`,
      )
      .join(" ");
    return `<span>${at}s · ${links}</span>`;
  });
  return orders.length
    ? `<div class="formationNote ordersBrief"><b>${group.name}</b>${orders.join(" ")}<div>${group.tip}</div></div>`
    : "";
}

// Recompute only when a wave changes. The HUD consumes the existing
// spawn countdown, so online play needs no extra messages or timers.
export function formationCaller() {
  let previous, calls;
  return (s) => {
    const key = waveFormation(s);
    if (!key || s.phase !== "Battle") return "";
    if (
      !previous ||
      previous.map !== s.map ||
      previous.wave !== s.wave ||
      previous.roll !== s.roll ||
      previous.count !== s.players.length ||
      previous.mode !== s.mode
    ) {
      previous = {
        map: s.map,
        wave: s.wave,
        roll: s.roll,
        count: s.players.length,
        mode: s.mode,
      };
      calls = new Map();
      for (const { gates, slots } of formationGroups(
        s,
        gateForecast(s).gates,
      )) {
        const message =
          formations[key].name +
          " · " +
          gates.map((i) => gateNames(s)[i]).join(" / ");
        for (const slot of slots) calls.set(slot - 1, message);
      }
    }
    return calls.get(s.left) || "";
  };
}
export function battlePlan(s, id) {
  const { total, gates: lanes, routes } = gateForecast(s);
  const gates = gateNames(s);
  const map = maps[s.map];
  const targets =
    map.sites.length > 1
      ? map.sites
          .map(({ point, name }) => {
            const count = routes.reduce(
              (sum, n, r) => sum + (map.goals[r] === point ? n : 0),
              0,
            );
            return `${name} · ${count}`;
          })
          .join("  ◆  ")
      : "";
  const split = lanes.length > 3 && lanes.slice(3).some((g) => g.count);
  const columns = split ? lanes : lanes.slice(0, 3);
  const rows = [3, HEXER, CHARGER, HERALD, 7, 4, 5, 6, 8, 2, 1, 0]
    .map((k) => {
      const [name, note, color, path] = enemies[k];
      if (!lanes.some((g) => g.types[k])) return "";
      return `<tr data-kind="${k}"><th scope="row"><div><svg viewBox="0 0 24 24" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${path}"/></svg><span style="color:${color}">${name}<small>${note}</small></span></div></th>${columns.map((g) => `<td>${g.types[k] || "–"}</td>`).join("")}</tr>`;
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
    ? `<div class="eliteBrief">${hunt ? `<div><b>◆ Optional hunt · ${huntGate(s, hunt)} gate</b> Defeat the marked ${enemies[hunt.type][0]} before it enters the gold circle. Clear the wave for +${huntGold} team gold and +${huntShards(s.mode)} shards each.</div>` : ""}${traits}${s.mode === 2 ? "<div><b>Aftershock</b> Fallen elites explode after 1.7s. Dodge red circles and spread out defenses.</div>" : ""}</div>`
    : "";
  const escortTip =
    s.wave === 4 &&
    {
      5: "Armored Brutes attack both objectives. Put a damaging defense on each approach.",
      6: "Wraiths pass through walls. Cover both bases with ranged defenses.",
      7: "Saboteurs can reach any base. Keep costly defenses back from the roads.",
    }[s.map];
  const tips =
    waveTheme(s)?.tip ||
    escortTip ||
    (s.wave === 1 && lanes.some((g) => g.types[2])
      ? "A Brute is coming. Break its blue armor with a tower hit or a Barricade or Titan across the road."
      : "") ||
    (s.wave === 2
      ? "Chargers rush after a short windup. Slow or stun them, or let them crash into a Barricade or Titan."
      : s.wave === 4 && lanes.some((g) => g.types[HEXER])
        ? "A Hexer can silence a defense for 3s. Stand in the pink ring to protect it, or set a tower to Disrupt."
        : "") ||
    (s.wave === 3
      ? "Brutes resist repeated stuns. Break their blue armor with a tower hit or a Barricade or Titan across the road."
      : lanes.some((g) => g.types[3])
        ? encounters[s.map].tip
        : s.map === 6
          ? `Hold each gold beacon for 1.5s to stun nearby foes and earn ${beaconReward} gold. Both are optional.`
          : s.map === 7
            ? "Jump to the Ward with Z, Crystal with E or Spire with J."
            : lanes.some((g) => g.types[HERALD])
              ? "Stun or defeat the flag bearer to stop its allies speeding up."
              : lanes.some((g) => g.types[7])
                ? "Set a ranged tower to Flyers. Ground traps cannot hit wyverns."
                : lanes.some((g) => g.types[4])
                  ? "Keep costly defenses back from the road. Saboteurs favor them."
                  : lanes.some((g) => g.types[1])
                    ? "Use First to catch runners slipping past the front line."
                    : "Place a ranged defense beside the center road. Save space near the crystal.");
  return `<div class="reportIntro">${maps[s.map].name} <span>◆</span> ${total} enemies <span>◆</span> ${s.players.length} ${s.players.length === 1 ? "hero" : "heroes"}${targets ? ` <b><span>◆</span> ${targets}</b>` : ""}</div>
 ${formationBrief(s, lanes)}${waveRecap(s)}${rushOffer(s, id)}${orders}${buildAdvice(s, lanes, id)}<div class="planBody${split ? " splitGates" : ""}"><section>${chart(s, lanes, routes)}<div class="gatePings">${columns.map((g, i) => `<button data-gate="${i}" ${g.count ? "" : "disabled"}>Ping ${gates[i].toLowerCase()}</button>`).join("")}</div></section>
 <table><thead><tr><th>Enemy</th>${gates
   .slice(0, columns.length)
   .map(
     (t, i) =>
       `<th>${lanes[i].count ? `<button class="gateLink" data-inspect="${i}" aria-label="Inspect ${t} gate">${split ? (t.length <= 2 ? t : t[0]) : t} ›</button>` : split ? "–" : t}</th>`,
   )
   .join(
     "",
   )}</tr></thead><tbody>${rows}</tbody><tfoot><tr><th>Gate total</th>${columns.map((g) => `<td>${g.count}</td>`).join("")}</tr></tfoot></table></div>
 <p class="planTip">${works[s.map] ? "<b>" + works[s.map].name + " · " + (works[s.map].options[s.works - 1] || "Off") + "</b> " + works[s.map].tip + " Press Y while building to cycle. " : ""}${maps[s.map].diversion && lanes[1].count ? `<b>${maps[s.map].diversion.name} · ${s.diversion?.auto ? "Auto on" : "Manual"}</b> Teal dashes show the center detour. Toggle Auto with E while building or arm once during combat. ` : ""}${siegeBriefing(s)}${chapterTip(s)} ${tips}</p>`;
}
