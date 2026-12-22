import { waygate } from "./marquetry.js";
import { riverTrim, dormer } from "./tabletop.js";
import {
  stages,
  ovens,
  great,
  cold,
  cottages,
  stoker,
  heatRadius,
  halfWidth,
  front,
  end,
} from "./kiln.js";
import { changeAt, changing } from "./shift.js";

const { sin, cos, PI } = Math;
const clamp = (n) => Math.max(0, Math.min(n, 1));
const iron = 0x302638,
  oak = 0x603321,
  brass = 0xffb74b,
  brick = 0xc94521;
export function kilnBoard({
  T,
  scene,
  live,
  box,
  group,
  cyl,
  ball,
  mesh,
  ring,
  shapes,
  materials,
  grain,
  batchScenery,
  shake,
}) {
  const disk = new T.CircleGeometry(0.5, 40).rotateX(-PI / 2);
  shapes.set("pottery", disk);
  const oval = (g, c, x, y, z, w, d = w) => mesh(g, disk, c, x, y, z, w, 1, d);
  function road(g, path, highlight = false) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [a, b] = path[i];
      for (const [w, c, y] of [
        [3.9, highlight ? "#ff7516" : 0x784035, 0.22],
        [3.18, highlight ? 0xffcf7a : 0xf5c483, 0.25],
      ]) {
        const strip = box(
          g,
          c,
          (x + a) / 2,
          y,
          (z + b) / 2,
          w,
          0.02,
          Math.hypot(a - x, b - z),
        );
        strip.rotation.y = Math.atan2(a - x, b - z);
        grain(strip);
        grain(oval(g, c, x, y + 0.011, z, w));
      }
    }
  }
  function shed(g, x, z, i) {
    const hut = group(g, x, 0, z);
    hut.rotation.y = ((i % 3) - 1) * 0.16;
    const roof = [0x416465, 0x904030, 0xae3b1e, 0x395252][i % 4];
    box(hut, oak, 0, 1, 0, 4, 2, 3);
    box(hut, 0xebbc76, 0, 1, 1.48, 3.5, 1.73, 0.19);
    box(hut, oak, -0.49, 1, 1.6, 1.2, 1.91, 0.21);
    box(hut, iron, 0.98, 1.17, 1.6, 0.87, 0.88, 0.16);
    for (const side of [-1, 1]) {
      box(hut, roof, 0, 2.51, side * 0.92, 4.62, 0.32, 2.25).rotation.x =
        side * 0.54;
      box(hut, oak, 0, 1.95, side * 1.94, 4.69, 0.26, 0.23);
    }
    dormer(hut, box, 2.63, iron);
    box(hut, 0xe48946, 0, 3.13, 0, 4.84, 0.23, 0.3);
    if (i % 3) {
      box(hut, brick, 1.36, 2.27, -0.8, 0.87, 4.5, 0.87);
      box(hut, oak, 1.36, 4.5, -0.8, 1.14, 0.41, 1.14);
      box(hut, iron, 1.36, 4.72, -0.8, 0.71, 0.1, 0.71);
    }
    for (let j = 0; j < 5; j++)
      box(
        hut,
        j % 2 ? brick : 0xe26a32,
        2.74,
        0.21 + 0.34 * Math.floor(j / 2),
        (j % 2) * 0.65,
        0.93,
        0.33,
        0.61,
      );
  }
  function furnace(parent, k, hot, broken = false) {
    const g = group(parent, k.x, 0, k.z);
    g.scale.setScalar(k.r / 4);
    if (!broken) {
      cyl(g, iron, 0, 0.4, 0, 8.2, 0.75, 0.95, 16);
      cyl(g, hot ? 0x822d1a : 0x473e40, 0, 2.36, 0, 7.25, 4.09, 0.74, 16);
    }
    for (let j = 0; j < 5; j++) {
      const r = 3.55 - 0.23 * j;
      for (let i = 0; i < 16; i++) {
        const a = ((i + (j % 2) * 0.5) * PI) / 8;
        if (broken && cos(a) > 0.75 - j * 0.09) continue;
        const band = j === 1 || j === 3;
        const c = band
          ? iron
          : broken
            ? [0x48313d, 0x6e4941]
            : hot
              ? [brick, 0xe5632a, 0xbb3a1c]
              : [0x5d5862, 0x787079];
        const part = box(
          g,
          band ? c : c[(i + j) % c.length],
          r * cos(a),
          0.83 + j * 0.94,
          r * sin(a),
          band ? 1.21 : 0.94,
          band ? 0.67 : 0.96,
          r * 0.405,
        );
        part.rotation.y = -a;
        if (band && !(i % 2))
          ball(
            g,
            brass,
            (r + 0.6) * cos(a),
            part.position.y,
            (r + 0.6) * sin(a),
            0.35,
          );
      }
    }
    if (!broken) {
      cyl(g, iron, 0, 4.62, 0, 4.51, 0.24);
      // Brass vent caps around the mouth, glowing slots around a stoked kiln.
      for (let i = 0; i < 8; i++) {
        const vent = group(g);
        vent.rotation.y = (i * PI) / 4;
        box(vent, hot ? "#ffac28" : iron, 0, 4.61, 2.45, 1.5, 0.31, 0.76);
        box(vent, hot ? brass : 0x867064, 0, 4.96, 2.49, 0.88, 0.49, 1.23);
      }
      if (hot) {
        oval(g, "#ff640b", 0, 4.76, 0, 4.05);
        oval(g, "#ffdf52", 0, 4.77, 0, 3.23);
        oval(g, "#fffbb0", 0, 4.78, 0, 1.86);
      }
      box(g, iron, 0, 1.21, 3.81, 2.32, 2.45, 0.86);
      box(g, hot ? "#ff8a16" : 0x201a1e, 0, 1.14, 4.29, 1.71, 1.79, 0.1);
      for (const x of [-0.6, 0, 0.6])
        box(g, iron, x, 1.13, 4.4, 0.13, 1.88, 0.13);
    }
    return g;
  }
  const slices = Array.from({ length: 80 }, (_, i) => {
    const x = great.x + (i + 0.5) * 0.5;
    return { x, w: halfWidth(x) };
  });
  // Join the banks into a continuous ribbon. Advance the visible index
  // range instead of drawing hundreds of separate square-ended boxes.
  const steps = 160;
  let ribbons = 0;
  function ribbon(parent, color, height, width, shift = 0) {
    const geometry = new T.BufferGeometry(),
      vertices = [],
      indices = [];
    for (let i = 0; i <= steps; i++) {
      const x = great.x + ((end - great.x) * i) / steps,
        w = halfWidth(x);
      for (const side of [-1, 1])
        vertices.push(
          x,
          height,
          great.z + w * (side * width + shift * Math.sin(x * 0.37)),
        );
      const n = 2 * i;
      if (i < steps) indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
    geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(vertices, 3),
    );
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    shapes.set("kiln-ribbon-" + ribbons++, geometry);
    mesh(parent, geometry, color, 0, 0, 0, 1, 1, 1);
    return geometry;
  }
  function sculpt(map) {
    const batch = group(scene),
      g = group(batch);
    riverTrim(g, { group, box, cyl, ball }, 56, 37.55, -0.16, 0x952c1e);
    for (let n = -54; n <= 54; n++)
      grain(
        box(g, n % 2 ? 0x582f22 : 0x653821, 0, -3.32, n * 7, 270, 0.56, 6.96),
      );
    for (const [w, h, y, c] of [
      [116, 79, -2.41, oak],
      [115, 78, -1.71, brass],
      [113, 76, -1.35, 0x8e4c2d],
      [112, 75, -0.62, 0xb87a4c],
    ])
      grain(box(g, c, 0, y, 0, w, 1.23, h));
    for (let i = 0; i < 280; i++) {
      const x = 54 * sin(i * 37.121),
        z = 36 * cos(i * 2.176);
      oval(
        g,
        i % 2 ? 0xb07142 : 0xc38151,
        x,
        0.008,
        z,
        1 + sin(i) * 0.62,
        0.33,
      );
    }
    for (const [x, z, r, d] of map.basins) {
      for (const [a, c] of [
        [1.11, 0x75412e],
        [1, 0x673a30],
        [0.84, 0x357577],
        [0.72, 0x60a7a3],
      ])
        oval(g, c, x, 0.1 - 0.08 * a, z, 2 * r * a, 2 * d * a);
      for (let i = 0; i < 10; i++)
        ball(
          g,
          i % 3 ? 0x985133 : 0xf0aa61,
          x + cos(i * 2) * r,
          0.17,
          z + sin(i * 2) * d,
          1.2,
          0.84,
          0.93,
        );
    }
    for (const [x, z] of [
      [-42, 32],
      [-22, -33],
      [9, -31],
      [27, 27],
      [-43, -26],
      [49, 30],
      [-46, 12],
      [19, -26],
    ]) {
      const cart = group(g, x, 0, z);
      cart.userData.decoration = { x, z, radius: 3, hidden: false };
      cart.rotation.y = x * 0.42;
      box(cart, oak, 0, 0.56, 0, 2, 0.5, 1.63);
      for (const side of [-1, 1]) {
        box(cart, brass, 0.55, 0.76, side * 0.62, 3.45, 0.2, 0.23);
        cyl(cart, iron, -0.4, 0.58, side * 0.92, 1.17, 0.32).rotation.x =
          PI / 2;
        for (let j = 0; j < 3; j++)
          box(
            cart,
            j % 2 ? brick : 0xee6c37,
            0.54 * j - 0.56,
            1,
            side * 0.33,
            0.49,
            0.5,
            0.6,
          );
      }
    }
    for (const k of ovens) {
      oval(g, 0x763923, k.x, 0.06, k.z, k.r * 2.33);
      if (k === cold) continue;
      if (k === great && map.stage) {
        furnace(g, k, false, true);
        continue;
      }
      const span = 2 * heatRadius;
      for (const [a, c] of [
        [1, 0xf49b40],
        [0.94, 0xcf7030],
        [0.72, 0xe47b21],
        [0.54, 0xf69a24],
      ])
        oval(g, c, k.x, 0.206 - a * 0.16, k.z, a * span);
      ring(g, "#ffbc50", k.x, 0.16, k.z, heatRadius, 0.018);
      if (k !== great) furnace(g, k, true);
    }
    cottages.forEach(([x, z], i) => shed(g, x, z, i));
    for (const [y, r, c] of [
      [0.17, 24, oak],
      [0.51, 23.35, 0xad6d36],
      [0.82, 22.3, brass],
      [1.04, 21.3, 0xf3bb7c],
    ])
      grain(cyl(g, c, 42, y, -1, r, 0.34, 0.98, 48));
    ring(g, 0x9d5329, 42, 1.24, -1, 9.3, 0.042);
    for (let j = 0; j < 16; j++) {
      const a = (j * PI) / 8;
      box(
        g,
        0xaf724b,
        42 + 8.4 * cos(a),
        1.23,
        -1 + 8.4 * sin(a),
        0.7,
        0.1,
        0.7,
      ).rotation.y = PI / 4;
    }
    if (map.stage === 2) {
      ribbon(g, 0x272030, 0.16, 1);
      ribbon(g, 0x423c51, 0.182, 0.885);
      ribbon(g, 0x73677c, 0.2, 0.045, 0.57);
    }
    if (map.stage === 1) road(g, map.paths[1]);
    for (const i of map.open) {
      road(g, map.paths[i], i > 2);
      const [x, z] = map.paths[i][0];
      cyl(g, oak, x, 0.34, z, 3.82, 0.52);
      cyl(g, 0xc93724, x, 0.66, z, 3.23, 0.22);
      ring(g, "#fff1c4", x, 0.8, z, 1.57, 0.12);
      waygate({ group, box, ball, cyl }, g, map.paths[i], 0.6, iron);
    }
    return { batch, cull: batchScenery(g, batch, materials) };
  }
  const states = stages.map(sculpt);
  let current;
  const coldShell = furnace(live, cold, false),
    litShell = furnace(live, cold, true);
  const switched = group(live);
  ring(switched, "#ffcd58", cold.x, 0.3, cold.z, heatRadius, 0.032);
  const bellows = ring(live, "#fff1a5", stoker.x, 0.32, stoker.z, 1.69, 0.19);
  const body = furnace(live, great, true);
  const crack = group(body);
  for (let j = 0; j < 6; j++) {
    const strip = box(
      crack,
      "#fff286",
      2.65 - 0.18 * j + sin(j * 2) * 0.21,
      0.66 + 0.78 * j,
      3.1 - 0.17 * j,
      0.36,
      1.16,
      0.42,
    );
    strip.rotation.z = 0.27 + (j % 2 ? -0.67 : 0.59);
  }
  const forecast = group(live);
  for (const { x, w } of slices.filter((_, i) => i % 4 === 0))
    for (const side of [-1, 1])
      box(forecast, "#ffeb94", x, 0.4, 5 + w * side, 1.24, 0.08, 0.28);
  const melt = group(live);
  const flow = [
    ribbon(melt, "#63232b", 0.42, 1),
    ribbon(melt, "#ff5f10", 0.485, 0.93),
    ribbon(melt, "#ffac17", 0.52, 0.75),
  ];
  const stream = ribbon(melt, "#ffe34b", 0.565, 0.385);
  const crust = ribbon(melt, 0x383344, 0.7, 1);
  const indexAt = (x) =>
    6 * Math.round(steps * clamp((x - great.x) / (end - great.x)));
  const sparks = Array.from({ length: 36 }, (_, i) =>
    ball(melt, i % 3 ? "#ffec7b" : "#ff8422", 0, 0, 0, 1),
  );
  const cloud = group(live);
  const debris = Array.from({ length: 86 }, (_, i) =>
    i % 4
      ? ball(cloud, i % 2 ? "#ffcb43" : "#ff6600", 0, 0, 0, 1)
      : box(cloud, i % 8 ? brick : iron, 0, 0, 0, 1.4, 0.83, 0.92),
  );
  const shock = ring(cloud, "#fff9af", great.x, 0.84, great.z, 1, 0.06);
  const steam = group(live);
  const plumes = Array.from({ length: 44 }, (_, i) =>
    ball(steam, i % 3 ? 0xffedce : 0xbacccc, 0, 0, 0, 1),
  );
  const fire = Array.from({ length: 30 }, (_, i) =>
    ball(live, i % 2 ? "#ffef68" : "#ff8217", 0, 0, 0, 1),
  );
  return {
    update(s, map, reduced) {
      const t = s.time - changeAt,
        active = s.phase === "Battle" && !reduced;
      if (active && current && current !== states[map.stage])
        shake(map.stage === 1 ? 8 : 4);
      current = states[map.stage];
      for (const a of states) a.batch.visible = a === current;
      coldShell.visible = bellows.visible = !s.stoked;
      litShell.visible = switched.visible = !!s.stoked;
      body.visible = !map.stage;
      const pressure = active && s.wave === 4 ? clamp(1 + t / 3.5) : 0;
      body.rotation.z = sin(t * 27) * pressure ** 3 * 0.071;
      crack.scale.x = 1 + pressure * 0.11;
      forecast.visible = changing(s) && map.stage === 0;
      forecast.position.y = pressure * 0.27;
      const clock = reduced ? 0 : s.time;
      fire.forEach((m, i) => {
        m.visible = !reduced && !map.stage;
        const a = i * 2.4,
          p = (i * 0.61 + clock * (0.8 + pressure)) % 1;
        const r = (1 - p) * (0.52 + pressure * 1.45);
        m.position.set(
          great.x + cos(a) * (1 + p * pressure * 2),
          5 + p * (3 + pressure * 8),
          great.z + sin(a) * 1.5,
        );
        m.scale.set(r, r * (2 + pressure), r);
      });
      cloud.visible = active && s.wave === 4 && t >= -1e-7 && t <= 1.85;
      if (cloud.visible) {
        shock.visible = t < 0.59;
        shock.scale.setScalar(3 + 28 * t);
        debris.forEach((m, i) => {
          const p = clamp(t / (0.78 + (0.98 * (i % 17)) / 16)),
            a = i * 2.4;
          m.visible = p < 1;
          m.position.set(
            great.x + (cos(a) * 13 + 6) * p,
            (1 - p) * (4 + p * (30 + sin(i * 7) * 17)),
            great.z + sin(a) * p * 12,
          );
          if (i % 4) m.scale.setScalar((1 - p) * 1.95);
          m.rotation.set(i + p * 12, a, p * 9);
        });
      }
      melt.visible = map.stage === 1;
      const edge = front(s),
        cooling = active && s.wave === 6 && t >= -3.4;
      const line = end - (end - great.x) * clamp((t + 3.4) / 3.4);
      if (melt.visible) {
        const limit = indexAt(edge),
          start = cooling ? indexAt(line) : limit;
        for (const layer of flow) layer.setDrawRange(0, limit);
        crust.setDrawRange(start, Math.max(0, limit - start));
        stream.setDrawRange(0, start);
        const pos = stream.attributes.position;
        for (let i = 0; i <= steps; i++) {
          const x = pos.getX(i * 2),
            w = halfWidth(x),
            z = great.z + w * 0.29 * sin(x * 0.56 - clock * 2);
          pos.setZ(i * 2, z - w * 0.385);
          pos.setZ(i * 2 + 1, z + w * 0.385);
        }
        pos.needsUpdate = true;
        forecast.visible = edge < end;
        if (forecast.visible)
          for (const marker of forecast.children)
            marker.visible = marker.position.x > edge;
        sparks.forEach((m, i) => {
          m.visible = !reduced && edge < end;
          if (!m.visible) return;
          const p = (clock * 1.37 + i * 0.618) % 1;
          m.position.set(
            edge + 1.4 * sin(i) * p,
            0.66 + 9 * p * (1 - p),
            5 + halfWidth(edge) * cos(i * 6.67),
          );
          m.scale.setScalar((1 - p) * 0.78);
        });
      }
      steam.visible = cooling && t < 1.1;
      if (steam.visible)
        plumes.forEach((m, i) => {
          const p = (i * 0.618 + s.time * 1.4) % 1,
            a = Math.min(end, line + p * 7);
          m.position.set(a, 1 + p * 7, 5 + sin(i * 4) * halfWidth(a));
          m.scale.setScalar(
            (1 - p) * 3.6 * clamp(1 - t) * clamp((t + 3.4) * 3),
          );
        });
    },
    clearSites(builds, hover) {
      return current.cull.clearSites?.(builds, hover);
    },
    cull(...args) {
      current.cull(...args);
    },
  };
}
