import { arts, runes } from "./arts.js";
import { paths, pathCodes } from "./paths.js";
import { relics } from "./forge.js";
import { techniques } from "./watch.js";
// Bounded, per-room choices. Clients submit an index and its milestone,
// never equipment, stat values, or permanent progression.
export const itinerary = [
  { map: 0, gold: 170, cap: 8 },
  { map: 2, gold: 180, cap: 9 },
  { map: 6, gold: 190, cap: 10 },
  { map: 7, gold: 230, cap: 12 },
  { map: 5, gold: 210, cap: 11 },
];
export const milestones = [1, 2, 3, 5, 6, 9, 12, 15, 18, 21, 24, 27];
export const completed = (s) => s.night.stage * 6 + s.wave - 1;
export const pending = (s, p) =>
  s.night && s.phase === "Build" && completed(s) >= milestones[p.picks.length];
// Each leg rolls two different challenges. Everything needed for the preview,
// spawn order and payout is already shared with reconnecting players.
const columns = [
  {
    name: "Iron procession",
    text: "Break the Brutes’ armor with towers.",
    column: [2, 0, 5, 0, 2],
    gold: 40,
  },
  {
    name: "Wild hunt",
    text: "Slow the runners before the Charger breaks through.",
    column: [1, 1, 10, 1, 1],
    gold: 30,
  },
  {
    name: "Wrecking crew",
    text: "Protect damaged towers from Saboteurs.",
    column: [0, 4, 0, 4, 1],
    gold: 35,
  },
  {
    name: "Ghost train",
    text: "Wraiths pass walls. Cover the back line.",
    column: [6, 1, 6, 1, 6],
    gold: 35,
  },
];
export function nightEvent(night, wave) {
  if (!night || (wave !== 2 && wave !== 4)) return null;
  const seed = (night.seed + Math.imul(night.stage + 1, 0x9e3779b9)) >>> 0;
  const cards = deal(columns, seed);
  return { ...cards[wave === 2 ? 0 : 1], lane: ((seed >>> 5) + wave) % 3 };
}
export function eventPrize(night, report) {
  if (!report || report.breaches.some(Boolean)) return 0;
  return nightEvent(night, report.wave)?.gold ?? 0;
}
const pacts = [
  {
    pact: "tempo",
    name: "Slipstream",
    text: "Each combat dash cuts 1.5s from your B cooldown.",
  },
  {
    pact: "echo",
    name: "Echo bell",
    text: "Casting B cuts 4s from your Q cooldown.",
  },
  {
    pact: "mend",
    name: "Field workshop",
    text: "Casting B repairs 12% of each defense within 6 units.",
  },
  {
    pact: "winter",
    name: "Cold snap",
    text: "Casting B slows regular enemies within 6 units for 2s.",
  },
];
const boons = [
  ["Keen edge", "+14% hero damage", 14, 0, 0, 0, 0],
  ["Clockwork", "+14% defense damage", 0, 14, 0, 0, 0],
  ["Steady hands", "+7% hero and defense damage", 7, 7, 0, 0, 0],
  ["Sentinel", "+22% health and +7% defense damage", 0, 7, 22, 0, 0],
  ["Wildfire", "+9% attack speed and +5% critical chance", 0, 0, 0, 9, 5],
  ["Vanguard", "+8% hero damage and +18% health", 8, 0, 18, 0, 0],
  ["Crossfire", "+8% defense damage and +7% attack speed", 0, 8, 0, 7, 0],
];
function deal(pool, seed) {
  const deck = pool.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, 3);
}
export function offers(night, hero, picks) {
  const step = picks.length;
  const seed = (night.seed + step * 9173 + hero * 71) >>> 0;
  if (step === 0)
    return paths[hero].map(({ name, text }, i) => ({
      name,
      text: i === 2 ? text + " Ping to aim the 4s field." : text,
      spec: pathCodes[i][0],
    }));
  if (step === 1)
    return paths[hero][picks[0]].forks.map(([name, text], i) => ({
      name,
      text,
      spec: pathCodes[picks[0]][i + 1],
    }));
  if (step === 2)
    return arts[hero].map((entry, i) => ({ ...entry, art: i + 1 }));
  if (step === 6) return deal(pacts, seed);
  if (step === 5) return runes.map((entry, i) => ({ ...entry, rune: i + 1 }));
  if (step === 3)
    return deal(
      techniques.map((t, i) => ({ ...t, technique: i + 1 })),
      seed,
    );
  if (step === 4)
    return deal(
      relics.map(({ name, text }, origin) => ({ name, text, origin })),
      seed,
    );
  return deal(
    boons.map(([name, text, ...stats]) => ({ name, text, stats })),
    seed,
  );
}
export function nightKit(s, p) {
  const kit = { hero: p.hero, level: 1 + completed(s), stats: [0, 0, 0, 0, 0] };
  for (let i = 0; i < p.picks.length; i++) {
    const item = offers(s.night, p.hero, p.picks.slice(0, i))[p.picks[i]];
    if (item.pact) kit.pact = item.pact;
    if (item.art) kit.art = item.art;
    if (item.rune) kit.rune = item.rune;
    if (item.spec) kit.spec = item.spec;
    if (item.technique) kit.technique = item.technique;
    if (item.origin !== undefined) {
      kit.relic = true;
      kit.origin = item.origin;
    }
    if (item.stats) item.stats.forEach((v, j) => (kit.stats[j] += v));
  }
  return kit;
}
