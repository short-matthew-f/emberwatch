import { heroes } from "./campaign.js";
import { RAM_HIT, RAM_BLOCK, RAM_LAUNCH } from "./threats.js";
import { HAMMER_SLAM } from "./emplacements.js";
import { towers } from "./game.js";

// Existing combat frames carry positions, colors and radii. Only use the
// source match for presentation. HP, hit timing and targeting stay on the host.
// Color doubles as a compact event tag in the existing damage row.
export const reactions = new Map([
  [0xaffff7, "Steam"],
  [0xff973e, "Ignite ×2"],
  [0xff9941, "Flash fire ×4"],
  [0xc884ff, "Crush ×1.75"],
  [0x68eaff, "Resonance"],
  [0xff6942, "Meltdown ×3"],
  [0xf4a2ff, "Rupture ×2"],
  [0x7bf6ff, "Deep freeze"],
  [0x6ffac8, "Spirit ×1.65"],
]);
const casts = ["arrow", "sweep", "lightning", "spirit", "beam", "lob"];
const attacks = [
  "arrow",
  "volley",
  "bolt",
  null,
  "pierce",
  "rotor",
  "pulse",
  "lightning",
  "fire",
  "rift",
  "spirit",
  "heal",
  "ice",
  "spikes",
  "arrow",
  "pierce",
  "lob",
  "rift",
  "beam",
  "roots",
  "spirit",
  "bolt",
  "rotor",
  "spirit",
  "sweep",
  "rift",
  "bolt",
  "lob",
  "fire",
  "pulse",
  "lob",
];
const fieldColors = new Set([
  0xff9483, 0xffca57, 0xc884ff, 0x68eaff, 0xffcc55, 0xdf75ff, 0x53ff99,
  0xff6633, 0x99ffee,
]);
const direct = new Map([
  [RAM_HIT, "ram"],
  [RAM_BLOCK, "brace"],
  [RAM_LAUNCH, "gallop"],
  [HAMMER_SLAM, "hammer"],
  [0xff774b, "fire"],
  [0x72eaff, "ice"],
  [0xaffff7, "steam"],
  [0xffc267, "cart"],
  [0xff895a, "blast"],
  [0xfff295, "beam"],
  [0xccadff, "rift"],
  [0x9cd5ef, "spirit"],
  [0x9afb42, "pulse"],
  [0xa780f0, "ice"],
  [0xff7730, "blast"],
  [0xffcb54, "volley"],
  [0xc68cff, "lightning"],
  [0xff792d, "meteor"],
  [0xff6526, "blast"],
  [0xff562d, "impact"],
  [0xcd77ff, "vanish"],
  [0xff4834, "hurt"],
  [0xff4555, "hostile"],
  [0xffdb51, "gold"],
  [0x83ffa3, "heal"],
  [0x70fcdc, "heal"],
  [0x72ff90, "heal"],
  [0x5fff94, "heal"],
  [0xffcc66, "dash"],
  [0x82ffdf, "exposed"],
  [0x9df6ff, "exposed"],
]);
export function combatCue(f, s) {
  if (f.num) return { kind: f.color === 0xffd33d ? "critical" : "damage" };
  const shot = f.tx != null;
  const index = heroes.findIndex((h) => h.color === f.color);
  if (index !== -1) {
    const kind = shot ? casts[index] : f.r >= 6 ? "ultimate" : "sweep";
    // A burst of ticks in one packet can put the shooter a step ahead.
    let distance = 1.6,
      source;
    for (const p of s.players)
      if (p.hero === index) {
        const d = Math.hypot(p.x - f.x, p.z - f.z);
        if (d < distance) {
          distance = d;
          source = "p" + p.id;
        }
      }
    return { kind, source, hero: index };
  }
  if (f.color === 0x83ffa3) {
    const sanctuary = s.builds.find(
      (b) => b.type === 20 && Math.hypot(b.x - f.x, b.z - f.z) < 0.04,
    );
    if (sanctuary)
      return { kind: "heal", source: "o" + sanctuary.id, tower: 20 };
  }
  const special = towers.findIndex((t) => t.tint === f.color);
  if (special >= 13 || fieldColors.has(f.color)) {
    const b = s.builds.find(
      (b) =>
        (special < 0 || b.type === special) &&
        (Math.hypot((b.pet?.x ?? b.x) - f.x, (b.pet?.z ?? b.z) - f.z) <
          (b.pet ? 1.3 : 0.04) ||
          b.troops?.some(
            (u) => u?.hp > 0 && Math.hypot(u.x - f.x, u.z - f.z) < 1.3,
          )),
    );
    const type = b?.type ?? special;
    if ([16, 26, 27, 30].includes(type) && !shot) return { kind: "blast" };
    return {
      kind: attacks[type] ?? (shot ? "bolt" : "pulse"),
      source: b && "o" + b.id,
      tower: type,
    };
  }
  return { kind: direct.get(f.color) ?? (shot ? "bolt" : "pulse") };
}
export function motionOptions(mode, systemReduced, shake) {
  const reduced = mode === "reduced" || (mode !== "full" && systemReduced);
  return { reduced, shake: !reduced && shake };
}
export function bossTransition(previous, stage) {
  if (previous == null) return "arrival";
  if (stage > previous) return "phase";
  return null;
}
