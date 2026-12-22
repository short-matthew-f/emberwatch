import { createQuest } from "./quest.js";
import { battlefields } from "./campaign.js";
export const dilemmas = {
  keep: "Hold the north bend as the flanks open.",
  ferry: "Cut the rope as the ferry breaks loose.",
  kiln: "Stoke the kiln and follow the cooling slag.",
  market: "Bait the Collector away from your best tower.",
  mines: "Interrupt Invokers before they finish casting.",
  harvest: "Roll a burning bale through the wheat.",
  pond: "Catch the rush across the drained lake.",
  hearths: "Ride between banks to cover the fork.",
  dye: "Cut sight lines through the cloth.",
  pass: "Time the drawbridge to split the column.",
  pans: "Work the sluices before the salt floods.",
  yard: "Launch a ship into the advancing column.",
  shore: "Lead two villages away from the reef.",
  light: "Retreat uphill and turn the beam on the dark.",
  citadel: "Split your defense as the water rises.",
  glass: "Prune the roots and watch for tunnels.",
  roundhouse: "Switch the rails to buy time.",
  hill: "Choose which movement to delay.",
  thaw: "Steer drifting floes and their defenses.",
  temple: "Hold high ground against an aerial assault.",
  bridge: "Swing down on boats as the span falls.",
  palace: "Seal one door and watch the sand behind you.",
  fair: "Light one gate in the blackout.",
  vale: "Split your team across the valley.",
  bastion: "Watch three fronts. Jump to the breach.",
  crown: "Divide your fire between the final threats.",
};
const drawings = new Map();
// Derive the briefing from the actual opening roads. Cache only the SVG.
export function preview(id) {
  if (drawings.has(id)) return drawings.get(id);
  const s = createQuest({ kind: "free", id }),
    m = s.board ?? battlefields[s.map];
  const roads = m.open ? m.open.map((i) => m.paths[i]) : m.paths;
  const points = roads.flat().concat(m.sites.map(({ point: p }) => [p.x, p.z]));
  const xs = points.map((p) => p[0]),
    zs = points.map((p) => p[1]);
  const x = Math.min(...xs),
    z = Math.min(...zs);
  const spanX = Math.max(...xs) - x,
    spanZ = Math.max(...zs) - z;
  const size = Math.max(spanX / 1.5, spanZ) / 20;
  const svg = `<svg class="roadSketch" viewBox="${x - 2 * size} ${z - 2 * size} ${spanX + 4 * size} ${spanZ + 4 * size}" aria-label="Road layout · gold entrances, blue objectives" role="img">
 ${roads.map((path) => `<polyline points="${path.map(([x, z]) => x.toFixed(1) + "," + z.toFixed(1)).join(" ")}" stroke="#daa761" fill="none" stroke-linejoin="round" stroke-width="${size * 0.49}"/>`).join("")}
 ${roads.map(([[x, z]]) => `<circle cx="${x}" cy="${z}" r="${size * 0.76}" fill="#ffbd69"/>`).join("")}
 ${m.sites.map(({ point: p }) => `<path d="M0 -1.9L1.4 0L0 1.9L-1.4 0Z" transform="translate(${p.x} ${p.z}) scale(${size})" fill="#5cecfb" stroke="#072730" stroke-width=".45"/>`).join("")}</svg>`;
  drawings.set(id, svg);
  return svg;
}
