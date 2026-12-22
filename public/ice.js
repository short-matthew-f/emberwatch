// The renderer and simulation use the same drafting-grid transform. A pole
// shifts one floe three squares for the next settled layout.
function phase(t, a, b) {
  const f = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
}
export const quadrant = (x, z) => (z < 0 ? "N" : "S") + (x < 0 ? "W" : "E");
export function floe(t, d, s, poles) {
  const a = phase(t, 1.7, 5.3),
    b = phase(t, 8.8, 11),
    c = phase(t, 11, 15);
  const key = quadrant(d, s);
  const pull =
    (poles?.[1] === key ? a * (1 - b) : 0) - (poles?.[2] === key ? c : 0);
  return {
    x: d * (24.5 + 1.28 * a - 4.8 * b + 6.64 * c - 3 * pull),
    z: s * (17.5 + 1.3 * a) + d * c * 4,
    width: 1 - a * 0.14 - c * 0.09,
    depth: 1 - a * 0.16,
    angle:
      0.046 * a * d * s +
      c * (d === s ? 0.17 : -0.18) +
      0.09 * Math.sin(b * Math.PI),
  };
}

export function iceAnchor(b, book, stage, poles) {
  const x = (b.x * 120) / book.width,
    z = (b.z * 80) / book.depth;
  const d = x < 0 ? -1 : 1,
    s = z < 0 ? -1 : 1;
  const f = floe(stage * 8, d, s, poles);
  const u = x - f.x,
    v = z - f.z,
    cos = Math.cos(f.angle),
    sin = Math.sin(f.angle);
  const localX = (u * cos - v * sin) / f.width,
    localZ = (v * cos + u * sin) / f.depth;
  if (Math.abs(localX) > 24.5 || Math.abs(localZ) > 17.5) return;
  return {
    d,
    s,
    localX,
    localZ,
    heading: b.heading === undefined ? undefined : b.heading - f.angle,
  };
}
export function onIce(anchor, book, t, poles) {
  const { d, s, localX, localZ, heading } = anchor;
  const f = floe(t, d, s, poles),
    cos = Math.cos(f.angle),
    sin = Math.sin(f.angle);
  const x = localX * f.width,
    z = localZ * f.depth;
  return {
    x: ((f.x + x * cos + z * sin) * book.width) / 120,
    z: ((f.z + z * cos - x * sin) * book.depth) / 80,
    heading: heading === undefined ? undefined : heading + f.angle,
  };
}
