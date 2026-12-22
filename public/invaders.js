// Marchers, runners and casters belong to the same carved army. Each
// carries its threat above the shoulders, visible even from the rear.
const dark = 0x281829,
  gold = 0xf0b354,
  oak = 0x64372b,
  amber = 0xed9e3e,
  ivory = 0xffe8ae;
const sides = [-1, 1];
export function army({ group, ball, box, cyl, gem, cut }) {
  function face(g, y, z, w, eyes = "#fff1a5") {
    const mask = group(g, 0, y, z);
    mask.scale.setScalar(w);
    ball(mask, dark, 0, 0, 0, 1, 0.73, 0.58);
    for (const d of sides) {
      ball(
        mask,
        eyes,
        d * 0.203,
        0.056,
        0.238,
        0.262,
        0.176,
        0.125,
      ).rotation.z = d * 0.43;
      box(
        mask,
        amber,
        d * 0.233,
        0.194,
        0.218,
        0.527,
        0.086,
        0.163,
      ).rotation.z = d * 0.38;
    }
    ball(mask, oak, 0, -0.184, 0.229, 0.539, 0.276, 0.239);
  }
  function feet(g, r, size) {
    g.userData.feet = sides.map((side) => {
      const foot = group(g, side * r, 0.18, 0);
      foot.userData = { side, rest: 0 };
      ball(foot, dark, 0, 0.025, 0.067, size, 0.41, size * 1.41);
      cyl(foot, oak, 0, 0.21, 0, size * 0.84, 0.24);
      return foot;
    });
  }
  function token(g, paint, x, y, z, size) {
    for (const d of [-1, 0, 1])
      gem(
        g,
        paint,
        x + d * size * 0.31,
        y - Math.abs(d) * size * 0.14,
        z,
        size * 0.223,
        size * (d ? 0.65 : 0.88),
        size * 0.177,
      ).rotation.z = -d * 0.72;
  }
  function horns(head) {
    cut(head, "horns", (sweep) => {
      for (const s of sides)
        sweep(
          ivory,
          [
            [s * 0.42, 0.04, 0, 0.17],
            [s * 0.71, 0.12, 0, 0.196],
            [s * 0.89, 0.32, -0.04, 0.14],
            [s * 0.91, 0.59, -0.14, 0.028],
          ],
          6,
          [0, 0, 1],
        );
    });
  }
  function scramble(g, rabbit) {
    const rig = g.userData,
      c = rabbit ? 0xe57d13 : 0xc93612;
    const back = group(g, 0, 0.59, 0);
    ball(back, c, 0, 0, 0, 0.89, 0.81, 1.58);
    const legs = (rig.legs = []);
    for (const d of sides)
      for (const s of sides) {
        const leg = group(back, s * 0.308, 0.02, d * 0.44);
        leg.userData = { side: s, front: d };
        legs.push(leg);
        ball(leg, c, 0, -0.16, 0, d === 1 ? 0.32 : 0.426, 0.589, 0.433);
        ball(leg, oak, 0, -0.429, 0.044, 0.26, 0.345, 0.443);
      }
    const head = (rig.snout = group(back, 0, rabbit ? 0.453 : 0.255, 0.764));
    ball(head, c, 0, 0, 0, 1.21, 1.03, 1.18);
    face(head, -0.05, 0.424, 0.918);
    token(head, ivory, 0, 0.34, 0.437, 0.413);
    if (rabbit) {
      const ears = (rig.ears = group(head, 0, 0.29, -0.09));
      cut(ears, "swept ears", (sweep) => {
        for (const d of sides) {
          sweep(
            c,
            [
              [d * 0.22, 0, 0, 0.121, 0.135],
              [d * 0.37, 0.251, -0.474, 0.27, 0.158],
              [d * 0.52, 0.37, -0.914, 0.262, 0.136],
              [d * 0.72, 0.53, -1.58, 0.023, 0.023],
            ],
            7,
          );
          sweep(
            ivory,
            [
              [d * 0.29, 0.161, -0.21, 0.046, 0.025],
              [d * 0.397, 0.361, -0.55, 0.173, 0.067],
              [d * 0.54, 0.469, -0.99, 0.136, 0.048],
              [d * 0.66, 0.536, -1.382, 0.016, 0.011],
            ],
            6,
          );
        }
      });
      const scarf = (rig.scarf = group(back, 0, 0.282, 0.235));
      ball(scarf, 0xcf2413, 0, 0, 0, 1.23, 0.421, 0.869);
      cut(scarf, "streamers", (sweep) => {
        for (const d of sides)
          sweep(
            0xc82215,
            [
              [d * 0.34, 0, 0, 0.149, 0.07],
              [d * 0.49, 0.09, -0.52, 0.165, 0.07],
              [d * 0.66, 0.18, -1.12, 0.156, 0.071],
              [d * 0.854, 0.096, -1.69 + d * 0.13, 0.174, 0.07],
              [d * 0.874, 0.103, -1.78 + d * 0.13, 0.18, 0.069, amber],
            ],
            5,
          );
      });
      rig.perform = (t, load, hit, gait, phase, weight) => {
        // Both rear feet drive the run. The forefeet reach forward just
        // before landing and the ears trail the head through the rebound.
        const drive = Math.sin(phase) * weight;
        const arc = Math.max(0, -Math.cos(phase)) * weight;
        back.position.y = 0.59 + 0.227 * arc;
        back.rotation.x = 0.16 * drive - 0.16 * weight;
        for (const leg of legs) {
          const { front, side } = leg.userData;
          leg.rotation.x = -front * (0.15 + 0.91 * drive) + side * 0.14 * gait;
        }
        ears.rotation.x = -0.19 * drive + 0.12 * arc;
        head.rotation.x = 0.1 * drive + 0.34 * hit;
        scarf.rotation.y = 0.182 * gait;
        scarf.rotation.x = 0.14 * arc;
      };
    } else {
      for (const d of sides) {
        gem(head, amber, d * 0.578, 0.185, 0, 0.44, 0.802, 0.321).rotation.z =
          -d * 0.98;
        gem(
          head,
          oak,
          d * 0.606,
          0.205,
          0.068,
          0.237,
          0.479,
          0.277,
        ).rotation.z = -d * 0.98;
      }
      const pack = (rig.bomb = group(back, 0, 0.84, -0.317));
      ball(pack, 0x342335, 0, 0, 0, 1.751, 1.743, 1.726);
      const mark = group(pack, 0, 0.633, 0.551);
      mark.rotation.x = -0.84;
      ball(mark, ivory, 0, 0, 0, 0.64, 0.469, 0.125);
      box(mark, ivory, 0, -0.199, 0, 0.399, 0.191, 0.142);
      for (const d of sides)
        box(mark, dark, d * 0.145, 0, 0.07, 0.16, 0.116, 0.046).rotation.z =
          d * 0.39;
      cut(pack, "rope and fuse", (sweep) => {
        for (const d of sides)
          sweep(
            amber,
            Array.from({ length: 13 }, (_, i) => {
              const a = (i * Math.PI) / 6;
              return [
                d * 0.48,
                0.668 * Math.sin(a),
                0.668 * Math.cos(a),
                0.063,
              ];
            }),
            5,
          );
        sweep(
          amber,
          [
            [0, 0.71, 0, 0.23],
            [0, 0.94, -0.075, 0.22],
            [0, 1, -0.094, 0.067, 0.067, oak],
            [0.059, 1.156, -0.094, 0.073],
            [0.243, 1.24, -0.094, 0.057],
          ],
          7,
        );
      });
      const flame = gem(pack, "#ff6417", 0.352, 1.31, -0.09, 0.37, 0.7, 0.37);
      flame.rotation.z = -0.91;
      gem(pack, "#fff575", 0.344, 1.331, 0.013, 0.2, 0.492, 0.291).rotation.z =
        -0.91;
      rig.perform = (t, l, h, gait) => {
        for (const leg of legs)
          leg.rotation.x =
            -0.31 * leg.userData.front +
            0.71 * leg.userData.side * leg.userData.front * gait;
        pack.rotation.z = -0.132 * gait;
        pack.rotation.x = 0.24 * l - 0.21 * h;
        head.rotation.x = -0.12 * gait + 0.36 * h;
        flame.scale.y = 0.69 + 0.186 * Math.sin(t * 0.039);
      };
    }
  }
  function brute(g) {
    const rig = g.userData;
    feet(g, 0.42, 0.588);
    ball(g, 0x873130, 0, 1, 0, 1.864, 1.554, 1.465);
    cyl(g, oak, 0, 0.64, 0, 1.57, 0.191);
    box(g, amber, 0, 0.676, 0.754, 0.294, 0.295, 0.113).rotation.z = 0.785;
    ball(g, oak, 0, 1.58, 0.323, 1.26, 1.14, 1.143);
    face(g, 1.593, 0.726, 1.06);
    const arms = (rig.gauntlets = []);
    const armor = (rig.shell = group(g));
    cut(armor, "blue plate", (sweep) => {
      const blue = 0x235dae,
        edge = 0x6dd8ff;
      sweep(
        blue,
        [
          [0, 0.71, 0, 0.898, 0.77],
          [0, 0.853, 0, 0.94, 0.826, edge],
          [0, 1.403, 0, 1.07, 0.85],
          [0, 1.66, 0, 0.75, 0.65],
        ],
        9,
      );
      sweep(
        blue,
        [
          [0, 1.722, 0.32, 0.744, 0.718],
          [0, 1.851, 0.32, 0.743, 0.725, edge],
          [0, 2.11, 0.289, 0.596, 0.617],
          [0, 2.218, 0.275, 0.25, 0.32],
        ],
        9,
      );
      sweep(
        edge,
        [
          [0, 1.834, 0.991, 0.085],
          [0, 2.129, 0.786, 0.121],
          [0, 2.332, 0.36, 0.119],
          [0, 2.245, -0.18, 0.11],
          [0, 1.961, -0.449, 0.05],
        ],
        5,
      );
      for (const s of sides) {
        sweep(
          0x367df0,
          [
            [s * 1.08, 1.214, 0, 0.544, 0.739],
            [s * 1.08, 1.349, 0, 0.557, 0.751, edge],
            [s * 0.98, 1.73, 0, 0.498, 0.684],
            [s * 0.839, 1.938, 0, 0.26, 0.37],
          ],
          7,
        );
        sweep(
          amber,
          [
            [s * 0.997, 1.79, 0.128, 0.107],
            [s * 0.997, 2.017, 0.128, 0.098],
          ],
          6,
        );
      }
    });
    token(armor, ivory, 0, 1.141, 0.804, 0.698);
    for (const s of sides) {
      const arm = group(g, s * 1.058, 1.34, 0);
      arms.push(arm);
      ball(arm, oak, 0, -0.279, 0.217, 0.757, 0.956, 0.752);
      const fist = group(arm, 0, -0.63, 0.556);
      fist.rotation.x = -0.697;
      cyl(fist, amber, 0, 0.177, 0, 0.99, 0.178);
      ball(fist, 0x542c22, 0, -0.16, 0, 1.021, 0.945, 1.056);
      for (const d of [-1, 0, 1])
        gem(
          fist,
          amber,
          d * 0.284,
          -0.187,
          d ? 0.411 : 0.51,
          0.189,
          0.202,
          0.183,
        );
    }
    rig.perform = (t, l, h, gait) => {
      arms.forEach(
        (a, i) =>
          (a.rotation.x = (i ? 1 : -1) * 0.32 * gait - 1.291 * l - 0.34 * h),
      );
      armor.position.y = 0.04 * Math.abs(gait) - 0.077 * h;
    };
  }
  function wyvern(g) {
    const rig = g.userData,
      teal = 0x087780;
    ball(g, teal, 0, 1, 0, 0.96, 0.92, 1.845);
    const neck = group(g, 0, 1, 0.29);
    cut(neck, "wyvern neck", (sweep) => {
      sweep(
        teal,
        [
          [0, -0.014, 0, 0.45],
          [0, 0.24, 0.315, 0.337],
          [0, 0.635, 0.657, 0.259],
        ],
        7,
      );
      for (const d of sides)
        sweep(
          ivory,
          [
            [0.245 * d, 0.704, 0.677, 0.119],
            [0.396 * d, 0.951, 0.356, 0.1],
            [0.564 * d, 1.19, 0.026, 0.014],
          ],
          5,
        );
    });
    ball(neck, teal, 0, 0.636, 0.726, 1.03, 0.72, 1.151);
    face(neck, 0.65, 1.157, 0.743);
    gem(neck, amber, 0, 0.548, 1.407, 0.551, 0.418, 0.79);
    const tail = (rig.tail = group(g, 0, 0.941, -0.51));
    cut(tail, "barbed tail", (sweep) => {
      sweep(
        teal,
        [
          [0, 0, 0, 0.32],
          [0, -0.213, -0.559, 0.226],
          [0, -0.214, -1.162, 0.109],
          [0, 0.071, -1.619, 0.065],
          [0, 0.127, -1.79, 0.239, 0.169, amber],
          [0, 0.231, -2.167, 0.016, 0.022, amber],
        ],
        6,
      );
    });
    for (const s of sides)
      gem(g, amber, s * 0.342, 0.599, -0.096, 0.263, 0.552, 0.39).rotation.x =
        0.677;
    rig.wings = sides.map((s) => {
      const joint = group(g, s * 0.31, 1.1, 0);
      const web = group(joint);
      web.rotation.z = s * 0.163;
      cut(web, "wyvern sail", (sweep) => {
        const up = [0, 1, 0];
        // Each section meets the leading edge at the same height. The
        // alternating widths leave a scalloped trailing edge between ribs.
        sweep(
          0x15848e,
          [
            [0, 0, -0.078, 0.097, 0.23],
            [0.34, 0.16, -0.361, 0.111, 0.744],
            [0.61, 0.3, -0.11, 0.122, 0.607],
            [0.845, 0.391, -0.371, 0.096, 0.913],
            [1.159, 0.51, -0.027, 0.087, 0.568],
            [1.516, 0.572, -0.276, 0.074, 0.817],
            [1.718, 0.59, 0.072, 0.064, 0.465],
            [2.047, 0.591, 0.18, 0.039, 0.366],
          ],
          6,
          up,
        );
        sweep(
          amber,
          [
            [0, 0, 0.175, 0.103],
            [0.739, 0.391, 0.532, 0.099],
            [1.396, 0.572, 0.551, 0.076],
            [2.11, 0.635, 0.51, 0.028],
          ],
          5,
          up,
        );
        for (const n of [0, 1])
          sweep(
            amber,
            [
              [0.809, 0.465, 0.441, 0.056],
              [0.84 + n * 0.35, 0.512, -0.231, 0.05],
              [0.85 + n * 0.661, 0.467 + n * 0.16, -1.083, 0.028],
            ],
            5,
          );
      }).scale.x = s;
      gem(joint, amber, s * 0.821, 0.499, 0.483, 0.245, 0.393, 0.251);
      return joint;
    });
    rig.perform = (t, l, h, gait) => {
      tail.rotation.y = 0.379 * gait;
      tail.rotation.x = 0.23 * Math.sin(t * 0.013);
      neck.rotation.x = 0.1 * Math.sin(t * 0.013) - 0.33 * l + 0.479 * h;
    };
  }
  function ghost(g, hex) {
    const rig = g.userData,
      paint = hex ? 0xb02668 : 0x6bbbd9;
    const robe = group(g, 0, 1, 0);
    const head = group(g, 0, 1.359, 0.178);
    ball(head, paint, 0, 0, 0, 1.321, 1.173, 1.163);
    face(head, 0.01, 0.424, 1.018, hex ? "#ffbdee" : "#c5ffff");
    for (const d of [-1, 0, 1]) {
      const hem = gem(
        robe,
        paint,
        d * 0.346,
        -0.31,
        -0.311,
        0.724,
        1.696,
        1.016,
      );
      hem.rotation.x = hex ? 0.29 : 0.973;
      hem.rotation.z = d * 0.203;
    }
    const arms = sides.map((d) => {
      const arm = group(g, 0.41 * d, 1, 0);
      ball(arm, paint, 0.275 * d, -0.058, 0.214, 0.66, 0.69, 0.653);
      ball(arm, hex ? oak : ivory, 0.547 * d, -0.012, 0.43, 0.36, 0.305, 0.454);
      return arm;
    });
    if (hex) {
      horns(head);
      const seal = (rig.seal = group(g, 0, 1.68, -0.522));
      for (let i = 0; i < 6; i++) {
        const edge = group(seal);
        edge.rotation.z = (i * Math.PI) / 3;
        box(edge, "#ff9ec9", 0, 1.051, 0, 1.243, 0.092, 0.133);
        gem(edge, 0xfe3082, 0.603, 1.049, 0, 0.465, 0.54, 0.374);
      }
      gem(g, gold, 0, 0.619, 0.32, 0.44, 1.22, 0.286);
      rig.perform = (t, l, h) => {
        seal.rotation.z = 0.17 * Math.sin(t * 0.002) + 0.55 * l;
        seal.scale.setScalar(1 + 0.214 * l - 0.164 * h);
        arms.forEach(
          (a, i) =>
            (a.rotation.z =
              sides[i] * (0.163 * Math.sin(t * 0.004) + 0.79 * l - 0.39 * h)),
        );
      };
    } else {
      cut(head, "winding hood", (sweep) =>
        sweep(0x86dfff, [
          [0, 0.18, 0, 0.711, 0.659],
          [0, 0.334, 0, 0.682, 0.623, ivory],
          [0, 0.597, -0.193, 0.49, 0.489],
          [0, 0.667, -0.596, 0.258, 0.272],
          [0, 0.46, -0.977, 0.066, 0.062],
        ]),
      );
      for (const [i, d] of sides.entries()) {
        arms[i].rotation.y = -d * 0.81;
        for (const j of [-1, 0, 1])
          gem(
            arms[i],
            ivory,
            d * (0.68 + j * 0.069),
            -0.079,
            0.578 - j * 0.077,
            0.119,
            0.351,
            0.137,
          ).rotation.x = -0.75;
      }
      rig.perform = (t, l, h) => {
        robe.rotation.z = 0.28 * Math.sin(t * 0.005);
        arms.forEach(
          (a, i) =>
            (a.rotation.x =
              sides[i] * 0.249 * Math.sin(t * 0.005) - 0.414 * l + 0.31 * h),
        );
      };
    }
  }
  function march(g, k) {
    const rig = g.userData;
    const grunt = k === 0,
      healer = k === 5,
      mage = k === 8;
    const paint = grunt
      ? 0x7938ac
      : healer
        ? 0x288640
        : mage
          ? 0x59348f
          : 0xc5331e;
    feet(g, 0.276, 0.406);
    const head = group(g, 0, 1.464, 0.085);
    ball(head, paint, 0, 0, 0, 1.351, 1.149, 1.236);
    face(head, -0.036, mage ? 0.58 : 0.46, 0.986);
    if (healer || mage) {
      cyl(g, paint, 0, 0.817, 0, 1.39, 1.105, 0.64);
      cyl(g, amber, 0, 0.343, 0, 1.346, 0.098);
    } else ball(g, paint, 0, 0.78, 0, 1.168, 1.184, 0.97);
    cyl(g, oak, 0, 0.649, 0, 1.071, 0.142);
    box(g, amber, 0, 0.63, 0.505, 0.189, 0.19, 0.119).rotation.z = 0.785;
    const arms = sides.map((d) => {
      const a = group(g, d * 0.496, 1.039, 0);
      ball(a, paint, 0.086 * d, -0.086, 0.17, 0.484, 0.507, 0.621);
      ball(a, oak, d * 0.168, -0.217, 0.422, 0.362, 0.43, 0.416);
      return a;
    });
    const [left, right] = arms;
    let operate;
    if (grunt) {
      horns(head);
      const shield = group(left, -0.169, -0.239, 0.536);
      shield.rotation.x = Math.PI / 2;
      cyl(shield, amber, 0, 0, 0, 1.046, 0.148);
      cyl(shield, oak, 0, 0.087, 0, 0.821, 0.092);
      gem(shield, ivory, 0, 0.16, 0, 0.35, 0.146, 0.559);
      const blade = group(right, 0.173, -0.244, 0.442);
      cyl(blade, oak, 0, 0.29, 0, 0.147, 1.247);
      box(blade, 0x76697f, 0, 0.81, 0.029, 0.185, 0.721, 0.489);
      box(blade, ivory, 0, 0.836, 0.278, 0.194, 0.814, 0.124).rotation.x =
        0.113;
      box(blade, amber, 0, 0.392, 0, 0.237, 0.127, 0.376);
      operate = (t, l, h, gait) => {
        right.rotation.x = 0.38 * gait - 1.158 * l + 0.89 * h;
        left.position.z = 0.24 * l - 0.106 * h - 0.106 * gait;
      };
    } else if (healer || mage) {
      const hat = group(head, 0, 0.175, 0);
      cut(hat, mage ? "bent hat" : "leaf hood", (sweep) => {
        sweep(
          paint,
          [
            [0, 0, 0, 0.68, 0.69],
            [0, 0.11, 0, 0.69, 0.68, amber],
            [0, 0.656, -0.057, 0.422, 0.425],
            [0, 0.962, -0.173, 0.261, 0.246],
            [0.072, 1.09, -0.421, 0.174, 0.138],
            [0.189, 0.926, -0.778, 0.037, 0.037],
          ],
          8,
        );
      });
      if (healer) {
        gem(
          hat,
          0x57b845,
          0.184,
          0.876,
          -0.782,
          0.41,
          0.887,
          0.425,
        ).rotation.x = 0.83;
        box(left, oak, -0.196, -0.229, 0.007, 0.547, 0.656, 0.619);
        box(left, amber, -0.206, -0.141, 0.321, 0.563, 0.124, 0.104);
        cyl(right, oak, 0.174, 0.223, 0.44, 0.14, 1.984);
        for (const a of [0, Math.PI / 2])
          box(
            right,
            "#bbff9a",
            0.174,
            1.198,
            0.44,
            0.327,
            1.253,
            0.299,
          ).rotation.z = a;
        gem(right, amber, 0.174, 1.198, 0.627, 0.394, 0.39, 0.186);
        operate = (t, l, h) => {
          right.rotation.x = -0.31 * l + 0.46 * h;
          right.position.y = 1.139 + 0.145 * Math.sin(t * 0.005) + 0.31 * l;
        };
      } else {
        cyl(hat, paint, 0, 0.07, 0, 1.893, 0.23, 0.64);
        cyl(hat, amber, 0, -0.06, 0, 1.901, 0.069);
        const orb = (rig.crystal = group(g, 0, 0.977, 1.001));
        gem(orb, "#ff8c16", 0, 0, 0, 0.782, 1.271, 0.782);
        for (const d of sides)
          gem(
            orb,
            0xffc048,
            0.36 * d,
            -0.104,
            0,
            0.314,
            0.743,
            0.39,
          ).rotation.z = -d * 0.346;
        operate = (t, l, h) => {
          orb.rotation.y = t * 0.002;
          orb.position.y = 0.977 + 0.828 * l;
          orb.position.z = 1.001 + 0.603 * h;
          for (const [i, arm] of arms.entries()) {
            arm.rotation.y = -sides[i] * 0.672;
            arm.position.y = 1.108 + 0.474 * l;
            arm.position.z = 0.389 + 0.541 * h;
          }
        };
      }
    } else {
      const pole = group(left, -0.166, -0.196, 0.44);
      cyl(pole, oak, 0, 0.842, 0, 0.156, 2.861);
      gem(pole, amber, 0, 2.31, 0, 0.389, 0.605, 0.389);
      const flag = (rig.flag = group(pole, 0, 1.599, 0));
      cut(flag, "forked banner", (sweep) => {
        for (const d of sides)
          sweep(
            0xd42a19,
            [
              [0, d * 0.235, 0, 0.302, 0.095],
              [-0.702, d * 0.235, 0.134, 0.273, 0.079],
              [-1.304, d * 0.26, 0.051, 0.239, 0.062],
              [-1.836, d * 0.458, -0.08, 0.044, 0.041],
            ],
            6,
            [0, 1, 0],
          );
      });
      for (const d of sides)
        for (const s of sides)
          box(
            flag,
            0xffcd47,
            -0.719,
            d * 0.161,
            s * 0.097 + 0.141,
            0.14,
            0.487,
            0.083,
          ).rotation.z = -d * 0.775;
      cut(head, "crested helmet", (sweep) => {
        sweep(amber, [
          [0, 0.167, 0, 0.751, 0.749],
          [0, 0.426, 0, 0.567, 0.567],
          [0, 0.593, 0, 0.221, 0.221],
        ]);
        sweep(
          0xe62d19,
          [
            [0, 0.391, 0.39, 0.108, 0.21],
            [0, 0.706, 0.177, 0.17, 0.278],
            [0, 0.718, -0.282, 0.183, 0.262],
            [0, 0.544, -0.683, 0.114, 0.175],
          ],
          6,
        );
      });
      operate = (t, l, h, gait) => {
        flag.rotation.y = -0.338 + 0.256 * gait;
        pole.rotation.z = 0.092 * gait;
      };
    }
    rig.perform = (t, l, h, gait) => {
      left.rotation.x = 0.381 * gait;
      right.rotation.x = -0.381 * gait;
      head.rotation.y = -0.103 * gait;
      operate(t, l, h, gait);
    };
    rig.perform(0, 0, 0, 0);
  }
  return (g, k) => {
    if (k === 1 || k === 4) return scramble(g, k === 1);
    if (k === 2) return brute(g);
    if (k === 6 || k === 11) return ghost(g, k === 11);
    if (k === 7) return wyvern(g);
    return march(g, k);
  };
}
