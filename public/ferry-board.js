import { waygate } from "./marquetry.js";
import { riverTrim, dormer } from "./tabletop.js";
import { decoration } from "./scenery.js";
import { tide } from "./tide.js";
import { stages, huts, landing, mooring, changing } from "./ferry.js";
import { inland, inBasin } from "./terrain.js";

// Build all three backgrounds once. Switching a stage invalidates the
// scenery texture, without rebuilding actors, effects or the WebGL context.
export function ferryBoard(tools) {
  const {
    live,
    T,
    scene,
    group,
    box,
    cyl,
    ball,
    mesh,
    gem,
    ring,
    grain,
    shapes,
    materials,
    batchScenery,
  } = tools;
  const oak = 0x67321e,
    teak = 0xac5927,
    honey = 0xf1ad53,
    cream = 0xffe1a1,
    red = 0xc72f17,
    blue = 0x126365;
  let seed = 425;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const disk = new T.CircleGeometry(0.5, 18).rotateX(-Math.PI / 2);
  shapes.set("river-disk", disk);
  const oval = (g, c, x, y, z, w, d = w) => mesh(g, disk, c, x, y, z, w, 1, d);
  function beam(g, c, a, b, h, w, y) {
    const x = b[0] - a[0],
      z = b[1] - a[1];
    const b1 = box(g, c, a[0] + x / 2, y, a[1] + z / 2, w, h, Math.hypot(x, z));
    b1.rotation.y = Math.atan2(x, z);
    return b1;
  }
  function tree(g, x, z, h, fruit = false) {
    g = decoration(g, x, z, h * 0.52 + 1);
    const c = pick(
      fruit
        ? [0x638834, 0x7c9928, 0x46752d]
        : [0x24553c, 0x20654d, 0x44792f, 0x7b9729, 0x346545],
    );
    oval(g, 0x4d7437, x, 0.028, z, h * 0.92, h * 0.69);
    cyl(g, oak, x, h * 0.32, z, h * 0.18, h * 0.64, 0.8, 6);
    for (const d of [-1, 1, 0]) {
      const y = h * (d ? 0.59 : 0.83);
      ball(
        g,
        c,
        x + d * h * 0.21,
        y,
        z + d * h * 0.09,
        h * 0.66,
        h * 0.65,
        h * 0.66,
      );
      if (fruit)
        for (const s of [-1, 1])
          ball(
            g,
            red,
            x + h * (d * 0.21 + s * 0.13),
            y + h * 0.15,
            z + h * (d * 0.09 + 0.194),
            h * 0.154,
          );
    }
  }
  function hut(g, [x, z, c]) {
    const house = group(g, x, 0, z);
    const roof = c ? blue : red;
    box(house, oak, 0, 0.31, 0, 4.1, 0.62, 3.45);
    box(house, cream, 0, 1.29, 0, 3.71, 1.88, 3.1);
    for (const d of [-1, 1]) {
      box(house, roof, 0, 2.74, d * 0.97, 4.6, 0.32, 2.51).rotation.x =
        d * 0.62;
      for (const a of [-1, 1])
        box(house, teak, d * 1.72, 1.46, a * 1.48, 0.29, 2.05, 0.31);
      box(house, blue, d * 1.18, 1.47, 1.57, 0.64, 0.86, 0.2);
    }
    dormer(house, box, 2.93, blue);
    box(house, oak, 0, 3.5, 0, 4.67, 0.27, 0.35);
    box(house, oak, 0, 1, 1.59, 0.96, 1.89, 0.16);
    box(house, 0xd5ba87, 1.21, 3, -0.54, 0.7, 1.9, 0.75);
    box(house, oak, 1.21, 4, -0.54, 0.84, 0.24, 0.87);
  }
  function ferry(g, x, z, angle) {
    const f = group(g, x, 0, z);
    f.rotation.y = angle;
    const edge = [
      [-7, -1.6],
      [-5, -2.8],
      [3.5, -2.8],
      [7.5, 0],
      [3.5, 2.8],
      [-5, 2.8],
      [-7, 1.6],
    ];
    for (let i = -6; i <= 6; i++) {
      const w = i < -5 ? 4 : i > 3 ? (7.5 - i) * 1.3 : 5.2;
      box(f, i % 2 ? honey : 0xd68638, i, 0, 0, 0.98, 0.74, w);
    }
    edge.forEach((a, j) => {
      const b = edge[(j + 1) % edge.length];
      beam(f, oak, a, b, 1.45, 0.61, 0.13);
      beam(f, teak, a, b, 0.18, 0.66, 0.92);
      cyl(f, honey, a[0], 1, a[1], 0.69, 0.35);
    });
    for (const d of [-1, 1]) {
      for (const e of [-1, 1]) {
        cyl(f, oak, d * 2.45 - 0.5, 1.8, e * 2.25, 0.37, 3.6);
        cyl(f, honey, d * 2.45 - 0.5, 3.58, e * 2.25, 0.47, 0.58);
      }
      for (let i = -2; i <= 2; i++)
        box(
          f,
          i === 0 ? cream : red,
          i * 1.12 - 0.5,
          3.8,
          d * 1.23,
          1.15,
          0.27,
          2.83,
        ).rotation.x = d * 0.43;
    }
    cyl(f, oak, 3.1, 3, -1.86, 0.24, 6);
    box(f, red, 4.27, 5.47, -1.86, 2.4, 1.04, 0.21);
    ball(f, honey, 3.1, 6.18, -1.86, 0.62);
    box(f, cream, 4.1, 5.48, -1.86, 0.61, 0.61, 0.26).rotation.z = 0.785;
    // A matching pair of cabin lamps and a line coiled at the stern.
    for (const side of [-1, 1]) {
      box(f, honey, -0.5, 3.24, side * 2.5, 5.78, 0.21, 0.23);
      cyl(f, oak, -3.47, 2.62, side * 2.26, 0.94, 0.28, 0.5, 6);
      cyl(f, "#ffe690", -3.47, 2.04, side * 2.26, 0.68, 0.89, 1, 6);
      cyl(f, teak, -3.47, 1.52, side * 2.26, 0.84, 0.23, 1, 6);
    }
    for (let i = 0; i < 3; i++)
      ring(f, cream, -5.12, 0.46 + i * 0.05, 0, 0.5 + i * 0.24, 0.1);
    box(f, teak, 4.32, 0.7, 0.11, 1.57, 0.65, 1.78);
    for (const d of [-1, 1])
      for (const e of [-1, 1])
        ball(f, red, 4.32 + d * 0.34, 1, 0.11 + e * 0.34, 0.68);
    return f;
  }
  function pier(g, x, z, angle, len) {
    const p = group(g, x, 0, z);
    p.rotation.y = angle;
    for (let j = 0; j < len; j++) {
      box(p, j % 2 ? teak : 0xc2743b, j, 0.13, 0, 0.94, 0.42, 3.8);
      if (!(j % 3))
        for (const d of [-1, 1]) {
          cyl(p, oak, j, 0, d * 1.85, 0.52, 2.2);
          cyl(p, honey, j, 1.03, d * 1.85, 0.56, 0.27);
        }
    }
  }
  function path(g, road, water = false, closed = false) {
    // A cheap two-layer inlay shares exactly the marcher's curved centerline.
    for (const [i, a] of road.entries()) {
      const b = road[i + 1];
      if (!b) continue;
      if (water && a[0] < landing[0]) {
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.6);
        for (let j = 0; j < n; j++) {
          const p = (t) => a.map((v, k) => v + ((b[k] - v) * t) / n);
          beam(g, 0xa4edec, p(j), p(j + 0.51), 0.04, 0.28, -0.63);
        }
        continue;
      }
      for (const [w, c, y] of [
        [3.48, closed ? 0x687c3d : 0x9a622d, 0.065],
        [3.03, closed ? 0xbea868 : 0xf2bb71, 0.088],
      ]) {
        grain(beam(g, c, a, b, 0.02, w, y));
        grain(oval(g, c, a[0], y + 0.011, a[1], w));
      }
    }
  }
  function sculpt(map) {
    seed = 425;
    const batch = group(scene),
      g = group(batch);
    riverTrim(g, tools, 56.52, 38.1, -0.79, blue);
    for (let n = -54; n <= 54; n++)
      grain(
        box(g, n % 2 ? 0x582f22 : 0x653821, 0, -3.32, n * 7, 270, 0.56, 6.96),
      );
    for (const [w, h, y, c] of [
      [116, 79, -2.4, oak],
      [115, 78, -1.77, honey],
      [114, 77, -1.53, 0x236571],
      [113, 76, -1.34, 0x297f93],
    ])
      grain(box(g, c, 0, y, 0, w, 1.23, h));
    for (let i = 0; i < 320; i++) {
      const x = 110 * rand() - 55,
        z = 74 * rand() - 37;
      box(
        g,
        pick([0x489698, 0x80c1ba, 0x3b98aa]),
        x,
        -0.71,
        z,
        0.65 + rand() * 2,
        0.025,
        0.12,
      );
    }
    const outline = new T.Shape(
      map.outline.map(([x, z]) => new T.Vector2(x, -z)),
    );
    for (const [x, z, w, d] of map.basins) {
      const hole = new T.Path();
      hole.absellipse(x, -z, w, d, 0, Math.PI * 2, false);
      outline.holes.push(hole);
    }
    const slab = new T.ExtrudeGeometry(outline, {
      depth: 1,
      bevelEnabled: false,
    });
    shapes.set("shore" + map.stage, slab);
    for (const [y, h, c] of [
      [-0.95, 0.79, honey],
      [-0.17, 0.17, 0x80a14a],
    ]) {
      grain(
        mesh(g, slab, c, 0, y, 0, 1, 1, h),
        y > -0.2 ? "felt" : "wood",
      ).rotation.x = -Math.PI / 2;
    }
    for (let i = 0; i < map.outline.length; i++) {
      const a = map.outline[i],
        b = map.outline[(i + 1) % map.outline.length];
      beam(g, 0xdacf7c, a, b, 0.08, 0.66, 0);
    }
    for (let i = 0; i < 330; i++) {
      const x = rand() * 96 - 42,
        z = rand() * 73 - 37;
      if (!inland(map, x, z, 1) || inBasin(map, x, z, 1)) continue;
      oval(
        g,
        pick([0x78983e, 0x83a648, 0x86a64a]),
        x,
        0.019,
        z,
        0.6 + rand() * 3,
        0.5 + rand() * 1.2,
      );
    }
    for (let i = 0; i < 105; i++) {
      seed = (i + 109) * 5371;
      const x = rand() * 94 - 40,
        z = rand() * 70 - 35;
      const h = rand() * 2.15 + 2.55;
      if (
        inland(map, x, z, 2) &&
        !inBasin(map, x, z, 1) &&
        (z < -30 ||
          (x > 52 && z < -12) ||
          (z > 22 && x < 4) ||
          (x < -34 && z > 7))
      )
        tree(g, x, z, h);
    }
    seed = 245;
    for (const x of [8, 13, 18])
      for (const z of [-19]) tree(g, x, z, 3.65, true);
    for (const x of [-9, -6, 0, 3, 7]) tree(g, x, 23, 3.22, true);
    // Short orchard fences, fruit boxes and coppices define the two
    // hamlets without putting tall silhouettes on the fighting lanes.
    for (const [x, z, n] of [
      [8, -16, 5],
      [-15, 21, 5],
      [32, 19, 4],
      [-37, 21, 4],
      [38, -24, 5],
    ]) {
      for (let j = 0; j <= n; j++) {
        const u = x + j * 2,
          rail = decoration(g, u, z, 2.3);
        if (j < n) box(rail, teak, u + 1, 0.58, z, 2, 0.27, 0.24);
        box(rail, oak, u, 0.52, z, 0.3, 1.12, 0.3);
      }
    }
    for (const [x, z, c] of huts) {
      hut(g, [x, z, c]);
      if (c) continue;
      for (const [a, b] of [
        [2.9, 1.4],
        [3.2, -0.1],
        [4.4, 0.32],
      ]) {
        const crate = decoration(g, x + a, z + b, 1.9);
        box(crate, teak, x + a, 0.5, z + b, 1.1, 1, 1.08);
        box(crate, honey, x + a, 0.97, z + b, 1.15, 0.18, 1.11);
        for (const d of [-1, 1])
          ball(crate, red, x + a + d * 0.22, 1.1, z + b, 0.45);
      }
    }
    for (const [x, z] of [
      [-36, -33],
      [-27, -35],
      [-8, -34],
      [3, -33],
      [31, -29],
      [46, -29],
      [34, -21],
      [51, 23],
      [-27, 21],
    ]) {
      for (let i = 0; i < 6; i++) {
        seed = 341 * (x + 50) + i;
        const a = x + Math.sin(i * 5) * 3,
          b = z + Math.cos(i * 5) * 2.8;
        if (
          !inland(map, a, b, 2) ||
          inBasin(map, a, b, 2) ||
          Math.hypot(a / 15, b / 11) < 1.17
        )
          continue;
        tree(g, a, b, 2.7 + rand() * 2.6);
      }
    }
    for (let i = 0; i < 64; i++) {
      const t = (i * Math.PI) / 32;
      const x = map.stage ? rand() * 36 - 37 : -18 + 10.4 * Math.cos(t);
      const z = map.stage
        ? -8 - (x + 36) * 0.237 + rand() * 1.8
        : -27 + 5.4 * Math.sin(t);
      for (const d of [-1, 0, 1]) {
        box(
          g,
          pick([0xc6cb55, 0x4b7622, 0x989c2e]),
          x + 0.28 * d,
          0.01,
          z,
          0.17,
          0.86 + rand() * 1.5,
          0.22,
        ).rotation.z = -d * 0.31;
      }
    }
    const [x, z, w, d] = map.hill;
    for (const [y, h, scale, top, c] of [
      [0, 0.34, 1, 0.98, 0x79622c],
      [0.34, 0.72, 0.98, 0.87, 0xa6a448],
      [1.06, 0.12, 0.87, 0.96, 0xb8c558],
    ]) {
      const hill = cyl(g, c, x, y + h / 2, z, 2 * w * scale, h, top, 40);
      hill.scale.z = 2 * d * scale;
      grain(hill, "felt");
    }
    for (const i of map.open) path(g, map.paths[i], i === 2);
    if (map.stage < 2) path(g, map.paths[3], false, true);
    pier(g, -49, -5, 0, 9);
    pier(g, -46, 3, 0, 9);
    pier(g, 37, 34, Math.PI / 2, 7);
    if (map.stage) pier(g, 6, -23, 0, 6);

    const arch = group(g, 30, 0, -6);
    for (const d of [-1, 1]) {
      cyl(arch, oak, 0, 2, d * 2.45, 0.67, 4.8);
      cyl(arch, honey, 0, 3.91, d * 2.45, 0.86, 0.51);
      box(arch, 0xae9063, 0, 0.5, d * 2.45, 1.42, 1.15, 1.48);
    }
    box(arch, oak, 0, 4.36, 0, 0.73, 0.74, 6.46);
    ball(arch, 0x8ad3cf, 0, 4.8, 0, 2.78, 1.12, 1.16);
    mesh(arch, gem, cream, 1.57, 4.8, 0, 1.42, 1.46, 1.02);
    ball(arch, oak, -0.63, 5.27, 0.26, 0.33);
    for (const i of map.open) {
      const [a, b] = map.paths[i][0];
      const y = i === 2 ? -0.4 : 0.36;
      cyl(g, oak, a, y, b, 3.6, 0.52);
      cyl(g, red, a, y + 0.27, b, 3.13, 0.19);
      ring(g, cream, a, y + 0.43, b, 1.5, 0.108);
      waygate(tools, g, map.paths[i], y + 0.28, blue);
    }
    return { batch, cull: batchScenery(g, batch, materials) };
  }
  const states = stages.map(sculpt);
  let current;
  const rope = beam(
    scene,
    cream,
    [-47, 5.2],
    [mooring.x, mooring.z],
    0.18,
    0.21,
    0.67,
  );
  // These dashed survey lines indicate which ground is about to go.
  const motion = tide(tools, ferry(live, -50, 12, 1.23), rope);
  const preview = [group(live), group(live)];
  const bank = stages[1].outline.slice(0, 9);
  for (const [i, line] of [bank, stages[2].paths[4]].entries()) {
    for (let j = 1; j < line.length; j++) {
      const a = line[j - 1],
        b = line[j];
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5);
      const at = (k) => a.map((v, d) => v + ((b[d] - v) * k) / n);
      for (let k = 0; k < n; k++)
        beam(
          preview[i],
          i ? "#ff982d" : "#a6ffff",
          at(k),
          at(k + 0.65),
          0.09,
          0.44,
          0.32,
        );
    }
  }
  const target = ring(scene, "#ffda59", mooring.x, 0.31, mooring.z, 1.66, 0.15);
  return {
    update(s, map, reduced) {
      current = states[map.stage];
      for (const state of states) state.batch.visible = state === current;
      motion(s, map, reduced);
      for (const [i, g] of preview.entries()) {
        g.visible = changing(s) && map.stage === i;
        g.position.y = reduced ? 0 : 0.11 * Math.sin(s.time * 5);
      }
      target.visible = map.stage < 2 && s.cutWave !== s.wave;
      target.scale.setScalar(1 + (reduced ? 0 : 0.12 * Math.sin(s.time * 4)));
    },
    clearSites(builds, hover) {
      return current.cull.clearSites?.(builds, hover);
    },
    cull(...args) {
      current.cull(...args);
    },
    equip(g, e) {
      if (e.route !== 2) return;
      const skiff = (g.userData.skiff = group(g));
      ball(skiff, teak, 0, -0.11, 0, 1.92, 0.86, 3.12);
      for (const d of [-1, 1])
        box(skiff, honey, d * 0.73, 0.07, 0, 0.21, 0.29, 2.16);
    },
    animate(g, e) {
      if (g.userData.skiff) g.userData.skiff.visible = e.x < landing[0];
    },
  };
}
