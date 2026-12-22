import { atlas } from "./atlas-maps.js";

const model = atlas[0];
export const streets = model.stages[2].paths.map(({ path }) =>
  path.map(([x, z]) => [x, z]),
);
export const gates = model.stages[2].paths.map(({ gate }) => gate);
export const scale = model.width / 120;
export function projection([x, z], [u, v], p) {
  const dx = u - x,
    dz = v - z;
  return Math.max(
    0,
    Math.min(1, ((p.x - x) * dx + (p.z - z) * dz) / (dx * dx + dz * dz || 1)),
  );
}
export function gap(a, b, p) {
  const t = projection(a, b, p);
  return Math.hypot(
    p.x - a[0] - (b[0] - a[0]) * t,
    p.z - a[1] - (b[1] - a[1]) * t,
  );
}
function clear(p, r) {
  return streets
    .slice(0, 4)
    .every((path) => path.slice(1).every((b, i) => gap(path[i], b, p) > r));
}
// Both the scene and the simulation use this inventory. Positions are in
// battlefield units. The two diagonal rows are the Collector's first victims.
export const blocks = [];
function add(kind, u, v, roof = false, height = 1) {
  const x = u * scale,
    z = v * scale;
  if (!clear({ x, z }, kind === "stall" ? 3.95 : 4.65)) return;
  blocks.push({
    kind,
    x,
    z,
    roof,
    height,
    top: (0.12 + 3.95 * height) * scale,
    id: blocks.length,
  });
}
for (let i = -8; i <= 8; i++)
  for (let j = -5; j <= 5; j++) {
    const x = i * 6.8,
      z = j * 6.9;
    if (
      (x / 29) ** 2 + (z / 23) ** 2 < 1 ||
      Math.abs(x * 0.6 + z) < 5.4 ||
      Math.hypot(Math.abs(x) - 28, Math.abs(z) - 18) < 6 ||
      Math.abs(z + Math.sign(x) * Math.max(1, (Math.abs(x) - 32) * 0.54)) < 4 ||
      Math.abs(x + Math.sign(z) * Math.max(2, (Math.abs(z) - 21) * 0.89)) < 4 ||
      Math.abs(j) === 4 ||
      Math.abs(i) === 6 ||
      (i * 7 + j * 11) % 9 === 0
    )
      continue;
    add(
      "house",
      x,
      z,
      (i + j) % 3 !== 0,
      0.8 + (((i + 12) * 17 + (j + 9) * 5) % 6) * 0.085,
    );
  }
for (const d of [-1, 1]) {
  add("bell", 28 * d, 18 * d);
  for (const i of [-3, -2, -1, 1, 2, 3])
    add("stall", i * 6, d * (Math.abs(i) === 3 ? 7.5 : 15));
  for (const x of [34, 41, 48]) add("house", x * d, -0.6 * x * d, x === 41);
}
export const onRoof = (b, p) =>
  b.roof && Math.abs(b.x - p.x) <= 1.45 && Math.abs(b.z - p.z) <= 1.15;
export function crossed(path, b) {
  return path.slice(1).some((end, i) => gap(path[i], end, b) < 4.35);
}
