// Authored road pressure for the eight campaign maps, keyed by stable map ID.
// Slots count down, so the last entry in a group heads out first.
import { CHARGER, HEXER } from "./threats.js";
import { HERALD } from "./encounters.js";
export const lessons = [
  [
    "Cover the center road first. Both sides open on wave 2.",
    "Build on gold terraces for +2 range. Crosses mark blocked rocks.",
    "Three scouts enter from the south. Cover the back of the Crystal.",
  ],
  [
    "Watch the freight line. Y switches your cart to the marked track.",
    "Saboteurs target expensive defenses. Keep your cart on their road.",
    "Hit the Invoker while it channels on the orange rune.",
  ],
  [
    "Terraces overlook the middle shelf. Ice slows you in the north.",
    "E diverts the center west. Rear ice roads speed up while it is open.",
    "Break the escort before it reaches the turn.",
  ],
  [
    "Guard both bases. High tide slows southern towers for 7s every 14s.",
    "Watch the Ward as the tide rises. E diverts the hall.",
    "Runners rush the hall behind the front line.",
  ],
  [
    "Wyverns fly straight to the Crystal. Cover the stairs from the teal posts.",
    "Runners pass beneath the bridge. The deck traps cannot reach them.",
    "Saboteurs can attack exposed bridge posts from below.",
  ],
  [
    "Split your build between the spiral Ward and eastern Crystal.",
    "Vent fire burns enemies and stalls nearby towers. Check the crater each wave.",
    "Dodge the falling embers. Save your dash for the violet rings.",
  ],
  [
    "Y sets the shrine. Jump to a beacon and hold it to stun the road.",
    "Split the defense. The center gate feeds both bases.",
    "Meet the next column at a beacon for gold and a stun.",
  ],
  [
    "Three bases. Tap a front to jump there. Y sets the return rift.",
    "All three bases are live. Watch the Spire and jump to the alarms.",
    "Send the first wave of rushers back through your rift.",
  ],
];
export function chapterTip(s) {
  if (s.night) {
    if (s.wave !== 1) return "";
    if (s.map === 6)
      return "New objective · Defend the Ward and the Crystal. Jump between them.";
    if (s.map === 7)
      return "New objective · Guard the Spire too. Tap a front to jump there.";
    return lessons[s.map][0];
  }
  if (!s.campaign || s.mode === 3) return "";
  if (s.map === 1 && s.wave >= 2 && s.wave <= 5)
    return `Freight · ${["West", "Center", "East"][freightLane(s)]} track · Y switches the cart. An unswitched convoy bypasses tower fire.`;
  return lessons[s.map][s.wave - 1] || "";
}
export const freightLane = (s) => (s.roll + s.wave) % 3;
export function chapterSlot(s, n, plan, entry) {
  if (
    !s.campaign ||
    s.mode === 3 ||
    s.night ||
    entry.siege ||
    entry.formation ||
    entry.type === 3
  )
    return entry;
  const w = s.wave,
    i = plan.total - n,
    slot = i % 6,
    group = Math.floor(i / 6),
    early = n > plan.finale;
  if (!s.map) {
    if (w === 3 && i >= 12 && i < 15) return { lane: 1, route: 4, type: 0 };
    return entry;
  }
  if (!early) return entry;
  // Change escorts and pressure without moving the gate, marked hunt,
  // siege rune or final boss. Keep their exact timings in the scout report.
  if (w >= 6) {
    const rank = (n - plan.finale - 1) % 6;
    if (w === 6 && rank === 1)
      entry.type = [7, 4, CHARGER, 6, 7, 4, 1, HEXER][s.map];
    if (w === 7 && rank === 3)
      entry.type = [5, 4, 5, HEXER, 7, 8, HERALD, 4][s.map];
    if (w === 8 && rank === 0)
      entry.type = [1, 4, CHARGER, 6, 7, 1, 5, HEXER][s.map];
    return entry;
  }
  const line = (lane, type) => ({ lane, route: lane, type });
  switch (s.map) {
    case 1:
      if (w >= 2 && group === 1 && slot < 3)
        return { ...line(freightLane(s), slot === 1 ? 4 : 1), freight: true };
      if (w >= 3 && slot === 3) entry.type = 4;
      break;
    case 2:
      if (w >= 2 && slot === 0) entry.type = group % 2 ? CHARGER : 2;
      if (w >= 3 && slot === 1) entry.type = 5;
      break;
    case 3:
      if (w >= 2 && group % 3 === 0) return line(0, [2, 0, 1, 0, 5, 1][slot]);
      if (w >= 3 && group % 3 === 1) return line(1, slot ? 1 : HERALD);
      break;
    case 4:
      if (slot === 2 || (w >= 2 && slot === 4)) entry.type = 7;
      if (w >= 2 && slot === 3) return line(1, 1);
      if (w >= 3 && slot === 5) entry.type = 4;
      break;
    case 5:
      if (w >= 2 && slot < 3) return line(group % 2 ? 0 : 2, [2, 1, 4][slot]);
      if (w >= 3 && slot === 3) entry.type = HEXER;
      break;
    case 6:
      if (w >= 2 && slot < 2)
        return { lane: 1, route: group % 2 ? 3 : 1, type: slot ? 1 : CHARGER };
      if (w >= 3 && slot === 5) entry.type = HERALD;
      break;
    case 7:
      if (w >= 2 && slot < 3)
        return line(slot, [4, 1, w >= 3 ? HEXER : 0][slot]);
      if (w >= 3 && slot === 5) entry.type = CHARGER;
  }
  return entry;
}
// Apply most of the chapter ramp to unarmored troops, keeping elite escorts
// and bosses within reach of a solo player who travels to the threatened lane.
const ramp = [1, 1.15, 1.36, 1.55, 2.18, 2.03, 1.64, 2.33];
export function chapterStrength(s, type) {
  if (!s.campaign || s.mode === 3 || s.night) return 1;
  // The base game already scales health and march speed with player count.
  // Split fronts tax travel most heavily in solo and coordinated bursts in parties.
  const party = (s.players.length - 1) / 3;
  const coordinated = [1, 0.85, 0.84, 0.89, 1.48, 1.8, 1.02, 1.28][s.map];
  // In solo Adventure the last two chapters test coverage across distant
  // objectives. Larger teams already face simultaneous reinforced columns.
  const solo = !s.mode && (s.map === 5 || s.map === 7) ? 2.38 : ramp[s.map];
  const density = solo * (1 - party) + coordinated * party;
  const scale = (density - 1) * Math.min(1, (s.wave + 1) / 5);
  const equipment = s.round?.equipment ?? 0;
  if (type === 3) return s.map === 1 ? 0.86 : 1 + Math.min(0.12, scale * 0.25);
  // Higher tiers have their own elites, aftershocks and baseline multiplier.
  // Avoid stacking the full solo split-front penalty on top of all three.
  if (s.mode && (s.map === 7 || s.map === 5))
    return (
      (1 + scale * (s.mode === 1 ? 0.66 : 0.31)) *
      (1 + s.mode * 0.04 * equipment)
    );
  return (1 + scale * (1 - s.mode * 0.21)) * (1 + s.mode * 0.06 * equipment);
}
