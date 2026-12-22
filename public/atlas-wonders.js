import {
  sin,
  cos,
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
  clamp,
  phase,
  mix,
} from "./atlas-kit.js";

import { floe } from "./ice.js";
export function hill(k) {
  const {
    root: g,
    deck,
    box,
    ball,
    beam,
    disk,
    group,
    tree,
    cottage,
    animate,
    random,
    pick,
    chips,
  } = k;
  deck(0x577643);
  for (let i = 0; i < 94; i++) {
    const x = 55 * sin(i * 37.24),
      z = 36 * cos(i * 33);
    if (!k.clear(x, z, 6) || Math.abs(z) < 18) continue;
    ball(g, 0x3e6034, x, 0.34, z, 3.45, 1.58, 3.45);
    for (let j = 0; j < 3; j++)
      ball(
        g,
        j === 1 ? gold : cream,
        x + cos(j * 2),
        1.28,
        z + sin(j * 2),
        0.68,
      );
  }
  for (let j = 0; j < 160; j++) {
    const x = random() * 116 - 58,
      z = random() * 76 - 38;
    if (Math.abs(z) > 27 || Math.abs(x) > 45) tree(g, x, z, 2 + random() * 4);
    else ball(g, pick([stone, 0x455f32]), x, 0.4, z, 1 + random() * 2);
  }
  for (const x of [-52, -44, 44, 52])
    for (const z of [-31, 31]) cottage(g, x, z, x * z > 0 ? red : teal);
  const sage = 0x9ead4d;
  const belly = group();
  ball(belly, 0x566432, 2, 0.6, -1, 48, 9.2, 33);
  k.terrace(belly, sage, 2, 5, -1, 39, 25, 6);
  for (const [x, z] of [
    [-13, -4],
    [9, -8],
    [12, 5],
  ])
    cottage(belly, x, z, red, 5).scale.setScalar(0.73);
  const head = group(g, -29, 2, 0);
  ball(head, 0x4c6533, 0, 0, 0, 28, 15, 26);
  ball(head, 0xc1bb73, 0, 3, 0, 23, 14, 21);
  for (let i = -3; i <= 3; i++) {
    ball(
      head,
      cream,
      9 - Math.abs(i) * 1.4,
      8,
      i * 2.46,
      11 - Math.abs(i),
      6,
      4,
    );
    ball(head, 0x557738, -10 + Math.abs(i), 5, i * 3.1, 6, 6, 6);
  }
  // The village is built into a weathered, moss-covered stone figure.
  for (let i = -4; i <= 4; i++) {
    ball(
      head,
      i % 2 ? 0xa09b7b : 0xf6dcaa,
      9.8 - Math.abs(i),
      10.37,
      i * 1.91,
      11 - Math.abs(i),
      4.5,
      2.55,
    ).rotation.y = -0.13 * i;
    if (i % 2 === 0)
      tree(head, -10 + Math.abs(i), i * 2.14, 3.9 + cos(i), 7.34);
  }
  for (const d of [-1, 1]) {
    ball(head, 0x9e8c62, 0, 5, d * 10.24, 5.76, 5.7, 4.3);
    ball(head, 0xc3a871, 1.8, 8.26, d * 5.72, 5, 3.45, 5.42);
    ball(head, 0xffdfac, 4.81, 11.8, d * 3.45, 4.42, 3.3, 10.5).rotation.y =
      d * 0.36;
    ball(head, 0x91644f, 2.21, 11, d * 1.27, 3.46, 3.5, 2.5);
  }
  ball(head, 0xc19d63, 0.96, 11.56, 0, 5.4, 5.28, 3.87);
  k.shade(head, 0, 0.16, 0, 34, 33);
  for (let i = 0; i < 7; i++) {
    const breath = ball(g, "#ffefbc", 0, 0, 0, 0.5);
    animate((t) => {
      const p = (t * 0.5 + i / 7) % 1;
      breath.visible = t < 9;
      breath.position.set(-29 + p * 4, 13 + p * 7, 1 + sin(i + t) * p * 3);
      breath.scale.setScalar(0.83 * sin(p * PI));
    });
  }
  for (const d of [-1, 1]) {
    const eye = group(head, -3, 9.7, d * 4);
    ball(eye, ink, 0, 0, 0, 4.7, 3.5, 4.7);
    ball(eye, "#ffdf6d", 0, 0.46, 0, 4, 3.53, 4);
    ball(eye, ink, 0, 2, 0, 1.54, 1, 1.54);
    box(head, oak, -6, 9.4, d * 4, 1.3, 1.4, 5.5).rotation.y = d * 0.34;
    box(head, ink, -3, 9.6, d * 4, 0.79, 1, 4.6).rotation.y = d * 0.12;
    animate((t) => {
      eye.visible = t > 11.3;
      eye.scale.setScalar(phase(t, 11.3, 11.72));
    });
    const shoulder = ball(g, sage, -10, 1.4, d * 9, 9, 6, 8);
    const arm = group(g, -10, 1, d * 9),
      leg = group(g, 14, 0.9, d * 6);
    for (let i = 0; i < 12; i++) {
      const h = i / 11,
        x = 39 * h,
        z = d * 11 * sin(h * 2.15);
      ball(arm, sage, x, 0.53, z, 10, 6.7, 8.5);
      // Broad grassy ridges follow the moving limbs.
      if (i === 6) {
        const bank = group(arm, x, 0, z - 0.7 * d);
        bank.rotation.y = -d * 0.21;
        k.terrace(bank, 0x96af4b, 0, 4, 0, 23, 7.4, 1.04);
      }
      if (i === 1 || i === 10) tree(arm, x, z, 3.49, 3.64);
      const knee = ball(leg, 0x829839, x, 0, d * h * 9, 12, 7, 11);
      const ridge = i === 7 ? group(leg, x, 0, d * h * 9) : null;
      if (ridge) {
        ridge.rotation.y = -d * 0.22;
        k.terrace(ridge, 0xaeba57, 0, 3.59, 0, 24, 9.3, 1.12);
      }
      animate((t) => {
        const p = phase(t, 9.3, 13.6) * sin(PI * h);
        knee.position.z = d * (h * 9 + p * 11);
        knee.position.y = p * 8;
        if (ridge) ridge.position.set(x, p * 8, knee.position.z);
      });
    }
    ball(arm, 0xb6ad71, 39, 0.67, 8 * d, 10, 6.5, 9.8);
    for (let i = 0; i < 4; i++)
      ball(
        arm,
        i % 2 ? 0xb3a56a : 0xd4c789,
        42.8 + sin(i),
        1.22,
        (4.7 + i * 2) * d,
        8,
        3.72,
        2.43,
      );
    ball(arm, 0xd4c789, 39.91, 1.4, d * 3, 6.9, 3.9, 2.58).rotation.y =
      d * 0.68;
    animate((t) => {
      const p = phase(t, d < 0 ? 1.3 : 9.8, d < 0 ? 5.15 : 13.9);
      arm.rotation.y = -d * p * 2.61;
      arm.rotation.z = 0.76 * sin(PI * p);
      arm.scale.x = 1 - 0.51 * sin(PI * p);
      arm.position.z = d * (9 + 9.6 * p);
      shoulder.position.z = d * (9 + 4.8 * p);
      shoulder.scale.z = 8 + 9.6 * p;
    });
    chips(5, d * 19, 1, d < 0 ? 4.22 : 12.32, stone);
  }
  animate((t) => {
    const p = phase(t, 9, 13.7);
    head.position.set(-29 + 6 * p, 2 + 9 * p, -3 * p);
    head.rotation.z = -0.61 * p;
    belly.scale.y =
      1 + 0.08 * sin(2.2 * t) + 0.12 * p + 0.042 * sin((k.ambient ?? 0) * 1.7);
  });
}

export function thaw(k) {
  const {
    root: g,
    deck,
    box,
    ball,
    group,
    waves,
    stall,
    cottage,
    tree,
    tower,
    animate,
    pick,
    random,
    chips,
    cyl,
  } = k;
  deck(0xd9f2ed);
  for (let i = 0; i < 64; i++) {
    const flake = ball(g, "#f6fdff", 0, 0, 0, 0.35 + (i % 3) * 0.13);
    flake.userData.surface = "ignore";
    animate((t) =>
      flake.position.set(
        55 * sin(i * 9) + 3 * sin(i + t),
        15 - ((i * 1.35 + t * 3.4) % 15),
        34 * cos(i * 3),
      ),
    );
  }
  box(g, 0x1a5065, 0, 0.04, 0, 100, 0.15, 72).userData.surface = "water";
  waves(g, 0.18, 180, 0, 0, 96, 70);
  for (const d of [-1, 1]) {
    for (let j = -4; j <= 4; j++)
      cottage(g, d * 55, j * 8, pick([teal, red, oak]));
    for (let j = -7; j <= 7; j++) tree(g, j * 7, d * 37.5, 5, 0, true);
    for (const s of [-1, 1]) {
      const ice = group();
      if (s !== d) {
        const anchor = group(ice, d > 0 ? -0.5 : 4.5, 0, d > 0 ? 2.5 : -3.5);
        (k.drifting ||= [])[d > 0 ? 0 : 1] = anchor;
      }
      box(ice, 0x83cedf, 0, 0.24, 0, 49, 0.22, 35);
      box(ice, 0xc6edff, 0, 0.37, 0, 48.6, 0.13, 34.6);
      for (let i = -9; i <= 9; i++) {
        const offset = 0.89 * sin(i * 4.82);
        for (const sign of [-1, 1]) {
          ball(
            ice,
            0x77bcd2,
            i * 2.55,
            0.28,
            sign * (16.76 + offset),
            3.86,
            0.57,
            2.74,
          );
          ball(
            ice,
            0xe2f9ff,
            i * 2.55,
            0.52,
            sign * (16.26 + offset),
            3.26,
            0.45,
            2.22,
          );
          ball(
            ice,
            0xa1dbee,
            sign * (23.66 + offset),
            0.45,
            i * 1.81,
            3.96,
            0.61,
            2.34,
          );
        }
      }
      for (const x of [-20, 20]) {
        for (const z of [-11, 8]) {
          cyl(ice, oak, x, 2.3, z, 0.55, 4.1);
          cyl(ice, teal, x, 4.41, z, 1.76, 0.37);
          box(ice, "#ffe6a2", x, 5.2, z, 1.14, 1.53, 1.17);
          cyl(ice, red, x, 6.4, z, 2.11, 1.11, 0.08);
          const lamp = group(ice, x, 0, z);
          lamp.userData.surface = "ignore";
          for (const d of [-1, 1]) {
            box(lamp, oak, d * 0.51, 5.23, 0, 0.12, 1.6, 1.2);
            box(lamp, "#b4f6ff", d * 0.72, 5.46, 0.63, 0.23, 1.23, 0.23);
          }
          cyl(lamp, 0xf0fcff, 0, 6.68, 0, 1.43, 0.79, 0.07);
          k.glow(ice, x, 5.52, z, 6);
          k.glow(ice, x, 0.72, z, 10);
        }
      }
      for (let i = 0; i < 4; i++) {
        const u = -20 + i * 11,
          v = sin(i * 75) * 7;
        k.line(
          ice,
          0x81bfd6,
          [
            [u, v],
            [u + 3, v + 1],
            [u + 4, v + 4],
            [u + 7, v + 6],
          ],
          0.24,
          0.06,
          0.49,
        );
      }
      for (let j = 0; j < 46; j++)
        ball(
          ice,
          pick([0xaddce9, cream, 0xc5eaf1]),
          random() * 42 - 21,
          0.43,
          random() * 29 - 14,
          2.52,
          0.22,
          1.63,
        );
      for (const i of [-2, -1, 2])
        stall(ice, i * 7, s * 12, pick([teal, red, gold]), 0.5);
      cottage(ice, 15 * d, 2, teal, 0.5);
      if (!k.play) tower(ice, -10 * d, 1, 0.5);
      for (let i = 0; i < 3; i++)
        box(ice, maple, 17 * d, 1, s * (6 + i * 1.65), 1.52, 1.47, 1.49);
      animate((t) => {
        const f = floe(t, d, s, k.poles);
        ice.scale.set(f.width, 1, f.depth);
        ice.position.set(f.x, 0.07 * sin(t * 2 + d + s), f.z);
        ice.rotation.y = f.angle;
      });
    }
    chips(0, 13 * d, 0.6, 2.2, 0xbeefff);
    chips(0, 15 * d, 0.7, 11, 0xa9f6ff);
  }
}

export function bridge(k) {
  const {
    root: g,
    deck,
    box,
    ball,
    cyl,
    group,
    waves,
    tree,
    cottage,
    boat,
    beam,
    animate,
    pick,
    random,
    chips,
  } = k;
  deck(water);
  waves();
  for (const d of [-1, 1]) {
    box(g, 0x7f9346, d * 42, 0.09, 0, 36, 0.28, 80);
    for (let i = 0; i < 70; i++) {
      const x = d * (27 + random() * 31),
        z = random() * 74 - 37;
      if (Math.abs(z) > 18 && k.clear(x, z, 7)) tree(g, x, z, 3 + random() * 3);
    }
    for (let i = 0; i < 4; i++)
      for (let j = -4; j <= 4; j++) {
        const x = d * (29 + i * 8),
          z = j * 8.52;
        if (Math.abs(z) > 12 && k.clear(x, z, 8) && random() < 0.58)
          cottage(g, x, z, d > 0 ? teal : red);
      }
    boat(g, d * 11, d * 26, 0.04, 0.86).rotation.y = 0.66;
  }
  for (let j = -4; j <= 4; j++) {
    const m = group(g, j * 7, 0, 0);
    box(m, 0x635049, 0, 5, 0, 7.05, 1.4, 14);
    box(m, 0xce9860, 0, 5.82, 0, 7, 0.3, 13).userData.surface = "ground";
    for (const d of [-1, 1]) {
      cyl(m, stone, 0, 2.5, d * 6, 3.75, 5);
      for (let a = -2; a <= 2; a++)
        box(
          m,
          0xd2b18c,
          a * 1.34,
          4.5 - 0.36 * a * a,
          d * 6.81,
          1.55,
          1.67,
          1.46,
        ).rotation.z = -0.42 * a;
      // Each stone span takes its own rail and lamps down as it falls.
      const rail = group(m, 0, 0, d * 6.89);
      rail.userData.surface = "ignore";
      box(rail, oak, 0, 6.38, 0, 6.97, 0.26, 0.59);
      box(rail, gold, 0, 6.54, 0, 6.97, 0.13, 0.62);
      for (let i = -2; i <= 2; i++)
        box(rail, cream, 1.34 * i, 6.8, 0, 0.49, 0.77, 0.58);
      cyl(rail, oak, 2.99, 8.24, 0, 1.35, 0.29, 1, 6);
      cyl(rail, j < 0 ? teal : red, 2.99, 9.57, 0, 1.86, 0.91, 0.19, 6);
      ball(rail, gold, 2.99, 10.14, 0, 0.49);
      box(m, j < 0 ? teal : red, 0, 4.22, d * 7.75, 2.28, 4, 0.31);
      box(m, gold, 0, 4.27, d * 7.95, 1.09, 1.1, 0.26).rotation.z = 0.785;
      cyl(m, oak, 2.99, 7, d * 6.78, 0.41, 3.12);
      ball(m, "#ffe586", 2.99, 8.8, d * 6.78, 1.07);
      k.glow(m, 2.99, 8.96, d * 6.78, 5);
      if (j % 2 === 0)
        k.flag(m, -2.6, 6.67, d * 6.39, j < 0 ? teal : red, 1.18);
      box(m, cream, 0, 5.92, d * 6.9, 7, 0.63, 0.52);
      if (Math.abs(j) === 4 || j === d || j === -3 * d)
        cottage(m, 0, d * 5, j % 2 ? red : teal, 6).scale.setScalar(0.87);
    }
    if (j === -1 || j === -2) {
      const a = j === -1 ? 3.15 : 2.7;
      chips(7 * j, 2, 5, a, stone, 8, 32);
      chips(7 * j, 4, 1, a + 1, 0x9cecff, 8, 33);
      animate((t) => {
        const p = phase(t, a, a + 1.5);
        m.position.y = -12 * p * p;
        m.rotation.set(0.51 * p, 0, j === -1 ? 0.4 * p : -0.63 * p);
      });
    }
  }
  const scaffold = group();
  for (let i = 0; i <= 8; i++)
    box(scaffold, maple, -i * 0.49, 6 - i * 0.62, 7 + i * 0.81, 4, 0.37, 1.24);
  for (const d of [-1, 1])
    beam(scaffold, oak, [2 * d, 7, 6], [d * 2 - 4, 14, 0.9], 0.49, 0.44);
  animate((t) => {
    scaffold.scale.y = phase(t, 4.32, 6.4);
    scaffold.visible = scaffold.scale.y > 0;
  });
  for (let j = 0; j < 36; j++) {
    const x = random() * 46 - 23,
      z = -23 + random() * 7;
    const log = cyl(g, pick([oak, maple]), x, 0.13, z, 1.28, 9);
    log.rotation.set(PI / 2, 0, random() - 0.5);
    const start = 8.7 + j * 0.091;
    animate((t) => {
      const p = phase(t, start, start + 2.43);
      log.visible = p > 0;
      log.position.z = mix(-44, z, p);
      log.rotation.y = p * 1.6;
    });
  }
}

export function palace(k) {
  const {
    root: g,
    deck,
    box,
    ball,
    cyl,
    group,
    disk,
    stall,
    cottage,
    tree,
    animate,
    pick,
    random,
    chips,
  } = k;
  deck(0xe4ad59);
  for (let i = 0; i < 55; i++) {
    const x = 51 * cos(i * 9.27),
      z = 37 * sin(i * 5.73);
    if (x > 29 || !k.clear(x, z, 3)) continue;
    k.line(
      g,
      0xf3c977,
      [
        [x - 4, z],
        [x, z + 0.7],
        [x + 2, z + 0.68],
        [x + 5, z],
      ],
      0.28,
      0.12,
      0.11,
    );
  }
  for (let i = 0; i < 170; i++)
    box(
      g,
      pick([0xad7036, 0xf3c16c, 0xffd68c]),
      random() * 118 - 59,
      0.07,
      random() * 76 - 38,
      1 + random() * 2,
      0.15,
      0.39,
    );
  for (const [x, z] of [
    [44, 4],
    [-1, -15],
  ])
    disk(g, teal, x, 0.24, z, 15, 12).userData.surface = "water";
  for (let j = -4; j <= 4; j++)
    for (let i = 0; i < 4; i++) {
      const z = j * 8,
        x = 33 + i * 7.2;
      if (!k.clear(x, z, 7) || random() < 0.24) continue;
      if (Math.abs(z) > 9 || x > 52) cottage(g, x, z, maple, 0, true);
    }
  for (let j = 0; j < 5; j++) stall(g, j * 7, 33, pick([red, gold, teal]));
  for (const d of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const palm = group(g, 44 + 8 * d, 0, i * 4 - 4);
      cyl(palm, maple, 0, 2, 0, 0.69, 4);
      for (let j = 0; j < 6; j++)
        ball(
          palm,
          0x448438,
          1.3 * cos(j),
          4,
          1.3 * sin(j),
          3.65,
          1.1,
          1.68,
        ).rotation.y = -j;
    }
  const court = group(g, 0, 0, -15);
  box(court, 0xfde1a1, 0, 0.12, 0, 37, 0.26, 27);
  for (let i = -3; i <= 3; i++)
    for (const j of [-2, -1, 0, 1]) {
      if (j > -2 && Math.abs(i) < 3) continue;
      const x = i * 5.4,
        z = j * 5;
      cyl(court, cream, x, 3.1, z, 2.64, 6.2, 0.78, 8);
      cyl(court, gold, x, 6.32, z, 3.13, 0.76, 1, 8);
      if (Math.abs(i) === 3 && j === -2) {
        ball(court, teal, x, 7.2, z, 5, 5, 5);
        cyl(court, gold, x, 9.8, z, 1.3, 2, 0);
      }
    }
  // Thin brass ribs follow the carved surface of each dome.
  function ribs(parent, z, height, radius, rise, amount) {
    for (let i = 0; i < amount; i++) {
      const a = (i * PI * 2) / amount;
      const path = [];
      for (let step = 0; step <= 5; step++) {
        const angle = (step * PI) / 10;
        path.push([
          cos(a) * radius * cos(angle),
          z + sin(a) * radius * cos(angle),
          height + rise * sin(angle),
        ]);
      }
      for (let j = 1; j < path.length; j++)
        k.beam(parent, gold, path[j - 1], path[j], 0.19, 0.19);
    }
  }
  const temple = group(court);
  // The palace emerges as a unit. The two capitals still signal it under the sand.
  for (const d of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const pavilion = group(temple, d * (j ? 15 : 10.5), 0, j ? 0 : -9.5);
      cyl(pavilion, 0xd88026, 0, 3, 0, 7.96, 6, 0.88, 8);
      cyl(pavilion, cream, 0, 6.25, 0, 7.91, 0.83);
      cyl(pavilion, gold, 0, 6.92, 0, 7.1, 0.52);
      ball(pavilion, 0x00877e, 0, 7.7, 0, 7.36, 7.3, 7.36);
      cyl(pavilion, gold, 0, 11.5, 0, 1.18, 2.92, 0.15);
      ball(pavilion, gold, 0, 12.47, 0, 1.12);
      box(pavilion, oak, 0, 2, 3.61, 2.52, 4, 0.48);
      const entry = group(pavilion, 0, 0, 3.82);
      entry.userData.surface = "ignore";
      box(entry, 0x17334c, 0, 2, 0, 2, 3.99, 0.27);
      for (const side of [-1, 1]) {
        box(entry, gold, side * 1.18, 1.68, 0, 0.27, 3.34, 0.41);
        box(entry, gold, side * 0.6, 3.96, 0, 0.29, 2.03, 0.42).rotation.z = side * 0.74;
      }
      box(entry, "#ffd465", 0, 2.65, 0.16, 0.89, 0.89, 0.21).rotation.z = PI / 4;
      ribs(pavilion, 0, 7.7, 3.69, 3.69, 8);
    }
    for (let j = 0; j < 9; j++)
      box(temple, 0xc89142, d * 10.5, 0.47 + j * 0.23, 5 - j, 6.5, 0.9, 1.12);
    k.flag(temple, d * 6.64, 1, 4, teal, 1.24);
  }
  box(temple, 0xe79530, 0, 4, -11.33, 17, 8, 6.13);
  box(temple, cream, 0, 8.32, -11.33, 17.43, 0.67, 6.67);
  for (let j = -2; j <= 2; j++) {
    box(temple, 0x784124, j * 3, 3.2, -8, 1.81, 5.61, 0.61);
    ball(temple, 0x784124, j * 3, 5.75, -8, 1.99, 2.67, 0.67);
    box(temple, cream, j * 3 + 1.52, 4, -8, 0.45, 7.8, 0.64);
  }
  cyl(temple, gold, 0, 9, -11, 11, 0.9);
  ball(temple, teal, 0, 10, -11, 11.51, 10, 11.51);
  cyl(temple, gold, 0, 15, -11, 1.53, 4, 0.16);
  ball(temple, gold, 0, 16.5, -11, 1.43);
  ribs(temple, -11, 10, 5.81, 5.08, 12);
  animate((t) => {
    const p = phase(t, 2.18, 5.78);
    temple.visible = p > 0;
    temple.position.y = -16.5 * (1 - p);
  });
  box(court, ink, 0, 0.29, 0, 13, 0.16, 12);
  for (let j = 0; j < 9; j++)
    box(court, maple, 0, 0.39, j * 1.23 - 5, 11, 0.18, 1);
  for (const d of [-1, 1]) {
    const lid = group(court, d * 3.3, 0.58, 0);
    box(lid, water, 0, 0, 0, 6.6, 0.24, 12);
    for (let j = -3; j <= 3; j++)
      box(lid, 0x59bad3, 0, 0.16, j * 1.55, 4, 0.11, 0.22);
    animate((t) => (lid.position.x = d * (3.3 + 6.63 * phase(t, 10, 13))));
  }
  for (const [x, z, r] of [
    [0, -15, 42],
    [-35, 17, 22],
    [12, 24, 19],
  ]) {
    const dune = group(g, x, 0, z);
    for (let j = 0; j < 7; j++)
      (j === 6 ? k.terrace : disk)(
        dune,
        [0xc17b32, 0xdb9538, 0xe9a544, 0xfab854, 0xfcc667, 0xfed688, 0xffdf97][
          j
        ],
        j * 0.48,
        j * 0.99 + 0.9,
        0,
        r - 2.15 * j,
        (r - 2.15 * j) * 0.78,
        1.14,
      ).userData.surface = "ground";
    if (!x)
      animate((t) => {
        const p = phase(t, 1.7, 6.25);
        dune.position.set(-36 * p, 0, -15 - 6 * p);
        dune.scale.set(1 - 0.42 * p, 1 - 0.48 * p, 1 - 0.51 * p);
      });
  }
  for (let j = 0; j < 115; j++) {
    const mote = ball(g, 0xffd073, 0, 0, 0, 5 + random() * 9, 1.58, 2.6);
    const z = random() * 37 - 34,
      a = random() * 2.3 + 1;
    animate((t) => {
      const p = phase(t, a, a + 3.89);
      mote.visible = p > 0 && p < 1;
      mote.position.set(
        42 - 96 * p,
        2 + sin(PI * p) * 11,
        z + sin(p * 8 + j) * 4,
      );
    });
  }
  chips(1, -14, 2, 12.42, gold);
}

export function fair(k) {
  const {
    root: g,
    deck,
    box,
    ball,
    cyl,
    group,
    ring,
    beam,
    stall,
    animate,
    pick,
    random,
    chips,
  } = k;
  deck(0x2d2640);
  k.disk(g, 0x10536d, 49, 0.08, 32, 21, 15).userData.surface = "water";
  k.disk(g, 0x154871, 49, 0.16, 32, 19, 13).userData.surface = "water";
  k.ring(g, 0xe8b544, -33, 0.15, 11, 10, 0.038);
  k.ring(g, 0xe67a39, -33, 0.18, 11, 9, 0.05);
  for (let i = 0; i < 110; i++) {
    const x = 56 * sin(33.2 * i),
      z = 37 * cos(5.24 * i);
    box(
      g,
      i % 2 ? 0x954862 : 0xcb9440,
      x,
      0.18,
      z,
      0.34,
      0.16,
      0.75,
    ).rotation.y = 2.45 * i;
  }
  const colors = [0xeb2542, 0x00aebe, 0xbf49af, 0xf38716];
  for (let i = -5; i <= 5; i++)
    for (let j = -3; j <= 3; j++) {
      const x = 10.35 * i,
        z = j * 10.67;
      if (
        Math.hypot(x + 33, z - 11) < 13 ||
        (x > 37 && z > 23) ||
        Math.hypot(x - 30, z + 25) < 14 ||
        (Math.abs(i) <= 1 && !j) ||
        (Math.abs(i) === 2 && j === 2) ||
        (i === 4 && j === 1)
      )
        continue;
      const c = pick(colors),
        m = group(g, x, 0, z);
      let dest;
      for (const shift of [
        [0, 0],
        [4, -4],
        [-4, 4],
        [-4, -4],
        [4, 4],
      ]) {
        if (k.clear(x + shift[0], z + shift[1], 4.35, [k.initial])) {
          dest = shift;
          break;
        }
      }
      if (!dest) {
        m.visible = false;
        continue;
      }
      k.shade(m, 0, 0.26, 0, 12, 12);
      if (random() < 0.36) {
        stall(m, 0, 0, c);
        for (const d of [-1, 1]) ball(m, "#ffcf48", d * 2.18, 3, 1.7, 0.79);
        k.glow(m, 0, 2.93, 2, 8, 7);
      } else {
        cyl(m, c, 0, 1, 0, 5.89, 2);
        k.canopy(m, c, 2, 3.91, 3.7);
        for (let j = 0; j < 6; j++) {
          const a = (j * PI) / 3;
          ball(m, "#ffcb6f", 3.66 * cos(a), 1.89, 3.66 * sin(a), 0.58);
        }
        if ((i + j) % 3 === 0) k.flag(m, 0, 5.6, 0, c, 0.89);
        ball(m, "#ffe694", 0, 5.9, 0, 0.88);
        k.glow(m, 0, 6, 0, 5, 6);
        k.glow(m, 0, 0.41, 0, 17, 17);
      }
      const slide = (random() - 0.5) * 8,
        hit = 10 + (30 - x) * 0.047;
      if (!k.clear(x + slide, z + sin(i + j) * 3, 5, k.stages.slice(1))) {
        m.removeFromParent();
        continue;
      }
      const struck = Math.abs(z + 0.5 * x + 10) < 6;
      animate((t) => {
        const p = phase(t, 2.3, 6.4),
          q = struck ? phase(t, hit - 0.28, hit + 0.21) : 0;
        m.position.x = x + (1 - p) * dest[0] + p * slide;
        m.position.z = z + (1 - p) * dest[1] + sin(i + j) * p * 3;
        m.scale.y = 1 - 0.96 * q;
        m.rotation.z = q * 0.25;
      });
    }
  // Lanterns hang above the towers. Only their posts occupy ground.
  const strings = group(g);
  strings.userData.surface = "ignore";
  for (const z of [-37, 37, -11, 27]) {
    for (let j = -5; j < 6; j++) {
      box(g, oak, j * 11, 4, z, 0.46, 8, 0.46);
      if (j === 5) continue;
      for (let i = 1; i <= 6; i++) {
        const y = 8 - sin((i * PI) / 7) * 1.32;
        beam(
          strings,
          oak,
          [j * 11 + i * 1.57, z, y],
          [j * 11 + (i - 1) * 1.57, z, 8 - sin(((i - 1) * PI) / 7) * 1.32],
          0.13,
          0.14,
        );
        k.glow(g, j * 11 + i * 1.57, y, z, 4, 5);
        ball(
          strings,
          pick(["#ff7391", "#ffec92", "#ffb343"]),
          j * 11 + i * 1.57,
          y - 0.39,
          z,
          0.78,
          1.14,
          0.78,
        );
      }
    }
  }
  const ride = group(g, -33, 0, 11);
  cyl(ride, red, 0, 0.65, 0, 16, 1.3);
  k.canopy(ride, red, 5.6, 8.7, 4.6, 20);
  k.flag(ride, 0, 10.5, 0, red, 1.24);
  k.glow(ride, 0, 6, 0, 22, 22);
  cyl(ride, teal, 0, 3, 0, 5, 5);
  for (let j = 0; j < 20; j++) {
    const a = (j * PI) / 10,
      x = 8.4 * cos(a),
      z = 8.4 * sin(a);
    ball(ride, "#fff2a4", x, 5.53, z, 0.88);
    k.glow(ride, x, 5.72, z, 3.5, 4);
    box(ride, gold, x, 4.9, z, 1, 0.65, 1);
  }
  for (let j = 0; j < 10; j++) {
    const a = (j * PI) / 5;
    cyl(ride, cream, 6 * cos(a), 3, 6 * sin(a), 0.32, 6);
    ball(ride, red, 6 * cos(a), 3, 6 * sin(a), 2.5, 1.5, 1.9);
  }
  for (let j = -4; j <= 4; j++) {
    const plank = box(g, j % 2 ? red : maple, -58, 2, 19 + j * 1.74, 1, 4, 1.6);
    animate((t) => {
      plank.visible = Math.abs(j) > 2 || t < 14.18;
    });
  }
  const pods = [];
  const axle = group(g, 30, 11, -25),
    wheel = group(axle);
  axle.rotation.y = 0.46;
  for (const d of [-1, 1])
    beam(g, oak, [30, -25, 11], [30 + d * 6, -25, 0], 1.2, 1.24);
  for (const d of [-1, 1])
    ring(wheel, red, 0, 0, d, 10.8, 0.075).rotation.x = PI / 2;
  for (let j = 0; j < 14; j++) {
    const a = (j * PI) / 7,
      x = 10 * cos(a),
      y = 10 * sin(a);
    beam(wheel, gold, [0, 0], [x, 0, y], 0.55, 0.52);
    const light = group(wheel, x * 0.89, y * 0.89, 1.17);
    light.rotation.x = PI / 2;
    ball(light, "#fff293", 0, 0, 0, 1.05);
    k.glow(light, 0, 0.45, 0, 5, 6);
    const pod = group(wheel, x, y, 0);
    box(pod, colors[j % 4], 0, -0.66, 0, 2.56, 1.95, 2.62);
    box(pod, gold, 0, 0.27, 0, 2.64, 0.32, 2.71);
    box(pod, teal, 0, 0.48, 0, 2.04, 0.18, 1.9);
    ball(pod, "#ffdb5b", 0, -0.52, 1.35, 0.73);
    cyl(pod, gold, 0, -1.8, 0, 2.53, 0.36);
    k.glow(pod, 0, 0.61, 0, 3, 3);
    pods.push(pod);
  }
  ball(wheel, red, 0, 0, 0, 5);
  ring(wheel, "#ffcb35", 0, 0, 1.4, 2.81, 0.16).rotation.x = PI / 2;
  ball(wheel, "#fff2ac", 0, 0, 2, 2.64);
  k.glow(wheel, 0, 0, 2.3, 9).rotation.x = PI / 2;
  const shadow = k.shade(g, 30, 0.45, -25, 28, 10);
  const pool = k.glow(g, 30, 0.54, -25, 30, 19);
  chips(30, -25, 8, 9.98, red);
  chips(-57, 19, 2, 14.19, maple, 12, 52);
  animate((t) => {
    const p = clamp((t - 10) / 4.45);
    pool.scale.x = k.combat ? 17 : 30;
    pool.scale.z = k.combat ? 11 : 19;
    ride.rotation.y = t * 0.96 + (k.ambient ?? 0) * 0.47;
    axle.rotation.x = 0.22 * sin(PI * p);
    axle.position.set(
      30 - 93 * p,
      11 + Math.abs(sin(p * PI * 5)) * 1.74 - 28 * phase(t, 14.16, 15.29),
      -25 + 46 * p,
    );
    wheel.rotation.z =
      0.33 * Math.min(t, 10) + p * 10.39 + (k.ambient ?? 0) * 0.23;
    for (const pod of pods) pod.rotation.z = -wheel.rotation.z;
    axle.visible = t < 15.27;
    for (const m of [shadow, pool]) {
      m.position.x = axle.position.x;
      m.position.z = axle.position.z;
      m.visible = axle.visible;
    }
  });
}
