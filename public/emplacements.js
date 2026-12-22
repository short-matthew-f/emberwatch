// Input, simulation and the coverage overlay share the same geometry.
export const directional = (k) => k === 1 || k === 4 || k === 15 || k === 28;
export const summons = (k) => k >= 21 && k <= 25;
export const rallyRange = 5;
export const arcCos = (k) => (k === 1 ? 0.68 : k === 28 ? 0.76 : 0.15);
export function inArc(k, heading, x, z) {
  const d = x * Math.sin(heading) + z * Math.cos(heading);
  if (k === 15)
    return (
      d >= 0 && Math.abs(x * Math.cos(heading) - z * Math.sin(heading)) <= 1.35
    );
  return d >= Math.hypot(x, z) * arcCos(k);
}
export function partner(builds, b, range) {
  let best;
  for (const v of builds) {
    if (
      v.type !== 9 ||
      v === b ||
      v.id === b.id ||
      v.owner !== b.owner ||
      v.hp <= 0 ||
      v.hex > 0 ||
      v.delay > 0
    )
      continue;
    const d = Math.hypot(v.x - b.x, v.z - b.z);
    if (d <= range && (!best || d < range || v.id < best.id)) {
      best = v;
      range = d;
    }
  }
  return best;
}
export const arcReach = 5.5;
export function onBeam(a, b, e, radius = 1.8) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const t = Math.min(
    1,
    Math.max(0, ((e.x - a.x) * dx + (e.z - a.z) * dz) / (dx * dx + dz * dz)),
  );
  return Math.hypot(e.x - a.x - t * dx, e.z - a.z - t * dz) < radius;
}
export const HAMMER_SLAM = 0xffbc58;
export const impactDelay = { 5: 0.45, 8: 0.7, 16: 0.8 };
