// One local mesh for the whole match. Only a new impact writes vertices.
// A volley on the same patch reheats it instead of stacking dark layers.
import * as T from "./three.module.js";
import { bridgeHeight, floorHeight, inCut } from "./elevation.js";
import { inland, inBasin } from "./terrain.js";

const limit = 48,
  spokes = 12,
  fragments = 4;
const stride = (spokes + fragments * 4) * 3;
export function battleScars(scene, map) {
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(
    new Float32Array(limit * stride * 3),
    3,
  );
  const colors = new T.BufferAttribute(new Float32Array(limit * stride * 4), 4);
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colors);
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = -1;
  scene.add(mesh);
  const marks = [],
    tint = new T.Color();

  function stamp(x, z, y, radius, hot, time) {
    const deck = bridgeHeight(map, x, z);
    const upper = deck > 0 && Math.abs(deck - y) < 0.1;
    // Keep the see-through center of Skyreach clear for the lower route.
    if (upper && Math.abs(x) < map.bridge.pad) return;
    if (!inland(map, x, z, 0.45) || inBasin(map, x, z)) return;
    let slot = marks.length,
      oldest = 0;
    for (let i = 0; i < marks.length; i++) {
      const m = marks[i];
      if (m.time < marks[oldest].time) oldest = i;
      if (
        m.upper === upper &&
        (m.x - x) ** 2 + (m.z - z) ** 2 < (0.61 * (m.radius + radius)) ** 2
      ) {
        m.time = time;
        if (hot) m.heat = time;
        return;
      }
    }
    if (slot === limit) slot = oldest;
    marks[slot] = {
      x,
      z,
      y,
      radius,
      upper,
      time,
      heat: hot ? time : -Infinity,
    };

    const start = slot * stride;
    let index = start;
    const cut = inCut(map, x, z);
    function point(angle, r, h, color, alpha) {
      let X = x + radius * r * Math.cos(angle),
        Z = z + radius * r * Math.sin(angle);
      // Follow ramps, but never stretch a triangle over a vertical drop.
      if (
        (upper && !bridgeHeight(map, X, Z)) ||
        (!upper && inCut(map, X, Z) !== cut)
      ) {
        X = x;
        Z = z;
        alpha = 0;
      }
      const floor = upper ? bridgeHeight(map, X, Z) : floorHeight(map, X, Z);
      positions.setXYZ(index, X, floor + 0.077 + h, Z);
      tint.setHex(color);
      colors.setXYZW(index++, tint.r, tint.g, tint.b, alpha);
    }
    const turn = x * 3.41 + z * 1.27;
    const ash = hot ? 0x381c20 : 0x252132;
    const edge = (i) =>
      point(
        turn + (i * Math.PI * 2) / spokes,
        0.92 + 0.19 * Math.sin((i % spokes) * 4 + turn),
        0,
        ash,
        0,
      );
    for (let i = 0; i < spokes; i++) {
      point(turn, 0, 0, ash, hot ? 0.8 : 0.53);
      edge(i);
      edge(i + 1);
    }
    // Tapered fissures and two-tone pieces of broken paving.
    for (let i = 0; i < fragments; i++) {
      const a = turn + i * 1.57,
        r = 0.59 + 0.18 * Math.sin(a * 3);
      const size = hot ? 0.075 : 0.15;
      point(a, 0.08, 0, ash, 0.7);
      point(a - 0.13, r, 0, ash, 0.82);
      point(a + 0.03, r, 0, ash, 0.82);
      point(a - 0.13, r, 0, ash, 0.82);
      point(a + 0.03, r, 0, ash, 0.82);
      point(a + 0.18, r + 0.36, 0, ash, 0.42);
      for (const side of [-1, 1]) {
        const face = side < 0 ? (hot ? 0x885037 : 0x978477) : ash;
        point(a + 0.25, r, size * 1.32, face, 0.95);
        point(a + 0.25, r + size, 0, face, 0.95);
        point(a + 0.25 + side * size * 1.9, r - size, 0, face, 0.95);
      }
    }
    for (const attr of [positions, colors]) {
      attr.addUpdateRange(start * attr.itemSize, stride * attr.itemSize);
      attr.needsUpdate = true;
    }
    geometry.setDrawRange(0, marks.length * stride);
    mesh.visible = true;
  }
  return {
    marks,
    stamp,
    clear() {
      marks.length = 0;
      mesh.visible = false;
    },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
