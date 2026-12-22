export const infusions = ["Uninfused", "Cinder", "Rime"];
export const elementColors = [0, 0xff774b, 0x72eaff];
export const infusionHint =
  "Level 4 · Free between waves. Mark up to 3 foes within 4 units every 3s. Level 5 marks 5 within 5 units every 2s. Cinder adds 8% defense damage for 2.5s. Rime slows for 0.8s. Overlap opposite marks for a steam burst.";
export function infuse(s, p, b, a) {
  if (
    s.phase !== "Build" ||
    p.dead ||
    p.offline ||
    b.level < 4 ||
    (b.element || 0) !== a.from ||
    ![0, 1, 2].includes(a.element)
  )
    return "Choose an element on a level 4+ defense between waves";
  b.element = a.element;
}
export function pulse(s, b, p, hit, effect, sameFloor) {
  if (!b.element || s.time < (b.nextPulse || 0)) return;
  let count = 0;
  const r = b.level === 5 ? 5 : 4;
  for (const e of s.enemies) {
    if (
      e.hp <= 0 ||
      e.steamUntil > s.time ||
      Math.hypot(e.x - b.x, e.z - b.z) > r ||
      !sameFloor(e)
    )
      continue;
    if (e.tagUntil > s.time && e.tag === b.element) continue;
    if (e.tagUntil > s.time) {
      e.tag = e.tagUntil = 0;
      e.steamUntil = s.time + 2.5;
      hit(s, p, e, b.level === 5 ? 36 : 24, false, b, 0xaffff7);
      effect(s, e, 0xaffff7, 1.65);
    } else {
      e.tag = b.element;
      e.tagUntil = s.time + 2.5;
      if (b.element === 2) e.slow = Math.max(e.slow || 0, 0.8);
    }
    effect(s, b, elementColors[b.element], 0, e);
    if (++count === (b.level === 5 ? 5 : 3)) break;
  }
  b.nextPulse = s.time + (count ? (b.level === 5 ? 2 : 3) : 0.2);
}
