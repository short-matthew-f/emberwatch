import { elevationProfile } from "./elevation.js";
// Cross-sections of the playable island, north to south. Each row is
// [depth, western extent, eastern extent]. The same outline drives navigation,
// foundations, the cliff mesh and every tactical map.
const profiles = [
  [
    [-25, 10, 10],
    [-19, 23, 21],
    [-13, 32, 31],
    [-10, 36, 36],
    [-5, 36, 36],
    [3, 29, 31],
    [11, 32, 32],
    [15, 32, 32],
    [21, 19, 22],
    [25, 9, 10],
  ],
  [
    [-25, 6, 8],
    [-20, 12, 13],
    [-15, 15, 17],
    [-11, 31, 25],
    [-6, 31, 30],
    [0, 29, 28],
    [7, 28, 31],
    [11, 30, 31],
    [15, 34, 34],
    [19, 34, 34],
    [22, 24, 24],
    [25, 12, 15],
  ],
  [
    [-25, 8, 10],
    [-20, 13, 14],
    [-13, 15, 18],
    [-10, 27, 27],
    [-3, 27, 27],
    [1, 25, 23],
    [6, 30, 29],
    [10, 34, 34],
    [14, 34, 34],
    [20, 18, 22],
    [25, 7, 12],
  ],
  [
    [-29, 6, 11],
    [-25, 12, 16],
    [-20, 25, 28],
    [-14, 36, 31],
    [-8, 36, 34],
    [-3, 30, 36],
    [3, 31, 36],
    [10, 26, 35],
    [15, 15, 33],
    [20, 9, 34],
    [24, 5, 32],
    [29, 3, 19],
  ],
  [
    [-23, 6, 6],
    [-16, 9, 9],
    [-11, 11, 11],
    [-9, 26, 26],
    [-2, 26, 26],
    [3, 22, 27],
    [7, 28, 25],
    [11, 33, 25],
    [15, 33, 24],
    [19, 21, 20],
    [23, 8, 13],
  ],
  [
    [-30, 7, 6],
    [-26, 14, 12],
    [-21, 21, 25],
    [-13, 29, 37],
    [-7, 31, 37],
    [1, 34, 30],
    [7, 37, 33],
    [12, 37, 28],
    [20, 34, 19],
    [24, 34, 15],
    [27, 22, 10],
    [30, 13, 8],
  ],
  [
    [-36, 5, 5],
    [-29, 9, 7],
    [-23, 25, 26],
    [-18, 35, 36],
    [-13, 41, 39],
    [-10, 46, 52],
    [-6, 46, 52],
    [0, 46, 44],
    [7, 43, 39],
    [11, 52, 46],
    [15, 52, 46],
    [18, 46, 44],
    [22, 38, 42],
    [25, 44, 48],
    [30, 44, 48],
    [34, 36, 39],
    [36, 27, 31],
  ],
  [
    [-39, 5, 10],
    [-33, 9, 39],
    [-30, 22, 50],
    [-25, 43, 50],
    [-18, 48, 44],
    [-14, 58, 47],
    [-10, 58, 48],
    [0, 44, 51],
    [6, 45, 49],
    [12, 49, 58],
    [16, 49, 58],
    [20, 44, 52],
    [24, 40, 46],
    [27, 48, 53],
    [32, 48, 53],
    [36, 39, 45],
    [39, 27, 34],
  ],
];
// Tall shelves break direct fire. Low areas between them remain open for
// crossfire. Bounds are [west, north, east, south] in ground coordinates.
const shelves = [
  [
    [-7.4, -9, -3, -1.6],
    [3, -8, 7, -2.6],
    [-21, -16, -15, -11],
    [13, -16, 20, -10],
    [-23, 9, -19, 14],
    [18, 9, 22, 14],
    [-7, 16, -3, 20],
    [3, 16, 7, 20],
  ],
  [
    [-9, -2.5, -7, 3],
    [-6, -13, -2, -8],
    [7, -5, 10, 3],
    [-17, -4, -14, 4],
    [-25, -14, -19, -11],
    [14, -15, 19, -12],
    [0, 13, 5, 16],
  ],
  [
    [-10, -8, -7, -3],
    [2, -10, 4, -3],
    [-9, 1.9, -6, 6],
    [6, 2, 9, 7],
  ],
  [
    [-10, -7, -6, 4],
    [4, -6, 10, -3],
    [5, 0, 10, 6],
    [-29, 6, -26, 9],
    [-13, -19, -9, -15],
    [20, -14, 23, -12],
    [16, 12, 18.5, 15],
  ],
  [
    [-9, -1, -5, 1],
    [5, -1, 9, 1],
    [-5, -11, -3, -8],
    [6, -11, 9, -9],
    [13, -8, 16, -5],
  ],
  [
    [-18, -5, -13, 2],
    [-5, -15, -2, -12.5],
    [-4, -4, -1, -2],
    [8.5, -11, 10, -5.5],
    [12, 7.5, 17, 9],
    [-2, 12, 4, 15],
    [-29, -10, -25, -4],
    [28, 0, 31, 2],
  ],
  [
    [-36, -7, -33, -5],
    [24, 6, 28, 11],
    [-6, -14, -3, -7],
    [3, -12, 7, -8],
    [-20, 4, -17, 7],
    [14, 10, 17, 14],
    [-12, 16, -8, 20],
    [7, 16, 11, 20],
    [-38, 16, -33, 19],
    [31, -13, 35, -8],
    [-29, -20, -25, -16],
    [11, -24, 16, -21],
  ],
  [
    [-35, 5, -30, 10],
    [24, 3, 28, 8],
    [-26, -15, -24, -8],
    [15, -18, 19, -13],
    [-11, 5, -7, 11],
    [7, 5, 11, 11],
    [-16, -26, -10, -24],
    [33, 14, 36, 19],
    [-28, 21, -22, 25],
    [15, 22, 21, 25],
  ],
];
// Open basins stop feet and foundations, but leave shots unobstructed.
// Each entry gives the center and radii of the cut through the terrain.
const basins = {
  1: [
    [-20.7, 2.7, 1.8, 3.7],
    [19.5, 0, 3.25, 6.3],
    [2.8, -11.6, 3.1, 1.45],
    [-6.5, 10, 2.8, 1.8],
  ],
  3: [
    [-17, 0, 4.6, 6.2],
    [6.5, -15, 6.5, 3.1],
    [18, 4, 6.4, 6.3],
    [-5, 14, 5.2, 3.5],
    [21, -3.8, 2, 1.6],
  ],
  4: [[18, 7.5, 2.65, 3.1]],
  5: [
    [-24, 10, 3.3, 2.5],
    [-15.5, 6, 1.45, 2],
    [15.7, 0, 6, 4.7],
    [22, -12, 3, 2],
    [-14.5, 16, 3.2, 3.7],
    [6, -16, 3.4, 3.5],
  ],
  6: [
    [-35, 4, 2, 6.5],
    [-17, -10, 3.9, 3],
    [0, 0, 5.3, 5.6],
    [18, -13, 5.8, 2.8],
    [29, 1, 3.6, 3.5],
    [29, 14.6, 5.7, 2.1],
    [-26, 19.4, 4.7, 2.8],
    [-8, 32, 11, 2.5],
    [17, 31, 5, 2],
  ],
  7: [
    [-35, -14, 3.1, 5.2],
    [-27, 0, 6, 3.5],
    [0, -12, 10, 5.8],
    [0, 16, 4.5, 10],
    [25, -1, 3, 2.2],
    [37, -4, 2.1, 5.2],
    [-13, 22, 6, 3],
    [39, 22.5, 3.6, 2.3],
    [41, -21, 3.5, 3.4],
    [34, 28, 3, 2.5],
    [-36, 23, 2.8, 2.3],
  ],
};
export function inBasin(map, x, z, margin = 0) {
  return map.basins.some(
    ([cx, cz, a, b]) =>
      ((x - cx) / (a + margin)) ** 2 + ((z - cz) / (b + margin)) ** 2 < 1,
  );
}
export const directFire = (k) => [0, 1, 4, 7, 10, 15, 18, 28].includes(k);
export function onShelf(map, x, z, margin = 0) {
  return map.shelves.some(
    ([w, n, e, s]) =>
      x > w - margin && x < e + margin && z > n - margin && z < s + margin,
  );
}
// Segment vs rectangle using a separating axis perpendicular to the shot.
export function clearShot(map, a, b) {
  for (const [w, n, e, s] of map.shelves) {
    if (
      Math.max(a.x, b.x) <= w ||
      Math.min(a.x, b.x) >= e ||
      Math.max(a.z, b.z) <= n ||
      Math.min(a.z, b.z) >= s
    )
      continue;
    const dx = b.x - a.x,
      dz = b.z - a.z;
    if (
      Math.abs((w + e - 2 * a.x) * dz - (n + s - 2 * a.z) * dx) <
      (e - w) * Math.abs(dz) + (s - n) * Math.abs(dx)
    )
      return false;
  }
  return true;
}
export function landscape(map, id) {
  elevationProfile(map, id);
  map.shelves = shelves[id];
  map.basins = basins[id] || [];
  setCoast(map, profiles[id]);
}
export function setCoast(map, profile) {
  map.profile = profile;
  map.halfX = Math.max(...profile.flatMap((row) => row.slice(1)));
  map.halfZ = profile.at(-1)[0];
  map.outline = [
    ...profile.map(([z, w]) => [-w, z]),
    ...profile.map(([z, , e]) => [e, z]).reverse(),
  ];
}
export function coast(map, z) {
  const rows = map.profile;
  for (let j = 1; j < rows.length; j++) {
    const [v, l, r] = rows[j];
    if (z > v) continue;
    const [u, a, b] = rows[j - 1],
      t = Math.max(0, (z - u) / (v - u));
    return [-(a + (l - a) * t), b + (r - b) * t];
  }
  return [-rows.at(-1)[1], rows.at(-1)[2]];
}
export function inland(map, x, z, margin = 0) {
  if (Math.abs(z) > map.halfZ - margin) return false;
  const [lo, hi] = coast(map, z);
  return x >= lo + margin && x <= hi - margin;
}
export const heroMargin = 0.32;
export function constrain(map, point) {
  point.z = Math.max(2 - map.halfZ, Math.min(map.halfZ - 2, point.z));
  // Project onto the nearest rim along the radius. The same function is used
  // by local prediction, authoritative movement and checkpoint migration.
  for (const [x, z, a, b] of map.basins) {
    const dx = point.x - x,
      dz = point.z - z,
      d = Math.hypot(dx / (a + heroMargin), dz / (b + heroMargin));
    if (d < 1) {
      point.x = x + (d ? dx / d : a + heroMargin);
      point.z = z + (d ? dz / d : 0);
    }
  }
  map.bank?.(point);
  const [lo, hi] = coast(map, point.z);
  point.x = Math.max(lo + 1, Math.min(hi - 1, point.x));
  for (const [w, n, e, s] of map.shelves) {
    const dx = point.x - (w + e) / 2,
      dz = point.z - (n + s) / 2;
    const pushX = (e - w) / 2 + heroMargin - Math.abs(dx),
      pushZ = (s - n) / 2 + heroMargin - Math.abs(dz);
    if (pushX <= 0 || pushZ <= 0) continue;
    if (pushX < pushZ) point.x += dx < 0 ? -pushX : pushX;
    else point.z += dz < 0 ? -pushZ : pushZ;
  }
}

// Trim a bend on each side and follow a quadratic through it. Store the
// samples once so road tiles, marchers and the atlas use identical paths.
export function bendRoad(path, start = 1, stop = path.length - 1) {
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const [x, z] = path[i];
    if (i < start || i >= stop) {
      out.push(path[i]);
      continue;
    }
    const trim = ([a, b]) => {
      const d = Math.hypot(a - x, b - z),
        r = Math.min(0.28, 1.55 / d);
      return [(a - x) * r, (b - z) * r];
    };
    const [u, v] = trim(path[i - 1]),
      [a, b] = trim(path[i + 1]);
    if (Math.abs(u * b - v * a) < 0.15) {
      out.push(path[i]);
      continue;
    }
    for (let j = 0; j <= 3; j++) {
      const t = j / 3,
        k = (1 - t) ** 2;
      out.push([x + u * k + a * t * t, z + v * k + b * t * t]);
    }
  }
  out.push(path.at(-1));
  return out;
}
