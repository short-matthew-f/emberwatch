import { inland } from "./terrain.js";
import { joinery, clasp } from "./marquetry.js";

const brass = 0xe7a449,
  bright = 0xffdd88,
  oak = 0x53291d,
  iron = 0x302236;
const sides = [-1, 1];
// Masonry, coping, sky, sunlight and the recessed landscape outside the walls.
const provinces = [
  [0xc49b67, 0xffdaa1, 0xffecd0, 0xffedc1, 0x535a27],
  [0x564061, 0xb08bc7, 0xd3bcff, 0xffd0ab, 0x271c36],
  [0x6183a0, 0xd9f8ff, 0xbbe2ff, 0xffefd8, 0x597897],
  [0x39777c, 0x98cdc0, 0xb5edeb, 0xffdda9, 0x145e74],
  [0xb78a62, 0xffe0a6, 0xd7e6ff, 0xffdca6, 0x506487],
  [0x5f3440, 0xd05934, 0xe79ab4, 0xffaf73, 0x571c20],
  [0xbb6130, 0xfacf7e, 0xffdbac, 0xffdfa2, 0x665427],
  [0x493f80, 0x9f91df, 0xaeacff, 0xc1d7ff, 0x201737],
];
export function stronghold(t, world, map, id, stain, roof, accent) {
  const { box, cyl, group, ball, mesh, gem, grain, scene, sun, motion } = t;
  const { cottage, watchtower, arch, pennant } = joinery(t);
  const [stone, trim, sky, key, land] = provinces[id];
  const ambient = scene.children.find((x) => x.isHemisphereLight);
  ambient.color.setHex(sky);
  sun.color.setHex(key);
  ambient.intensity = [1.62, 1.26, 1.7, 1.58, 1.65, 1.39, 1.65, 1.43][id];
  const w = map.halfX + 3.5,
    d = map.halfZ + 1.75;
  const base = -2.45;
  const s = Math.min(1, w / 48);
  const { outline, paths } = map;
  const doors = paths.map((p) => p[0]);
  let seed = 73 + id;
  function roll() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const pick = (a) => a[Math.floor(roll() * a.length)];
  function yard() {
    grain(box(world, land, 0, base - 0.22, 0, w * 2, 0.44, d * 2));
    for (const sign of sides) {
      for (const [y, width, color] of [
        [-2.39, 1.59, oak],
        [-2.2, 1.45, brass],
        [-2.11, 1.26, stain],
        [-2.03, 0.97, roof],
        [-1.99, 0.65, stain],
      ]) {
        box(world, color, sign * w, y, 0, width, 0.27, 2 * d);
        box(world, color, 0, y, sign * d, 2 * w, 0.27, width);
      }
      for (let i = -w + 5; i < w - 3; i += 3) {
        box(world, brass, i, -1.81, sign * d, 0.27, 0.09, 0.27).rotation.y =
          0.785;
      }
      for (const a of sides) clasp(t, world, a * w, -1.79, sign * d, s);
    }
    // Occupy only the rebate beneath the playable island. Space out the
    // tallest pieces farther south so roofs never hide a walkable lane.
    const occupied = [];
    const clear = (x, z, r, h) => {
      if (Math.abs(x) > w - r - 1 || Math.abs(z) > d - r - 1) return false;
      if (occupied.some((a) => Math.hypot(a.x - x, a.z - z) < a.r + r))
        return false;
      for (
        let depth = z - r - 0.75 * Math.max(0, h + base);
        depth <= z + r;
        depth += 0.55
      )
        if (inland(map, x, depth, -r - 1)) return false;
      return doors.every(([u, v]) => Math.hypot(u - x, v - z) > 4 + r);
    };
    function grove(x, z, r) {
      const g = group(world, x, base, z);
      g.scale.setScalar(r);
      cyl(g, oak, 0, 0.82, 0, 0.51, 1.9, 1, 6);
      const leaf = pick(
        id === 6
          ? [0xf2af20, 0x9f3426, 0xce5b24, 0x984822]
          : [0xbd3821, 0xe4871d, 0xb6460e, 0x97321f, 0xca6217],
      );
      for (const a of [-1, 1, 0]) {
        const p = group(g, a * 0.61, 2.3 + (!a ? 0.82 : 0), a * 0.23);
        ball(p, leaf, 0, 0, 0, 1.66, 2.1, 1.82);
        ball(p, a ? leaf : 0xf9af38, 0, 0.67, 0, 1.38, 1.1, 1.54);
      }
      ball(g, 0x4e4726, 0, 0.06, 0, 2.88, 0.46, 2.4);
    }
    for (let j = 0; j < 460; j++) {
      const x = (roll() * 2 - 1) * w,
        z = (roll() * 2 - 1) * d;
      const feature = j < 88,
        r = feature ? 2.15 : 1.12;
      if (!clear(x, z, r, feature ? 5.6 : 3.8)) continue;
      occupied.push({ x, z, r });
      const g = group(world, x, base, z);
      g.rotation.y = (roll() - 0.5) * 1.1;
      if (id === 0 || id === 6) {
        if (feature)
          cottage(
            g,
            0,
            0,
            0,
            0.86 + roll() * 0.19,
            pick([roof, 0xa93421, 0x234c61]),
          );
        else grove(x, z, 0.68 + roll() * 0.38);
      } else if (id === 1) {
        // Mine headgear, ore piles and iron winding drums.
        if (feature) {
          for (const a of sides) {
            box(g, oak, a * 1.25, 1.84, 0, 0.49, 4.29, 0.54).rotation.z =
              a * 0.13;
            box(g, brass, a * 1.07, 3.65, 0, 0.68, 0.43, 0.68);
          }
          box(g, oak, 0, 3.89, 0, 3.85, 0.46, 0.68);
          for (const [size, c, y] of [
            [2.3, iron, 0.34],
            [1.9, brass, 0.5],
            [1.5, oak, 0.6],
            [0.61, trim, 0.72],
          ])
            cyl(g, c, 0, 3, y, size, 0.27, 1, 10).rotation.x = Math.PI / 2;
          box(g, iron, 0, 1.2, 0, 2.56, 0.88, 1.6);
        }
        for (let a = -1; a <= 1; a++)
          mesh(
            g,
            gem,
            pick([0x972ec3, 0xb768ee, 0x724cc0]),
            a * 0.53,
            feature ? 1.72 : 1.07,
            0,
            0.97,
            1.8 + roll() * 2.6,
            1.21,
          ).rotation.z = -a * 0.32;
      } else if (id === 2) {
        if (feature) {
          cyl(g, stone, 0, 2.28, 0, 5.73, 5.11, 0, 6);
          cyl(g, trim, 0, 4.06, 0, 3.14, 2.82, 0, 6);
        } else
          for (let j = 0; j < 3; j++) {
            cyl(
              g,
              0x1b4950,
              0,
              1.03 + j * 0.78,
              0,
              2.68 - j * 0.49,
              1.82,
              0.11,
              7,
            );
            cyl(
              g,
              0xd9f4ff,
              0,
              1.42 + j * 0.78,
              0,
              2.21 - j * 0.49,
              1.52,
              0.06,
              7,
            );
          }
      } else if (id === 3) {
        if (feature) {
          ball(g, oak, 0, 0.33, 0, 2.5, 1.36, 4.23);
          cyl(g, oak, 0, 2, 0, 0.2, 4);
          for (const a of sides)
            box(
              g,
              a > 0 ? 0xffedba : 0xbd4929,
              a * 0.53,
              2.45,
              0,
              0.98,
              2.36,
              0.18,
            ).rotation.z = a * 0.23;
        } else box(g, 0x76c6bd, 0, 0.12, 0, 1.34, 0.06, 0.13);
      } else if (id === 4) {
        for (const a of [-1, 0, 1])
          ball(g, 0xc0d4e5, a * 1.01, 0, 0, 3.45, 1.64 + roll(), 2.48);
        if (feature) {
          cyl(g, stone, 0, 1.44, 0, 2.51, 3.14, 1, 8);
          for (let j = 0; j < 3; j++)
            cyl(g, brass, 0, 2.7 + j * 0.31, 0, 2.93 + j * 0.31, 0.29, 1, 8);
          cyl(g, roof, 0, 4.02, 0, 3.84, 1.63, 0.16, 4).rotation.y = 0.785;
          ball(g, bright, 0, 4.95, 0, 0.72);
        }
      } else if (id === 5) {
        for (let i = 0; i < 3; i++) {
          const h = (feature ? 3 : 1.1) + roll() * 1.86;
          cyl(g, 0x351f34, i - 0.97, h / 2, 0, 1.34, h, 0.85, 6);
          cyl(g, "#ff6621", i - 0.97, h, 0, 1.11, 0.16, 1, 6);
          cyl(g, iron, i - 0.97, h + 0.4, 0, 1.14, 0.66, 0.42, 6);
        }
      } else {
        for (const a of [-1, 1])
          mesh(
            g,
            gem,
            a < 0 ? 0x435ace : 0x7754d4,
            a * 0.56,
            1.19,
            0,
            1.44,
            3 + roll() * 2,
            1.62,
          ).rotation.z = -0.36 * a;
        if (feature) {
          const hoop = group(g, 0, 2.74, 0);
          hoop.rotation.x = -0.45;
          for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI) / 6;
            box(
              hoop,
              i % 3 ? 0xbb99ff : 0x77fafa,
              Math.sin(a) * 2,
              Math.cos(a) * 2,
              0,
              1.05,
              0.23,
              0.31,
            ).rotation.z = -a;
          }
        }
      }
    }
    // Flush surface marks remain visible under towers without suggesting obstacles.
    for (let i = 0; i < 210; i++) {
      const x = (roll() * 2 - 1) * (w - 1.5),
        z = (roll() * 2 - 1) * (d - 1.5);
      if (!inland(map, x, z, -1)) {
        const c = [
          0x9fa434, 0x713f95, 0xcde9ee, 0x42a7a1, 0x96bde4, 0xe96429, 0xc5a63b,
          0x9380f6,
        ][id];
        box(
          world,
          c,
          x,
          base + 0.056,
          z,
          0.35 + roll() * 0.76,
          0.038,
          0.14,
        ).rotation.y = id === 3 ? 0 : roll() * 3;
      }
    }
  }
  function wall() {
    for (const [i, [x, z]] of outline.entries()) {
      const [u, v] = outline[(i + 1) % outline.length];
      const l = Math.hypot(u - x, v - z),
        n = Math.ceil(l / 1.54),
        span = l / n;
      for (let j = 0; j < n; j++) {
        const f = (j + 0.5) / n,
          px = x + (u - x) * f,
          pz = z + (v - z) * f;
        if (doors.some(([a, b]) => Math.hypot(a - px, b - pz) < 3.09)) continue;
        const g = group(world, px, 0, pz);
        g.rotation.y = Math.atan2(z - v, u - x);
        // +Z faces away from the playable ground.
        const a = group(g, 0, 0, 0.31);
        const high = pz < 0 ? 1.32 : 0.72;
        box(a, stone, 0, high * 0.5 - 0.56, 0, span + 0.035, high + 1.14, 1.12);
        box(a, trim, 0, high + 0.01, 0, span + 0.06, 0.21, 1.19);
        box(a, brass, 0, high - 0.33, 0.565, span, 0.093, 0.07);
        if (j === 0) {
          box(a, stone, 0, high * 0.5, 0, 1.22, high + 0.62, 1.39);
          box(a, trim, 0, high + 0.38, 0, 1.26, 0.32, 1.42);
          box(a, roof, 0, high + 0.62, 0, 1.14, 0.21, 1.29);
          box(a, brass, 0, high + 0.77, 0, 0.55, 0.1, 0.55).rotation.y = 0.785;
        } else if (id === 6) {
          box(a, oak, 0, high + 0.21, 0, span, 0.24, 0.39);
          box(a, brass, 0, high + 0.41, 0, 0.25, 0.47, 0.33);
        } else if (id === 5 || id === 7 || id === 1) {
          if (j % 2)
            mesh(
              a,
              gem,
              id === 5 ? "#ff7727" : trim,
              0,
              high + 0.29,
              0,
              0.56,
              1.24,
              0.73,
            );
          else box(a, roof, 0, high + 0.16, 0, span, 0.22, 0.38);
        } else {
          box(a, stone, 0, high + 0.28, 0, 0.74, 0.53, 0.79);
          box(a, trim, 0, high + 0.56, 0, 0.79, 0.1, 0.82);
        }
      }
    }
  }
  function entrance(x, z, angle) {
    const g = group(world, x, 0, z);
    g.rotation.y = angle;
    const low = Math.cos(angle) < -0.53;
    if (low) g.translateZ(-0.44);
    const scale = (z > 0 ? 0.78 : 0.93) * (map.jumps ? 1.16 : 1);
    const main = Math.abs(x) < 2;
    for (const sign of sides) {
      const side = watchtower(g, sign * 2.65, -0.57, stone, roof, trim, id);
      side.scale.setScalar(scale);
      if (main || sign === 1) {
        const pivot = group(t.live, g.position.x, scale * 5.27, g.position.z);
        pivot.rotation.y = angle;
        const flag = pennant(
          pivot,
          sign * 2.65,
          0,
          -0.57,
          id === 7 ? 0x58ddfc : 0xc02424,
        );
        motion.push((time) => {
          flag.rotation.y = 0.19 * Math.sin(time * 0.0031 + x + z);
          flag.rotation.z = 0.09 * Math.cos(time * 0.0043 + z);
        });
      }
    }
    if (low) {
      // Walk-through sill on the near edge, with no canopy hiding the spawn.
      for (const sign of sides)
        box(g, brass, sign * 1.64, 1.26, 0, 0.27, 2.52, 0.55);
      return;
    }
    arch(g, stone, trim);
    box(g, stone, 0, 3.24, 0, 3.94, 0.86, 1.86);
    box(g, brass, 0, 3.68, 0, 4.09, 0.17, 2.28);
    for (const a of sides) {
      box(
        g,
        main ? accent : roof,
        0,
        4.05,
        0.71 * a,
        4.19,
        0.3,
        1.89,
      ).rotation.x = a * 0.6;
      box(g, bright, 0, 3.56, 1.5 * a, 4.23, 0.17, 0.23);
    }
    box(g, oak, 0, 4.65, 0, 4.28, 0.27, 0.36);
    box(g, brass, 0, 4.81, 0, 4.21, 0.099, 0.21);
    for (const side of sides) {
      const emblem = group(g, 0, 3.32, 1.2 * side);
      box(emblem, roof, 0, 0, 0, 1.06, 1.06, 0.22).rotation.z = 0.785;
      box(emblem, bright, 0, 0, 0.14 * side, 0.65, 0.65, 0.14).rotation.z =
        0.785;
    }
  }
  function garden(g, a, b, x, z) {
    // Every garden occupies an existing opaque shelf, never a legal build site.
    box(g, stone, 0, 0.32, 0, a, 0.73, b);
    box(g, trim, 0, 0.75, 0, a + 0.07, 0.17, b + 0.07);
    box(g, 0x536332, 0, 0.89, 0, a - 0.38, 0.19, b - 0.38);
    // Exposed block joints, clipped box hedges and tiny torch cups.
    for (const side of sides) {
      const count = Math.ceil(a / 1.13);
      for (let i = 0; i < count; i++)
        box(
          g,
          i % 2 ? stone : 0xb28559,
          ((i + 0.5) * a) / count - a / 2,
          0.29,
          side * (b / 2 - 0.12),
          a / count - 0.055,
          0.6,
          0.32,
        );
      for (const d of sides) {
        const x = side * (a * 0.5 - 0.43),
          z = d * (b * 0.5 - 0.43);
        cyl(g, oak, x, 1.13, z, 0.53, 0.54, 0.82);
        cyl(g, brass, x, 1.44, z, 0.57, 0.15, 1);
        ball(g, "#ffcc4a", x, 1.65, z, 0.38, 0.51, 0.38);
      }
      const n = Math.ceil((b - 1.8) / 0.54);
      for (let i = 0; i < n; i++) {
        const x = side * (a * 0.5 - 0.47),
          z = (i + 0.5 - n * 0.5) * 0.54;
        ball(g, i % 2 ? 0x447132 : 0x699232, x, 1.05, z, 0.84, 0.77, 0.74);
        ball(
          g,
          i % 3 ? 0xfa862e : 0xffdf79,
          x + side * 0.07,
          1.42,
          z,
          0.29,
          0.28,
          0.32,
        );
      }
    }
    if (Math.abs(x) > 12) {
      cottage(
        g,
        0,
        0.98,
        0.12,
        Math.min(0.85, a / 5, b / 5),
        z > 0 ? 0xb33822 : roof,
      );
    } else {
      for (const side of sides) {
        const trunk = group(g, 0.59 * side, 0.89, side * b * 0.18);
        cyl(trunk, oak, 0, 0.59, 0, 0.31, 1.3);
        for (let j = 0; j < 3; j++)
          cyl(
            trunk,
            [0x29523b, 0x407542, 0x7c9e49][j],
            0,
            1 + j * 0.72,
            0,
            1.74 - j * 0.36,
            1.65,
            0,
            7,
          );
      }
    }
  }
  return { wall, yard, entrance, garden };
}
