import * as T from "./three.module.js";
import { diversionOpen, eligible } from "./diversions.js";

// Only the leaves, portcullis and route lights move. The cut stone,
// channel bed and winches share the island's cached scenery.
export function makeDiversion(
  map,
  { world, scene, materials, cube, box, cyl, group },
) {
  const d = map.diversion;
  if (!d) return;
  const { x, z, spur } = d,
    bridge = d.direction === "west";
  const brass = 0xe7af59,
    iron = 0x344355,
    stone = bridge ? 0x657692 : 0x30525c;
  function batch(parts, key, mat) {
    materials.set(key, mat);
    parts.updateMatrixWorld();
    const mesh = new T.InstancedMesh(cube, mat, parts.children.length);
    parts.children.forEach((m, i) => {
      mesh.setMatrixAt(i, m.matrixWorld);
      mesh.setColorAt(i, m.material.color);
    });
    scene.add(mesh);
    return mesh;
  }
  const lights = new T.Group();
  for (let i = 1; i < spur.length; i++) {
    const [a, b] = spur[i - 1],
      [u, v] = spur[i],
      len = Math.hypot(u - a, v - b);
    const angle = Math.atan2(u - a, v - b);
    const mid = group(world, (u + a) / 2, 0, (v + b) / 2);
    mid.rotation.y = angle;
    box(
      mid,
      bridge ? 0x395878 : 0x136984,
      0,
      0.052,
      0,
      2.27,
      0.025,
      len + 0.24,
    );
    box(
      mid,
      bridge ? 0x7191ac : 0x45abb5,
      0,
      0.072,
      0,
      1.96,
      0.026,
      len + 0.22,
    );
    // Cap joins and line both banks with fitted stones.
    if (i < spur.length - 1)
      cyl(world, bridge ? 0x7191ac : 0x45abb5, u, 0.076, v, 1.95, 0.025, 1, 12);
    if (len > 1.3)
      for (const side of [-1, 1]) {
        const n = Math.ceil(len / 1.05);
        for (let j = 0; j < n; j++) {
          const localZ = ((j + 0.5) * len) / n - len / 2;
          box(
            mid,
            bridge ? 0xaccad5 : j % 2 ? 0x699992 : 0x598a88,
            1.05 * side,
            0.123,
            localZ,
            0.19,
            0.16,
            len / n - 0.05,
          );
          if (!bridge && j % 2 === 0)
            box(mid, "#9adbd8", 0.77 * side, 0.115, localZ, 0.05, 0.025, 0.45);
        }
      }
    for (let j = 0.7; j < len; j += 1.55) {
      const px = a + ((u - a) * j) / len,
        pz = b + ((v - b) * j) / len;
      if (Math.abs(px - x) < (bridge ? 2.2 : 1.1) && Math.abs(pz - z) < 1.6)
        continue;
      for (const side of [-1, 1]) {
        const arrow = box(
          lights,
          "#ffffff",
          px + side * 0.235 * Math.cos(angle),
          0.157,
          pz - side * 0.235 * Math.sin(angle),
          0.62,
          0.05,
          0.18,
        );
        arrow.rotation.y = angle + side * 0.57;
      }
    }
  }
  const arrows = batch(
    lights,
    "detour",
    new T.MeshBasicMaterial({ color: 0x174657 }),
  );
  const structure = group(world, x, 0, z);
  const moving = [];
  if (bridge) {
    box(structure, 0x152841, 0, 0.109, 0, 4.44, 0.04, 2.96);
    box(structure, 0x1a5578, 0, 0.145, 0, 3.86, 0.025, 2.86);
    for (let j = 0; j < 9; j++)
      box(
        structure,
        j % 2 ? 0x328eaf : 0x79bfc5,
        ((j % 3) - 1) * 1.04,
        0.163,
        (((j * 7) % 9) - 4) * 0.29,
        0.35 + (j % 4) * 0.17,
        0.02,
        0.075,
      );
    for (const sign of [-1, 1]) {
      for (const k of [-1, 1]) {
        const pier = group(structure, sign * 2.18, 0, k * 1.52);
        box(pier, iron, 0, 0.55, 0, 0.68, 1.11, 0.68);
        box(pier, brass, 0, 1.12, 0, 0.77, 0.16, 0.77);
        box(pier, 0xdcefff, 0, 1.34, 0, 0.6, 0.3, 0.6);
      }
      const leaf = new T.Group();
      for (let n = 0; n < 5; n++)
        box(
          leaf,
          n % 2 ? 0xc07d49 : 0xe2aa67,
          -sign * (n + 0.5) * 0.428,
          0,
          0,
          0.408,
          0.18,
          2.62,
        );
      for (const k of [-1, 1]) {
        box(leaf, iron, -sign * 1.08, 0.1, k * 1.17, 2.15, 0.15, 0.21);
        box(leaf, brass, -sign * 1.08, 0.19, k * 1.17, 2.15, 0.055, 0.12);
        box(leaf, brass, -sign * 2.04, 0.12, k * 0.5, 0.17, 0.1, 1);
      }
      const plank = batch(leaf, "leaf" + sign, new T.MeshLambertMaterial());
      plank.position.set(x + sign * 2.16, 0.24, z);
      moving.push((f) => (plank.rotation.z = -sign * (1 - f) * 1.22));
    }
  } else {
    // Sluice gates slide into the two towers, clearing the canal.
    for (const sign of [-1, 1]) {
      const post = group(structure, 0, 0, sign * 1.6);
      cyl(post, stone, 0, 1, 0, 1.54, 2.1, 1, 8);
      for (const h of [0.36, 1.9, 2.2]) cyl(post, brass, 0, h, 0, 1.72, 0.15);
      box(post, 0x976042, 0, 1, 0, 0.55, 1.8, 1.32);
      cyl(post, 0x156676, 0, 2.65, 0, 2.03, 0.86, 0.09, 8);
      cyl(post, "#adfff0", 0, 3.2, 0, 0.31, 0.45, 0.2);
      const shutter = new T.Group();
      for (let n = 0; n < 4; n++)
        box(
          shutter,
          0x994e31,
          0,
          0.85,
          sign * (n + 0.5) * 0.36,
          0.45,
          1.58,
          0.34,
        );
      for (const h of [0.23, 1.33, 1.7])
        box(shutter, brass, 0, h, sign * 0.72, 0.57, 0.15, 1.43);
      box(shutter, iron, 0, 0.94, sign * 0.1, 0.59, 1.82, 0.12);
      const door = batch(shutter, "lock" + sign, new T.MeshLambertMaterial());
      door.position.set(x, 0, z);
      moving.push((f) => (door.position.z = z + sign * f * 1.31));
    }
  }
  let progress = 0;
  const nearby = (p) =>
    Math.abs(p.x - x) < (bridge ? 4.25 : 2.9) && Math.abs(p.z - z) < 2.15;
  return (s, plan, dt, reduced) => {
    const lit = diversionOpen(s) && plan.gates[1].queue.some(eligible);
    // Hold the passage for committed units and let heroes pass freely.
    const open =
      lit ||
      s.players.some(nearby) ||
      s.enemies.some((e) => e.route === d.route && nearby(e));
    const goal = +open;
    progress = reduced
      ? goal
      : progress +
        Math.sign(goal - progress) *
          Math.min(Math.abs(goal - progress), dt * 2.3);
    for (const set of moving) set(progress * progress * (3 - 2 * progress));
    arrows.material.color.setHex(lit ? 0x99ffda : 0x203e56);
  };
}
