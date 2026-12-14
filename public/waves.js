import { HERALD } from "./encounters.js";
import { HEXER } from "./threats.js";
// Game Night's draft milestones and Endless boss cycle stay six waves long.
export const standardWaves = 8;
export const waveCount = (s) => (s.night || s.mode === 3 ? 6 : standardWaves);
export const bossWave = (s) => s.wave % waveCount(s) === 0;

// Standard endgame difficulty comes from troop composition. Only Endless
// continues increasing the quadratic health curve beyond the sixth tier.
export const waveTier = (s) => (s.mode === 3 ? s.wave : Math.min(s.wave, 6));

const themes = {
  6: {
    name: "Air Raid",
    health: 0.95,
    gateSeconds: 58, // Flyers bypass the winding ground routes.
    tip: "Wyverns sweep in from alternating sides while Runners rush the middle. Set a ranged tower to Flyers and slow the center road.",
  },
  7: {
    name: "Royal Guard",
    health: 0.76,
    tip: "Brutes lead a procession from one gate at a time. Healers and Hexers follow. Use Disrupt and move with the procession.",
  },
};
export const waveTheme = (s) =>
  waveCount(s) === standardWaves ? themes[s.wave] : undefined;

// Spawn slots count down. Every six arrivals shift the pressure.
// Keep each escort on the same route at forks.
export function themedSpawn(s, n, fork) {
  const group = Math.floor((n - 1) / 6);
  const slot = (n - 1) % 6;
  const turn = group + s.map + s.roll;
  const flank = turn % 2 ? 2 : 0;
  const sky = s.wave === 6;
  const lane = sky ? (slot % 2 ? flank : 1) : turn % 3;
  const route = fork && lane === 1 && group % 2 ? 3 : lane;
  // Alternate a Wyvern with a center runner or escort. Royal Guard
  // opens with a Brute, then brings a Healer or Hexer behind it.
  const type = sky
    ? [1, 7, group % 3 === 0 ? HERALD : 0, 7, 1, 7][slot]
    : [1, 0, 0, group % 2 ? HEXER : 5, 0, 2][slot];
  return { lane, route, type };
}
