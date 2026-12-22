// All measurements are model-space units. These pieces have no gameplay state.
// Players share a table, so four stones are always present, including in solo.
const gold = 0xf2af46,
  light = 0xffde87,
  oak = 0x562a22,
  ink = 0x392134;
const stones = ["#ff5445", "#f8ca32", "#be89fc", "#32eae5"];
const sides = [-1, 1];
export function clasp({ group, cyl, ball, box }, parent, x, y, z, size = 1) {
  const g = group(parent, x, y, z);
  g.userData.surface = "ignore";
  g.scale.setScalar(size);
  cyl(g, oak, 0, 0, 0, 4.2, 0.31, 1, 8);
  cyl(g, gold, 0, 0.23, 0, 4.15, 0.26, 0.86, 8);
  cyl(g, ink, 0, 0.37, 0, 3.31, 0.15, 1, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      u = Math.sin(a) * 1.13,
      v = -Math.cos(a) * 1.13;
    cyl(g, light, u, 0.49, v, 1.64, 0.23, 1, 8);
    cyl(g, oak, u, 0.62, v, 1.24, 0.13, 1, 8);
    ball(g, stones[i], u, 0.78, v, 1.14, 0.81, 1.14);
    ball(g, "#fffbe7", u - 0.18, 1.12, v + 0.1, 0.28);
  }
  box(g, light, 0, 0.74, 0, 0.78, 0.43, 0.78).rotation.y = Math.PI / 4;
  return g;
}

export function rosette({ group, cyl, box }, g, x, y, z, r) {
  const foot = group(g, x, y, z);
  foot.userData.surface = "ignore";
  foot.scale.setScalar(r);
  cyl(foot, oak, 0, 0, 0, 1.93, 0.058, 1, 16);
  cyl(foot, gold, 0, 0.038, 0, 1.86, 0.046, 1, 16);
  cyl(foot, 0x124653, 0, 0.068, 0, 1.8, 0.03, 1, 16);
  for (let j = 0; j < 8; j++) {
    const a = group(foot);
    a.rotation.y = (j * Math.PI) / 4;
    box(
      a,
      j % 2 ? gold : light,
      0,
      0.091,
      0.653,
      0.353,
      0.063,
      0.36,
    ).rotation.y = 0.7854;
    box(a, 0xb26c2c, 0, 0.129, 0.61, 0.167, 0.024, 0.167).rotation.y = 0.7854;
  }
  return foot;
}

// Compact pieces used on river maps, the inset borders and the studio assembly.
export function joinery(tools) {
  const { group, box, cyl, ball } = tools;
  function window(g, x, y, z, w = 0.48, h = 0.75) {
    box(g, ink, x, y, z, w + 0.18, h + 0.18, 0.14);
    box(g, "#ffbd43", x, y, z + 0.082, w, h, 0.06);
    box(g, "#fff0a6", x, y + 0.12, z + 0.122, w * 0.68, h * 0.36, 0.052);
    box(g, oak, x, y, z + 0.17, 0.075, h, 0.07);
    box(g, gold, x, y - h * 0.53, z + 0.13, w + 0.21, 0.12, 0.18);
  }
  function cottage(g, x, y, z, size, roof, paint = 0xffdea3) {
    const h = group(g, x, y, z);
    h.scale.setScalar(size);
    box(h, oak, 0, 0.22, 0, 3.94, 0.42, 3.12);
    box(h, paint, 0, 1.27, 0, 3.58, 1.95, 2.81);
    box(h, oak, 0, 1.78, 1.42, 3.7, 0.19, 0.21);
    box(h, oak, 0, 0.99, 1.46, 0.84, 1.55, 0.18);
    box(h, gold, 0.22, 0.96, 1.57, 0.13, 0.13, 0.09);
    for (const s of sides) {
      box(h, oak, 1.7 * s, 1.37, 1.4, 0.2, 2.15, 0.24);
      window(h, 1.1 * s, 1.17, 1.46, 0.56, 0.71);
      box(h, roof, 0, 2.92, s * 0.92, 4.23, 0.34, 2.52).rotation.x = s * 0.72;
      box(h, oak, 0, 2.14, s * 1.84, 4.36, 0.2, 0.26);
      box(h, gold, 0, 2.25, s * 1.92, 4.32, 0.09, 0.15);
      for (const q of sides)
        box(h, gold, 2.06 * q, 3.08, s * 0.92, 0.11, 0.15, 2.6).rotation.x =
          s * 0.72;
    }
    box(h, oak, 0, 3.88, 0, 4.48, 0.24, 0.31);
    box(h, paint, -0.45, 2.79, 1.24, 1.09, 1.13, 0.84);
    window(h, -0.45, 2.76, 1.71, 0.6, 0.64);
    for (const s of sides)
      box(h, roof, -0.45 + s * 0.4, 3.32, 1.32, 1.14, 0.18, 1.34).rotation.z =
        -s * 0.64;
    box(h, oak, 1.18, 3.44, -0.68, 0.66, 1.84, 0.66);
    box(h, paint, 1.18, 4.29, -0.68, 0.86, 0.36, 0.86);
    box(h, ink, 1.18, 4.49, -0.68, 0.48, 0.06, 0.48);
    return h;
  }
  function pennant(g, x, y, z, paint) {
    cyl(g, gold, x, y + 0.78, z, 0.125, 1.92, 1, 6);
    ball(g, light, x, y + 1.76, z, 0.38);
    const cloth = group(g, x, y + 1.19, z);
    box(cloth, paint, 0.58, 0, 0, 1.2, 0.77, 0.12);
    for (const side of sides)
      box(cloth, paint, 1.27, side * 0.23, 0, 0.71, 0.29, 0.12).rotation.z =
        0.28 * side;
    box(cloth, light, 0.45, 0, 0.091, 0.37, 0.37, 0.09).rotation.z = 0.7854;
    return cloth;
  }
  function watchtower(g, x, z, stone, roof, trim, style) {
    const h = group(g, x, 0, z);
    const n = style === 1 || style === 5 ? 6 : 10;
    for (const [y, w, l, c] of [
      [0.2, 2.6, 0.42, oak],
      [0.51, 2.58, 0.24, gold],
      [1.54, 2.24, 1.9, stone],
      [2.56, 2.48, 0.24, trim],
      [2.82, 2.77, 0.38, stone],
      [3.12, 2.95, 0.22, ink],
    ])
      cyl(h, c, 0, y, 0, w, l, 1, n);
    for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const face = group(h);
      face.rotation.y = angle;
      window(face, 0, 1.61, 1.09, 0.26, 0.88);
      box(face, trim, 0, 3.14, 1.29, 0.59, 0.63, 0.41);
    }
    if ([1, 5, 7].includes(style)) {
      for (const side of sides) {
        cyl(h, roof, side * 0.75, 3.89, 0, 0.82, 2.13, 0, 5).rotation.z =
          -side * 0.24;
      }
      ball(h, trim, 0, 3.83, 0, 1.35, 1.87, 1.35);
      cyl(h, trim, 0, 3.23, 0, 2.1, 0.17, 1, 8);
    } else {
      for (const [j, w] of [3.07, 2.3, 1.53].entries()) {
        const top = style === 4 ? 4 : n;
        cyl(
          h,
          j === 2 && style === 2 ? 0xe6fbff : roof,
          0,
          3.61 + j * 0.59,
          0,
          w,
          0.95,
          j === 2 ? 0 : 0.47,
          top,
        );
        cyl(h, j === 1 ? gold : trim, 0, 3.19 + j * 0.59, 0, w, 0.105, 1, top);
      }
      ball(h, gold, 0, 5.26, 0, 0.34);
    }
    return h;
  }
  function arch(g, stone, trim) {
    // The negative space between the voussoirs stays open for marching units.
    for (const dir of [0, Math.PI]) {
      const front = group(g);
      front.rotation.y = dir;
      for (let i = -4; i <= 4; i++) {
        const a = (i * Math.PI) / 9;
        box(
          front,
          i === 0 ? light : i % 2 ? stone : trim,
          1.52 * Math.sin(a),
          1.36 + 1.48 * Math.cos(a),
          0.92,
          0.55,
          i === 0 ? 0.7 : 0.46,
          0.36,
        ).rotation.z = -a;
      }
      for (const d of sides)
        box(front, gold, d * 1.5, 0.7, 0.92, 0.32, 1.41, 0.32);
    }
  }
  return { cottage, window, watchtower, arch, pennant };
}

// Open lantern posts frame a spawn from either bank, with no lintel over it.
export function waygate(
  { group, box, cyl, ball },
  parent,
  [[x, z], [u, v]],
  y,
  roof,
) {
  const gate = group(parent, x, y, z);
  gate.rotation.y = Math.atan2(u - x, v - z);
  gate.userData.surface = "ignore";
  for (const side of sides) {
    const post = group(gate, side * 2.16, 0, -0.55);
    cyl(post, oak, 0, 0.04, 0, 1.36, 0.67, 0.78, 6);
    cyl(post, gold, 0, 0.43, 0, 1.16, 0.19, 1, 6);
    cyl(post, 0xad3528, 0, 1.28, 0, 0.76, 1.59, 0.85, 6);
    cyl(post, oak, 0, 2.11, 0, 1.14, 0.24, 1, 6);
    cyl(post, "#ff9b2b", 0, 2.67, 0, 0.94, 0.97, 1, 6);
    box(post, "#fff597", 0, 2.67, 0, 0.44, 0.7, 0.96);
    cyl(post, light, 0, 3.15, 0, 1.52, 0.18, 1, 6);
    cyl(post, roof, 0, 3.56, 0, 1.64, 0.73, 0.16, 6);
    ball(post, gold, 0, 4.02, 0, 0.42);
    box(post, 0xb52e22, side * 0.64, 1.61, 0, 0.78, 1.19, 0.19);
    box(post, gold, side * 0.64, 1.14, 0, 0.79, 0.13, 0.22);
  }
  return gate;
}
