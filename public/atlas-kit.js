import { clasp, rosette } from "./marquetry.js";
import { clearRoad } from "./country-layout.js";
import * as T from "./three.module.js";
import { batchActors } from "./instances.js";
import { varnish, washes } from "./atlas-light.js";
export const { sin, cos, PI } = Math;
export const oak = 0x643624,
  maple = 0xb7662f,
  cream = 0xffe9b9,
  red = 0xbe3720,
  teal = 0x10646a,
  gold = 0xffb83d,
  stone = 0x938778,
  ink = 0x292434,
  water = 0x237e99;
export const clamp = (v) => Math.min(1, Math.max(0, v));
export const ease = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));
export const phase = (t, a, b) => ease((t - a) / (b - a));
export const mix = (a, b, p) => a + (b - a) * p;

export function workshop(scene, map, terrain = false) {
  const materials = new Map(),
    geos = new Map(),
    actions = [],
    labels = [];
  const actors = batchActors(scene, materials, terrain),
    root = actors.root;
  let seed = map.id * 9137;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (colors) => colors[Math.floor(random() * colors.length)];
  // Keep incidental props away from roads in every layout they occupy.
  const clear = (x, z, r, stages) => clearRoad(map, x, z, r, stages);
  const animate = (fn) => actions.push(fn);
  function group(g = root, x = 0, y = 0, z = 0) {
    const h = new T.Group();
    h.position.set(x, y, z);
    g.add(h);
    return h;
  }
  function shape(key, make) {
    if (!geos.has(key)) geos.set(key, make());
    return geos.get(key);
  }
  const cube = shape("box", () => new T.BoxGeometry()),
    rock = shape("ball", () => new T.DodecahedronGeometry(0.5));
  const base = new T.MeshLambertMaterial({ flatShading: true });
  varnish(base, animate);
  materials.set("actor-MeshLambertMaterial", base);
  function mesh(g, geo, c, x, y, z, w, h, d) {
    if (!materials.has(c))
      materials.set(
        c,
        typeof c === "string"
          ? new T.MeshBasicMaterial({ color: c })
          : new T.MeshLambertMaterial({ color: c, flatShading: true }),
      );
    const m = new T.Mesh(geo, materials.get(c));
    if (c === water) m.userData.surface = "water";
    m.receiveShadow = true;
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    g.add(m);
    return m;
  }
  const { shade, glow, shine, pass } = washes(materials, mesh, shape);
  const dust =
    terrain && [8, 17].includes(map.id)
      ? pass("dust", map.id === 8 ? 0xbf964e : 0xffdc88, false)
      : null;
  const box = (g, c, x, y, z, w, h, d) => mesh(g, cube, c, x, y, z, w, h, d);
  const ball = (g, c, x, y, z, w, h = w, d = w) =>
    mesh(g, rock, c, x, y, z, w, h, d);
  const cyl = (g, c, x, y, z, w, h, top = 1, n = 12) =>
    mesh(
      g,
      shape(
        "c" + top + "-" + n,
        () => new T.CylinderGeometry(top * 0.5, 0.5, 1, n),
      ),
      c,
      x,
      y,
      z,
      w,
      h,
      w,
    );
  function disk(g, c, x, y, z, w, d = w, h = 0.14, n = 32) {
    const o = cyl(g, c, x, y - h / 2, z, w, h, 1, n);
    o.scale.z = d;
    return o;
  }
  // Keep the gilt lip visible without drawing a discrete placement grid.
  function terrace(g, c, x, y, z, w, d, h, n = 32) {
    const top = disk(g, c, x, y, z, w, d, h, n);
    top.userData.surface = "ground";
    ring(g, gold, x, y + 0.025, z, w / 2, Math.min(0.062, 0.84 / w)).scale.z =
      d / 2;
    return top;
  }
  function ring(g, c, x, y, z, r, thick = 0.06) {
    const geo = shape("ring" + thick, () =>
      new T.RingGeometry(1 - thick, 1, 48).rotateX(-PI / 2),
    );
    return mesh(g, geo, c, x, y, z, r, 1, r);
  }
  const forward = new T.Vector3(0, 0, 1);
  function beam(g, c, a, b, w, h, y = 0) {
    const [x, z, u = 0] = a,
      [X, Z, U = 0] = b;
    const delta = new T.Vector3(X - x, U - u, Z - z);
    const m = box(
      g,
      c,
      (x + X) / 2,
      y + (u + U) / 2,
      (z + Z) / 2,
      w,
      h,
      delta.length() + 0.02,
    );
    if (delta.lengthSq())
      m.quaternion.setFromUnitVectors(forward, delta.normalize());
    return m;
  }
  function line(g, c, points, w, h = 0.12, y = 0.1) {
    for (let i = 1; i < points.length; i++) {
      beam(g, c, points[i - 1], points[i], w, h, y);
      if (i < points.length - 1) {
        const [x, z, v = 0] = points[i];
        cyl(g, c, x, y + v, z, w, h);
      }
    }
  }
  function shaft(g) {
    // A translucent fan with its pivot at the lamp.
    const geo = shape("cone-light", () => {
      const face = new T.BufferGeometry();
      face.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [0, 0, -1.2, 0, 0, 1.2, -47, 0, 7, -47, 0, -7],
          3,
        ),
      );
      face.setAttribute(
        "uv",
        new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2),
      );
      face.setIndex([0, 1, 2, 0, 2, 3]);
      return face;
    });
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader:
        "varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 st;void main(){float f=1.-smoothstep(.24,.5,abs(st.y-.5));gl_FragColor=vec4(1.,.78,.32,f*(1.-st.x)*.82);}",
    });
    mat.color = new T.Color(0xffffff);
    mat.forceSinglePass = true;
    materials.set("actor-" + mat.uuid, mat);
    materials.set("beam", mat);
    return mesh(g, geo, "beam", 0, 0, 0, 1, 1, 1);
  }
  function canopy(g, c, y, r, h, n = 12) {
    for (let j = 0; j < n; j++) {
      const panel = mesh(
        g,
        shape(
          "sail" + n,
          () =>
            new T.CylinderGeometry(
              0.055,
              1,
              1,
              1,
              1,
              true,
              0,
              (Math.PI * 2) / n,
            ),
        ),
        j % 2 ? cream : c,
        0,
        y + h / 2,
        0,
        r,
        h,
        r,
      );
      panel.rotation.y = (j * 2 * PI) / n;
    }
    cyl(g, gold, 0, y, 0, r * 2, 0.34, 1, n);
    cyl(g, gold, 0, y + h, 0, r * 0.21, 0.55);
  }
  function flag(g, x, y, z, paint, size = 1) {
    const mast = group(g, x, y, z);
    mast.scale.setScalar(size);
    cyl(mast, oak, 0, 1.43, 0, 0.19, 3);
    ball(mast, gold, 0, 3.1, 0, 0.48);
    const cloth = group(mast, 0, 2.44, 0);
    box(cloth, paint, 1, 0, 0, 2, 1.13, 0.2);
    box(cloth, paint, 2.41, 0.16, -0.19, 1.14, 0.85, 0.18).rotation.y = 0.39;
    box(cloth, gold, 0.62, 0, 0, 0.27, 1.17, 0.23);
    animate((t) => (cloth.rotation.y = -0.25 + 0.26 * sin(4 * t + x + z)));
  }
  function deck(c) {
    for (let j = -14; j <= 14; j++)
      box(root, j % 2 ? 0x542b1c : 0x603425, 0, -5.6, j * 13, 440, 0.7, 12.95);
    for (const [k, y, h, tint] of [
      [4, -4, 2.4, oak],
      [3.5, -2.7, 0.39, gold],
      [3, -1.96, 1.24, maple],
      [1.6, -1.23, 0.24, 0xfac077],
      [0, -0.6, 1.2, c],
    ]) {
      const slab = box(root, tint, 0, y, 0, 120 + k, h, 80 + k);
      if (!k && [10, 12, 16].includes(map.id)) slab.userData.surface = "water";
    }
    const accent = [
      0x914020, 0x366148, 0x7c283a, 0x8a5821, 0x0e6657, 0xa25147, 0x104957,
      0xaa4932, 0x2d3e70, 0x36635c, 0x455734, 0x437795, 0x912b21, 0x008780,
      0x83194c,
    ][map.id - 4];
    for (const d of [-1, 1]) {
      box(root, accent, 0, -0.28, d * 40.62, 121, 1, 1.24);
      box(root, accent, d * 60.62, -0.28, 0, 1.24, 1, 81);
      box(root, gold, 0, 0.23, d * 41.14, 121, 0.12, 0.13);
      box(root, gold, d * 61.14, 0.23, 0, 0.13, 0.12, 81);
      box(root, gold, 0, 0.23, d * 40.11, 121, 0.12, 0.16);
      box(root, gold, d * 60.11, 0.23, 0, 0.16, 0.12, 81);
      for (let i = -5; i <= 5; i++)
        box(root, gold, i * 10, 0.28, d * 40.63, 0.62, 0.14, 0.62).rotation.y =
          0.78;
    }
    for (const x of [-60, 60])
      for (const z of [-40, 40]) {
        for (const d of [1, 2, 3]) {
          box(
            root,
            gold,
            x - Math.sign(x) * d * 1.36,
            0.36,
            z,
            0.95,
            0.21,
            0.93,
          ).rotation.y = 0.785;
          box(
            root,
            gold,
            x,
            0.36,
            z - Math.sign(z) * d * 1.36,
            0.93,
            0.21,
            0.95,
          ).rotation.y = 0.785;
        }
        clasp({ group, box, cyl, ball }, root, x, 0.42, z, 1.1);
      }
  }
  function waves(g = root, y = 0.06, n = 235, x = 0, z = 0, w = 118, d = 78) {
    const bits = group(g, x, y, z);
    bits.userData.surface = "ignore";
    for (let i = 0; i < n; i++)
      box(
        bits,
        pick([0x66bac1, 0x4295af, 0x43a5b1]),
        (random() - 0.5) * w,
        0,
        (random() - 0.5) * d,
        0.6 + random() * 2.1,
        0.06,
        0.12,
      );
    animate((t) => (bits.position.x = x + sin(t * 1.8) * 0.5));
    return bits;
  }
  function tree(g, x, z, h = 5, y = 0, snow = false) {
    const pine = group(g, x, y, z);
    shade(pine, 0, 0.32, 0, h * 1.43, h * 1.1);
    cyl(pine, oak, 0, 0.8, 0, 0.7, 1.7);
    const c = pick([0x23563b, 0x1a6553, 0x568338, 0x387352]);
    for (const j of [0, 1])
      cyl(
        pine,
        j && snow ? 0xdaf2ef : c,
        0,
        h * (0.47 + j * 0.29),
        0,
        h * (0.88 - j * 0.26),
        h * 0.73,
        0.06,
        7,
      );
    return pine;
  }
  function cottage(g, x, z, c = red, y = 0, flat = false) {
    const m = group(g, x, y, z);
    shade(m, 0, 0.35, 0, 11, 9);
    box(m, oak, 0, 0.33, 0, 5.4, 0.68, 4.7);
    const alpine = map.id === 5 || map.id === 15;
    const harbor = [10, 11, 12].includes(map.id);
    const town = map.id === 4 || map.id === 17;
    const wall = alpine || harbor ? c : town ? 0xffd598 : cream;
    box(m, wall, 0, 1.88, 0, 5, 3.05, 4.27);
    for (const a of [-1, 1]) {
      box(m, oak, 2.29 * a, 1.86, 2.11, 0.34, 2.95, 0.28);
      box(m, oak, 1.57 * a, 2, 2.18, 1.33, 1.69, 0.19);
      box(
        m,
        harbor || alpine ? "#ffbd54" : teal,
        1.57 * a,
        2,
        2.2,
        0.87,
        1.22,
        0.19,
      );
      if (!flat) {
        const roof = group(m, 0, 4.16, a * 1.24);
        roof.rotation.x = a * 0.58;
        const tint =
          map.id === 15
            ? 0xe8faff
            : alpine
              ? c === red
                ? 0xc53824
                : 0x117994
              : harbor
                ? c === red
                  ? 0x185567
                  : 0xa3341c
                : c;
        box(roof, tint, 0, 0, 0, 5.96, 0.43, 3.21);
        for (const z of [-1, 0, 1])
          box(roof, tint, 0, 0.24, z, 5.92, 0.22, 0.29);
        for (const x of [-2.84, 2.84])
          box(roof, alpine ? cream : oak, x, 0.13, 0, 0.28, 0.51, 3.28);
        if (alpine || harbor) {
          box(m, oak, 0, 0.8, a * 2.5, 5.9, 0.38, 1.56);
          box(m, cream, 0, 1.35, a * 3.21, 5.84, 0.27, 0.32);
        }
      }
    }
    box(m, oak, 0, 1.28, 2.2, 1.21, 2.48, 0.31);
    if (flat) {
      for (const u of [-1, 1])
        for (const v of [-1, 1])
          cyl(m, town ? cream : stone, u * 2.47, 3.81, v * 2.16, 0.63, 0.96);
      if (town) {
        for (let j = -2; j <= 2; j++)
          box(m, j % 2 ? cream : c, j, 2.92, 2.91, 1, 0.27, 1.69).rotation.x =
            0.4;
      }
      box(m, c, 0, 3.47, 0, 5.47, 0.5, 4.8);
      // A flat roof has a clear deck. Pitched roofs stay out of play.
      box(m, gold, 0, 3.78, 0, 5.37, 0.19, 4.64).userData.surface = "ground";
      box(m, 0xf2d098, 0, 3.89, 0, 4.76, 0.12, 4.08).userData.surface =
        "ground";
      for (let j = -1; j <= 1; j++)
        box(m, 0xbe8546, 0, 3.955, j, 4.61, 0.025, 0.07).userData.surface =
          "ground";
    } else {
      box(m, oak, 0, 5.05, 0, 5.94, 0.32, 0.38);
      // Projecting dormer and lit panes only on non-buildable roofs.
      const detail = group(m, -0.6, 4.55, 1.68);
      detail.userData.surface = "ignore";
      box(detail, cream, 0, 0, 0, 1.47, 1.39, 1.67);
      box(detail, oak, 0, 0, 0.87, 1.16, 1.18, 0.13);
      for (const d of [-1, 1]) {
        box(detail, "#ffd982", d * 0.24, 0, 0.95, 0.36, 0.83, 0.1);
        box(detail, teal, d * 0.49, 0.81, 0, 1.31, 0.26, 2.24).rotation.z =
          -d * 0.56;
        box(detail, gold, d * 0.49, 0.81, 1.11, 1.33, 0.28, 0.12).rotation.z =
          -d * 0.56;
      }
      cyl(detail, gold, 0, 1.2, 0.68, 0.3, 0.46);
      glow(detail, 0, -0.4, 1.02, 4.5, 3.7);
      box(m, stone, 1.49, 4.3, -0.93, 0.86, 2.23, 0.86);
      box(m, oak, 1.49, 5.52, -0.93, 0.99, 0.31, 0.99);
    }
    return m;
  }
  function stall(g, x, z, c, y = 0) {
    const m = group(g, x, y, z);
    shade(m, 0, 0.33, 0, 8, 7);
    box(m, oak, 0, 0.74, 0, 4.62, 1.47, 2.91);
    for (const a of [-1, 1]) box(m, oak, 2 * a, 2, 0, 0.19, 3.9, 0.24);
    for (let j = -2; j <= 2; j++) {
      const tint = j % 2 ? cream : c;
      box(m, tint, j, 3.32, 0, 0.99, 0.27, 4.18).rotation.x = 0.31;
      box(m, tint, j, 2.55, 2, 0.99, 0.65, 0.19);
      const goods = group(m);
      goods.userData.surface = "ignore";
      ball(goods, tint, j, 2.27, 2, 0.98, 0.81, 0.24);
      box(goods, gold, j, 2.86, 2.08, 0.98, 0.13, 0.15);
      ball(m, j % 2 ? red : gold, j * 0.84, 1.66, 0.8, 0.69);
      if (map.id === 4) {
        box(goods, maple, j * 0.86, 1.38, 1.5, 0.81, 0.36, 0.66);
        ball(goods, j % 2 ? 0xe43a24 : 0x89bf39, j * 0.86, 1.77, 1.56, 0.68);
      }
    }
    return m;
  }
  function boat(g, x, z, y = 0, size = 1, c = maple) {
    const hull = group(g, x, y, z);
    hull.scale.setScalar(size);
    ball(hull, oak, 0, 0.52, 0, 4.6, 2.6, 9.7);
    ball(hull, c, 0, 1, 0, 4.44, 2.04, 9.36);
    shade(hull, 0, 0.21, 0, 7, 12);
    for (const d of [-1, 1]) {
      beam(hull, gold, [1.93 * d, -2, 1.56], [1.93 * d, 2, 1.56], 0.19, 0.22);
      for (const u of [-1, 1])
        beam(
          hull,
          maple,
          [1.93 * d, 2 * u, 1.56],
          [0, 4.58 * u, 1.33],
          0.32,
          0.27,
        );
    }
    for (let k = -2; k <= 2; k++)
      box(hull, honey, 0, 1.86, k * 1.35, 3.29 - 0.22 * k * k, 0.21, 0.71);
    return hull;
  }
  const honey = 0xe7a552;
  function flame(g, x, y, z, r = 1) {
    const f = group(g, x, y, z);
    glow(f, 0, 1.5, 0, 8, 10);
    for (let i = -1; i <= 1; i++) {
      const tongue = ball(
        f,
        i ? "#ff6520" : "#ffde43",
        i * 0.48,
        1.02,
        0,
        1.2,
        2.5,
        1.33,
      );
      tongue.rotation.z = -i * 0.28;
    }
    f.scale.setScalar(r);
    animate(
      (t) =>
        (f.scale.y = r * (1 + 0.19 * sin(t * 12 + x) + 0.14 * cos(t * 22 + z))),
    );
    return f;
  }
  function chips(x, z, y, start, c = maple, radius = 8, n = 25) {
    const m = group(root, x, y, z),
      parts = [];
    for (let i = 0; i < n; i++) {
      const angle = random() * PI * 2,
        v = radius * (0.3 + random() * 0.8);
      const item =
        i % 3
          ? box(m, i % 2 ? c : oak, 0, 0, 0, 0.74, 0.69, 1 + random() * 2.8)
          : ball(m, c, 0, 0, 0, 1.4);
      parts.push({
        item,
        vx: v * cos(angle),
        vz: v * sin(angle),
        up: 7 + random() * 11,
      });
    }
    animate((t) => {
      const a = t - start;
      m.visible = a > 0 && a < 2.1;
      if (!m.visible) return;
      for (const { item, vx, vz, up } of parts) {
        const h = up * a - 12 * a * a;
        item.visible = h + y > 0;
        item.position.set(vx * a, h, vz * a);
        item.rotation.set(a * vx, a * 5, a * vz);
      }
    });
  }
  function crystal(x, z, y = 0, n = 1) {
    const g = group(root, x, y, z);
    shine(g, 0, 1.69, 0, 12, 14);
    rosette({ group, cyl, box }, g, 0, 0.12, 0, 3.71);
    cyl(g, oak, 0, 0.48, 0, 5, 0.92, 0.89);
    cyl(g, gold, 0, 1, 0, 4.5, 0.44, 0.82);
    cyl(g, teal, 0, 1.34, 0, 3.83, 0.43);
    ring(g, "#a3ffff", 0, 1.6, 0, 1.81, 0.12);
    shade(g, 0, 0.24, 0, 8.6);
    for (let i = 0; i < 6; i++) {
      const prong = group(g);
      prong.rotation.y = (PI * i) / 3;
      box(prong, gold, 0, 1.35, 2, 0.57, 1.89, 0.58).rotation.x = 0.29;
      ball(prong, "#fff4a8", 0, 2.23, 2.25, 0.43);
      box(prong, "#2deaff", 0, 1.09, 2.32, 0.28, 0.62, 0.17);
    }
    const jewel = mesh(
      g,
      shape("gem", () => new T.OctahedronGeometry(0.5)),
      "#43f3ff",
      0,
      3.6,
      0,
      3.1,
      5.57,
      3.1,
    );
    const face = mesh(
      g,
      jewel.geometry,
      0x00bde5,
      0,
      3.48,
      0.14,
      3.23,
      5.45,
      3.23,
    );
    shine(g, 0, 2.68, 0, 8.2);
    const glint = mesh(
      g,
      jewel.geometry,
      "#ebffff",
      -0.58,
      4.25,
      0.92,
      0.4,
      1.66,
      0.5,
    );
    animate((t) => {
      face.rotation.y = t * 0.95;
      glint.position.y = face.position.y = 3.76 + sin(t * 3) * 0.26;
      glint.position.y += 0.56;
      jewel.rotation.y = face.rotation.y + 0.24;
      jewel.position.y = 3.76 + sin(t * 3) * 0.26;
    });
    labels.push({ g, text: n, kind: "core" });
    return g;
  }
  function tower(g, x, z, y = 0) {
    const m = group(g, x, y, z);
    cyl(m, oak, 0, 0.53, 0, 3.6, 1, 0.82);
    cyl(m, honey, 0, 2.15, 0, 2.83, 2.91, 0.8, 8);
    cyl(m, teal, 0, 3.64, 0, 3.28, 0.9, 1, 8);
    cyl(m, gold, 0, 5.1, 0, 3.59, 2.25, 0, 8);
    ball(m, "#ffea84", 0, 6.42, 0, 0.77);
    return m;
  }
  return {
    root,
    materials,
    shade,
    dust,
    glow,
    shine,
    canopy,
    flag,
    shaft,
    initial: map.stages[0],
    stages: map.stages,
    clear,
    group,
    mesh,
    box,
    ball,
    cyl,
    disk,
    terrace,
    ring,
    line,
    beam,
    deck,
    waves,
    tree,
    cottage,
    boat,
    stall,
    flame,
    chips,
    crystal,
    tower,
    labels,
    random,
    pick,
    animate,
    update(t) {
      for (const fn of actions) fn(t);
    },
    sync: actors.sync,
    frame(t, camera) {
      this.update(t);
      actors.sync(camera);
    },
    dispose() {
      for (const geo of geos.values()) geo.dispose();
      for (const mat of materials.values()) mat.dispose();
    },
  };
}
