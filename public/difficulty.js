// Stable map IDs, independent of the order in which chapters unlock.
export const budgets = [
  { gold: 170, cap: 9 }, // Keep
  { gold: 175, cap: 10 }, // Mines
  { gold: 180, cap: 11 }, // Pass
  { gold: 190, cap: 11 }, // Citadel
  { gold: 185, cap: 10 }, // Sky
  { gold: 210, cap: 12 }, // Crown
  { gold: 200, cap: 12 }, // Vale
  { gold: 230, cap: 14 }, // Moonrift
];
export const variants = [
  null,
  {
    name: "Gale",
    color: "#85fff5",
    tip: "Speeds up below half health. Finish it quickly.",
  },
  {
    name: "Bastion",
    color: "#ffab6b",
    tip: "Takes half damage until any hero approaches within 5 units.",
  },
  {
    name: "Mender",
    color: "#a8ff78",
    tip: "Regenerates after 2s without damage. Keep hitting it.",
  },
];
// Optional pressure on the two non-hunt waves between opening and boss.
export const rushGold = (wave) => (wave === 2 ? 35 : wave === 4 ? 55 : 0);
export const rushSpeed = 1.2;
export const rushInterval = 0.6;
export const rushAgreed = (s) =>
  !!rushGold(s.wave) &&
  s.players.length > 0 &&
  s.players.every((p) => p.rushVote && !p.offline);
export const huntRadius = 10;
export const huntGold = 40;
export const huntShards = (mode) => [2, 4, 6][mode];
export const huntWave = (s) =>
  !!s.campaign && s.mode < 3 && (s.wave === 3 || s.wave === 5);
// Pick from spawn slots guaranteed even in a solo wave. The roll stays
// fixed when players join, the host changes or the game is restored.
export function huntSlot(s) {
  return huntWave(s) ? [3, 19, 20][(s.roll + s.map + s.wave) % 3] : 0;
}
export function variant(s) {
  if (!s.campaign) return 0;
  if (!huntWave(s) && s.mode !== 1 && s.mode !== 2) return 0;
  return 1 + ((Math.floor(s.roll / 3) + s.map + s.wave) % 3);
}
export function eliteAt(s, n) {
  const kind = variant(s);
  if (kind) {
    if (n === huntSlot(s)) return kind;
    if (s.mode !== 0) {
      if (n === 5 || n === 8 || (s.wave >= 3 && n === 13)) return kind;
      if (s.mode === 2 && (n === 2 || n === 10 || (s.wave >= 3 && n === 16)))
        return (kind % 3) + 1;
    }
  }
  // Promote existing slots, leaving gate counts and income unchanged.
  if (s.rush || (s.phase === "Build" && rushAgreed(s))) {
    const slot = n % (s.night ? 18 : 12);
    if (slot === 6 || slot === 7 || slot === 9) return 2;
  }
  return 0;
}
export function encounterScale(s, party, dual) {
  // Split encounters already ask a lone hero to cover both objectives.
  if (!s.campaign || s.mode === 3) return 1;
  return (
    (dual ? 0.96 + 0.16 * party : 1 + 0.32 * party) *
    [1, 1.08, 0.93 + 0.25 * party][s.mode]
  );
}
