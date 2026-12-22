import { waygate } from "./marquetry.js";
import { riverTrim, dormer } from "./tabletop.js";
import { decoration } from "./scenery.js";
import {
  airways,
  church,
  door,
  houses,
  ruins,
  lake,
  mill,
  sailsOn,
  shut,
  stages,
  winch,
} from "./pond.js";
import { breach } from "./pond-breach.js";
import { changeAt } from "./shift.js";

const { sin, cos, PI } = Math;
const oak = 0x59311e,
  maple = 0xbf6b31,
  cream = 0xffedb5,
  red = 0xc52e17,
  teal = 0x116762,
  brass = 0xffb744;
export function pondBoard(tools) {
  const {
    T,
    scene,
    live,
    group,
    mesh,
    box,
    cyl,
    ball,
    ring,
    grain,
    shapes,
    batchScenery,
    materials,
    shake,
  } = tools;
  const disk = new T.CircleGeometry(0.5, 64).rotateX(-PI / 2);
  shapes.set("pond-disk", disk);
  const oval = (g, c, x, y, z, w, d = w) => mesh(g, disk, c, x, y, z, w, 1, d);
  function beam(g, c, [x, z], [a, b], w, h, y) {
    const m = box(
      g,
      c,
      (x + a) / 2,
      y,
      (z + b) / 2,
      w,
      h,
      Math.hypot(x - a, z - b),
    );
    m.rotation.y = Math.atan2(a - x, b - z);
    return m;
  }
  function ribbon(g, path, colors) {
    for (const [w, c, y] of colors)
      for (let i = 1; i < path.length; i++) {
        grain(beam(g, c, path[i - 1], path[i], w, 0.02, y));
        const [x, z] = path[i - 1];
        grain(oval(g, c, x, y + 0.011, z, w));
      }
  }
  function roof(g, y, w, d, c) {
    for (const side of [-1, 1]) {
      box(g, c, side * w * 0.26, y, 0, w * 0.63, 0.36, d).rotation.z =
        -side * 0.61;
      box(g, oak, side * w * 0.51, y - w * 0.18, 0, 0.24, 0.34, d + 0.13);
    }
    box(g, c, 0, y + w * 0.17, 0, 0.45, 0.46, d + 0.25);
  }
  function cottage(g, x, z, i, ruin = false) {
    const h = group(g, x, 0, z);
    h.rotation.y = ((i % 3) - 1) * 0.24;
    oval(h, ruin ? 0x744529 : 0x44642e, 0, 0.072, 0, 5.7, 4.3);
    box(h, ruin ? 0xab8656 : cream, 0, 0.96, 0, 3.73, 1.9, 3.2);
    for (const d of [-1, 1]) box(h, oak, d * 1.75, 1, 1.57, 0.27, 2, 0.28);
    box(h, oak, 0, 0.91, 1.67, 0.9, 1.72, 0.18);
    if (ruin) {
      box(h, 0x58392a, 0, 1.95, 0, 3.1, 0.14, 2.6);
      box(h, 0x885037, -1.18, 2.35, 0, 2.34, 0.4, 3.67).rotation.z = 0.43;
    } else {
      roof(h, 2.55, 4.38, 4, i % 3 ? red : teal);
      dormer(h, box, 2.63, i % 3 ? teal : red);
      box(h, brass, 1.1, 4.12, -0.65, 0.88, 0.2, 0.95);
      box(h, oak, 1.1, 2.89, -0.65, 0.66, 2.34, 0.72);
    }
  }
  function sculpt(map) {
    const batch = group(scene),
      g = group(batch);
    riverTrim(g, tools, 62, 41.52, -0.16, teal);
    let seed = 4981;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = -54; i <= 54; i++)
      grain(
        box(g, i % 2 ? 0x582f22 : 0x653821, 0, -3.32, i * 7, 310, 0.56, 6.96),
      );
    for (const [w, d, y, c] of [
      [128, 87, -2.43, oak],
      [127, 86, -1.8, brass],
      [126, 85, -1.34, maple],
      [124, 83, -0.62, 0x80a64c],
    ])
      grain(box(g, c, 0, y, 0, w, 1.23, d), y > -0.7 ? "felt" : "wood");
    for (let i = 0; i < 420; i++) {
      const x = 121 * rand() - 60.5,
        z = 81 * rand() - 40.5;
      oval(
        g,
        i % 2 ? 0x739741 : 0x94b254,
        x,
        0.02,
        z,
        rand() * 2.5 + 0.45,
        rand() + 0.41,
      );
    }
    for (const [size, y, c] of [
      [1.045, 0.05, 0xdbc274],
      [1, 0.07, 0x744428],
      [0.98, 0.09, 0x8a5736],
      [0.914, 0.11, 0xb5834f],
      [0.78, 0.13, 0xc4935e],
    ])
      grain(oval(g, c, lake.x, y, 0, lake.w * 2 * size, lake.d * 2 * size));
    for (let i = 0; i < 135; i++) {
      const a = i * 2.4,
        r = Math.sqrt(rand());
      oval(
        g,
        i % 3 ? 0xaf764c : 0xd09f65,
        -4 + r * 32 * cos(a),
        0.16,
        21 * r * sin(a),
        1 + 2 * rand(),
        0.33 + rand() * 0.6,
      );
    }
    for (const [i, [x, z]] of ruins.entries()) cottage(g, x, z, i, true);
    for (const [i, [x, z]] of houses.entries()) cottage(g, x, z, i);
    const creek = [
      [-31, 3],
      [-22, 10],
      [-9, 12],
      [0, 9],
      [10, 7],
      [18, 8],
      [25, 11],
      [30, 17],
      [38.4, 28.2],
      [48.3, 41.4],
    ];
    ribbon(g, creek, [
      [3.3, 0x775331, 0.19],
      [2.65, 0x4a9a9a, 0.214],
    ]);
    for (let j = 0; j < 174; j++) {
      const x = rand() * 118 - 59,
        z = rand() * 78 - 39;
      const range = Math.hypot((x + 4) / 37, z / 26);
      if (
        range < 1.06 ||
        x > 38 ||
        (x > 28 && z > 8) ||
        (z > -27 && z < 23 && x > -40 && x < 34) ||
        map.paths.some((path) =>
          path.slice(1).some(([a, b], i) => {
            const [u, v] = path[i],
              dx = a - u,
              dz = b - v;
            const t = Math.max(
              0,
              Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)),
            );
            return Math.hypot(x - u - dx * t, z - v - dz * t) < 7;
          }),
        )
      )
        continue;
      for (let k = 0; k < 3; k++) {
        const a = x + 2.1 * cos(k * 2),
          b = z + 1.75 * sin(k * 2),
          h = 3.4 + rand() * 3.25;
        if (Math.abs(a) > 60 || Math.abs(b) > 39) continue;
        const pine = decoration(g, a, b, h * 0.4 + 1);
        oval(pine, 0x527735, a, 0.06, b, 4.13, 3);
        cyl(pine, oak, a, 0.83, b, 0.68, 1.93);
        for (let j = 0; j < 2; j++)
          cyl(
            pine,
            [0x26604a, 0x3b7548, 0x457634, 0x29553f][(j + k) % 4],
            a,
            h * (0.48 + j * 0.29),
            b,
            h * (0.81 - 0.22 * j),
            h * 0.68,
            0.08,
            7,
          );
      }
    }
    // Sheep meadow, orchard fence and a broken jetty left above the silt.
    for (const x of [-34, -31, -28, -25, -22, -19, -16]) {
      const rail = decoration(g, x, -25, 3.1),
        sheep = decoration(g, x, -31 + sin(x) * 3, 2.2);
      box(rail, oak, x, 0.62, -25, 0.32, 1.45, 0.33);
      if (x < -16) box(rail, maple, x + 1.5, 0.88, -25, 3, 0.26, 0.27);
      ball(sheep, cream, x, 0.84, -31 + sin(x) * 3, 1.86, 1.53, 1.31);
      ball(sheep, 0x312123, x + 0.86, 1, -31 + sin(x) * 3, 0.84);
    }
    for (const [x, z, sign] of [
      [10, -27, 1],
      [-28, 26, -1],
    ]) {
      for (let i = 0; i < 9; i++)
        box(
          g,
          i % 2 ? oak : maple,
          x + 0.21 * i * sign,
          0.47,
          z + i * sign,
          2.4,
          0.35,
          0.88,
        ).rotation.y = 0.19;
    }
    for (const [y, w, d, c] of [
      [0.28, 14.5, 12.6, 0xf5d37b],
      [0.31, 13.5, 11.5, 0x83a548],
    ])
      oval(g, c, -8, y, -1, w, d);
    for (const [y, r, c] of [
      [0.49, 10, 0x75502e],
      [0.8, 9.6, 0xb4b745],
      [1.06, 9, 0xdcdc6c],
    ]) {
      const hill = cyl(g, c, -8, y, -1, r, 0.34, 0.95, 32);
      hill.scale.z *= 0.8;
    }
    for (const id of map.open) {
      if (id === 4) continue;
      const p = map.paths[id];
      ribbon(g, p, [
        [3.85, id >= 2 ? "#ed7025" : 0x955329, 0.35],
        [3.19, id >= 2 ? 0xffd48c : 0xf6bc6e, 0.384],
      ]);
      const [x, z] = p[0];
      cyl(g, oak, x, 0.37, z, 3.9, 0.5);
      cyl(g, 0xb92a1e, x, 0.68, z, 3.22, 0.21);
      ring(g, "#ffeabb", x, 0.81, z, 1.57, 0.106);
      waygate(tools, g, p, 0.6, teal);
    }
    if (map.stage) {
      ribbon(g, creek.slice(-3), [
        [7.2, 0x5c493a, 0.42],
        [6.5, 0x1c777a, 0.45],
        [4.5, 0x47adb3, 0.48],
      ]);
      // Remnants of the deck lodge on opposite banks of the outflow.
      for (let i = 0; i < 11; i++) {
        const n = i % 2 ? 1 : -1,
          z = 22 + i * 1.54;
        const x = 30 + 0.75 * (z - 17) + n * (5.7 + 0.65 * sin(i * 8));
        box(
          g,
          i % 3 ? maple : oak,
          x,
          0.41,
          z,
          1.07,
          0.51,
          i % 3 ? 3.15 : 1.7,
        ).rotation.y = i * 3.79;
        if (i % 3 === 0)
          ball(g, 0x786248, x + 0.53, 0.36, z + 0.68, 1.4, 0.8, 1.35);
      }
      for (let i = 0; i < 16; i++) {
        const x = 13 + i * 1.4;
        box(
          g,
          0x71522a,
          x,
          0.31,
          34 - (x - 13) * 0.09,
          0.66,
          0.65,
          2.7,
        ).rotation.y = -0.22;
      }
    }
    return { batch, cull: batchScenery(g, batch, materials) };
  }
  const states = stages.map(sculpt);
  let current;
  const millhouse = group(live, mill.x, 0, mill.z);
  oval(millhouse, 0xf5ce75, 0, 0.54, 0, 9.54, 8.4);
  cyl(millhouse, 0x927255, 0, 0.91, 0, 6.6, 1.1, 0.94, 12);
  cyl(millhouse, cream, 0, 4.64, 0, 6.08, 6.92, 0.67, 12);
  cyl(millhouse, oak, 0, 7.67, 0, 4.92, 0.44, 1, 12);
  cyl(millhouse, red, 0, 8.96, 0, 5.39, 2.32, 0.16, 12);
  ball(millhouse, brass, 0, 10.18, 0, 0.74);
  box(millhouse, oak, 0, 1.71, 2.9, 1.64, 2.65, 0.41);
  // The copper gallery and lantern windows sit behind the working sails.
  cyl(millhouse, brass, 0, 7.92, 0, 5.55, 0.17, 1, 12);
  cyl(millhouse, oak, 0, 3.74, 0, 6.24, 0.34, 1, 12);
  for (let i = 0; i < 8; i++) {
    const arch = group(millhouse);
    arch.rotation.y = i * PI / 4;
    box(arch, oak, 0, 5.33, 2.52, 1.07, 1.75, 0.31);
    box(arch, "#ffc854", 0, 5.33, 2.72, 0.73, 1.38, 0.14);
    box(arch, oak, 0, 5.33, 2.82, 0.12, 1.38, 0.13);
    box(arch, brass, 0, 4.56, 2.75, 1.26, 0.25, 0.45);
  }
  const sails = group(millhouse, 0, 7.69, 3.34);
  sails.rotation.x = -0.33;
  for (let j = 0; j < 4; j++) {
    const blade = group(sails);
    blade.rotation.z = (j * PI) / 2;
    box(blade, brass, 0, 1.15, 0, 0.61, 0.41, 0.54);
    box(blade, maple, 1.3, 4.02, 0, 0.12, 4.86, 0.37);
    box(blade, oak, 0, 3.31, 0, 0.42, 6.75, 0.36);
    box(blade, cream, 0.56, 4.02, 0, 1.49, 4.86, 0.31);
    box(blade, red, 0.56, 6.26, 0, 1.5, 0.71, 0.4);
    for (let k = 0; k < 3; k++)
      box(blade, maple, 0.56, 2 + k * 1.45, 0.17, 1.51, 0.1, 0.11);
  }
  ball(sails, oak, 0, 0, 0.15, 2.1);
  ball(sails, brass, 0, 0, 0.86, 1.48);
  const winchMark = ring(live, "#ffe38e", winch.x, 0.74, winch.z, 1.63, 0.17);
  const reach = ring(live, "#ffda6c", mill.x, 0.68, mill.z, 15, 0.017);
  const chapel = group(live, church.x, 0, church.z);
  chapel.rotation.y = 0.94;
  box(chapel, 0x896346, 0, 0.45, 0, 5.35, 0.92, 7.2);
  box(chapel, cream, 0, 2.43, 0, 4.8, 3.61, 6.72);
  roof(chapel, 5.07, 5.51, 7.35, teal);
  box(chapel, cream, 0, 6.13, 1.25, 2.53, 4.8, 2.56);
  box(chapel, oak, 0, 7.16, 1.25, 2.67, 1.86, 2.66);
  cyl(chapel, brass, 0, 7.1, 2.68, 1.22, 1.47, 0.47);
  cyl(chapel, teal, 0, 9.81, 1.25, 4.7, 3.6, 0, 4).rotation.y = PI / 4;
  ball(chapel, brass, 0, 11.7, 1.25, 0.63);
  for (const z of [-2, 0, 2])
    box(chapel, teal, -2.43, 2.73, z, 0.18, 1.89, 0.83);
  const hinges = [-1, 1].map((side) => {
    const hinge = group(chapel, side * 1.36, 0.72, 3.47);
    box(hinge, oak, -side * 0.67, 1.49, 0, 1.35, 3, 0.31);
    box(hinge, brass, -side * 0.67, 1.55, 0.16, 1.29, 0.24, 0.1);
    return hinge;
  });
  const portal = box(chapel, "#ff7a19", 0, 2.07, 3.44, 2.52, 2.85, 0.12);
  const pulse = ring(live, "#ffb352", door.x, 0.87, door.z, 1, 0.06);
  const lines = group(live);
  for (const [a, b] of airways) {
    for (let j = 0; j < 36; j++) {
      const p = (k) => a.map((v, i) => v + ((b[i] - v) * k) / 36);
      beam(lines, "#ffa1ca", p(j), p(j + 0.51), 0.21, 0.08, 1.58);
      if (j % 9 === 5) {
        const [x, z] = p(j);
        for (const d of [-1, 1])
          beam(
            lines,
            "#ffebda",
            [x, z],
            [x + d * 1.64, z - 0.95],
            0.34,
            0.18,
            1.59,
          );
      }
    }
  }
  const motion = breach(tools);
  return {
    update(s, map, reduced) {
      const active = s.phase === "Battle" && !reduced;
      const t = s.time - changeAt;
      if (active && map.stage === 2 && current !== states[2] && t < 0.4)
        shake(3);
      current = states[map.stage];
      for (const state of states) state.batch.visible = state === current;
      motion(s, map, reduced);
      lines.visible = s.wave <= 3 && s.phase === "Build";
      reach.visible = sailsOn(s);
      winchMark.visible = s.wave <= 3 && s.sailWave !== s.wave;
      const turned =
        s.sailWave === s.wave && s.sailEnd
          ? Math.min(12, s.time - s.sailEnd + 12)
          : 0;
      sails.rotation.z = 0.55 - (active ? s.time * 0.31 + turned * 4 : 0);
      const reveal =
        active && s.wave === 4
          ? Math.max(0, Math.min(1, (t + 1.8) / 1.8))
          : Number(map.stage > 0);
      chapel.visible = reveal > 0;
      chapel.scale.y = reveal;
      const open = map.stage === 2 && !shut(s);
      portal.visible = open;
      const age =
        s.doorWave === s.wave ? s.time - s.doorEnd : s.wave === 6 ? t : 5;
      const p = open ? (active ? Math.min(1, Math.max(0, age * 3)) : 1) : 0;
      hinges.forEach((m, i) => (m.rotation.y = (i ? 1 : -1) * p * 1.42));
      pulse.visible = active && s.wave === 6 && t >= 0 && t < 1.2;
      pulse.scale.setScalar(1 + Math.max(0, t) * 10);
    },
    clearSites(builds, hover) {
      return current.cull.clearSites?.(builds, hover);
    },
    cull(...args) {
      current.cull(...args);
    },
  };
}
