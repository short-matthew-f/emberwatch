import { atlas } from "./atlas-maps.js";
export const hearthBook = atlas[1],
  dyeBook = atlas[2];
export function clearRoad(map, x, z, r, stages = map.stages) {
  return stages.every((stage) =>
    stage.lanes.every(
      ({ points, target, kind }) =>
        kind === "air" ||
        points.every(([a, b], i) => {
          const [u, v] = points[i + 1] || stage.crystals[target - 1],
            dx = u - a,
            dz = v - b;
          const t = Math.min(
            1,
            Math.max(
              0,
              ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1),
            ),
          );
          return Math.hypot(x - a - t * dx, z - b - t * dz) >= r;
        }),
    ),
  );
}
export const cottages = [
  [25, -31],
  [39, -33],
  [50, -27],
  [41, 9],
  [40, -22],
  [31, -23],
  [40, -4],
  [35, 4],
  [27, 12],
  [45, 18],
  [55, -16],
  [50, 27],
  [29, 34],
];
export const homes = [],
  groves = [],
  vats = [],
  halls = [],
  cloths = [];
export const lamps = [
  [-45, -33],
  [-7, -13],
  [13, -2],
  [37, 34],
];
let seed = 571;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const d of [-1, 1]) {
  for (const [x, z] of cottages)
    if (clearRoad(hearthBook, x * d, z, 7)) homes.push([d * x, z]);
  for (let j = 0; j < 62; j++) {
    const x = 19 + rnd() * 38,
      z = rnd() * 74 - 37;
    if (
      (Math.abs(z) > 29 ||
        z < -23 ||
        (x > 52 && z < 1) ||
        (z > 12 && x > 44)) &&
      clearRoad(hearthBook, d * x, z, 6) &&
      !homes.some(([u, v]) => Math.hypot(x * d - u, z - v) < 4.7)
    )
      groves.push([d * x, z, 3 + 4 * rnd()]);
  }
}
for (const [x, w] of [
  [-26, 43],
  [26, 22],
])
  for (const z of [-36, 36])
    for (let j = 0; j < (w > 30 ? 4 : 2); j++)
      halls.push([x - w / 2 + 5 + (j * (w - 9)) / (w > 30 ? 3 : 1), z]);
for (const x of [-54, 43, 54])
  for (const z of [-32, -15, -8, 7, 15, 32])
    if (!(x === 54 && Math.abs(z) === 15) && clearRoad(dyeBook, x, z, 4.3))
      vats.push([x, z]);
for (const x of [-42, -32, -22, -12, 17, 27, 36])
  for (const z of [-26, -13, -5, 8, 19, 29]) {
    if (
      !clearRoad(dyeBook, x, z, 5.7) ||
      (x === -22 && z === -5) ||
      (x === 27 && Math.abs(z) < 14) ||
      (x === -42 && z === -26) ||
      (x === -12 && z === -26) ||
      (x === 17 && z === 19)
    )
      continue;
    cloths.push({
      x,
      z,
      id: cloths.length,
      start: Math.min(17.45, 0.46 + (x + 42) * 0.198 + rnd() * 2.64),
    });
  }
// The last two drying racks screen the turn into each yard.
for (const z of [-6, 6])
  cloths.push({ x: 36, z, id: cloths.length, start: 17.45 });
// The two outer racks cover each yard's last bend. A player can cut the
// weaker yard's screen before the first column arrives.
for (const z of [-24, 24])
  cloths.push({ x: 46, z, id: cloths.length, start: 17.45 });
