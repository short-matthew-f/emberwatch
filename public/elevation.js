// Dimensions in world units. Skyreach has two distinct routes at the crossing.
const features = {
  0: {
    perches: [
      [-18, 0.8],
      [18, 0.8],
    ],
  },
  2: {
    perches: [
      [-13, -1],
      [13, -3],
    ],
  },
  1: {
    trench: { x: 25, half: 1.92, north: -4, south: 9, depth: 1.75, ramp: 3 },
    perches: [
      [-15.5, -6.5],
      [17.5, 8.5],
      [-12, -12],
    ],
  },
  3: {
    perches: [
      [-25, -10.5],
      [16.5, -5.5],
      [4.5, 13],
    ],
  },
  4: {
    trench: { x: 0, half: 2.15, north: -13, south: -1.5, depth: 1.25, ramp: 3 },
    bridge: { z: -6, half: 1.64, span: 8, flat: 4, height: 2.25, pad: 3.25 },
    perches: [
      [-13.5, -6],
      [18.5, 1.5],
      [13, 5.5],
    ],
  },
  5: {
    perches: [
      [-14, -13.5],
      [-25.5, 5],
      [19.5, 6.5],
    ],
  },
};
export const perchRadius = 1.26,
  footRadius = 2.48,
  perchHeight = 1.18,
  reachBonus = 2;
export function elevationProfile(map, id) {
  Object.assign(map, { perches: [] }, features[id]);
}
function onHill([cx, cz, w, d], x, z) {
  return Math.hypot((x - cx) / w, (z - cz) / d);
}
export function highGround(map, x, z) {
  if (map.hill && onHill(map.hill, x, z) <= 0.84) return true;
  for (const [a, b] of map.perches)
    if ((a - x) ** 2 + (b - z) ** 2 <= perchRadius ** 2) return true;
  return false;
}
export function inCut(map, x, z, pad = 0) {
  const t = map.trench;
  return (
    !!t &&
    Math.abs(x - t.x) < t.half + pad &&
    z > t.north - pad &&
    z < t.south + pad
  );
}
export function bridgeHeight(map, x, z) {
  const b = map.bridge;
  if (!b || Math.abs(z - b.z) > b.half || Math.abs(x) >= b.span) return 0;
  return b.height * Math.min(1, (b.span - Math.abs(x)) / (b.span - b.flat));
}
export function floorHeight(map, x, z) {
  if (map.surface) return map.surface(x,z);
  if (map.hill)
    return (
      perchHeight *
      Math.max(0, Math.min(1, (1 - onHill(map.hill, x, z)) / 0.16))
    );
  const t = map.trench;
  if (t && inCut(map, x, z))
    return (
      -t.depth * Math.min(1, (z - t.north) / t.ramp, (t.south - z) / t.ramp)
    );
  for (const [a, b] of map.perches) {
    const d2 = (a - x) ** 2 + (b - z) ** 2;
    if (d2 < footRadius ** 2)
      return (
        perchHeight *
        Math.min(1, (footRadius - Math.sqrt(d2)) / (footRadius - perchRadius))
      );
  }
  return 0;
}
export function upperRoad(map, e) {
  return (
    !!map.bridge && e.type !== 7 && (e.upper || e.lane === 0 || e.lane === 2)
  );
}
export function roadHeight(map, e, x = e.x, z = e.z) {
  if (e.type === 7) return 0;
  return (
    (upperRoad(map, e) && bridgeHeight(map, x, z)) || floorHeight(map, x, z)
  );
}
// Fixed sockets leave the center of the span free for underpass clicks.
// A tower's layer follows its position, including after moving or loading.
export function bridgePad(map, p) {
  const b = map.bridge;
  return !!b && Math.abs(p.x) === b.pad && p.z === b.z;
}
export function onDeck(map, o) {
  return (
    !!map.bridge &&
    (o.deck || (o.owner != null && bridgePad(map, o)) || upperRoad(map, o))
  );
}
export function deckHeight(map, o) {
  return onDeck(map, o) ? bridgeHeight(map, o.x, o.z) : 0;
}
export function separateLevels(map, a, b) {
  if (!map.bridge) return false;
  const ay = deckHeight(map, a),
    by = deckHeight(map, b);
  if (ay && by) return false;
  return ay
    ? ay - floorHeight(map, b.x, b.z) > 1.3
    : by > 0 && by - floorHeight(map, a.x, a.z) > 1.3;
}
// The two ramp mouths are the only way onto the bridge. Sliding at the
// rail keeps diagonal input and dashes from falling into the trench.
export function traverseBridge(map, p, fromX, fromZ) {
  const b = map.bridge;
  if (!b) return false;
  const rail = b.half - 0.34;
  if (!p.deck && Math.abs(fromX) >= b.span && Math.abs(p.x) < b.span) {
    const t = (Math.sign(fromX) * b.span - fromX) / (p.x - fromX);
    if (Math.abs(fromZ + (p.z - fromZ) * t - b.z) <= b.half) p.deck = true;
  }
  if (p.deck) {
    if (Math.abs(p.x) >= b.span) {
      p.deck = false;
      return false;
    }
    p.z = b.z + Math.max(-rail, Math.min(rail, p.z - b.z));
    return true;
  }
  return false;
}
// Leave the north-south trench open and keep ground walkers out of
// the solid abutments. A pre-bridge checkpoint may start inside one.
export function keepOffRamps(map, p, fromZ = p.z) {
  const b = map.bridge;
  if (
    b &&
    !p.deck &&
    Math.abs(p.x) > map.trench.half &&
    bridgeHeight(map, p.x, p.z)
  )
    p.z = b.z + (fromZ < b.z ? -1 : 1) * (b.half + 0.02);
}
export function pickBuildSite(map, p, slope = 0.75) {
  if (map.pickRoof) return map.pickRoof(p, slope);
  const b = map.bridge;
  if (
    b &&
    Math.hypot(Math.abs(p.x) - b.pad, p.z - (b.z - slope * b.height)) < 0.92
  ) {
    p.x = Math.sign(p.x) * b.pad;
    p.z = b.z;
    p.y = b.height;
    return p;
  }
  return unprojectFloor(map, p, slope);
}
// The trench walls act as rails. Enter or leave at either ramp mouth.
export function slideAlongCut(map, p, fromX, fromZ) {
  const t = map.trench;
  if (!t || Math.max(fromZ, p.z) < t.north || Math.min(fromZ, p.z) > t.south)
    return;
  for (const sign of [-1, 1]) {
    const wall = t.x + sign * t.half;
    if ((fromX - wall) * (p.x - wall) > 0 || fromX === p.x) continue;
    const z = fromZ + ((p.z - fromZ) * (wall - fromX)) / (p.x - fromX);
    if (z > t.north + 0.45 && z < t.south - 0.45)
      p.x = wall + (fromX < wall ? -0.03 : 0.03);
  }
}
// Invert the orthographic projection using the current viewing angle.
export function unprojectFloor(map, p, slope = 0.75) {
  if (!map.hill && !map.trench && !map.perches.length) return p;
  const screenZ = p.z;
  // A shallow camera can see the near lip over the far side of a perch.
  // Prefer the flat upper face when both project onto the same pixel.
  const topZ = screenZ + slope * perchHeight;
  if (floorHeight(map, p.x, topZ) === perchHeight) {
    p.z = topZ;
    p.y = perchHeight;
    return p;
  }
  if (!floorHeight(map, p.x, screenZ)) return p;
  let lo = screenZ - slope * (map.trench?.depth ?? 0),
    hi = screenZ + slope * perchHeight;
  for (let i = 0; i < 15; i++) {
    const mid = (lo + hi) / 2;
    if (mid - slope * floorHeight(map, p.x, mid) < screenZ) lo = mid;
    else hi = mid;
  }
  p.z = (lo + hi) / 2;
  p.y = floorHeight(map, p.x, p.z);
  return p;
}
