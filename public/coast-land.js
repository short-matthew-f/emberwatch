import { changing } from "./shift.js";
import { quadrant } from "./ice.js";
import { survey } from "./coast-survey.js";

export const dikes = Array.from({ length: 12 }, (_, i) => ({
  x: (-28.35 + 19.4 * (i % 4)) * 1.25,
  z: (-19 + 19.5 * Math.floor(i / 4)) * 1.25,
}));
// Index every possible row once. Choosing dams switches the spawn queue to
// another immutable route, so runs on the same board can't change each other.
export function saltRoads(book) {
  const paths = [];
  for (let row = 0; row < 3; row++)
    for (let mask = 0; mask < 16; mask++) {
      const z = -19 + 19.5 * row;
      const points =
        row === 2
          ? [
              [-16, 38],
              [-47, 30],
              [-47, z],
            ]
          : [
              [-58, -8],
              [-47, -8],
              [-47, z],
            ];
      for (let col = 0; col < 4; col++) {
        const x = -28.35 + 19.4 * col;
        // Skirt the high islands even if their adjacent sluice is open.
        if (
          (row === 0 && col === 0) ||
          (row === 1 && (col === 1 || col === 3)) ||
          (row === 2 && col === 1)
        ) {
          const side = row === 0 ? 1 : -1;
          points.push([x - 14, z + 7 * side], [x - 6, z + 7 * side]);
          if (!(mask & (1 << col))) points.push([x - 4, z]);
        }
        if (mask & (1 << col)) {
          const turn = z + (row === 0 ? -10 : 10);
          points.push([x - 5, z], [x - 5, turn], [x + 5, turn], [x + 5, z]);
        } else points.push([x, z]);
      }
      if (row === 2) points.push([32, 29], [43, 30]);
      else points.push([39, z]);
      points.push(book.stages[0].crystals[row]);
      paths.push(points.map(([x, z]) => [x * 1.25, z * 1.25]));
    }
  return paths;
}
export function saltTurns(mask) {
  return [mask & 15, 16 + ((mask >> 4) & 15), 32 + (mask >> 8)];
}

export function land(book, stage) {
  const { id } = book,
    scale = book.width / 120;
  const data = atob(survey[id][stage]),
    cells = new Uint8Array(240 * 160);
  for (let i = 0, j = 0; i < data.length; i += 2) {
    const end = j + data.charCodeAt(i);
    cells.fill(data.charCodeAt(i + 1), j, end);
    j = end;
  }
  function cell(x, z) {
    const i = Math.floor(120 + (2 * x) / scale),
      j = Math.floor(80 + (2 * z) / scale);
    return i >= 0 && i < 240 && j >= 0 && j < 160 ? cells[j * 240 + i] : 0;
  }
  function surface(x, z) {
    const h = cell(x, z);
    if (id === 12) {
      const r = Math.hypot(x / scale - 7, (z / scale + 4) / 0.74);
      return (
        scale *
        (r <= 16
          ? 8
          : !stage && Math.hypot(x / scale - 45, z / scale - 18) < 6
            ? 1
            : r <= 34 && stage < 2
              ? 4
              : r <= 48 && !stage
                ? 1
                : 0.5)
      );
    }
    if (
      id === 10 &&
      stage &&
      Math.abs(x / scale - 28) < 12 &&
      Math.abs(z / scale - 31) < 5
    )
      return 4.6 * scale;
    return Math.max(id === 7 ? 0.6 : 0.72, (h - 2) / 4) * scale;
  }
  function blockSite({ x, z }, state) {
    if (id >= 13 && state?.phase === "Battle" && changing(state))
      return "Wait for the board to settle";
    if (
      id === 15 &&
      state?.poles?.[stage] === quadrant(x, z) &&
      Math.abs(x) < 50 * scale
    )
      x += (stage === 1 ? 3 : -3) * scale * Math.sign(x);
    const a = x / scale,
      b = z / scale;
    if (id === 7) {
      const river =
        b < -17
          ? -5 - (b + 40) / 23
          : b < 4
            ? -6 + (b + 17) / 7
            : b < 21
              ? -3 + (8 * (b - 4)) / 17
              : 5 - (4 * (b - 21)) / 19;
      if (
        Math.abs(a - river) < 2.55 &&
        Math.abs(b - 4.7) > 1.55 &&
        !(stage === 1 && Math.abs(b - 14.5) < 1.45) &&
        !(stage === 2 && b >= -10 && b <= 16)
      )
        return "River · build on the crossing";
    }
    if (id === 9) {
      if (!stage && dikes.some((d) => Math.hypot(x - d.x, z - d.z) < 3.4))
        return "Keep the sluice clear";
      if (stage === 1 && b > 0 && a < 47 && surface(x, z) < 2)
        return "High tide · use a salt heap";
    }
    if (
      id === 12 &&
      (stage || Math.hypot(a - 45, b - 18) > 5) &&
      Math.hypot(a - 7, (b + 4) / 0.74) > [47, 33, 15][stage]
    )
      return "Build on the remaining terrace";
    if (
      id === 16 &&
      Math.abs(a) < 24 &&
      (Math.abs(b) > 6 || (stage && a > -18 && a < -3))
    )
      return "Build on the bridge or a bank";
    if (id === 10 && !stage && Math.abs(a - 32) < 6 && b > -16 && b < 2)
      return "Keep the launch slip clear";
    const h = surface(x, z);
    for (const [dx, dz] of footprint) {
      const c = cell(x + dx, z + dz);
      if (!c) return "Water · choose dry ground";
      if (c === 1) return "Scenery · find an open base";
      if (Math.abs(surface(x + dx, z + dz) - h) > 1.05 * scale)
        return "Move the whole base onto level ground";
    }
  }
  function bank(p) {
    let x = p.x / scale,
      z = p.z / scale;
    if (id === 12) {
      const r = Math.hypot(x - 7, (z + 4) / 0.74),
        max = [47, 33, 15][stage];
      if (r > max) {
        x = 7 + ((x - 7) * max) / r;
        z = -4 + ((z + 4) * max) / r;
      }
    }
    if (id === 11) {
      const edge = 16 * (x / 60) ** 2 + 1.3 * Math.sin(x * 0.31) + 2;
      z = Math.min(z, stage === 1 ? 36 : stage === 2 ? edge * 0.49 - 1 : edge);
    }
    if (id === 9 && stage === 1 && x < 46) z = Math.min(z, -0.2);
    if ((id === 10 && z > -2) || id === 16) {
      // Project onto the closest deck or quay. The gantry links the piers.
      const rects =
        id === 16
          ? [
              [-60, -24, -40, 40],
              [24, 60, -40, 40],
              [stage ? -3 : -31, 31, -6, 6],
              [-31, -18, -6, 6],
              ...(stage === 2 ? [[-25, 25, -22, -18]] : []),
            ]
          : [
              [-60, 60, -40, -2],
              [-41.8, -36.2, -3, 35],
              [-6, 0, -3, 35],
              [29, 35, -3, 35],
              [-58, -49, -3, 16],
              [11, 21, -3, stage ? 32 : 16],
              [48, 58, -3, 16],
              [-24, -16, -3, stage === 2 ? 34 : 16],
              [-20, 20, 7, 10],
            ];
      if (id === 10 && stage) rects.push([16, 39, 28, 34]);
      let best = Infinity;
      for (const [a, b, c, d] of rects) {
        const u = Math.max(a, Math.min(b, x)),
          v = Math.max(c, Math.min(d, z)),
          dist = (u - x) ** 2 + (v - z) ** 2;
        if (dist < best) {
          best = dist;
          p.x = u * scale;
          p.z = v * scale;
        }
      }
      return;
    }
    p.x = x * scale;
    p.z = z * scale;
  }
  return {
    surface,
    overWater(x, z) {
      return cell(x, z) === 0;
    },
    bank,
    blockSite,
    roof(x, z) {
      return id !== 12 && surface(x, z) > 1.6 * scale ? surface(x, z) : 0;
    },
    hillBonus: id === 7 ? 9 : 4,
    pickRoof(p, slope = 0.75) {
      // Look down the orthographic ray from the highest walk to the ground.
      for (let h = id === 14 || id === 17 ? 15 : 8; h >= 0.5; h -= 0.25) {
        const z = p.z + slope * h * scale,
          y = surface(p.x, z);
        if (Math.abs(h * scale - y) < 0.15 * scale) {
          p.z += slope * y;
          p.y = y;
          break;
        }
      }
      return p;
    },
  };
}
const footprint = [
  [0, 0],
  ...Array.from({ length: 12 }, (_, i) => [
    Math.cos((i * Math.PI) / 6) * 0.98,
    Math.sin((i * Math.PI) / 6) * 0.98,
  ]),
];
