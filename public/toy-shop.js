// One rig per defense. World +Z is the firing direction, +Y is up.
// Guides and real defenses call the same builders. Only the latter animate.
const cream = 0xffe6ac,
  maple = 0xf0b35e,
  brass = 0xc87a2a,
  walnut = 0x763820,
  bark = 0x492623,
  iron = 0x302639,
  steel = 0x535268;
const sides = [-1, 1],
  tau = 2 * Math.PI;
const kits = [
  0x315837, // fletching and leafwork
  0x125354, // enamel and steel
  0x47215e, // amethyst
  0x18685f, // jade
  0x2d365d, // bone and indigo
  0x83351e, // copper
];

export function toyShop({ box, ball, cyl, gem, group, ring }) {
  function band(g, y, width, col = maple, h = 0.11, n = 10) {
    return cyl(g, col, 0, y, 0, width, h, 1, n);
  }
  function radials(g, count, make, start = 0) {
    for (let i = 0; i < count; i++) {
      const part = group(g);
      part.rotation.y = start + (i * tau) / count;
      make(part, i);
    }
  }
  function diamond(g, x, y, z, d, c = cream) {
    box(g, c, x, y, z, d, d, 0.06).rotation.z = Math.PI / 4;
  }
  function wheel(g, x, y, z, d) {
    cyl(g, bark, x, y, z, d, 0.23, 1, 10).rotation.z = Math.PI / 2;
    cyl(g, brass, x, y, z, d * 0.81, 0.26, 1, 10).rotation.z = Math.PI / 2;
    cyl(g, maple, x, y, z, d * 0.34, 0.32).rotation.z = Math.PI / 2;
  }
  function bolt(g, x, y, z, paint, length = 1.48) {
    box(g, cream, x, y, z, 0.09, 0.1, length);
    gem(g, maple, x, y, z + length / 2, 0.35, 0.25, 0.64);
    for (const side of sides)
      box(
        g,
        paint,
        x + side * 0.075,
        y,
        z - length * 0.45,
        0.14,
        0.18,
        0.39,
      ).rotation.y = side * 0.35;
  }
  function base(g, c, n = 10) {
    cyl(g, bark, 0, 0.13, 0, 2.01, 0.24, 0.94, n);
    band(g, 0.19, 1.99, maple, 0.08, n);
    band(g, 0.3, 1.88, c, 0.18, n);
    band(g, 0.4, 1.72, walnut, 0.07, n);
  }
  function mount(g, c, h) {
    cyl(g, c, 0, 0.4 + h / 2, 0, 1.25, h, 0.7, 8);
    band(g, 0.51, 1.27, brass);
    band(g, 0.38 + h, 1.19, maple, 0.14);
  }

  // A perch holds a single tall recurve. The siege weapon is a wide
  // horizontal crossbow with a sliding carriage and double rails.
  function bow(g, heavy, c) {
    mount(g, c, heavy ? 0.49 : 0.92);
    const cradle = group(g, 0, heavy ? 1.26 : 1.67, 0);
    const bow = group(cradle, 0, 0, 0.42);
    if (!heavy) bow.rotation.z = -0.88;
    const reach = heavy ? 1.42 : 1.22;
    box(
      cradle,
      heavy ? iron : walnut,
      0,
      -0.1,
      0,
      heavy ? 0.61 : 0.28,
      0.3,
      heavy ? 2.61 : 1.36,
    );
    for (const side of sides) {
      if (heavy) {
        box(cradle, maple, 0.24 * side, 0.07, -0.04, 0.11, 0.14, 2.38);
        wheel(g, 0.76 * side, 0.78, 0.1, 1.16);
        box(cradle, c, side * 0.45, -0.2, -0.62, 0.25, 0.52, 0.59);
      }
    }
    const shaft = group(bow, 0, 0, -0.43);
    bolt(
      shaft,
      0,
      heavy ? 0.153 : 0.08,
      heavy ? 1.09 : 0.91,
      heavy ? c : 0xc32b17,
      heavy ? 2.18 : 1.82,
    );
    g.userData.bow = { cradle, shaft, bow };
    const arms = (g.userData.bow.arms = sides.map((side) => {
      const limb = group(bow);
      box(
        limb,
        heavy ? c : walnut,
        side * reach * 0.42,
        0,
        0,
        reach * 0.91,
        heavy ? 0.38 : 0.18,
        heavy ? 0.38 : 0.17,
      );
      box(
        limb,
        maple,
        side * reach * 0.88,
        0,
        0.05,
        reach * 0.31,
        heavy ? 0.39 : 0.18,
        0.2,
      ).rotation.y = -side * 0.39;
      box(limb, cream, side * reach, 0, 0.12, 0.17, 0.21, 0.21);
      if (heavy) box(limb, brass, side * 0.45, 0, 0, 0.16, 0.44, 0.42);
      const cord = box(bow, cream, 0, 0, 0, 1, 0.045, 0.045);
      return { side, limb, cord };
    }));
    const move = (g.userData.drive = ({ load, strike, spent }) => {
      const pull = 0.43 + 0.77 * load - 0.31 * strike;
      cradle.position.z = -strike * (heavy ? 0.45 : 0.18);
      shaft.visible = !spent;
      shaft.position.z = -pull;
      for (const { side, limb, cord } of arms) {
        const a = 0.31 + 0.35 * load - 0.18 * strike;
        limb.rotation.y = side * a;
        const dx = side * (reach * Math.cos(a) + 0.12 * Math.sin(a));
        const dz = 0.12 * Math.cos(a) - reach * Math.sin(a);
        cord.position.set(dx / 2, 0, (dz - pull) / 2);
        cord.rotation.y = -side * Math.atan2(dz + pull, Math.abs(dx));
        cord.scale.x = Math.hypot(dx, dz + pull);
      }
    });
    move({ load: 0, strike: 0 });
  }

  function ranger(g, k, c) {
    if (k === 0) return bow(g, false, c);
    if (k === 1) {
      mount(g, c, 0.52);
      const rack = group(g, 0, 1.12, 0);
      cyl(rack, walnut, 0, 0, 0, 1.94, 0.28);
      const shots = [];
      for (const i of [-1, 0, 1]) {
        const rail = group(rack);
        rail.rotation.y = i * 0.62;
        box(rail, c, 0, 0.22, 0.46, 0.41, 0.22, 1.85);
        box(rail, maple, 0, 0.29, 0.94, 0.86, 0.14, 0.15);
        const arrow = group(rail, 0, 0.42, 0.56);
        bolt(arrow, 0, 0, 0, 0xe23819, 1.83);
        shots.push(arrow);
      }
      g.userData.drive = ({ load, strike, spent }) => {
        rack.rotation.x = -0.17 * load + 0.15 * strike;
        for (const shot of shots) {
          shot.position.z = 0.56 - 0.52 * load;
          shot.visible = !spent;
        }
      };
    } else if (k === 2) {
      // A concealed lookout under a skirt of overlapping leaves.
      cyl(g, walnut, 0, 0.96, 0, 1.38, 1.15, 0.82);
      band(g, 1.39, 1.5, iron, 0.43);
      const eye = group(g, 0, 1.37, 0.89);
      ball(eye, maple, 0, 0, 0, 0.92, 0.48, 0.43);
      ball(eye, bark, 0, 0, 0.16, 0.32, 0.32, 0.18);
      cyl(g, c, 0, 1.89, 0, 2.12, 0.69, 0.16);
      radials(
        g,
        7,
        (a, j) =>
          (gem(
            a,
            j % 2 ? 0x63863b : 0x346b44,
            0,
            1.93,
            0.56,
            0.91,
            0.45,
            1.52,
          ).rotation.x = 0.47),
      );
      ball(g, 0xe06d29, 0, 2.28, 0, 0.45);
      g.userData.drive = ({ load, strike }) => {
        eye.position.z = 0.89 + 0.29 * load - 0.12 * strike;
        eye.scale.y = 1 - 0.77 * strike;
      };
    } else if (k === 13) {
      const jaws = (g.userData.jaws = []);
      for (const side of sides) {
        const jaw = group(g, side * 0.83, 0.49, 0);
        jaws.push(jaw);
        box(jaw, c, 0, 0, 0, 0.29, 0.26, 1.37);
        for (const i of [-1, 0, 1]) {
          cyl(
            jaw,
            i ? cream : maple,
            0,
            0.43,
            i * 0.48,
            0.39,
            i ? 0.75 : 1,
            0,
            5,
          ).rotation.z = 0.32 * side;
        }
      }
      band(g, 0.49, 0.67, 0xc33821, 0.12);
      g.userData.drive = ({ load, strike }) =>
        jaws.forEach(
          (jaw, i) =>
            (jaw.rotation.z = sides[i] * (1.18 * strike - 0.42 * load)),
        );
    } else {
      // Leave a feathered roost behind while the bird is hunting.
      cyl(g, walnut, 0, 1, 0, 0.45, 1.21);
      box(g, maple, 0, 1.53, 0, 1.75, 0.22, 0.38);
      for (const side of sides)
        box(g, c, side * 0.48, 1.26, 0, 0.17, 1.02, 0.19).rotation.z =
          -side * 0.86;
      const bird = (g.userData.pet = group(g, 0, 2.15, 0));
      bird.userData.wings = [];
      ball(bird, walnut, 0, 0, 0, 0.68, 0.6, 1.22);
      ball(bird, cream, 0, 0.23, 0.42, 0.58);
      cyl(bird, brass, 0, 0.18, 0.76, 0.28, 0.36, 0, 4).rotation.x =
        Math.PI / 2;
      for (const side of sides) {
        const wing = group(bird, side * 0.17, 0.1, 0);
        bird.userData.wings.push(wing);
        for (let i = 0; i < 4; i++)
          box(
            wing,
            i === 3 ? cream : i === 2 ? 0xc85419 : walnut,
            side * (0.25 + i * 0.29),
            0.02 * i,
            -i * 0.13,
            0.39,
            0.15,
            1 - 0.1 * i,
          ).rotation.y = side * 0.24;
      }
    }
  }

  function warden(g, k, c) {
    if (k === 4) return bow(g, true, c);
    if (k === 15) {
      box(g, walnut, 0, 0.79, 0, 1.98, 0.78, 1.04);
      box(g, c, 0, 1.09, 0, 2.02, 0.33, 1.12);
      const rack = group(g, 0, 1.08, 0);
      for (const i of [-1, 0, 1]) {
        box(rack, maple, i * 0.61, 0, 0.23, 0.18, 0.19, 2.23);
        gem(rack, cream, i * 0.61, 0, 1.49, 0.46, 0.24, 0.84);
        box(g, brass, i * 0.61, 0.98, 0.55, 0.36, 0.43, 0.14);
      }
      g.userData.drive = ({ load, strike }) =>
        (rack.position.z = 0.7 * strike - 0.54 * load);
    } else {
      // Counterweight and sling rotate on the same axle.
      box(g, walnut, 0, 0.53, 0, 1.54, 0.48, 1.87);
      for (const s of sides)
        for (const j of sides) {
          box(g, c, 0.6 * s, 1.09, 0.34 * j, 0.25, 1.63, 0.23).rotation.x =
            -j * 0.46;
          wheel(g, s * 0.86, 0.57, j * 0.58, 0.81);
        }
      cyl(g, maple, 0, 1.77, 0, 0.27, 1.83).rotation.z = Math.PI / 2;
      const boom = (g.userData.throwingArm = group(g, 0, 1.77, 0));
      box(boom, walnut, 0, 0.31, 0, 0.33, 2.37, 0.33);
      box(boom, brass, 0, -0.74, 0, 0.85, 0.64, 0.65);
      cyl(boom, maple, 0, 1.48, 0, 0.54, 0.37, 1.7);
      const payload = ball(boom, 0x544353, 0, 1.76, 0, 0.8);
      boom.rotation.x = -0.86;
      g.userData.drive = ({ load, strike, spent }) => {
        boom.rotation.x = -0.86 - 0.42 * load + 1.46 * strike;
        payload.visible = !spent;
      };
    }
  }

  function arcane(g, k, c) {
    if (k === 7) {
      mount(g, c, 0.75);
      const tips = [];
      for (const s of sides) {
        const fork = group(g, s * 0.42, 1.05, 0);
        tips.push(fork);
        fork.rotation.z = -0.43 * s;
        cyl(fork, brass, 0, 0.56, 0, 0.31, 1.23, 0.74);
        for (const y of [0.36, 0.66, 0.96]) band(fork, y, 0.52, maple, 0.15);
        ball(fork, "#e5ceff", 0, 1.36, 0, 0.6);
      }
      const arc = gem(g, "#ad55ff", 0, 1.88, 0, 0.74, 1.24, 0.74);
      g.userData.drive = ({ load, strike }) => {
        arc.scale.y = 1.24 + 0.71 * load - 0.75 * strike;
        tips.forEach(
          (a, i) =>
            (a.rotation.z = -sides[i] * (0.43 - 0.32 * load + 0.28 * strike)),
        );
      };
    } else if (k === 8) {
      mount(g, c, 0.62);
      cyl(g, bark, 0, 1.26, 0, 1.22, 0.71, 1.61);
      band(g, 1.6, 2.08, brass, 0.17);
      band(g, 1.69, 1.76, "#e4431b", 0.06);
      radials(
        g,
        5,
        (a) =>
          (gem(a, 0xe07e26, 0, 1.72, 0.84, 0.32, 0.85, 0.36).rotation.x = 0.42),
      );
      const meteor = group(g, 0, 1.96, 0);
      ball(meteor, 0xd43719, 0, 0, 0, 1.14);
      for (const i of [-1, 0, 1])
        gem(
          meteor,
          i ? "#ff8123" : "#ffe385",
          i * 0.29,
          0.42,
          0,
          0.43,
          i ? 0.9 : 1.46,
          0.53,
        ).rotation.z = -i * 0.28;
      g.userData.drive = ({ load, strike, spent }) => {
        meteor.visible = !spent;
        meteor.position.y = 1.96 + 0.48 * load + 1.28 * strike;
      };
    } else if (k === 9) {
      cyl(g, c, 0, 1.51, 0, 1.52, 2.27, 0.51, 4).rotation.y = Math.PI / 4;
      const tip = gem(g, "#eba6ff", 0, 2.84, 0, 0.92, 0.98, 0.92);
      radials(g, 4, (a) => {
        box(a, maple, 0, 1.5, 0.415, 0.1, 2.14, 0.09).rotation.x = -0.12;
        diamond(a, 0, 1.53, 0.46, 0.37, "#cf88ff");
      });
      band(g, 2.56, 0.92, brass, 0.1, 4).rotation.y = Math.PI / 4;
      g.userData.drive = ({ load, strike }) =>
        (tip.position.y = 2.84 + 0.22 * load - 0.17 * strike);
    } else if (k === 17) {
      const vortex = group(g, 0, 0.76, 0);
      ball(vortex, 0x200f3d, 0, 0, 0, 1.29);
      for (const i of [0, 1])
        ring(
          vortex,
          i ? "#dfcaff" : "#9765ff",
          0,
          0,
          0,
          1.14 - 0.19 * i,
          0.11,
        ).rotation.x += i ? -0.55 : 0.49;
      radials(vortex, 3, (a) =>
        gem(a, 0xb669e4, 0, 0.16, 1.04, 0.4, 0.62, 0.4),
      );
      g.userData.drive = ({ load, strike }, time) => {
        vortex.rotation.y = time * 0.0018;
        vortex.scale.setScalar(1 + 0.14 * load - 0.32 * strike);
      };
    } else {
      mount(g, c, 0.88);
      const lens = group(g, 0, 1.99, 0);
      lens.rotation.x = -0.4;
      for (const z of [-0.13, 0.13])
        ring(lens, maple, 0, 0, z, 1.01, 0.19).rotation.x = 0;
      ball(lens, 0x8c35b8, 0, 0, 0, 1.84, 1.84, 0.69);
      const pupil = ball(lens, "#fa93ff", 0, 0, 0.24, 1.13, 1.13, 0.49);
      for (const s of sides) cyl(g, brass, s * 0.85, 1.58, 0, 0.26, 1.23);
      g.userData.drive = ({ load, strike }) => {
        pupil.scale.x = 1.13 - 0.65 * load + 0.24 * strike;
        lens.position.z = load * 0.16 - strike * 0.14;
      };
    }
  }
  function mystic(g, k, c) {
    if (k === 10) {
      // A hanging lantern swings away from the cast.
      cyl(g, walnut, -0.76, 1.49, 0, 0.25, 2.36);
      box(g, maple, 0, 2.56, 0, 2.16, 0.21, 0.31);
      box(g, walnut, -0.49, 2.24, 0, 0.2, 0.84, 0.22).rotation.z = -0.74;
      const cage = group(g, 0.26, 2.48, 0);
      cyl(cage, brass, 0, -0.25, 0, 0.13, 0.5);
      cyl(cage, c, 0, -0.53, 0, 1.57, 0.43, 0.24, 6);
      ball(cage, "#93ffbe", 0, -1.09, 0, 1.16, 1.21, 1.16);
      radials(cage, 6, (a) => box(a, brass, 0, -1.12, 0.52, 0.105, 1, 0.12));
      band(cage, -1.61, 1.23, c, 0.21, 6);
      gem(cage, maple, 0, -1.87, 0, 0.33, 0.48, 0.33);
      g.userData.drive = ({ load, strike }) =>
        (cage.rotation.x = -0.24 * load + 0.42 * strike);
    } else if (k === 11) {
      for (const s of sides) {
        box(g, c, s * 0.98, 1.51, 0, 0.28, 2.25, 0.44);
        box(g, maple, s * 0.98, 2.44, 0, 0.36, 0.24, 0.52);
      }
      box(g, walnut, 0, 2.66, 0, 2.67, 0.32, 0.56);
      const bell = (g.userData.bell = group(g, 0, 2.56, 0));
      ball(bell, brass, 0, -0.38, 0, 1.1, 0.89, 1.1);
      cyl(bell, maple, 0, -0.92, 0, 1.54, 1.15, 0.61);
      band(bell, -1.27, 1.52, c, 0.13);
      band(bell, -1.49, 1.73, brass, 0.18);
      const clapper = group(bell);
      ball(clapper, bark, 0, -1.7, 0, 0.49);
      g.userData.drive = ({ load, strike }) => {
        bell.rotation.x = 0.52 * load - 0.71 * strike;
        clapper.rotation.x = -bell.rotation.x * 0.39;
      };
    } else if (k === 12) {
      mount(g, 0x225682, 0.58);
      const flake = group(g, 0, 1.41, 0);
      radials(flake, 6, (a) => {
        gem(a, 0x419edd, 0, 0, 0.65, 0.51, 0.51, 1.5).rotation.x = -0.48;
        gem(a, "#d1ffff", 0, 0.33, 0.98, 0.27, 0.32, 0.77).rotation.x = -0.48;
      });
      gem(g, "#93f8ff", 0, 1.58, 0, 0.86, 1.6, 0.86);
      g.userData.drive = ({ load, strike }, time) => {
        flake.rotation.y = time * 0.00046;
        flake.scale.setScalar(1 - 0.25 * load + 0.29 * strike);
      };
    } else if (k === 19) {
      for (const s of sides) {
        cyl(g, walnut, s * 0.92, 1.43, 0, 0.2, 2.19);
        cyl(g, maple, s * 0.92, 1.43, 0, 0.29, 0.4).rotation.z = Math.PI / 2;
      }
      const glass = group(g, 0, 1.46, 0);
      for (const s of sides) {
        band(glass, s * 0.88, 1.29, c, 0.17);
        band(glass, s * 0.8, 1.34, maple, 0.1);
        cyl(
          glass,
          s > 0 ? "#ffe183" : "#79f9dd",
          0,
          s * 0.39,
          0,
          1.1,
          0.81,
          0.14,
          8,
        ).rotation.z = s > 0 ? Math.PI : 0;
      }
      glass.rotation.x = -0.22;
      let lastPlan,
        inverted = false;
      g.userData.drive = (_, time, o, age, plan) => {
        if (plan !== lastPlan) {
          if (lastPlan) inverted = !inverted;
          lastPlan = plan;
        }
        // Reverse the glass once per trigger, then let the last grains fall.
        const t = plan ? Math.min(1, Math.max(0, age / plan.end)) : 0;
        glass.rotation.x =
          -0.22 + Math.PI * ((inverted ? 1 : 0) + t * t * (3 - 2 * t));
      };
    } else {
      // Healing lotus. The petals spread on the pulse.
      const petals = [];
      radials(g, 7, (a, i) => {
        const petal = group(a, 0, 0.48, 0.28);
        petals.push(petal);
        gem(petal, i % 2 ? 0x209474 : 0x51cfa7, 0, 0.68, 0, 0.71, 1.61, 0.47);
        petal.rotation.x = 0.63;
      });
      ball(g, cream, 0, 1.26, 0, 1.01);
      const cross = group(g, 0, 2.06, 0);
      for (const a of [0, Math.PI / 2])
        box(cross, "#fff4bd", 0, 0, 0, 0.38, 1.27, 0.32).rotation.z = a;
      ring(g, maple, 0, 1.65, 0, 0.86, 0.085);
      g.userData.drive = ({ load, strike }, time) => {
        for (const petal of petals)
          petal.rotation.x = 0.63 - 0.35 * load + 0.58 * strike;
        cross.position.y = 2.06 + 0.08 * Math.sin(time * 0.003) + strike * 0.29;
      };
    }
  }
  function summoner(g, k, c) {
    if (k === 21) {
      // Two arrow bundles in a split quiver, matching the two skeletons.
      for (const s of sides) {
        const rack = group(g, 0.34 * s, 0.42, 0);
        rack.rotation.z = -s * 0.25;
        cyl(rack, c, 0, 0.56, 0, 0.76, 1.14);
        band(rack, 1.08, 0.84, maple, 0.13);
        for (const i of [-1, 1]) {
          box(rack, cream, 0.13 * i, 1.4, 0, 0.1, 1.32, 0.11);
          gem(rack, "#7ce9ff", 0.13 * i, 1.99 - 0.19 * i, 0, 0.41, 0.79, 0.36);
        }
      }
    } else if (k === 22) {
      // The anchored fist is the rally point. The moving Titan is the unit.
      cyl(g, c, 0, 0.82, 0, 1.35, 0.87);
      band(g, 1.11, 1.58, maple, 0.23);
      box(g, steel, 0, 1.56, 0, 1.45, 0.86, 0.97);
      for (let i = 0; i < 4; i++)
        box(
          g,
          0x9786a9,
          (i - 1.5) * 0.39,
          2 - 0.09 * Math.abs(1 - i),
          0,
          0.35,
          0.67,
          0.91,
        );
      box(g, steel, -0.24, 1.58, 0.55, 1.19, 0.39, 0.43).rotation.z = 0.27;
    } else if (k === 23) {
      box(g, walnut, 0, 0.91, 0, 1.53, 1.07, 1.32);
      box(g, iron, 0, 0.85, 0.68, 0.86, 0.99, 0.08);
      for (const s of sides) {
        box(g, c, 0.47 * s, 1.65, 0, 1.36, 0.24, 1.84).rotation.z = -s * 0.64;
        box(g, maple, 0.47 * s, 1.65, 0.87, 1.38, 0.24, 0.15).rotation.z =
          -s * 0.64;
        ball(g, "#78edff", 0.21 * s, 0.98, 0.76, 0.17);
      }
      box(g, cream, 0, 2.16, 0, 1.15, 0.18, 0.22);
      for (const s of sides)
        for (const j of sides) ball(g, cream, s * 0.55, 2.16, j * 0.12, 0.34);
    } else if (k === 24) {
      for (const i of [-1, 0, 1]) {
        const post = group(g, 0.62 * i, 0, 0.18 - 0.24 * Math.abs(i));
        box(post, c, 0, 0.89, 0, 0.61, 1, 0.36);
        gem(post, cream, 0, 0.54, 0.02, 0.85, 0.75, 0.45);
        diamond(post, 0, 0.97, 0.2, 0.29, "#96f9ff");
        cyl(post, maple, 0, 1.41, 0, 0.13, 1.53);
        gem(post, cream, 0, 2.04 - 0.23 * Math.abs(i), 0, 0.32, 0.78, 0.27);
      }
    } else {
      // Lid rises to release a new spirit.
      const tomb = group(g, 0, 0.65, 0);
      tomb.rotation.x = 0.22;
      box(tomb, c, 0, 0.14, 0, 1.37, 0.69, 2.06);
      box(tomb, "#b063ff", 0, 0.51, 0, 1.23, 0.15, 1.91);
      const lid = group(tomb, 0, 0.61, -0.96);
      box(lid, 0x563974, 0, 0, 0.94, 1.51, 0.22, 1.98);
      box(lid, maple, 0, 0.06, 0.98, 0.2, 0.16, 1.96);
      const skull = group(lid, 0, 0.17, 0.91);
      skull.rotation.x = -Math.PI / 2;
      skull.scale.setScalar(1.31);
      box(skull, cream, 0, 0, 0, 0.77, 0.56, 0.22);
      box(skull, cream, 0, -0.29, 0, 0.48, 0.24, 0.17);
      for (const s of sides)
        box(skull, iron, s * 0.18, 0, 0.11, 0.18, 0.19, 0.09);
      lid.rotation.x = -0.36;
      g.userData.drive = (_, time, o) =>
        (lid.rotation.x =
          -0.36 -
          0.055 * Math.sin(time * 0.004) -
          (o.troops?.length || 0) * 0.067);
    }
  }
  function alchemist(g, k, c) {
    if (k === 29) {
      band(g, 0.61, 0.99, c, 0.47);
      const pump = group(g, 0, 0.94, 0);
      ball(pump, 0x502583, 0, 0, 0, 1.04);
      radials(pump, 4, (a) => {
        cyl(a, brass, 0, 0, 0.68, 0.34, 0.9, 1.48).rotation.x = Math.PI / 2;
        cyl(a, "#c08aff", 0, 0, 1.16, 0.4, 0.1).rotation.x = Math.PI / 2;
      });
      g.userData.drive = ({ load, strike }, time) => {
        pump.rotation.y = time * 0.0006 + strike * 0.97;
        pump.position.y = 0.94 - load * 0.23 + strike * 0.28;
      };
      return;
    }
    const mortar = k === 27,
      cannon = k === 30,
      flame = k === 28;
    const tube = group(g, 0, mortar ? 1.23 : 1.31, 0);
    if (cannon || mortar) {
      for (const s of sides) wheel(g, s * 0.81, 0.86, 0, cannon ? 1.52 : 1.06);
      box(g, c, 0, 0.74, 0, 1.51, 0.66, 1.29);
    } else mount(g, c, 0.8);
    const rest = mortar ? 0.4 : flame ? 1.49 : cannon ? 1.34 : 1.54;
    tube.rotation.x = rest;
    if (k === 26) {
      // Bulb and plunger drive a fine jet.
      const jar = group(tube, 0, -0.27, 0);
      ball(jar, 0x89c331, 0, 0, 0, 1.3, 1.47, 1.3);
      radials(jar, 4, (a) => box(a, c, 0, 0, 0.58, 0.19, 1.05, 0.13));
      for (const y of [-0.48, 0.47]) band(jar, y, 1.06, maple);
      cyl(tube, brass, 0, 0.69, 0, 0.6, 1, 0.36);
      band(tube, 1.19, 0.35, "#bcff37", 0.21);
      const piston = group(tube, 0, -0.97, 0);
      cyl(piston, bark, 0, 0, 0, 0.22, 0.88);
      band(piston, -0.43, 0.81, brass, 0.18);
      g.userData.drive = ({ load, strike }) =>
        (piston.position.y = -0.97 - 0.34 * load + 0.42 * strike);
    } else {
      const w = mortar ? 1.51 : cannon ? 1.13 : 0.75;
      cyl(
        tube,
        flame ? c : iron,
        0,
        0.13,
        0,
        w,
        mortar ? 1.42 : 2.21,
        flame ? 1.43 : 1.04,
      );
      const end = mortar ? 0.85 : 1.19;
      band(tube, end, w * (flame ? 1.7 : 1.21), maple, 0.25);
      band(tube, end + 0.15, w * (flame ? 1.35 : 0.96), bark, 0.11);
      band(tube, -0.52, w * 1.15, brass, 0.21);
      const shot = ball(
        tube,
        mortar ? "#94e945" : flame ? "#ffb34a" : 0x231828,
        0,
        end + 0.21,
        0,
        w * 0.84,
        w * 0.44,
        w * 0.84,
      );
      if (flame)
        for (const s of sides) {
          cyl(tube, 0xbc3715, s * 0.61, -0.31, 0, 0.51, 1.4);
          for (const y of [-0.87, 0.23])
            cyl(tube, maple, s * 0.61, y, 0, 0.52, 0.17);
        }
      if (cannon) {
        cyl(tube, brass, 0, -0.66, 0.71, 0.12, 0.76).rotation.x = 0.62;
        ball(tube, "#ff7831", 0, -0.37, 0.95, 0.34);
      }
      g.userData.drive = ({ load, strike, spent }) => {
        tube.rotation.x = rest - (mortar ? 0.29 : 0.14) * load + 0.12 * strike;
        tube.position.z = (flame ? 0.16 : -0.53) * strike;
        tube.position.y =
          (mortar ? 1.23 : 1.31) - (mortar ? 0.31 : 0.08) * strike;
        if (flame) shot.scale.y = 0.42 + 1.51 * strike;
        else shot.visible = !spent;
      };
    }
  }
  const craft = [ranger, warden, arcane, mystic, summoner, alchemist];
  return (g, b, hero) => {
    const paint = kits[hero];
    base(g, paint, hero === 2 ? 6 : hero === 5 ? 8 : 10);
    craft[hero](g, b.type, paint);
  };
}
