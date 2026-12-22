import { chapter } from "./realm-data.js";
import { heroes } from "./campaign.js";
// Each line is spoken once on a transition or in a recap, outside the aiming area.
const voices = [
  [
    "Give me a clear sightline and I’ll take the first shot.",
    "High ground first. I’ll cover the crossing.",
    "Every arrow accounted for. Even the one in the weather vane.",
    "Next time I’ll watch the other bend.",
  ],
  [
    "My hammer’s ready. Who needs a wall?",
    "I’ll hold the gap. Get those towers clear!",
    "That’s a good wall. I built it twice.",
    "We can rebuild. Start where the line broke.",
  ],
  [
    "Two obelisks. One perfect line. Let’s find it.",
    "The angle changed. So does the spell.",
    "I knew that would work. Mostly.",
    "I’ll need a new diagram.",
  ],
  [
    "Listen. You can hear the crystal singing.",
    "One breath. We have time to move.",
    "Hear that? The bell is ringing for us.",
    "We have another chance to get the timing right.",
  ],
  [
    "The dead have agreed to one more shift.",
    "Everyone up. Even you in the back.",
    "A fine night’s work. Back to your graves.",
    "I’ll take the first watch. My troops can wait.",
  ],
  [
    "Stand upwind. I’m trying a new mixture.",
    "Move the barrels first!",
    "That was exactly the right amount of fire.",
    "Less oil next time. Or considerably more.",
  ],
];
const team = [
  "I’ll pick off whatever gets past you.",
  "Draw them in. I’ll hold them here.",
  "Keep them together for my meteors.",
  "I’ll freeze them when you need a breath.",
  "My hounds can cover your flank.",
  "I’ll soften the armor for you.",
];
const triumphs = [
  ["A clean string and a road home.", "That last arrow was for the crystal."],
  ["Still standing. Every stone of it.", "Now that was a close repair."],
  ["Just as I calculated.", "I left a little room for luck."],
  ["Hear how gently it rings now?", "For a moment there, the bell went quiet."],
  ["Back to sleep, my friends.", "Even the dead held their breath."],
  ["I’m writing this recipe down.", "That was my last flask."],
];
export function voice(s, p, event) {
  if (event === 2 && s.realm) {
    if (s.realm.saves) return triumphs[p.hero][1];
    if ((chapter(s.realm.id) + s.realm.stage) % 2) return triumphs[p.hero][0];
  }
  const other = s.players.find((u) => u !== p && !u.offline);
  if (event === 0 && other)
    return heroes[other.hero].name + ", " + team[p.hero];
  return voices[p.hero][event];
}
export function recapLine(s, p) {
  if (!["Defeat", "Victory"].includes(s.phase)) return "";
  const win = s.phase === "Victory";
  const saved = win && s.realm.id === "shore" && s.saved?.length;
  return `<div class="lastWord"><img src="carved-hero-${p.hero}.webp" alt=""><div><strong>${heroes[p.hero].name}</strong> · ${win ? "After the battle" : "Regroup"}<p>“${voice(s, p, win ? 2 : 3)}”</p>${saved ? "The families from " + saved + (saved === 1 ? " village have" : " villages have") + " lit their windows at camp." : ""}</div></div>`;
}
export function campLights(count) {
  if (!count) return "";
  return `<span class="homeFires" title="Families led to safety at Beacon Shore" aria-label="${count} rescued villages">${Array.from({ length: Math.min(2, count) }, () => `<svg width="29" height="25" viewBox="0 0 32 28"><path d="M5 25V13L16 4L27 13V25Z" fill="#946036"/><path d="M2 15L16 3L30 15" stroke="#f6b865" stroke-width="4" fill="none"/><path fill="#fff5a2" d="M9 15h4v5H9zm10 0h4v5h-4z"/></svg>`).join("")} Beacon Shore</span>`;
}
