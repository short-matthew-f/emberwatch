import {
  cos,
  sin,
  PI,
  oak,
  maple,
  cream,
  red,
  teal,
  gold,
  stone,
  ink,
  water,
  phase,
} from "./atlas-kit.js";

import { groves, homes, halls, vats, lamps, cloths } from "./country-layout.js";
import { blocks, scale } from "./market-layout.js";
export function market(k, playable = false) {
  const {
    root: g,
    deck,
    box,
    ball,
    cottage,
    stall,
    line,
    disk,
    ring,
    tower,
    animate,
    chips,
    pick,
    random,
    group,
  } = k;
  deck(0x8f7968);
  for (let i = -9; i <= 9; i++)
    for (let j = -6; j <= 6; j++)
      box(
        g,
        pick([0x978070, 0x997c67, 0xa58a74]),
        i * 6,
        0.03,
        j * 6,
        5.94,
        0.1,
        5.94,
      );
  disk(g, oak, 0, 0.13, 0, 58, 46);
  disk(g, 0xe0b475, 0, 0.2, 0, 57, 45);
  ring(g, cream, 0, 0.23, 0, 9);
  // A compass mosaic, recessed below both original and revealed streets.
  for (let i = 0; i < 16; i++) {
    const petal = group(g);
    petal.rotation.y = i * PI / 8;
    box(petal, i % 2 ? 0xc68343 : cream, 0, 0.242, 6.9, 1.82, 0.045, 1.82).rotation.y = PI / 4;
    box(petal, i % 2 ? gold : 0xad5635, 0, 0.271, 6.9, 0.83, 0.025, 0.83).rotation.y = PI / 4;
  }
  line(
    g,
    0xd49b5a,
    [
      [-40, 10],
      [-39, 24],
      [-31, 29],
      [23, 29],
      [38, 22],
      [40, -20],
      [28, -29],
      [-22, -29],
      [-35, -23],
      [-40, 10],
    ],
    3,
    0.12,
    0.14,
  );
  function fall(m, x, z) {
    if (Math.abs(0.6 * x + z) > 5) return;
    const start = (x < 0 ? 10.45 : 2.45) + (59 - Math.abs(x)) * 0.048;
    chips(x, z, 2, start, maple, 6, 13);
    animate((t) => {
      const p = phase(t, start, start + 0.83);
      m.rotation.x = Math.sign(x) * p * 1.5;
      m.position.z = z + Math.sign(x) * 4 * p;
      m.scale.y = 1 - 0.74 * p;
      m.position.y = 0.15 - p * 1.6;
    });
  }
  const town = new Map();
  for (const b of blocks) {
    const x = b.x / scale,
      z = b.z / scale;
    let m;
    if (b.kind === "house") {
      m = cottage(
        g,
        x,
        z,
        pick([red, 0x983326, 0xd67433, teal, maple]),
        0.12,
        b.roof,
      );
      m.scale.y = b.height;
    } else if (b.kind === "stall") {
      m = stall(g, x, z, pick([red, teal, gold, 0x75438e]), 0.22);
    } else {
      const bell = group(g, x, 0, z);
      m = bell;
      k.shade(bell, 0, 0.3, 0, 11, 9);
      box(bell, 0xe8b875, 0, 4, 0, 4.6, 8, 4.6);
      for (let j = 0; j < 3; j++)
        box(bell, cream, 0, 3 + j * 2.3, 0, 5.15, 0.56, 5.15);
      for (const u of [-1, 1])
        for (const v of [-1, 1])
          box(bell, cream, 1.9 * u, 9.7, 1.9 * v, 0.55, 4, 0.55);
      k.cyl(bell, gold, 0, 9.43, 0, 3, 2.6, 0.46);
      k.cyl(bell, red, 0, 13.3, 0, 8.5, 3.24, 0.21, 4).rotation.y = PI / 4;
      k.flag(bell, 0, 14.9, 0, red);
    }
    town.set(b, m);
    if (!playable) fall(m, x, z);
  }
  if (playable) return town;
  for (const d of [-1, 1]) {
    const x = 26 * d,
      z = -15 * d,
      start = d > 0 ? 4.1 : 12.1;
    const m = tower(g, x, z, 1),
      halo = ring(g, "#ffe573", x, 1, z, 4, 0.12);
    chips(x, z, 4, start, gold);
    animate((t) => {
      const p = phase(t, start, start + 1);
      m.position.y = 1 + sin(p * PI) * 8;
      m.rotation.z = p * 3 * d;
      m.visible = halo.visible = p < 0.9;
      halo.scale.setScalar(4 + 0.5 * sin(t * 5));
    });
  }
  // Loose fruit belongs beside the stalls. Keep the square clear.
  for (const side of [-1, 1])
    for (const row of [-1, 1])
      for (let i = 0; i < 6; i++)
        ball(
          g,
          pick([maple, oak, gold]),
          side * (5 + i * 0.85),
          0.54,
          row * 18,
          0.74,
        );
}

export function hearths(k, play = null) {
  const {
    root: g,
    deck,
    box,
    ball,
    group,
    boat,
    line,
    beam,
    disk,
    tree,
    cottage,
    animate,
    chips,
    pick,
    random,
    waves,
  } = k;
  deck(0x432a28);
  // Stepped strata in the ravine. The landing zone stays open for the slide.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 38; j++) {
      const z = 2 * j - 37;
      if (Math.abs(z) < 9 || z > 21 && z < 31) continue;
      const x = side * (8.2 + sin(j * 0.66));
      box(g, j % 2 ? 0x643b30 : 0x573232, x, 0.09, z, 5.2, 0.17, 2.3);
      ball(g, 0x956047, x + side * 1.4, 0.1, z, 3.4, 1.2, 3.8);
    }
  }
  for (const d of [-1, 1]) {
    for (let j = -8; j <= 8; j++) {
      const z = j * 4.55;
      if (play && (Math.abs(j) <= 2 || j === 6 || j === 7)) continue;
      const x = d * (12 + sin(j * 2.1) * 1.4);
      ball(g, 0x68453c, x, 0.1, z, 7.7, 3.2 + cos(j), 6.95);
      ball(g, 0x776353, x + d, 0.25, z + 1.3, 4.52, 3.8, 3.5);
      if (Math.abs(j) > 2)
        ball(g, 0x5b7833, x + d * 3.74, 2.11, z, 4.43, 2.4, 3.52);
    }
    const basket = group(play?.moving ?? g, 0, 3.4, d * 17);
    box(basket, maple, 0, -1.5, 0, 3.4, 1.45, 2.45);
    box(basket, oak, 0, -0.76, 0, 2.91, 0.13, 2.08);
    for (const side of [-1, 1]) {
      box(basket, gold, 0, -0.69, side * 1.21, 3.6, 0.21, 0.26);
      k.cyl(basket, ink, side * 1.21, 0.13, 0, 1.06, 0.43).rotation.x = PI / 2;
      k.cyl(basket, gold, side * 1.21, 0.13, 0, 0.64, 0.55).rotation.x = PI / 2;
    }
    for (const u of [-1, 1]) {
      beam(basket, oak, [0, 0, 0.7], [1.6 * u, 0, -1.12], 0.21, 0.25);
      box(basket, d > 0 ? teal : red, 0, -1.15, 1.26 * u, 3.44, 0.58, 0.26);
    }
    animate((t) => {
      if (play) {
        const r = play.player?.ride;
        const riding = r && Math.sign(r.z) === d;
        const x = riding
          ? play.player.x / play.scale
          : Math.sign(play.player?.x || -1) * 22;
        basket.position.set(x, 3 + Math.abs(x) * 0.09, d * 17);
        return;
      }
      const p = sin(0.58 * t + d * 1.57);
      basket.position.x = 19 * p;
      basket.position.y = 3 + 1.79 * Math.abs(p);
      basket.rotation.z = 0.13 * cos(t * 3 + d);
    });
  }
  line(
    g,
    water,
    [
      [5, -40],
      [5, -17],
      [-3, 12],
      [3, 40],
    ],
    3,
  );
  for (const d of [-1, 1]) {
    box(g, d > 0 ? 0x648841 : 0x98aa46, d * 37.5, 0.04, 0, 45, 0.14, 80);
    for (let i = -9; i <= 9; i++) {
      const z = i * 4.1,
        x = d * (15 + random() * 2);
      if (!play || (Math.abs(i) > 2 && i !== 6 && i !== 7 && i !== 8))
        ball(g, stone, x, 0, z, 7, 5, 7);
      if (Math.abs(i) < 3) {
        const r = ball(
          play?.moving ?? g,
          pick([stone, 0x695449, 0xbf9975]),
          x,
          3,
          z,
          7,
          7,
          7,
        );
        const a = 1.9 + random() * 1.6;
        animate((t) => {
          const p = phase(t, a, a + 1.35);
          r.position.set(
            x * (1 - p * 0.8),
            3 + sin(p * PI) * 5 - (play ? 6.5 : 3.5) * p,
            z * 0.5 + 2 * p,
          );
          r.rotation.z = p * d * 3;
        });
      }
    }
    for (const [x, z, h] of groves) if (Math.sign(x) === d) tree(g, x, z, h);
    for (const [x, z] of homes)
      if (Math.sign(x) === d)
        cottage(g, x, z, d > 0 ? teal : red).rotation.y = random() * 0.6 - 0.3;
    for (const s of [-1, 1]) {
      box(g, oak, 22 * d, 2.6, 17 * s, 1, 5.2, 1);
      ball(g, gold, 22 * d, 5.3, 17 * s, 1.4);
      const stop = group(g, 22 * d, 0, 17 * s);
      k.cyl(stop, oak, 0, 0.45, 0, 2.8, 0.93);
      k.cyl(stop, gold, 0, 1, 0, 2.53, 0.19);
      k.cyl(stop, "#ffc15a", 0, 3.72, 0, 1.58, 1.48, 1, 6);
      k.cyl(stop, d > 0 ? teal : red, 0, 4.77, 0, 2.74, 1.27, 0.14, 6);
      beam(
        play?.moving ?? g,
        oak,
        [22 * d, 17 * s, 5],
        [0, 17 * s, 3],
        0.31,
        0.29,
      );
      for (let j = 0; j < 5; j++)
        box(
          play?.moving ?? g,
          cream,
          d * (j * 4 + 2),
          3.32 + j * 0.36,
          17 * s,
          0.71,
          0.44,
          1.53,
        );
    }
  }
  const rock = group(play?.moving),
    pond = group(play?.moving);
  disk(rock, stone, 0, 0.35, 3, 40, 17, 1);
  for (let i = 0; i < 55; i++)
    ball(
      rock,
      pick([stone, 0xb8a387, 0x776454]),
      random() * 34 - 17,
      0.06,
      random() * 13 - 3,
      2 + random() * 4,
      1.2,
      4,
    );
  box(pond, water, 0, 0.16, -19, 27, 0.24, 39);
  waves(pond, 0.32, 90, 0, -19, 25, 37);
  for (const x of [-7, 8]) boat(pond, x, x * 1.5 - 19, 0.27, 0.74);
  chips(0, 3, 2, 3.5, stone, 10, 48);
  if (play) play.moving.add(g.children.at(-1));
  animate((t) => {
    const a = phase(t, 2.8, 4.9),
      b = phase(t, 9, 13);
    rock.scale.set(0.001 + 0.74 * a + 0.31 * b, a + 0.001, 0.001 + a);
    if (play) rock.scale.y *= 0.45;
    rock.visible = a > 0;
    pond.visible = b > 0;
    pond.scale.z = b + 0.001;
  });
}

export function dye(k, play = null) {
  const {
    root: g,
    deck,
    box,
    cyl,
    group,
    flame,
    animate,
    pick,
    random,
    cottage,
  } = k;
  deck(0x713f39);
  for (const x of [2, 10])
    for (let j = -5; j <= 5; j++) {
      const z = j * 7;
      box(g, oak, x, 0.34, z, 1.3, 0.8, 6.94);
      cyl(g, gold, x, 0.87, z, 0.9, 1.74);
      if (j % 3 === 0) k.flag(g, x, 1.67, z, x === 2 ? red : teal);
    }
  box(g, water, 6, 0.07, 0, 7, 0.17, 80);
  const colors = [0xc52653, 0x1776ab, 0xf49217, 0x048676, 0x732287];
  for (const [x, w] of [
    [-26, 43],
    [26, 22],
  ]) {
    for (let z = -34; z <= 34; z += 2)
      box(g, z % 4 ? 0xb78761 : 0xc39571, x, 0.09, z, w, 0.2, 1.92);
    for (const z of [-18, 0, 17]) box(g, maple, 6, 0.18, z, 10, 0.23, 5);
  }
  for (const [x, z] of halls) cottage(g, x, z, pick(colors));
  for (const [x, z] of vats) {
    cyl(g, oak, x, 1, z, 5, 2.3, 1.16);
    cyl(g, ink, x, 1.82, z, 5.77, 0.39);
    const dye = pick(colors);
    cyl(g, dye, x, 2.28, z, 4.65, 0.18);
    // A folded bolt hung across each vat distinguishes it from a tower pad.
    for (const side of [-1, 1]) {
      box(g, oak, x + side * 2.16, 2.47, z - 1.14, 0.38, 4.76, 0.42);
      k.ball(g, gold, x + side * 2.16, 4.88, z - 1.14, 0.62);
    }
    box(g, maple, x, 4.6, z - 1.14, 4.76, 0.39, 0.41);
    box(g, dye, x - 0.68, 3.58, z - 1.14, 1.91, 2.56, 0.6);
    box(g, cream, x - 0.68, 4.37, z - 1.14, 1.93, 0.31, 0.68);
    k.shade(g, x, 0.1, z, 10, 10);
    box(g, maple, x - 1.14, 2.51, z, 0.62, 0.26, 5.12);
    cyl(g, cream, x + 0.9, 2.39, z + 1.1, 0.39, 0.17);
    cyl(g, cream, x + 1.4, 2.4, z + 0.7, 0.23, 0.23);
    k.beam(g, maple, [x, z, 2.36], [x + 2.1, z - 1.21, 5.2], 0.42, 0.54);
    box(g, dye, x, 1.51, z + 2.73, 2.02, 2, 0.62);
    box(g, cream, x, 1.05, z + 2.74, 2.1, 0.26, 0.73);
  }
  for (const [x, z] of lamps) flame(play?.moving ?? g, x, 1, z);
  for (const { x, z, id, start } of cloths) {
    const cloth = group(play?.moving ?? g, x, 5, z),
      color = pick(colors),
      fire = group(play?.moving ?? g, x, 0.25, z);
    for (let j = -3; j <= 3; j++) {
      box(cloth, color, j, -2, (j % 2) * 0.4, 1.03, 4.45, 1.15);
      box(cloth, cream, j, -3.52, (j % 2) * 0.4, 1.05, 0.28, 1.2);
      box(cloth, j % 2 ? color : gold, j, 0.07, 0, 1, 0.28, 1.2);
      if (j % 2) flame(fire, j, 0, 0.13, 1.3 + random());
    }
    box(cloth, oak, 0, 0.27, 0, 8.77, 0.33, 0.52);
    for (const d of [-1, 1]) {
      k.ball(cloth, gold, 4.3 * d, 0.34, 0, 1);
      for (let j = 0; j < 3; j++)
        k.ball(
          cloth,
          gold,
          d * (1 + j * 0.45),
          -2.55 + j * 0.57,
          1.05,
          1.26,
          0.43,
          0.48,
        ).rotation.z = 0.83 * d;
    }
    box(cloth, cream, 0, -1.82, 0.78, 1.55, 1.55, 0.55).rotation.z = PI / 4;
    for (const s of [-1, 1])
      box(cloth, oak, s * 3.77, -2.18, 0, 0.37, 5.23, 0.4);
    const foot = box(play?.moving ?? g, ink, x, 0.24, z, 7.8, 0.26, 1.2);
    animate((t) => {
      if (
        play &&
        (play.cut?.includes(id) || (!play.up.has(id) && t < start + 1.95))
      ) {
        foot.visible = fire.visible = cloth.visible = false;
        return;
      }
      const p = phase(t, start, start + 1.95),
        f =
          phase(t, start - 0.35, start + 0.55) *
          (1 - phase(t, start + 1.38, start + 2.55));
      foot.visible = cloth.visible = p < 1;
      cloth.scale.y = 1 - p;
      cloth.position.y = 5 - p * 4.58;
      cloth.rotation.x = -0.49 + 0.11 * sin(x + t * 3) + p;
      fire.visible = f > 0;
      fire.scale.setScalar(f);
    });
  }
}

export function harvest(k) {
  const {
    root: g,
    deck,
    box,
    cyl,
    group,
    line,
    tree,
    cottage,
    animate,
    pick,
    random,
    disk,
  } = k;
  deck(0xc88931);
  for (let i = -5; i <= 5; i++)
    for (let j = -4; j <= 4; j++) {
      const x = i * 10.7,
        z = j * 8.8;
      const f = group(g, x, 0, z),
        wheat = pick([0xd29b35, 0xcf7a21, 0xeaba40, 0x99a649, 0xb7a53e]);
      box(f, wheat, 0, 0.08, 0, 10.45, 0.15, 8.5);
      // Short rows run across the contour, with broken ends and cut straw.
      const rows = group(f);

      const cross = sin(37 * i + 51 * j) > 0.31;
      if (cross) rows.rotation.y = PI / 2;
      for (let n = -3; n <= 3; n++) {
        const h = sin(31 * i + 27 * j + n * 18);
        const straw = wheat + (h > 0.35 ? 0x091310 : 0x050d09);
        box(
          rows,
          straw,
          n * (cross ? 1.12 : 1.42),
          0.158,
          h * 0.3,
          0.41,
          0.033,
          (cross ? 8.51 : 6.84) + h * 0.56,
        );
      }
      if (
        Math.abs(j) > 1 &&
        i !== 0 &&
        k.clear(x, z, 8) &&
        !(
          Math.abs(Math.abs(x) - 25) < 14 &&
          Math.abs(z - (z > 0 ? 24 : -19)) < 9
        )
      ) {
        for (let v = 0; v < 9; v++) {
          const stalk = group(f, v - 4, 0.2, sin(v * 32 + i) * 2.8);
          box(stalk, 0xa57126, 0, 0.98, 0, 0.15, 2, 0.15);
          k.ball(
            stalk,
            v % 2 ? 0xf3b727 : 0xffdf67,
            0,
            2.06,
            0,
            0.77,
            1.79,
            0.84,
          );
          animate(
            (t) =>
              (stalk.rotation.z =
                0.23 * sin(3 * t + x * 0.54 + v * 0.31) + 0.15),
          );
        }
      }
      if (Math.abs(j) <= 2)
        animate((t) => {
          const p = phase(t, 9.5 + i * 0.44 + 2, 10.7 + i * 0.44 + 2);
          f.position.y = -p * 3.6;
        });
    }
  line(
    g,
    water,
    [
      [-5, -40],
      [-6, -17],
      [-3, 4],
      [5, 21],
      [1, 40],
    ],
    4,
    0.24,
    0.33,
  );
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      const x = 25 * s,
        z = d > 0 ? 24 : -19;
      for (let j = 0; j < 3; j++)
        (j === 2 ? k.terrace : disk)(
          g,
          [0x9e672d, 0x79953b, 0xadc14d][j],
          x,
          j * 1.1 + 0.7,
          z,
          30 - 5 * j,
          14 - 2 * j,
          1.2,
        ).userData.surface = "ground";
      for (const side of [-1, 1]) tree(g, x + side * 8, z - 2, 3, 2.93);
      cottage(g, 44 * s, 30 * d);
      const m = group(g, 48 * s, 0, 21 * d);
      cyl(m, cream, 0, 4, 0, 6, 8, 0.61);
      cyl(m, red, 0, 9.2, 0, 5.6, 3, 0);
      k.shade(m, 0, 0.47, 0, 12, 12);
      for (const y of [1.2, 7.64])
        cyl(m, maple, 0, y, 0, 6.29 - y * 0.21, 0.62);
      box(m, teal, 0, 1.66, 2.93, 1.7, 3, 0.64);
      const detail = group(m);
      detail.userData.surface = "ignore";
      // Painted shingles and an arched mill window on the existing tower.
      for (let i = 0; i < 3; i++)
        cyl(
          detail,
          [0xbc3518, 0xd7491b, 0xfb7821][i],
          0,
          8.25 + i * 0.94,
          0,
          6.34 - i * 1.85,
          1.16,
          0.53,
          10,
        );
      cyl(detail, gold, 0, 7.92, 0, 5.99, 0.23);
      for (const sign of [-1, 1]) {
        const window = group(detail);
        window.rotation.y = sign * 1.04;
        box(window, oak, 0, 5.38, 2.26, 1.24, 1.76, 0.33);
        box(window, "#ffde6c", 0, 5.38, 2.44, 0.74, 1.22, 0.14);
      }
      k.flag(m, 0, 10.62, 0, red, 0.86);
      const sails = group(m, 0, 6, 3.3);
      k.ball(sails, gold, 0, 0, 0.19, 1.86);
      for (let i = 0; i < 6; i++) {
        const x = i * 2.1 - 6;
        box(m, oak, x, 1.39, d * 5, 0.4, 2.77, 0.46);
      }
      for (const y of [0.97, 2.03])
        box(m, maple, -0.74, y, d * 5, 12, 0.4, 0.45);
      for (let j = 0; j < 4; j++) {
        const blade = group(sails);
        blade.rotation.z = (PI * j) / 2;
        for (let n = 0; n <= 3; n++)
          box(
            blade,
            n === 3 ? red : maple,
            0.73,
            2.41 + n * 1.1,
            0.21,
            1.69,
            0.22,
            0.22,
          );
        box(blade, oak, 0, 3, 0, 0.34, 6, 0.45);
        box(blade, cream, 0.77, 4.1, 0, 1.27, 3.84, 0.27);
        box(blade, red, 0.77, 5.69, 0, 1.31, 0.61, 0.32);
        for (const v of [2.36, 3.35, 4.34])
          box(blade, maple, 0.77, v, 0.17, 1.31, 0.13, 0.13);
      }
      animate((t) => (sails.rotation.z = -0.64 * t));
    }
  }
  if (!k.play)
    for (let j = -4; j <= 4; j++) {
      const bale = group(g, j * 10, 1.6, 16);
      cyl(bale, 0xe7aa48, 0, 0, 0, 3, 3.6).rotation.x = PI / 2;
      for (const d of [-1, 1])
        cyl(bale, maple, 0, 0, d, 3.09, 0.28).rotation.x = PI / 2;
      animate((t) => {
        const p = phase(t, 2 + (j + 4) * 0.49, 3.3 + (j + 4) * 0.49),
          q = phase(t, 9 + (j + 4) * 0.5, 10 + (j + 4) * 0.5);
        bale.position.z = 13 + p * 5 + q * 12;
        bale.rotation.x = p * 4 + q * 7;
      });
    }
  const front = box(g, 0xeeb575, 0, 0.43, 3, 120, 0.13, 28);
  animate((t) => {
    const p = phase(t, 9.2, 14.7);
    front.visible = p > 0;
    front.scale.x = p * 120;
    front.position.x = -60 + p * 60;
  });
}

export function glass(k) {
  const {
    root: g,
    deck,
    box,
    ball,
    line,
    group,
    beam,
    tree,
    animate,
    pick,
    random,
    chips,
  } = k;
  deck(0x305844);
  for (let i = -8; i <= 8; i++)
    for (let j = -5; j <= 5; j++)
      box(
        g,
        (i + j) % 2 ? 0x94c19b : 0x85b89d,
        i * 6,
        0.06,
        j * 6,
        5.86,
        0.21,
        5.86,
      );
  for (let j = 0; j < 80; j++) {
    const x = random() * 114 - 57;
    tree(
      g,
      Math.sign(x) * Math.max(54, Math.abs(x)),
      random() * 75 - 37,
      2 + random() * 3,
    );
    tree(g, x, pick([36, -36]), 2 + random() * 3);
  }
  for (const [x, z] of [
    [-39, -30],
    [-24, -28],
    [-27, 4],
    [-46, 16],
    [2, 25],
    [32, -27],
    [39, 10],
    [18, 23],
  ]) {
    box(g, oak, x, 0.6, z, 10, 1.13, 5);
    for (let j = 0; j < 12; j++)
      ball(
        g,
        pick([0x317339, 0x4d973f, red, gold, 0xdf4381]),
        x + random() * 8 - 4,
        1.73,
        z + random() * 3 - 1.5,
        2.1,
        3,
        2.1,
      );
  }
  for (const x of [-25, 15, 44]) {
    const gazebo = group(g, x, 0, 28);
    k.shade(gazebo, 0, 0.4, 0, 15);
    k.cyl(gazebo, teal, 0, 1, 0, 10, 2, 0.99, 8);
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4;
      k.cyl(gazebo, gold, 4.66 * cos(a), 3, 4.66 * sin(a), 0.4, 5);
      ball(
        gazebo,
        j % 2 ? 0xe64472 : 0xffc646,
        3.77 * cos(a),
        2.24,
        3.77 * sin(a),
        2.98,
      );
      beam(gazebo, gold, [5 * cos(a), 5 * sin(a), 5], [0, 0, 10], 0.39, 0.38);
    }
    k.cyl(gazebo, 0x329a8d, 0, 7.12, 0, 10.6, 4.53, 0.18, 8);
    k.cyl(gazebo, gold, 0, 5.1, 0, 11, 0.54, 1, 8);
    const flower = group(gazebo, 0, 9.46, 0);
    flower.userData.surface = "ignore";
    for (let j = 0; j < 7; j++) {
      const petal = group(flower);
      petal.rotation.y = 2 * j * PI / 7;
      ball(petal, x === 15 ? 0xffb630 : 0xf56886, 0, 0, 1.41, 1.38, 0.71, 2.35).rotation.x = 0.34;
    }
    ball(gazebo, gold, 0, 10.14, 0, 1.45);
  }
  for (const x of [-12, 28]) {
    line(
      g,
      oak,
      [
        [x - 18, -9],
        [x, -9],
        [x, 25],
      ],
      5.6,
      0.84,
      3.2,
    );
    for (const d of [-1, 1]) {
      box(g, gold, x + d * 2.68, 3.94, 8, 0.21, 0.12, 34).userData.surface =
        "ground";
      box(
        g,
        gold,
        x - 9,
        3.94,
        -9 + d * 2.65,
        20,
        0.12,
        0.21,
      ).userData.surface = "ground";
    }
    for (let j = 0; j < 17; j++)
      box(g, cream, x, 3.75, -8 + j * 2, 5.53, 0.33, 1.88).userData.surface =
        "ground";
    for (let j = 0; j < 10; j++)
      box(
        g,
        cream,
        x - 18 + j * 2,
        3.75,
        -9,
        1.88,
        0.33,
        5.52,
      ).userData.surface = "ground";
    for (const z of [-9, 1, 13, 24]) box(g, oak, x, 1.5, z, 1, 3, 1);
  }
  for (let i = -4; i <= 4; i++) {
    const h = group(g, i * 11.8, 0, -30);
    const arch = group(h, 0, 6, 0);
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.38;
      const pane = group(arch, 0, 0, 0);
      pane.rotation.x = a;
      box(pane, j % 2 ? 0x29988a : 0x54bebe, 0, 4.15, 0, 11.62, 0.19, 1.62);
      for (const x of [-5.82, -2.95, 0, 2.95, 5.82])
        box(pane, gold, x, 4.34, 0, 0.19, 0.3, 1.74);
    }
    if (i % 2 === 0) {
      k.cyl(h, teal, 0, 11, 0, 7.67, 3.54, 0.19, 8);
      k.cyl(h, gold, 0, 10.37, 0, 8.05, 0.39);
      ball(h, gold, 0, 13, 0, 1.65);
    }
    for (const d of [-1, 1]) {
      box(h, teal, 0, 4.5, d * 4, 0.55, 9, 0.58);
      beam(h, cream, [0, 0, 12], [0, d * 4, 9], 0.56, 0.5);
      box(h, 0xb1ffff, 0, 9, d * 4, 11.88, 0.34, 0.37);
    }
    box(h, cream, 0, 11.95, 0, 11.8, 0.44, 0.38);
    const a = 10.4 + (4 - i) * 0.23;
    chips(i * 11.8, -32, 9, a, 0xc2ffff, 7, 13);
    animate((t) => {
      const p = phase(t, a, a + 0.8);
      h.rotation.x = 1.54 * p;
      h.position.y = -2.55 * p;
      h.scale.y = 1 - 0.85 * p;
    });
  }
  for (let i = 0; i < 5; i++) {
    let prev;
    for (let j = 0; j <= 18; j++) {
      const p = [
        i * 8 - 6 + sin(j * 0.61 + i) * 2.8,
        -37 + j * 1.46,
        1 + sin(j * 0.85) * 0.78 + j * 0.09,
      ];
      if (prev) {
        const m = group(g, ...[prev[0], prev[2], prev[1]]);
        beam(
          m,
          0x174728,
          [0, 0],
          [p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]],
          2.54,
          2.3,
        );
        if (j % 2 === 0)
          ball(m, 0x62ac31, 1.7, 1, 0.6, 4.7, 1.46, 2.6).rotation.y = 0.62 * j;
        if (j % 5 === 0) ball(m, 0xe84765, -1, 1.35, 0, 2.44);
        const start = i * 0.32 + j * 0.19;
        animate((t) => {
          const v = phase(Math.max(t, k.growth ?? 0), start, start + 0.56);
          m.visible = v > 0;
          m.scale.setScalar(v);
        });
      }
      prev = p;
    }
  }
  // The last upright bay blocks the eastern gate until the roof goes.
  for (let i = 0; i < 6; i++) {
    const wall = group(g, 51, 0, -29 + i * 4.6);
    box(wall, teal, 0, 3, 0, 0.82, 6, 4.6);
    box(wall, 0xabebdf, 0, 3, 0, 1, 4.8, 3.83);
    box(wall, cream, 0, 6, 0, 1.5, 0.7, 4.6);
    animate((t) => {
      const p = phase(t, 11.5 + i * 0.1, 12.65 + i * 0.1);
      wall.rotation.z = p * 1.5;
      wall.position.y = -p;
    });
  }
  chips(51, -22, 6, 12, 0xc5ffff, 10, 35);
  chips(-8, -11, 1, 4.5, stone);
}
