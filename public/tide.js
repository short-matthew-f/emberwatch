import { coast } from "./terrain.js";
import { changeAt, stages, mooring } from "./ferry.js";

const clamp = (v) => Math.max(0, Math.min(v, 1));
const { sin, cos } = Math;

// A strip follows each surveyed cross-section of the actual new bank.
// The crest curls up, breaks in place and draws back over the new channel.
function bore({ T, scene, shapes, materials, live, group, ball }) {
  const rows = 79,
    colors = [
      0x2d8598, 0x267288, 0x39b7bc, 0x337f9b, 0x1c6889, 0x3acacd, 0xa5ffed,
      0xffffec, 0x66d9cf,
    ];
  const cols = colors.length,
    geometry = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(rows * cols * 3), 3);
  const rgb = [],
    indices = [],
    bank = [];
  for (let j = 0; j < rows; j++) {
    const z = -37.5 + (30.5 * j) / (rows - 1);
    bank.push([z, coast(stages[1], z)[0]]);
    for (let i = 0; i < cols; i++) {
      rgb.push(...new T.Color(colors[i]).toArray());
      const n = j * cols + i;
      if (i && j)
        indices.push(n - cols - 1, n - 1, n, n, n - cols, n - cols - 1);
    }
  }
  geometry.setAttribute("position", pos);
  geometry.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geometry.setIndex(indices);
  shapes.set("surge", geometry);
  const mat = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
  });
  materials.set("surge", mat);
  const wave = new T.Mesh(geometry, mat);
  scene.add(wave);
  wave.frustumCulled = false;
  const spray = group(live);
  const drops = bank.map((_, i) =>
    ball(spray, i % 3 ? "#fffdeb" : "#9cfff6", 0, 0, 0, 1),
  );
  return (t) => {
    wave.visible = spray.visible = t >= -4 && t < 1.25;
    if (!wave.visible) return;
    const travel = clamp((t + 4) / 4),
      fall = clamp(t / 1.25);
    mat.opacity = Math.min(1, travel * 6, 2 * (1 - fall));
    for (let j = 0; j < rows; j++) {
      const [z, x] = bank[j],
        phase = j * 0.41 + 7 * t;
      const size = Math.min(1, (rows - 1 - j) / 14, travel * 7) * (1 - fall);
      const front =
        -54 +
        (x + 54) * travel +
        size * (0.6 * sin(phase) + 0.35 * cos(phase * 2) + 2.2 * sin(fall * 5));
      const h = (3 + 0.6 * cos(phase) + 0.25 * sin(j * 3)) * size;
      let k = j * cols;
      pos.setXYZ(k++, -56, 0.13, z);
      pos.setXYZ(k++, front - 10 * size, 0.22, z);
      pos.setXYZ(k++, front - 8 * size, h * 0.28 + 0.2, z);
      pos.setXYZ(k++, front - 7 * size, 0.22, z);
      pos.setXYZ(k++, front - 5 * size, 0.34, z);
      pos.setXYZ(k++, front - 3 * size, h * 0.61 + 0.25, z);
      pos.setXYZ(k++, front - 1.6 * size, h + 0.3, z);
      pos.setXYZ(k++, front - 0.58 * size, h * 0.93 + 0.26, z);
      pos.setXYZ(k++, front, 0.14, z);
      const p = (j * 0.618 + 12 + t * 1.9) % 1;
      drops[j].position.set(
        front + size * (p * 5 - 1),
        0.2 + (1 - p) * (h + 10 * p * size),
        z,
      );
      drops[j].scale.setScalar(size * (0.5 + 0.54 * sin(p * 3.14)));
    }
    pos.needsUpdate = true;
  };
}

export function tide(tools, boat, rope) {
  const { T, live, group, box, ball, shake } = tools;
  const flood = bore(tools);
  const wake = group(live),
    impact = group(live);
  const curve = new T.CatmullRomCurve3(
    [
      [-50, 13],
      [-48, 22],
      [-39, 28],
      [-23, 33],
      [-6, 34],
      [9, 32],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
  );
  const sample = new T.Vector3(),
    dir = new T.Vector3();
  const foam = Array.from({ length: 84 }, (_, i) =>
    ball(wake, i % 3 ? "#fffdee" : "#61dfe2", 0, 0, 0, 1),
  );
  const chips = Array.from({ length: 64 }, (_, i) =>
    i % 4
      ? ball(impact, i % 3 ? "#fffdea" : "#81faf2", 0, 0, 0, 1)
      : box(impact, 0xe09a41, 0, 0, 0, 0.42, 0.42, 1.7),
  );
  let lastStage = 0,
    snapped = false;
  return (s, map, reduced) => {
    const active = !reduced && s.phase === "Battle";
    const t = s.time - changeAt;
    flood(active && s.wave === 4 ? t : -10);
    if (active && map.stage !== lastStage && t >= -1e-6 && t < 0.4)
      shake(map.stage === 2 ? 7 : 5);
    lastStage = map.stage;
    const run = active && s.wave === 6 && t >= -6 && t < 2;
    const loose = run && t >= -4.5;
    if (loose && !snapped) shake(2);
    snapped = loose;
    const strain = run && !loose ? clamp((t + 6) / 1.5) : 0;
    const travel = clamp((t + 4.5) / 4.5);
    const u = travel ** 1.48;
    const recoil = Math.max(t, 0),
      bounce = sin(11 * recoil) * Math.exp(-recoil * 2.6);
    wake.visible = loose && t < 0.9;
    impact.visible = loose && t >= -1e-6 && t < 1.55;
    if (!loose) {
      boat.position.set(
        map.stage === 2 ? 9 : -50,
        0,
        map.stage === 2 ? 32 : 12 + strain,
      );
      boat.rotation.set(
        0,
        map.stage === 2 ? 0.39 : 1.23 + 0.14 * strain,
        0.08 * strain * sin(t * 21),
      );
    } else {
      curve.getPointAt(u, boat.position);
      boat.position.x -= 1.35 * bounce;
      boat.position.z += 0.72 * bounce;
      const turn = clamp(travel * 4);
      boat.rotation.set(
        0.18 * sin(travel * 17) * sin(travel * Math.PI) + bounce * 0.37,
        1.37 -
          2.12 * turn * turn * (3 - 2 * turn) +
          1.14 * travel ** 2 +
          0.24 * bounce,
        0.09 * sin(travel * 12) * sin(travel * Math.PI) + 0.27 * bounce,
      );
      boat.position.y = 0.38 * sin(travel * Math.PI) + 0.76 * Math.abs(bounce);
      if (wake.visible)
        foam.forEach((m, i) => {
          const p = i / foam.length,
            side = i % 2 ? 1 : -1;
          const a = clamp(u - p * 0.38);
          curve.getPointAt(a, sample);
          curve.getTangentAt(a, dir);
          const width = side * (2.6 + p * 3 + 0.48 * sin(17 * t + i * 7));
          m.position.set(
            sample.x - dir.z * width,
            0.08 + 0.49 * sin(p * 39 + t * 17),
            sample.z + dir.x * width,
          );
          const r =
            clamp((u - p * 0.38) * 16) *
            clamp(1 - recoil / 0.9) *
            (1 - p * 0.86);
          m.scale.set(2.6 * r, 0.87 * r, 1.6 * r);
        });
      if (impact.visible)
        chips.forEach((m, i) => {
          const p = clamp(t / (0.65 + (0.88 * ((i * 37) % 61)) / 61)),
            angle = i * 2.4;
          m.visible = p < 1;
          m.position.set(
            13 + cos(angle) * (2 + 10 * p),
            0.6 + (1 - p) * (1 + p * (17 + 13 * sin(i * 7))),
            30 + sin(angle) * (1 + 6 * p),
          );
          m.rotation.set(i + p * 8, angle, 10 * p);
          if (i % 4) m.scale.setScalar((1 - p) * 1.35);
        });
    }
    rope.visible = map.stage < 2 && s.cutWave !== s.wave && !loose;
    const x = boat.position.x + 7.5 * cos(boat.rotation.y),
      z = boat.position.z - 7.5 * sin(boat.rotation.y);
    rope.position.set((x + mooring.x) / 2, 0.88, (z + mooring.z) / 2);
    rope.rotation.y = Math.atan2(x - mooring.x, z - mooring.z);
    rope.scale.z = Math.hypot(x - mooring.x, z - mooring.z);
  };
}
