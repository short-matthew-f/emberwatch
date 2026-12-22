import { CHARGER, HEXER } from "./threats.js";
import { HERALD } from "./encounters.js";

// Listed in arrival order. The scout and the server use the same six
// existing slots. Keep the last hunt, boss and escort slots intact.
export const formations = {
  column: {
    name: "Armored column",
    label: "Column",
    troops: [2, 2, 5, HERALD, 1, 1],
    tip: "Slow or block Brutes. From Skyreach or on harder modes, use control, siege or acid to bypass their guard.",
  },
  demolition: {
    name: "Demolition crew",
    label: "Demolition",
    troops: [CHARGER, CHARGER, 4, 4, HEXER, 0],
    tip: "Block or snare the Chargers before they reach your towers. Interrupt the Hexer or let Sanctuary cleanse the hex.",
  },
  split: {
    name: "Divided assault",
    label: "Split",
    troops: [7, 7, 6, 7, 7, 6],
    tip: "Fast flyers. Bring Falconry or set a tower to Flyers. Slow Wraiths or guard the objective.",
  },
  attrition: {
    name: "War of attrition",
    label: "Attrition",
    troops: [0, 2, 5, 0, 0, 5],
    tip: "Healers pulse every 2s. Burn or acid cuts healing by 75%. Repair the front line.",
  },
};
const finale = [
  "column",
  "demolition",
  "column",
  "split",
  "split",
  null,
  "attrition",
  null,
];

export function advanced(s) {
  return s.wave >= 4 && !!s.campaign && !s.night && s.mode !== 3;
}

export function waveFormation(s) {
  if (!advanced(s)) return;
  return s.wave === 8
    ? finale[s.map]
    : ["column", "demolition", "split", "attrition"][s.wave - 4];
}

export function formationOrder(s, n, plan) {
  const key = waveFormation(s);
  if (!key) return;
  // On siege maps the air attack follows the Invoker's departure. The
  // flyers take a shorter route while the Invoker walks to its rune.
  const split = key === "split";
  const alongside = split && s.wave === 6 && s.map !== 0;
  // Attrition brings a second group on the same route when there is
  // room for a breather between packs before the finale.
  const repeat = key === "attrition" && n > plan.finale + 6;
  // In larger parties send the second column down another road.
  // Slots 21–26 fall between the hunt and the late twin boss, outside
  // the named pairs, hunts, siege and the final two themed volleys.
  const flank =
    // A trio can hold two fronts but cannot double up on both.
    (s.players.length === 4 ||
      (s.players.length === 3 && ![3, 5, 6].includes(s.map))) &&
    s.map !== 7 &&
    key !== "attrition" &&
    n >= 21 &&
    n <= 26;
  // On a short gate timer the party can fill the entire wave with
  // finale slots (Citadel wave seven). Use a complete volley there.
  let head = plan.finale + (repeat ? 18 : 6);
  if (flank || plan.total === plan.finale) head = 26;
  else if (alongside) head = 12;
  const index = head - n;
  if (index < 0 || index >= 6) return;
  const type = formations[key].troops[index];
  const turn = s.roll + s.map + s.wave;
  const lane = split ? [0, 2, 1][index % 3] : (turn + Number(flank)) % 3;
  return { lane, route: lane, type, formation: key, rank: index };
}

// Map-specific relief applies to ordinary troops and formations alike.
// Elsewhere only the announced groups scale. Bosses retain their own ramp.
export function formationStrength(s, entry, party) {
  if (!advanced(s) || entry.type === 3) return 1;
  // The short Citadel timer and high tide overlap the Ward push.
  // Three heroes leave one side solo with party-strength attackers.
  if (s.map === 3 && s.players.length === 3) return s.mode === 0 ? 0.74 : 0.82;
  // At high tide four heroes already split across two objectives.
  // Keep both attacks but skip the extra formation health on Adventure.
  if (s.map === 3 && s.players.length === 4 && !s.mode) return 1;
  // Solo Adventure has no second defender for the Crown's other base
  // or the Mines' late demolition crews while the hero covers freight.
  if (!party && !s.mode) {
    if (s.map === 5) return 0.9;
    if (s.map === 1 && s.wave >= 7) return 0.95;
  }
  if (s.map === 7) return 0.78 - party * 0.15;
  if (entry.rank === undefined) return 1;
  // Sunfall's first column can hit the Ward before the defenders
  // can cross back from the other beacon. Ease into the party bonus.
  if (s.map === 6 && s.wave === 4) return 1 + party * [0.4, 0.8, 1.25][s.mode];
  if (s.map === 0 && !s.mode && !party) return 0.85;
  if (entry.formation === "attrition")
    return 1 + party * [0.35, 0.75, 1.25][s.mode];
  return 1 + party * [0.65, 1.4, 2.1][s.mode];
}
