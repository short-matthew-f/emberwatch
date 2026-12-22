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
  phase,
  mix,
} from "./atlas-kit.js";

export function pans(k) {
  const {
    root: g,
    deck,
    box,
    ball,
    cyl,
    group,
    waves,
    boat,
    cottage,
    animate,
    pick,
    random,
  } = k;
  deck(0xc89c6f);
  const tide = group(),
    boats = group(),
    salt = group();
  box(tide, water, 0, 0.46, 0, 119, 0.34, 40).userData.surface = "water";
  waves(tide, 0.68, 145, 0, 0, 116, 38);
  for (const z of [21, 29])
    for (let j = 0; j < 4; j++) {
      const b = boat(boats, -21 + j * 16, z - j * 0.6, 0.7, 0.62);
      b.rotation.y = 1.35;
    }
  function saltHeap(x, z) {
    cyl(g, maple, x, 0.42, z, 9, 0.74, 0.93);
    cyl(g, cream, x, 1.76, z, 10.7, 2.62, 0.71, 9);
    k.terrace(g, 0xfff6dc, x, 3.23, z, 7.8, 7.8, 0.22, 12);
    const salt = group(g, x, 0, z);
    salt.userData.surface = "ignore";
    for (let j = 0; j < 12; j++) {
      const a = j * PI / 6;
      const cluster = group(salt, 4.51 * cos(a), 1.51, 4.51 * sin(a));
      cluster.rotation.y = -a;
      box(cluster, j % 2 ? 0x97d4df : 0xd8f9fa, 0, 0, 0, 0.92, 2.22, 1.62).rotation.z = 0.32;
      box(cluster, 0xfff6e4, -0.25, 0.92, 0, 0.82, 0.62, 1.37).rotation.z = 0.57;
    }
    for (let n = 0; n < 5; n++) {
      const u = x + 4.24 * sin(n * 2),
        v = z + 4.24 * cos(n * 2);
      cyl(g, 0xfffcee, u, 1.61, v, 3.72, 2.54, 0.06, 7);
      box(g, "#fffcf4", u, 2.62, v, 0.53, 0.65, 0.58).rotation.x = 0.7;
    }
    k.shade(g, x, 0.52, z, 15, 14);
  }
  // Flank the two shipping channels without putting a mound in the boat path.
  saltHeap(-22, 17);
  saltHeap(39, 22.5);
  // A narrow quay keeps the southern crystal accessible at high tide.
  for (let i = 0; i < 20; i++)
    box(
      g,
      i % 2 ? maple : 0xc1874c,
      51,
      0.43,
      i * 1.61,
      9,
      0.83,
      1.61,
    ).userData.surface = "ground";
  for (const x of [46.6, 55.4])
    box(g, oak, x, 0.84, 15, 0.32, 0.26, 32).userData.surface = "ground";
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const x = -38 + i * 19.4,
        z = -19 + j * 19.5;
      box(g, cream, x, 0.08, z, 18, 0.26, 18.25);
      box(
        g,
        pick([water, 0xa6d8cf, 0xf09e96, 0x6eb9c3]),
        x,
        0.23,
        z,
        14.6,
        0.12,
        14.8,
      ).userData.surface = "water";
      // Salt crystallizes along the edges of the pans.
      for (let v = 0; v < 9; v++) {
        const u = ((v * 13 + i * 3 + j * 7) % 15) - 7;
        const a = v * 1.92 + i + j;
        box(
          g,
          0xfff1dc,
          x + u,
          0.32,
          z + (v % 2 ? 1 : -1) * (7 + sin(a)),
          0.48 + 0.2 * cos(a),
          0.18,
          0.67,
        ).rotation.y = a;
      }
      for (const d of [-1, 1])
        box(g, 0xe3bc86, x + 8.89 * d, 0.27, z, 0.42, 0.23, 17.9);
      const m = group(g, x, 0.33, z);
      if ((i + j) % 3 !== 2) box(m, 0xfff8eb, 0, 0, 0, 14.8, 0.12, 15);
      const closed = [1, 5, 7, 10].includes(i + 4 * j),
        dike = group(g, x + 9.65, 0, z);
      dike.rotation.y = PI / 2;
      for (const s of [-1, 1]) box(dike, oak, 2 * s, 0.84, 0, 0.58, 1.8, 1.6);
      box(
        dike,
        closed ? red : cream,
        0,
        closed ? 1.05 : 0.26,
        0,
        4,
        closed ? 2 : 0.26,
        1.54,
      );
      k.sluices ??= [];
      k.sluices[i + 4 * j] = dike;
      if (k.play) dike.visible = false;
      if (closed) {
        box(dike, oak, 0, 2.48, 0, 5.5, 0.62, 1.36);
        k.flag(dike, -2, 2.67, 0, red);
        k.ring(dike, gold, 0, 2.28, 1.1, 1.26, 0.25).rotation.x = PI / 2;
        box(dike, gold, 0, 2.21, 1.1, 0.28, 2.25, 0.31);
      }
      if ([0, 5, 7].includes(i + 4 * j)) saltHeap(x, z);
      animate((t) => {
        const p = phase(t, 11 + j * 0.68, 12.8 + j * 0.68);
        m.visible = p > 0;
        m.scale.setScalar(p);
        dike.position.y = -2 * phase(t, 2.75, 4.6);
      });
    }
  for (const x of [-55, 42, 53])
    for (const z of [-33, -16, 7, 33])
      if (k.clear(x, z, 5) && !(k.play && x > 40 && z === -16))
        cottage(g, x, z, teal, 0.15);
  for (let i = 0; i < 94; i++)
    ball(
      salt,
      cream,
      random() * 76 - 45,
      0.5,
      random() * 58 - 30,
      0.96,
      0.85,
      1.15,
    );
  animate((t) => {
    const a = phase(t, 2.3, 5.8) * (1 - phase(t, 9.7, 12.65));
    tide.position.z = 40 - a * 20;
    tide.scale.z = a;
    tide.visible = a > 0;
    boats.visible = a > 0.6;
    boats.position.x = mix(-7, 8, phase(t, 4, 12));
    boats.scale.y = phase(a, 0.6, 1);
    salt.visible = t > 12;
    salt.scale.y = phase(t, 12, 14);
  });
}

export function yard(k) {
  const {
    root: g,
    deck,
    box,
    ball,
    cyl,
    group,
    waves,
    boat,
    cottage,
    animate,
    pick,
    random,
    beam,
    chips,
  } = k;
  deck(0x16516c);
  waves();
  box(g, stone, 0, 0.07, -21, 120, 0.19, 38);
  for (let i = -5; i <= 5; i++)
    for (let j = 0; j < 2; j++)
      if (k.clear(11 * i, -9.8 - j * 25, 7))
        cottage(g, 11 * i, 0.2 - 10 - j * 25, pick([red, teal, oak]), 0, true);
  // Stack cargo beside the warehouses, leaving the quay and pier mouths clear.
  for (const x of [-52, -27, -15, 10, 22, 50]) {
    for (let j = 0; j < 5; j++) {
      const u = x + (j % 3) * 2.05,
        z = -29 + Math.floor(j / 3) * 2.12;
      if (k.clear(u, z, 5))
        box(
          g,
          pick([oak, maple, 0x935332]),
          u,
          0.92,
          z,
          1.92,
          1.65,
          1.94,
        ).rotation.y = random() * 0.16;
    }
  }
  for (const x of [-39, -3, 32, -54, -20, 16, 53]) {
    const slip = [-39, -3, 32].includes(x),
      dock = group(g, x, 0, -4);
    const w = slip ? 9 : 12;
    for (let j = 0; j < (slip ? 27 : 15); j++)
      box(dock, j % 2 ? 0xbb8652 : 0xb37b4c, 0, 0.1, j * 1.51, w, 0.27, 1.51);
    for (const d of [-1, 1])
      box(
        dock,
        oak,
        (d * w) / 2,
        0.32,
        slip ? 19.5 : 10,
        0.57,
        0.68,
        slip ? 40 : 22,
      );
    if (!slip) {
      const crane = group(dock, 0, 0, 2);
      cyl(crane, ink, 0, 1, 0, 4, 2);
      box(crane, gold, 0, 5, 0, 1.4, 9, 1.4);
      beam(crane, gold, [-2, 0, 7], [9, 0, 11], 1.38, 1.47);
      beam(crane, ink, [0, 0, 11], [9, 0, 11], 0.24, 0.24);
      box(crane, ink, 9, 8.8, 0, 0.17, 4, 0.17);
      box(crane, maple, 9, 6.65, 0, 1.8, 1.86, 1.8);
      const rig = group(crane);
      rig.userData.surface = "ignore";
      for (const side of [-1, 1]) {
        cyl(rig, ink, 0, 7.78, side * 0.81, 2.48, 0.36).rotation.x = PI / 2;
        cyl(rig, gold, 0, 7.78, side * 1.06, 1.55, 0.38).rotation.x = PI / 2;
        box(rig, ink, 9 + side * 0.54, 6.65, 0, 0.19, 1.96, 1.92);
      }
      box(rig, red, -1.86, 7.1, 0, 2.91, 2.76, 1.89);
      box(rig, "#ffcb68", -1.86, 7.44, 0, 2.1, 1.16, 1.95);
      box(rig, ink, -1.86, 8.59, 0, 3.31, 0.4, 2.5);
      crane.rotation.y = x > 0 ? PI - 0.4 : -0.4;
    }
    if (x === -20)
      animate((t) => {
        dock.rotation.x = phase(t, 12.5, 13.7) * 1.2;
      });
  }
  for (const x of [-10, 12])
    for (const z of [6, 10]) box(g, ink, x, 2, z, 0.7, 4, 0.7);
  box(g, stone, 1, 3.82, 8, 23, 0.36, 5).userData.surface = "ground";
  for (const d of [-1, 1]) {
    beam(
      g,
      stone,
      [d * 20, 14, 0.05],
      [d * 11, 8, 3.85],
      5,
      0.29,
    ).userData.surface = "ground";
    for (let i = 0; i < 6; i++)
      box(g, ink, i * 4 - 9, 4.5, 8 + d * 2.5, 0.42, 1.56, 0.42);
    box(g, gold, 1, 5.25, 8 + d * 2.5, 22, 0.43, 0.38);
  }
  const hull = boat(g, 32, -7, 0.43, 2.83);
  for (let i = -1; i <= 1; i++) box(hull, oak, 0, 2, i * 1.7, 4, 0.3, 0.27);
  box(hull, red, 0, 2.68, -2.75, 3, 1.6, 1.6);
  // Two yards fold flat as the jammed hull becomes a crossing.
  for (const d of [-1, 1]) {
    const mast = group(hull, 0, 2, d * 1.32);
    cyl(mast, oak, 0, 2.3, 0, 0.27, 4.62);
    k.flag(mast, 0, 4.4, 0, red, 0.5);
    for (const j of [0, 1]) {
      const w = 4.85 - j * 1.4;
      box(mast, oak, 0, 2.5 + j * 1.4, 0, w, 0.24, 0.21);
      for (let i = -3; i <= 3; i++) {
        box(
          mast,
          i === 0 ? red : cream,
          (i * w) / 7,
          2 + j * 1.4,
          0.33 - 0.031 * i * i,
          w / 7 + 0.02,
          1.1,
          0.66,
        );
      }
    }
    for (const side of [-1, 1]) {
      beam(mast, oak, [0, 0, 4.45], [side * 1.95, 0, 0.1], 0.07, 0.07);
      box(hull, red, side * 1.94, 1.66, d * 1.05, 0.26, 0.84, 2);
      for (let i = 0; i < 3; i++)
        ball(hull, gold, side * 2.04, 1.84, d * (0.38 + i * 0.61), 0.28);
    }
    animate((t) => {
      mast.rotation.x = d * phase(t, 5.52, 6.65) * 1.46;
      mast.scale.y = 1 - 0.65 * phase(t, 5.8, 6.5);
    });
  }
  const ship = boat(g, -20, 35, 0, 2.62, ink);
  box(ship, stone, 0, 2, 0.45, 3, 1, 5);
  for (let j = -1; j < 2; j++) {
    cyl(ship, ink, 0, 3.1, j * 1.1, 0.81, 1.77);
    cyl(ship, red, 0, 3.72, j * 1.1, 0.86, 0.28);
  }
  for (let j = 0; j < 13; j++) {
    const smoke = ball(g, j % 2 ? 0x463b3d : stone, 0, 0, 0, 1);
    animate((t) => {
      const p = (t * 0.76 + j / 13) % 1;
      smoke.visible = t > 10.55 && t < 15.7;
      smoke.position.set(
        -20 + sin(j) * 2 + p * 8,
        11 + 7 * p,
        52 - 34 * phase(t, 10, 13.28) + p * 4,
      );
      smoke.scale.setScalar(1.2 + 2.86 * sin(PI * p));
    });
  }
  chips(26, 30, 1, 5.8, 0x70e7ee, 9, 44);
  chips(-20, 13, 1, 12.85, stone, 13, 58);
  animate((t) => {
    const a = phase(t, 1.1, 5.9),
      b = phase(t, 3, 6.18),
      c = phase(t, 10, 13.28);
    hull.position.set(32 - 4 * b, 0.42 + sin(PI * a) * 1.35, -8 + 39 * a);
    hull.rotation.set(0.13 * sin(a * PI), (b * PI) / 2, 0.15 * sin(b * 9));
    ship.visible = c > 0.01;
    ship.position.z = 50 - c * 34;
    ship.rotation.x = 0.165 * sin(c * PI);
  });
}

export function shore(k) {
  const {
    root: g,
    deck,
    box,
    ball,
    group,
    waves,
    boat,
    cottage,
    tree,
    animate,
    random,
    flame,
    chips,
  } = k;
  deck(0xdda66e);
  const sea = group(),
    cliffs = group();
  for (let i = -29; i <= 29; i++) {
    const x = i * 2,
      edge = 16 * (x / 60) ** 2 + 1.3 * sin(x * 0.31) + 2;
    box(cliffs, 0x55703e, x, 0.06, edge / 2 - 20, 2.02, 0.23, 40 + edge);
    const swell = group(sea, x, 0, 0);
    const strip = box(swell, 0x175077, 0, 0.26, 0, 2.01, 0.26, 1);
    strip.userData.surface = "water";
    const spray = group(swell);
    for (let j = 0; j < 3; j++)
      ball(
        spray,
        j === 1 ? cream : 0x58babd,
        0,
        0.35 + sin(j + i) * 0.15,
        2 + j * 1.65,
        1.95,
        0.37,
        0.79,
      );
    const crest = ball(swell, 0x77e5eb, 0, 0.19, 0, 3, 1.18, 2.76);
    animate((t) => {
      const p = phase(t, 0.95, 5.45),
        q = phase(t, 9.52, 12.7);
      const z =
        mix(mix(edge, 37, p), edge * 0.49 - 1, q) +
        0.55 * sin(t * 4 + i * 0.47);
      strip.scale.z = 40 - z;
      strip.position.z = 40 - strip.scale.z / 2;
      spray.position.z = z;
      spray.visible = z < 33;
      crest.position.z = z;
      crest.scale.y = 1.14 + sin(PI * q) * 8.7;
    });
  }
  for (let i = 0; i < 178; i++) {
    const x = random() * 116 - 58,
      z = -11 - random() * 27;
    if (k.clear(x, z, 7) && z < -18) tree(g, x, z, 2 + random() * 4);
  }
  for (const [x, z] of [
    [-49, 11],
    [-27, -5],
    [0, -11],
    [27, -5],
    [49, 11],
  ]) {
    const hamlet = group(g, x, 0, z);
    for (let i = -1; i <= 1; i++)
      if (i && k.clear(x + 7 * i, z + 4, 5.5))
        cottage(hamlet, 7 * i, 4, i ? red : oak, 0.21);
    const fire = group(hamlet);
    (k.fires ??= []).push(fire);
    cylBeacon(fire);
    if (Math.abs(x) > 40) {
      chips(x, z, 1, 12, water);
      animate((t) => {
        const p = phase(t, 11.84, 13.7);
        hamlet.rotation.x = -p * 1.3;
        hamlet.position.y = -5 * p;
        hamlet.visible = p < 1;
      });
    }
  }
  function cylBeacon(h) {
    k.cyl(h, ink, -6, 2.58, -1, 1.8, 5.2, 0.7);
    k.cyl(h, oak, -6, 5.5, -1, 2.1, 1, 1.48);
    for (const d of [-1, 1]) {
      k.beam(h, oak, [-6 + 2 * d, -1, 0], [-6 - d, -1, 5.4], 0.51, 0.57);
      k.beam(h, oak, [-6, -1 + 2 * d, 0], [-6, -1 - d, 5.4], 0.51, 0.57);
    }
    k.cyl(h, gold, -6, 5.97, -1, 4, 0.61);
    k.flag(h, -8, 5.91, -1, red);
    flame(h, -6, 6, -1, 1.9);
    k.glow(h, -6, 6, -1, 13);
    k.glow(h, -6, 0.44, -1, 19);
  }
  for (let i = -4; i <= 4; i++) {
    const b = boat(g, i * 12, 19 + random() * 14, 0.32, 0.82);
    k.cyl(b, oak, 0, 4, 0, 0.31, 5.6);
    k.flag(b, 0, 6.42, 0, i % 2 ? red : teal);
    for (let j = 0; j < 6; j++)
      box(
        b,
        cream,
        1.55 - j * 0.26,
        2.48 + j * 0.57,
        0,
        3.2 - j * 0.5,
        0.64,
        0.55,
      );
    b.rotation.y = random() * PI;
    animate(
      (t) =>
        (b.rotation.z =
          0.72 * phase(t, 2, 5) * (1 - phase(t, 10, 12)) +
          0.1 * sin(3 * t + i)),
    );
  }
  for (let i = 0; i < 38; i++)
    ball(
      g,
      0xbe8857,
      random() * 114 - 57,
      0.12,
      random() * 30 + 9,
      1.4,
      0.44,
      1.13,
    );
  waves(g, 0.48, 57, 0, 38, 110, 3);
}

export function lighthouse(k) {
  const {
    root: g,
    deck,
    box,
    ball,
    cyl,
    disk,
    ring,
    group,
    waves,
    boat,
    cottage,
    animate,
    random,
    beam,
  } = k;
  deck(0x143853);
  waves();
  for (const [j, r, y] of [
    [0, 48, 1],
    [1, 34, 4],
    [2, 16, 8],
  ]) {
    const deck = group(g, 7, 0, -4);
    if (j === 0) k.terrace(deck, 0x917158, 38, 1, 22, 14, 12, 1);
    disk(
      deck,
      j === 0 ? 0x6e696b : j === 1 ? 0x9a7658 : 0xe0b569,
      0,
      y,
      0,
      2 * r,
      r * 1.48,
      y,
      48,
    ).userData.surface = "ground";
    ring(deck, cream, 0, y + 0.08, 0, r - 0.73, 0.017).scale.z =
      (r - 0.73) * 0.74;
    for (let i = 0; i < 48; i++) {
      const a = (i * PI) / 24,
        x = (r - 1.14) * cos(a),
        z = (r - 1.14) * sin(a) * 0.74;
      if (i % 4 === 0) {
        cyl(deck, red, x, y + 0.84, z, 0.78, 1.64);
        ball(deck, "#ffcf76", x, y + 1.87, z, 0.96);
        k.glow(deck, x, y + 2, z, 5);
      } else
        box(deck, 0xd3c2ac, x, y + 0.1, z, r * 0.115, 0.36, 1.54).rotation.y =
          -a - PI / 2;
    }
    if (j === 2) {
      ring(deck, gold, 0, y + 0.05, 0, r - 1.8, 0.031).scale.z =
        (r - 1.8) * 0.74;
      for (const d of [-1, 1]) {
        k.flag(deck, 12 * d, y, 3, red, 1.38);
        for (let i = 0; i < 2; i++)
          ball(
            deck,
            stone,
            (10 + i) * d,
            y + 0.73,
            -3 + sin(i * 3),
            3.1,
            3.6,
            3.73,
          );
      }
    }
    if (j === 2) continue;
    const start = 2 + j * 8;
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8;
      if (
        i % 4 === 0 ||
        !k.clear(7 + (r - 5) * cos(a), -4 + (r - 5) * sin(a) * 0.74, 6)
      )
        continue;
      cottage(
        deck,
        (r - 5) * cos(a),
        (r - 5) * sin(a) * 0.74,
        i % 2 ? red : teal,
        y,
      ).rotation.y = -a;
    }
    animate((t) => {
      const p = phase(t, start, start + 4);
      deck.position.y = -(y + 6) * p;
      deck.rotation.x = 0.09 * sin(p * PI);
    });
  }
  const base = group(g, 7, 8, -11);
  for (let i = 0; i < 4; i++)
    cyl(
      base,
      i % 2 ? red : cream,
      0,
      1.57 + i * 3,
      0,
      7 - 0.86 * i,
      3.04,
      0.86,
    );
  cyl(base, ink, 0, 12, 0, 6, 1);
  cyl(base, "#ffe298", 0, 14, 0, 4, 3.32);
  cyl(base, red, 0, 16.38, 0, 6, 2.33, 0);
  const ray = group(base, 0, 14, 0);
  k.shaft(ray);
  k.ray = ray;
  for (let j = 0; j < 10; j++) {
    const a = (j * PI) / 5;
    cyl(base, oak, 2.1 * cos(a), 14, 2.1 * sin(a), 0.26, 3.69);
    cyl(base, gold, 3.5 * cos(a), 12.49, 3.5 * sin(a), 0.23, 1.9);
  }
  for (const y of [11.6, 13.3, 15.7])
    ring(base, gold, 0, y, 0, y === 15.7 ? 3 : 3.85, 0.17);
  for (const y of [3, 7, 10])
    box(base, "#ffca69", 0, y, 3.65 - y * 0.12, 1.2, 1.5, 0.34);
  cyl(base, gold, 0, 17, 0, 1.35, 2.19, 0);
  ball(base, gold, 0, 18, 0, 1.18);
  k.glow(base, 0, 15, 0, 21, 25);
  k.glow(base, 0, 0.21, 0, 24, 23);
  const dark = group(g, -48, 3, -14);
  k.dark = dark;
  for (let i = 0; i < 16; i++)
    ball(
      dark,
      i % 2 ? 0x17102a : 0x0d0c1a,
      random() * 12 - 6,
      random() * 4,
      random() * 9 - 4.5,
      9,
    );
  for (const d of [-1, 1])
    ball(dark, "#ffcc38", d * 2.2, 7.7, 3.6, 1.5, 2.17, 1.67);
  for (const d of [-1, 1]) k.glow(dark, d * 2.2, 8.23, 3.81, 6, 7);
  for (let i = 0; i < 7; i++) {
    const wisp = ball(dark, 0x392957, 0, 0, 0, 2.23, 2.8, 4.5);
    animate((t) => {
      const a = i * 2 + 0.28 * t;
      wisp.position.set(9 * sin(a), 0.65 + sin(t + i), 8 * cos(a));
      wisp.rotation.y = a + 1.57;
    });
  }
  for (let i = 0; i < 28; i++) {
    const x = random() * 110 - 55,
      z = random() * 72 - 36;
    if ((x - 7) ** 2 + (z + 4) ** 2 < 460) continue;
    boat(g, x, z, 0.02, 0.64, oak).rotation.y = random() * PI;
  }
  for (const [x, z] of [
    [-29, 18],
    [-19, 17],
    [-9, 14],
    [34, -12],
    [45, -16],
  ]) {
    const hull = boat(g, x, z, 0, 1.38);
    hull.rotation.y = -1.25;
    animate((t) => {
      hull.position.y = -4 + 3.36 * phase(t, 10, 13);
    });
  }
  animate((t) => {
    const p = phase(t, 0, 16);
    dark.position.set(-48 + p * 12, 3 + sin(t * 2), -16 + 11 * p);
    dark.scale.setScalar(0.75 + 1.02 * p);
    ray.rotation.y = sin(t * 0.82) * 0.67;
    ray.rotation.z = 0.31;
  });
}

export function roundhouse(k) {
  const {
    root: g,
    deck,
    box,
    ball,
    cyl,
    disk,
    ring,
    group,
    beam,
    cottage,
    animate,
    random,
    chips,
  } = k;
  deck(0x726564);
  for (const d of [-1, 1]) {
    for (const x of [-48, -30, -13, 8, 27, 43]) {
      const signal = group(g, x, 0, d * 24);
      cyl(signal, ink, 0, 2.35, 0, 0.58, 5);
      box(signal, ink, 0, 5, 0, 1.7, 2.81, 1.55);
      ball(signal, "#ff4334", 0, 5.57, 0.87, 0.91);
      ball(signal, "#86ff64", 0, 4.55, 0.87, 0.91);
      k.glow(signal, 0, 5.57, 1, 4.5, 6);
    }
    for (let i = 0; i < 37; i++) {
      const x = -23 + 41 * Math.abs(sin(34.33 * i)),
        z = d * (32 + 4 * sin(i));
      if (k.clear(x, z, 6)) ball(g, ink, x, 0.3, z, 2.4, 1.42, 2);
    }
  }
  function track(m, x, z, angle, len, y) {
    const rails = group(m, x, y, z);
    rails.rotation.y = angle;
    for (let j = -len / 2; j < len / 2; j += 1.86)
      box(rails, oak, j, 0, 0, 0.64, 0.18, 4.65);
    for (const d of [-1, 1])
      box(rails, ink, 0, 0.19, d * 1.43, len, 0.25, 0.36);
  }
  for (const d of [-1, 1]) {
    track(g, 0, d * 28, 0.02, 118, 0.15);
    for (let i = 0; i < 4; i++)
      box(
        g,
        i % 2 ? red : teal,
        (-26 + i * 7) * d,
        1.3,
        d * 28,
        6.34,
        2.5,
        3.5,
      );
    for (let j = -2; j <= 2; j++)
      for (let i = 0; i < 4; i++) {
        const x = d * (31 + i * 7.45),
          z = j * 8.55;
        if (k.clear(x, z, 5.4))
          cottage(g, x, z, (i + j) % 2 ? red : teal, 0, true);
      }
    for (let j = 0; j < 6; j++)
      if (k.clear(j * 16 - 42, d * 36, 5)) cottage(g, j * 16 - 42, d * 36, oak);
  }
  disk(g, ink, 0, 0.25, 0, 35);
  disk(g, stone, 0, 0.32, 0, 33);
  ring(g, oak, 0, 0.35, 0, 15, 0.05);
  for (let i = 0; i < 36; i++) {
    const a = (i * PI) / 18;
    const radial = group(g);
    radial.rotation.y = a;
    box(radial, i % 2 ? maple : oak, 16, 0.43, 0, 2, 0.48, 2.33);
    ball(radial, gold, 16, 0.72, 0, 0.65);
    box(radial, ink, 9, 0.36, 0, 9, 0.06, 0.23);
  }
  ring(g, gold, 0, 0.64, 0, 14.8, 0.035);
  disk(g, teal, 0, 0.43, 0, 13);
  ring(g, gold, 0, 0.49, 0, 11, 0.023);
  const table = group();
  box(table, maple, 0, 0.43, 0, 33, 0.32, 7);
  track(table, 0, 0, 0, 32, 0.64);
  track(g, -38, 0, 0, 43, 0.17);
  track(g, 32, -23, 0.59, 47, 0.16);
  for (let i = -3; i <= 3; i++) {
    const shed = group();
    shed.rotation.y = i * 0.35;
    const block = cottage(shed, 0, -22, red);
    block.scale.set(1.23, 1.48, 2.14);
    box(block, ink, 0, 1.73, 2.28, 3.8, 3.29, 0.16);
    if (i === 3)
      animate((t) => (block.position.y = -9 * phase(t, 10.82, 11.37)));
  }
  const loco = group();
  loco.rotation.y = 0.59;
  box(loco, red, 0, 1.43, 0, 16, 1.2, 5);
  cyl(loco, teal, -2, 3.42, 0, 4.5, 10).rotation.z = PI / 2;
  cyl(loco, ink, -5, 6.23, 0, 1.89, 3.31, 1.46);
  box(loco, teal, 5, 3.56, 0, 5, 5, 5);
  box(loco, red, 5, 6.18, 0, 6, 0.58, 6);
  for (const x of [-6.9, -3, 0, 2.55])
    cyl(loco, gold, x, 3.42, 0, 4.69, 0.41).rotation.z = PI / 2;
  for (const d of [-1, 1])
    box(loco, "#ffaf53", 5, 4.68, d * 2.52, 2.6, 1.83, 0.25);
  for (const x of [-5, -0.66]) cyl(loco, gold, x, 6.32, 0, 2, 0.61);
  k.glow(loco, -7.6, 3.53, 0, 10, 10);
  ball(loco, "#ffce43", -7, 3.26, 0, 1.94);
  for (const d of [-1, 1])
    for (let j = -2; j <= 2; j++)
      cyl(loco, ink, j * 3, 1.32, 2.5 * d, 2.54, 0.79).rotation.x = PI / 2;
  for (let i = 0; i < 17; i++) {
    const puff = ball(g, cream, 0, 0, 0, 3);
    animate((t) => {
      const p = (t * 0.78 + i / 17) % 1;
      puff.visible = t > 9 && t < 15;
      puff.position.set(
        loco.position.x - 4 + p * 7,
        7 + p * 10,
        loco.position.z + 3,
      );
      puff.scale.setScalar(1 + 4 * p);
    });
  }
  chips(20, -12, 3, 11, red, 12, 52);
  animate((t) => {
    table.rotation.y =
      -0.76 * phase(t, 1.2, 5.36) + 0.37 * phase(t, 10.8, 12.88);
    const p = phase(t, 9.43, 13.09);
    loco.visible = t >= 9;
    loco.position.set(49 - 58 * p, 0.55, -34 + 39 * p);
  });
}
