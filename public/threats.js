import { HERALD } from "./encounters.js";
// Shared by the authoritative simulation, scout report and HUD.
export const CHARGER = 10,
  HEXER = 11,
  DISRUPT = 4;
export const WINDUP = 1.3,
  HEX_CAST = 2.4,
  HEX_RADIUS = 2.7,
  HEX_DURATION = 3;
// Distinguish a charge that lands from a block and a mid-charge interrupt.
// These replace the normal melee effect color in the same snapshot row.
export const RAM_HIT = 0xff6735,
  RAM_BLOCK = 0xffdb82,
  RAM_LAUNCH = 0xff8148;
export const RUSH_COLOR = "#ff8148",
  HEX_COLOR = "#ff86d6",
  CLEANSE_COLOR = "#6fffd4";

// Only replace ordinary troops. Keep boss gates, escort packs, hunt targets,
// rewards and all existing paths intact, even in a long Game Night wave.
export function troop(s, slot, type, twinBoss) {
  const wave = s.wave;
  if (type > 1 || wave < 2) return type;
  const n = slot % 40;
  if (!twinBoss && (n === 15 || (wave >= 5 && n === 29))) return CHARGER;
  // Free Play permits a first-level hero to start directly at two bosses.
  // Keep one Hexer for that finale. Campaign and drafted runs keep both.
  const practiceFinale = twinBoss && !s.campaign && !s.night && s.mode !== 3;
  if (wave >= 4 && (n === 23 || (wave >= 5 && n === 31 && !practiceFinale)))
    return HEXER;
  return type;
}

export function disruptRank(e) {
  if (e.hexTarget || e.rune) return 0;
  if (e.windup > 0 || e.rushing) return 1;
  if (e.type === 5 || e.type === HERALD) return 2;
  return 3;
}
export function guarded(s, b) {
  return s.players.some(
    (p) =>
      !p.dead &&
      !p.offline &&
      p.hp > 0 &&
      Math.hypot(p.x - b.x, p.z - b.z) <= HEX_RADIUS,
  );
}

export function threatHint(s) {
  const invoker = s.enemies.find((e) => e.channel > 0);
  if (invoker)
    return (
      "Siege · Shoot the casting Invoker · " + invoker.channel.toFixed(1) + "s"
    );
  if (s.enemies.some((e) => e.freight))
    return "Freight · Hit the carts yourself. They block tower fire.";
  let caster;
  for (const e of s.enemies)
    if (e.hexTarget && (!caster || e.windup < caster.windup)) caster = e;
  if (caster) {
    const tower = s.builds.find((b) => b.id === caster.hexTarget);
    if (tower)
      return (
        (guarded(s, tower)
          ? "Hold the ring"
          : "Hexer · Stand in the pink ring") +
        " · " +
        caster.windup.toFixed(1) +
        "s"
      );
  }
  if (s.builds.some((b) => b.hex > 0))
    return "Enter the pink ring to restore the defense";
  if (s.enemies.some((e) => e.type === CHARGER && (e.windup > 0 || e.rushing)))
    return "Charger · Slow, stun or block with a Barricade or Titan";
  return "";
}
