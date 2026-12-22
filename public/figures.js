import { army } from "./invaders.js";
// The portrait studio and game share the same figures. Body, weapon and head are separate
// assemblies so the equipment follows its grip while the gaze stays forward.
const ivory = 0xffe8b5,
  gold = 0xf0b354,
  leather = 0x703619,
  ink = 0x221731,
  slate = 0x334163,
  sides = [-1, 1];
const coats = [0x246453, 0x264984, 0x673297, 0x21693d, 0x322961, 0xe36417];
const pelts = [0xec631b, 0x844126, 0xfff5ed, 0xe8cba9, 0x282238, 0x98867a];

export function carvings(tools) {
  const { group, ball, box, cyl, gem, cut } = tools;
  const invader = army(tools);
  function hero(g, { hero: k }) {
    const c = coats[k],
      fur = pelts[k],
      rig = g.userData;
    const bear = k === 1,
      owl = k === 2,
      stag = k === 3,
      jackal = k === 4;
    const width = bear ? 1.37 : owl ? 1.15 : 0.98;
    const head = group(g, 0, bear ? 1.94 : stag ? 1.93 : 1.81, 0.05);
    rig.head = head;
    const grip = (rig.grip = group(g, 0.49, 1.15, 0));
    const gear = (rig.gear = group(grip, -0.49, -1.15, 0));
    rig.joints = [];
    if (bear) g.scale.setScalar(1.12);
    const robe = owl || stag || jackal;
    // Turned waist, flared hem and a gold-painted border. Keep these
    // together so trim does not change the number of mesh instances.
    cut(g, "coat-" + k, (sweep) => {
      const radius = width * (robe ? 0.818 : 0.667),
        hem = robe ? 0.278 : 0.408;
      sweep(
        c,
        [
          [0, hem, -0.04, radius * 1.04, radius * 0.956],
          [0, hem + 0.079, -0.04, radius, radius * 0.909, gold],
          [0, 0.701, 0, 0.537 * width, 0.54 * width],
          [0, 0.761, 0, 0.568 * width, 0.552 * width, robe ? c : leather],
          [0, 0.847, 0, 0.569 * width, 0.563 * width, robe ? c : leather],
          [0, 1.192, 0, width * 0.689, bear ? 0.612 : 0.544 * width],
          [0, 1.381, -0.028, width * 0.668, 0.504 * width],
          [0, 1.439, -0.036, width * 0.504, 0.436 * width, gold],
        ],
        10,
      );
      // Chevrons frame the front panel, following the flare of the fabric.
      for (const d of sides)
        sweep(
          gold,
          [
            [d * 0.379, hem + 0.039, radius * 0.72 - 0.025, 0.054, 0.046],
            [d * 0.273, 0.717, 0.457 * width, 0.046, 0.044],
            [d * 0.133, 1.112, 0.549 * width, 0.033, 0.047],
          ],
          5,
        );
    });
    const cape = (rig.cape = group(g, 0, 1.32, -0.38));
    box(cape, k === 0 ? 0xbd2414 : c, 0, -0.54, 0, width, 1.1, 0.17);
    box(cape, gold, 0, -0.98, 0, width, 0.1, 0.18);
    // The three-leaf carving faces the camera when the hero walks north.
    for (const d of [-1, 0, 1])
      gem(
        cape,
        gold,
        d * 0.22,
        -0.52 - Math.abs(d) * 0.1,
        -0.11,
        0.19,
        0.51,
        0.11,
      ).rotation.z = -d * 0.81;
    const trim = k === 0 ? 0xc92112 : gold;
    cyl(g, trim, 0, 1.346, 0, width * 1.317, 0.079);
    for (const d of sides) {
      box(
        g,
        trim,
        d * 0.28,
        1.19,
        bear ? 0.553 : 0.48,
        0.63,
        0.17,
        0.18,
      ).rotation.z = d * 0.39;
    }
    box(g, gold, 0, 1.09, bear ? 0.741 : 0.59, 0.36, 0.36, 0.18).rotation.z =
      Math.PI / 4;
    box(
      g,
      bear ? 0x175959 : c,
      0,
      1.09,
      bear ? 0.842 : 0.69,
      0.21,
      0.21,
      0.09,
    ).rotation.z = Math.PI / 4;
    if (robe) {
      for (const d of sides)
        for (const i of [0, 1]) {
          gem(
            g,
            gold,
            d * (0.116 + i * 0.22),
            0.495 + i * 0.13,
            (owl ? 0.702 : 0.592) - i * 0.151,
            0.134,
            0.258,
            0.088,
          ).rotation.z = -d * 0.65;
        }
    }
    if (k === 0) {
      const scarf = (rig.scarf = group(g, -0.39, 1.41, -0.19));
      for (const d of sides)
        box(
          scarf,
          0xce2818,
          -0.39,
          0.04 * d,
          -0.48,
          0.28,
          0.19,
          1.39,
        ).rotation.set(d * 0.17, 0.68 + d * 0.13, 0.2);
    }
    rig.arms = [];
    for (const s of sides) {
      const leg = group(g, s * 0.27, 0.56, 0);
      leg.userData.sign = s;
      rig.joints.push(leg);
      leg.position.x = s * (bear ? 0.413 : 0.309);
      leg.rotation.y = s * 0.184;
      cut(leg, "boot", (sweep) =>
        sweep(
          0x352631,
          [
            [0, -0.558, 0.114, 0.223, 0.31],
            [0, -0.459, 0.134, 0.243, 0.341],
            [0, -0.341, 0.047, 0.212, 0.242, 0x6d4031],
            [0, -0.269, 0, 0.212, 0.195, gold],
            [0, -0.221, 0, 0.241, 0.217, 0x6d4031],
            [0, 0.089, 0, 0.219, 0.22],
          ],
          7,
        ),
      );
      const arm = group(g, s * 0.49, 1.15, 0);
      arm.userData = { arm: true, sign: -s };
      rig.joints.push(arm);
      ball(
        arm,
        bear ? slate : c,
        s * (width - 1) * 0.4,
        0,
        0,
        bear ? 0.83 : 0.51,
        0.58,
        0.66,
      );
      rig.arms.push(arm);
      const hand = group(arm, s * 0.19, -0.14, 0.35);
      arm.userData.hand = hand;
      const open = s < 0 && (stag || jackal || k === 5);
      if (s < 0) {
        const glove = stag || bear || !k ? leather : fur;
        ball(hand, glove, 0, 0, 0, 0.43, open ? 0.242 : 0.45, 0.44);
        ball(hand, glove, 0.14, 0.11, 0.1, 0.2, 0.18, 0.22);
        if (open)
          for (const j of [-1, 0, 1]) {
            const digit = group(hand, -0.133, 0.04, j * 0.11);
            digit.rotation.z = -(jackal ? 0.51 : 0.31);
            digit.rotation.y = j * 0.31;
            ball(digit, glove, -0.133, 0, 0, j === 0 ? 0.42 : 0.33, 0.13, 0.14);
          }
      } else {
        hand.position.set(
          ...[
            [0.13, 0.03, 0.78],
            [0.33, 0.03, 0.54],
            [0.37, 0.08, 0.37],
            [0.37, 0.08, 0.37],
            [0.37, 0.08, 0.37],
            [0.29, -0.175, 0.45],
          ][k],
        );
      }
      // Maintain contact between each cuff and hand, even in studio poses.
      const sleeve = group(arm);
      cyl(sleeve, c, 0, 0.39, 0, 0.44, 0.81);
      cyl(sleeve, gold, 0, 0.77, 0, 0.458, 0.145);
      const dir = hand.position.clone();
      const up = hand.position.clone().set(0, 1, 0);
      arm.userData.reach = () => {
        const d = hand.position.length();
        sleeve.scale.y = d;
        sleeve.quaternion.setFromUnitVectors(
          up,
          dir.copy(hand.position).normalize(),
        );
      };
      arm.userData.reach();
      if (bear) {
        cyl(arm, gold, s * 0.15, 0.13, 0, 0.86, 0.16);
        cyl(arm, c, s * 0.15, 0.24, 0, 0.79, 0.14);
      }
    }
    // Broad facial discs and a short beak distinguish the owl from the
    // long muzzles. The brows read above the staff in the overhead view.
    ball(
      head,
      fur,
      0,
      0,
      0,
      owl || bear ? 1.62 : 1.34,
      owl ? 1.46 : 1.23,
      1.32,
    );
    for (const s of sides) {
      if (owl) {
        ball(head, 0xd9c6d8, s * 0.344, 0.04, 0.445, 0.79, 0.87, 0.48);
        ball(head, 0xffaf32, s * 0.31, 0.08, 0.65, 0.49, 0.48, 0.18);
        ball(head, ink, s * 0.31, 0.08, 0.738, 0.233, 0.31, 0.09);
        ball(head, ivory, s * 0.31 - 0.051, 0.148, 0.784, 0.074);
        gem(head, fur, s * 0.47, 0.42, 0.53, 0.32, 1.26, 0.36).rotation.z =
          -s * 1.05;
      } else {
        if (k === 5) ball(head, ink, s * 0.34, 0.02, 0.45, 0.8, 0.48, 0.37);
        const eye = group(
          head,
          s * (bear ? 0.36 : 0.316),
          0.066,
          bear ? 0.567 : 0.576,
        );
        eye.rotation.y = s * 0.34;
        if (stag) {
          ball(eye, ink, 0, 0.009, 0.071, 0.25, 0.062, 0.083).rotation.z =
            s * 0.15;
        } else {
          ball(eye, jackal ? "#60f6fa" : ivory, 0, 0, 0, 0.323, 0.32, 0.18);
          ball(
            eye,
            jackal ? 0x16727a : 0x6b3517,
            -s * 0.019,
            0.008,
            0.067,
            0.228,
            0.262,
            0.119,
          );
          ball(eye, ink, -s * 0.037, 0.018, 0.119, 0.148, 0.222, 0.072);
          ball(eye, ivory, -0.047, 0.077, 0.158, 0.086);
          const brow = box(
            eye,
            jackal ? 0x40364b : bear ? 0xffc36d : ivory,
            0,
            0.15,
            0.095,
            0.41,
            0.109,
            0.13,
          );
          brow.rotation.z = s * (k === 5 ? 0.11 : 0.37);
        }
        if (bear || k === 5) {
          ball(head, fur, s * 0.58, 0.45, 0, 0.54);
          ball(head, leather, s * 0.59, 0.49, 0.107, 0.34);
        } else if (stag) {
          gem(head, fur, s * 0.72, 0.23, 0, 0.47, 1.14, 0.49).rotation.z =
            -s * 1.2;
          const rack = cut(
            head,
            "gilded antler",
            (sweep) => {
              sweep(
                0xd49137,
                [
                  [0, 0, 0, 0.124],
                  [0.21, 0.339, -0.033, 0.111],
                  [0.566, 0.511, -0.051, 0.103],
                  [0.739, 0.807, -0.059, 0.086],
                  [0.74, 1.069, -0.066, 0.012],
                ],
                7,
              );
              sweep(
                gold,
                [
                  [0.146, 0.249, -0.01, 0.085],
                  [0.209, 0.56, 0, 0.079],
                  [0.136, 0.831, 0.043, 0.014],
                ],
                6,
              );
              sweep(
                gold,
                [
                  [0.495, 0.465, -0.038, 0.082],
                  [0.517, 0.712, -0.099, 0.069],
                  [0.454, 0.929, -0.097, 0.014],
                ],
                6,
              );
            },
            s * 0.287,
            0.356,
            -0.068,
          );
          rack.scale.x = s;
        } else {
          const h = jackal ? 1.33 : 0.91;
          cyl(
            head,
            fur,
            s * 0.45,
            0.32 + h * 0.36,
            0.053,
            0.76,
            h,
            0,
            4,
          ).rotation.z = -s * 0.22;
          gem(
            head,
            jackal ? gold : ivory,
            s * 0.46,
            0.394 + h * 0.32,
            0.184,
            0.27,
            h * 0.6,
            0.19,
          ).rotation.z = -s * 0.22;
        }
        if (bear || jackal)
          gem(
            head,
            fur,
            s * (bear ? 0.587 : 0.473),
            -0.203,
            0.2,
            0.464,
            0.713,
            0.54,
          ).rotation.z = s * 0.542;
        if (!k)
          gem(head, ivory, s * 0.47, -0.13, 0.38, 0.58, 0.44, 0.54).rotation.z =
            s * 0.34;
      }
    }
    if (owl)
      gem(head, 0xb36b1d, 0, -0.17, 0.69, 0.31, 0.51, 0.38).rotation.x = -0.33;
    else {
      ball(
        head,
        jackal ? 0x42364a : bear ? 0xc98451 : ivory,
        0,
        -0.18,
        0.44,
        bear ? 1 : 0.77,
        0.61,
        jackal ? 1.2 : 0.86,
      );
      if (bear || k === 5) {
        ball(
          head,
          ink,
          0,
          -0.333,
          0.799,
          bear ? 0.61 : 0.45,
          bear ? 0.41 : 0.25,
          0.18,
        );
        ball(head, 0xbd4936, 0, -0.399, 0.86, 0.31, 0.104, 0.076);
        for (const d of sides)
          gem(
            head,
            ivory,
            d * (bear ? 0.18 : 0.14),
            -0.248,
            0.873,
            0.116,
            0.206,
            0.097,
          );
        if (k === 5)
          for (const d of sides)
            gem(
              head,
              ivory,
              d * 0.53,
              -0.17,
              0.395,
              0.73,
              0.27,
              0.51,
            ).rotation.z = d * 0.23;
      }
      ball(
        head,
        jackal ? gold : ink,
        0,
        -0.084,
        jackal ? 0.993 : 0.801,
        bear ? 0.42 : 0.26,
        0.22,
        0.21,
      );
    }

    if (k === 0) {
      // The quiver and brush stay with the archer while the bow flexes.
      const tail = (rig.tail = group(g, 0.16, 0.63, -0.63));
      ball(tail, fur, 0, 0.05, -0.52, 0.74, 0.67, 1.5);
      ball(tail, ivory, 0, 0.17, -1.07, 0.59, 0.62, 0.74);
      const quiver = group(g, -0.46, 1, -0.54);
      quiver.rotation.z = 0.42;
      cyl(quiver, leather, 0, 0.13, 0, 0.4, 1.09);
      for (let i = -1; i <= 1; i++) {
        const shaft = group(quiver, 0.11 * i, 0.65, 0);
        shaft.rotation.z = i * 0.18;
        cyl(shaft, gold, 0, 0.18, 0, 0.083, 0.89);
        gem(shaft, ivory, 0, 0.55, 0, 0.17, 0.53, 0.22);
      }
      rig.limbs = [];
      ball(gear, leather, 0.62, 1.18, 0.78, 0.34, 0.41, 0.39);
      cyl(gear, gold, 0.62, 1.18, 0.89, 0.16, 0.47);
      for (const s of sides) {
        const limb = group(gear, 0.62, 1.18, 0.89);
        limb.userData.side = s;
        rig.limbs.push(limb);
        cut(limb, "recurve", (sweep) => {
          sweep(
            0x136055,
            [
              [0, 0.093, 0, 0.076, 0.077],
              [0, 0.35, 0.031, 0.108, 0.111],
              [0, 0.612, -0.081, 0.128, 0.124],
              [0, 0.791, -0.314, 0.076, 0.097],
              [0, 0.88, -0.38, 0.102, 0.101, gold],
              [0, 1.03, -0.292, 0.022, 0.034, gold],
            ],
            7,
          );
          sweep(
            gold,
            [
              [0, 0.18, 0.078, 0.061],
              [0, 0.352, 0.138, 0.055],
              [0, 0.655, 0.03, 0.053],
              [0, 0.849, -0.241, 0.036],
            ],
            5,
          );
        }).scale.y = s;
        limb.userData.string = box(
          limb,
          ivory,
          0,
          s * 0.44,
          -0.38,
          0.047,
          0.88,
          0.047,
        );
      }
      const arrow = (rig.arrow = group(gear, 0.62, 1.18, 1.295));
      const free = rig.arms[0],
        wrist = free.userData.hand;
      const rotation = free.quaternion.clone();
      rig.drawBow = () => {
        // Both ends of the string and the free hand meet the same nock,
        // even while the grip pivots and the shoulders turn.
        wrist.position.copy(arrow.position).z -= 0.785;
        wrist.position
          .add(gear.position)
          .applyQuaternion(grip.quaternion)
          .add(grip.position)
          .sub(free.position)
          .applyQuaternion(rotation.copy(free.quaternion).invert());
        free.userData.reach();
      };
      rig.drawBow();
      box(arrow, ivory, 0, 0, 0, 0.077, 0.07, 1.57);
      gem(arrow, gold, 0, 0, 0.82, 0.22, 0.24, 0.42);
    } else if (bear) {
      const shield = (rig.shield = group(g, -0.72, 1, 0.62));
      cut(shield, "kite shield", (sweep) => {
        for (const [r, z, tone] of [
          [1, 0, gold],
          [0.864, 0.091, c],
        ]) {
          sweep(
            tone,
            [
              [0, -0.921 * r, z, 0.041, 0.063],
              [0, -0.586 * r, z, 0.482 * r, 0.105],
              [0, -0.263 * r, z, 0.695 * r, 0.121],
              [0, 0.488 * r, z, 0.745 * r, 0.136],
              [0, 0.638 * r, z, 0.577 * r, 0.146],
              [0, 0.827 * r, z, 0.038, 0.091],
            ],
            8,
          );
        }
      });
      shield.scale.x = 1.014;
      box(shield, gold, 0, 0, 0.239, 0.505, 0.505, 0.14).rotation.z = 0.785;
      box(shield, c, 0, 0, 0.323, 0.294, 0.294, 0.07).rotation.z = 0.785;
      for (const side of sides)
        for (const v of sides)
          gem(
            shield,
            ivory,
            side * 0.22,
            0.37 * v,
            0.217,
            0.098,
            0.19,
            0.081,
          ).rotation.z = -v * side * 0.66;
      ball(gear, leather, 0.82, 1.18, 0.54, 0.48, 0.43, 0.49);
      cyl(gear, leather, 0.82, 1.18, 0.54, 0.22, 1.68);
      box(gear, 0x135958, 0.82, 1.86, 0.54, 0.76, 0.72, 1.06);
      box(gear, gold, 1.212, 1.86, 0.54, 0.35, 0.35, 0.051).rotation.set(
        0.785,
        1.571,
        0,
      );
      box(gear, ivory, 0.82, 2.23, 0.54, 0.35, 0.049, 0.35).rotation.y =
        Math.PI / 4;
      for (const s of sides)
        box(gear, gold, 0.82, 1.86, 0.54 + s * 0.51, 0.8, 0.78, 0.17);
    } else if (robe) {
      const staff = (rig.staff = group(gear, 0.86, 1.23, 0.37));
      ball(staff, fur, 0, 0, 0, 0.41, 0.41, 0.42);
      cyl(staff, leather, 0, 0, 0, 0.16, 2.13);
      cyl(staff, gold, 0, 0.91, 0, 0.28, 0.29);
      const focus = (rig.focus = group(staff, 0, 1.33, 0));
      if (owl) {
        gem(focus, "#bd58ff", 0, 0, 0, 0.62, 1.09, 0.62);
        for (const d of sides) {
          box(focus, gold, d * 0.29, -0.34, 0, 0.164, 0.61, 0.2).rotation.z =
            -d * 0.88;
          gem(focus, gold, d * 0.52, -0.105, 0, 0.21, 0.42, 0.21);
        }
        rig.mantle = [];
        for (const side of sides) {
          const wing = group(g, side * 0.51, 1.37, -0.25);
          rig.mantle.push(wing);
          for (let i = 0; i < 4; i++)
            gem(
              wing,
              i === 0 ? 0xffedc6 : ivory,
              side * (0.36 + i * 0.15),
              -0.28 + i * 0.14,
              -i * 0.14,
              0.55,
              1.63,
              0.6,
            ).rotation.z = side * (0.36 + i * 0.17);
        }
      } else if (stag) {
        for (let n = 0; n < 5; n++) {
          const petal = group(focus);
          petal.rotation.z = n * Math.PI * 0.4;
          ball(petal, ivory, 0, 0.257, 0, 0.337, 0.56, 0.32);
        }
        ball(focus, gold, 0, 0, 0.137, 0.438);
        for (const d of sides)
          gem(staff, 0x68b849, d * 0.3, 0.85, 0, 0.31, 0.83, 0.29).rotation.z =
            -d * 0.89;
        const sprout = (rig.sprout = group(
          rig.arms[0].userData.hand,
          0,
          0.21,
          0,
        ));
        for (const d of [-1, 0, 1])
          gem(
            sprout,
            d ? 0x55a439 : 0xa3d74f,
            d * 0.15,
            d ? 0.16 : 0.37,
            0,
            0.174,
            0.445,
            0.159,
          ).rotation.z = -d * 0.94;
        for (const s of sides)
          gem(g, 0x4cab63, s * 0.58, 1.25, -0.42, 0.59, 1.2, 0.5).rotation.z =
            s * 0.68;
      } else {
        for (const s of sides)
          for (let j = 0; j < 6; j++) {
            const a = 0.17 + j * 0.402;
            box(
              focus,
              gold,
              s * 0.46 * Math.sin(a),
              -0.46 * Math.cos(a),
              0,
              0.248,
              0.29 - j * 0.036,
              0.252 - j * 0.016,
            ).rotation.z = s * a;
          }
        const charm = group(staff, 0.44, 0.83, 0);
        box(charm, gold, 0, 0.27, 0, 0.047, 0.56, 0.047);
        ball(charm, ivory, 0, 0, 0, 0.41, 0.41, 0.32);
        box(charm, ivory, 0, -0.177, 0, 0.23, 0.139, 0.18);
        for (const d of sides)
          ball(charm, ink, 0.087 * d, 0.012, 0.122, 0.116, 0.151, 0.091);
        gem(focus, "#7dfaff", 0, 0, 0, 0.42, 0.85, 0.42);
        for (const s of sides)
          box(head, gold, s * 0.42, 0.32, -0.24, 0.17, 0.16, 0.73).rotation.z =
            -s * 0.33;
      }
    } else {
      const tail = (rig.tail = group(g, 0, 0.54, -0.63));
      cut(tail, "striped tail", (sweep) =>
        sweep(
          ink,
          [
            [0, 0, 0, 0.123],
            [0.18, 0.052, -0.29, 0.267],
            [0.48, 0.163, -0.523, 0.356, 0.348, 0xbb9d79],
            [0.789, 0.315, -0.717, 0.39],
            [1.024, 0.582, -0.801, 0.319, 0.303, 0xbb9d79],
            [1.145, 0.858, -0.781, 0.218],
            [1.103, 1.059, -0.759, 0.027, 0.023, 0xbb9d79],
          ],
          8,
        ),
      );
      tail.rotation.x = 0.3;
      box(g, leather, 0, 1.09, -0.58, 1.17, 0.87, 0.5);
      for (const s of sides) {
        const lens = group(head, s * 0.33, 0.57, 0.24);
        lens.rotation.x = 0.92;
        cyl(lens, gold, 0, 0, 0, 0.63, 0.29);
        cyl(lens, 0x147c83, 0, 0.17, 0, 0.46, 0.11);
        ball(lens, ivory, -0.09, 0.25, 0.02, 0.12);
        cyl(
          g,
          s === 1 ? 0xaff534 : 0xbe81ed,
          s * 0.48,
          1.48,
          -0.69,
          0.37,
          0.77,
        );
        cyl(g, gold, s * 0.48, 1.92, -0.69, 0.24, 0.16);
      }
      const bottle = (rig.bottle = group(gear, 0.8, 1.18, 0.6));
      ball(gear, ink, 0.788, 0.975, 0.45, 0.44, 0.44, 0.46);
      ball(bottle, "#b5ef32", 0, 0, 0, 0.87, 0.84, 0.87);
      cyl(bottle, 0x448242, 0, 0.42, 0, 0.33, 0.29);
      cyl(bottle, gold, 0, 0.62, 0, 0.38, 0.13);
      ball(bottle, ivory, 0.19, 0.15, 0.32, 0.16);
    }
  }
  // Feet follow distance covered. Forelegs oppose the rear pair.
  function boots(g, width, color, depth = 0, size = 0.43) {
    g.userData.feet = [];
    for (const z of depth ? [-depth, depth] : [0])
      for (const s of sides) {
        const foot = group(g, s * width, 0.18, z);
        if (depth) {
          cyl(
            foot,
            size < 0.5 ? 0xb87530 : 0x234077,
            0,
            0.316,
            0,
            size * 0.872,
            0.626,
            1.15,
          );
          cyl(
            foot,
            size < 0.5 ? gold : 0x90d6ff,
            0,
            0.17,
            0,
            size * 0.938,
            0.14,
          );
        }
        foot.userData = { side: z > 0 ? -s : s, rest: z };
        g.userData.feet.push(foot);
        box(foot, color, 0, 0.02, 0.06, size, 0.38, size * 1.28);
      }
  }
  function fists(g, width, color, size, sleeveColor) {
    return (g.userData.hands = sides.map((s) => {
      const hand = group(g, width * s, 0, 0.25);
      hand.userData.side = s;
      ball(hand, color, 0, 0.84, 0, size, size * 1.2, size);
      // The fist pivots below the knuckles. Follow the rotated center
      // so the cuff stays connected at full extension.
      const arm = group(g, width * s, 1.47, 0);
      const radius = size * 0.86;
      cyl(arm, sleeveColor, 0, 0.5, 0, radius, 1);
      const up = g.position.clone().set(0, 1, 0);
      const reach = up.clone();
      hand.userData.sleeve = arm;
      hand.userData.fit = () => {
        reach
          .set(0, 0.84, 0)
          .applyQuaternion(hand.quaternion)
          .add(hand.position)
          .sub(arm.position);
        arm.scale.y = reach.length();
        arm.quaternion.setFromUnitVectors(up, reach.normalize());
      };
      hand.userData.fit();
      return hand;
    }));
  }
  function mask(g, y, z, width, glow = "#fff197") {
    ball(g, ink, 0, y, z, width, 0.68 * width, 0.52 * width);
    for (const s of sides)
      box(
        g,
        glow,
        0.21 * width * s,
        y,
        z + 0.22 * width,
        0.2 * width,
        0.13 * width,
        0.09 * width,
      ).rotation.z = s * 0.28;
  }
  function wings(g) {
    g.userData.wings = sides.map((s) => {
      const wing = group(g, s * 0.39, 1.43, -0.12);
      const plumage = group(wing);
      plumage.scale.x = s;
      cut(plumage, "storm pinions", (sweep) => {
        const up = [0, 1, 0];
        for (let j = 0; j < 6; j++) {
          const length = 2.116 - j * 0.224;
          sweep(
            j % 2 ? ivory : gold,
            [
              [0.082, 0, -0.07, 0.125, 0.149],
              [
                0.48 + j * 0.055,
                0.416 - j * 0.094,
                -0.39 - j * 0.13,
                0.197,
                0.381,
                0x20538b,
              ],
              [
                length * 0.77,
                1.112 - j * 0.107,
                -0.653 - j * 0.332,
                0.209,
                0.441,
              ],
              [length, 1.488 - j * 0.146, -0.836 - j * 0.341, 0.019, 0.031],
            ],
            6,
            up,
          );
        }
        sweep(
          gold,
          [
            [0, -0.12, 0.02, 0.222],
            [0.765, 0.639, -0.089, 0.163],
            [1.724, 1.213, -0.46, 0.117],
            [2.205, 1.549, -0.821, 0.013],
          ],
          6,
          up,
        );
      });
      return wing;
    });
  }
  function crown(g, y, z) {
    cyl(g, gold, 0, y, z, 1.29, 0.22);
    for (let i = 0; i < 6; i++) {
      const prong = group(g, 0, y, z);
      prong.rotation.y = (i * Math.PI) / 3;
      gem(prong, gold, 0, 0.23, 0.54, 0.47, 0.94, 0.31);
    }
  }
  function boss(g, map, lane) {
    const rig = g.userData;
    if (map === 2 || map === 6) {
      const hart = map === 6;
      const hide = hart ? 0xc26b20 : 0x2462a3,
        trim = hart ? gold : 0x98ecff;
      boots(g, 0.44, ink, 0.57, hart ? 0.38 : 0.54);
      ball(g, hide, 0, 0.89, 0, 1.39, 1.39, 2.35);
      gem(g, trim, 0, 1.13, -1.22, 0.68, 0.66, 1.32).rotation.x = 0.48;
      ball(g, trim, 0, 1.32, 0.59, 1.47, 1.5, 1.19);
      const head = group(g, 0, hart ? 1.95 : 1.53, 0.82);
      ball(head, hide, 0, 0, 0, 1.29, 1.24, 1.28);
      mask(head, 0.06, 0.45, 1.08, hart ? "#a8ffba" : "#7dffff");
      const jaw = group(head, 0, -0.32, 0.32);
      box(jaw, ink, 0, -0.13, 0.49, hart ? 0.46 : 0.87, 0.23, 0.86);
      ball(head, ivory, 0, -0.116, 0.845, hart ? 0.567 : 0.949, 0.431, 0.858);
      ball(head, ink, 0, 0.01, 1.158, hart ? 0.352 : 0.507, 0.248, 0.323);
      for (const s of sides) {
        gem(head, hide, 0.52 * s, 0.47, 0, 0.54, 0.92, 0.43).rotation.z =
          -s * 0.5;
        if (hart) {
          const rack = cut(head, "hart crown", (sweep) => {
            sweep(
              gold,
              [
                [0.27, 0.281, -0.13, 0.117],
                [0.619, 0.788, -0.153, 0.163],
                [1.08, 0.876, -0.169, 0.133],
                [1.564, 0.864, -0.18, 0.133],
                [1.89, 1.154, -0.213, 0.102],
                [1.897, 1.419, -0.31, 0.021],
              ],
              7,
            );
            for (const j of [0, 1, 2])
              sweep(
                gold,
                [
                  [0.649 + j * 0.383, 0.769, -0.153, 0.095],
                  [0.556 + j * 0.409, 1.118, -0.203, 0.107],
                  [0.614 + j * 0.423, 1.438 + j * 0.059, -0.199, 0.018],
                ],
                6,
              );
          });
          rack.scale.x = s;
          for (let i = 0; i < 3; i++)
            gem(
              g,
              i === 2 ? 0xb3e455 : 0x44883a,
              s * (0.43 + 0.124 * i),
              1.341 - i * 0.113,
              0.9 - 0.261 * i,
              0.48,
              1.21,
              0.485,
            ).rotation.z = s * 0.54;
          gem(head, "#c5ffd6", 1.535 * s, 0.514, -0.185, 0.211, 0.663, 0.222);
        } else {
          for (const x of [0.171, 0.346])
            gem(
              head,
              ivory,
              s * x,
              -0.373,
              1.104,
              0.203,
              x > 0.3 ? 0.838 : 0.539,
              0.229,
            );
          gem(jaw, ivory, 0.287 * s, 0.082, 0.77, 0.186, 0.445, 0.171);
          for (let i = 0; i < 3; i++) {
            const tuft = gem(
              head,
              i === 1 ? ivory : trim,
              s * (0.596 + 0.14 * i),
              0.014 + i * 0.197,
              -0.213 - i * 0.318,
              0.64,
              0.614,
              1.847,
            );
            tuft.rotation.set(0.235 + i * 0.144, -s * 0.405, 0.019);
          }
        }
      }
      if (!hart)
        for (let i = 0; i < 4; i++)
          gem(
            g,
            i % 2 ? trim : ivory,
            0,
            1.815 - i * 0.168,
            -0.257 - i * 0.351,
            0.706,
            0.646,
            1.762,
          ).rotation.x = 0.638;
      rig.perform = (t, l, h, gait) => {
        head.rotation.x = (hart ? 0.55 : -0.42) * l + 0.41 * h + 0.08 * gait;
        jaw.rotation.x = hart ? 0 : 0.15 + 0.92 * l;
      };
    } else if (map === 3) {
      const arms = [];
      for (let i = 0; i < 8; i++) {
        const arm = group(g, 0, 0.69, 0);
        arm.rotation.y = (i * Math.PI) / 4;
        const tip = group(arm, 0, 0, 0.45);
        arms.push(tip);
        cut(tip, "curling arm", (sweep) =>
          sweep(0x0c8d88, [
            [0, 0.22, 0, 0.358],
            [0, -0.147, 0.37, 0.326],
            [0, -0.391, 0.884, 0.243],
            [0, -0.267, 1.328, 0.173],
            [0, 0.077, 1.423, 0.126],
            [0, 0.311, 1.191, 0.106],
            [0, 0.204, 1.023, 0.048],
          ]),
        );
        for (let j = 0; j < 3; j++)
          ball(tip, gold, 0, -0.253 + 0.192 * j, 1.484 - 0.061 * j, 0.156);
      }
      ball(g, 0x128579, 0, 1.4, 0, 1.89, 2.23, 1.81);
      mask(g, 1.41, 0.73, 1.31, "#96ffe5");
      cyl(g, gold, 0, 2.196, 0, 1.511, 0.187);
      for (let j = 0; j < 6; j++) {
        const coral = group(g, 0, 2.252, 0);
        coral.rotation.y = (j * Math.PI) / 3;
        cut(coral, "coral diadem", (sweep) => {
          sweep(
            0xdc4935,
            [
              [0, 0, 0.586, 0.135],
              [0, 0.307, 0.797, 0.103],
              [0.08, 0.692, 0.839, 0.059],
            ],
            6,
          );
          sweep(
            0xf76a34,
            [
              [0, 0.21, 0.747, 0.087],
              [-0.224, 0.417, 0.767, 0.067],
              [-0.262, 0.518, 0.778, 0.048],
            ],
            6,
          );
        });
        gem(coral, gold, 0, 0.124, 0.741, 0.242, 0.452, 0.161);
      }
      rig.perform = (t, l, h) =>
        arms.forEach(
          (part, i) =>
            (part.rotation.x =
              0.104 * Math.sin(t * 0.004 + i) - 0.853 * l + 0.078 * h),
        );
    } else if (map === 4) {
      ball(g, 0x224674, 0, 1, 0, 1.34, 1.68, 1.59);
      wings(g);
      ball(g, ivory, 0, 1.85, 0.41, 1.36, 1.29, 1.41);
      mask(g, 1.91, 0.94, 1.04);
      cut(g, "hooked bill", (sweep) =>
        sweep(gold, [
          [0, 1.731, 1.11, 0.337, 0.229],
          [0, 1.713, 1.427, 0.259, 0.234],
          [0, 1.604, 1.629, 0.171, 0.173],
          [0, 1.376, 1.681, 0.031, 0.037],
        ]),
      );
      for (const s of sides)
        gem(g, ivory, s * 0.381, 2.079, 0.975, 0.358, 1.203, 0.376).rotation.z =
          -s * 1.133;
      for (const s of sides) {
        gem(g, gold, s * 0.42, 2.13, 0.19, 0.52, 0.47, 2.12).rotation.x = 0.6;
        gem(g, gold, s * 0.36, 0.32, 0.31, 0.41, 0.65, 0.79);
      }
      rig.perform = (t, l, h) => {
        g.position.y += 0.31 + 0.17 * Math.cos(t * 0.013) + 0.67 * l - 0.27 * h;
      };
    } else if (map === 5) {
      // The final ruler is a walking caldera. Split the crust into floating
      // basalt plates and draw the embers up before each fall.
      const vents = [];
      const fistsOfAsh = sides.map((d) => {
        const wrist = group(g, d * 1.128, 1.001, 0.18);
        cut(wrist, "magma gauntlet", (sweep) => {
          sweep(
            0x411c35,
            [
              [0, -0.491, 0, 0.286],
              [0, -0.264, 0, 0.39],
              [0, -0.18, 0, 0.41, 0.395, 0xff7b18],
              [0, 0.064, 0, 0.452],
              [0, 0.127, 0, 0.419, 0.39, 0xff4a1e],
              [0, 0.305, 0, 0.311],
            ],
            6,
          );
        });
        for (const x of [-1, 0, 1])
          gem(
            wrist,
            0x2f1934,
            0.242 * x,
            0.39,
            0.104,
            0.21,
            0.624,
            0.347,
          ).rotation.z = -x * 0.241;
        return wrist;
      });
      cyl(g, 0x301a35, 0, 1.14, 0, 2.12, 2.08, 0.64);
      cyl(g, "#ff541a", 0, 1.94, 0, 1.28, 1.41);
      for (let i = 0; i < 8; i++) {
        const axis = group(g);
        axis.rotation.y = (i * Math.PI) / 4;
        const vent = group(axis, 0, 1.44, 0.63);
        vents.push(vent);
        box(vent, 0x48283a, 0, 0.49, 0, 0.57, 1.31, 0.36).rotation.x = 0.26;
        gem(
          vent,
          i % 2 ? "#ff8131" : "#ff3923",
          0,
          1.56,
          0.29,
          0.39,
          i % 2 ? 0.86 : 1.41,
          0.39,
        ).rotation.x = 0.24;
      }
      mask(g, 1.26, 0.79, 1.33, "#ffe495");
      for (const s of sides) {
        gem(g, 0x381732, 0.99 * s, 1.17, 0.07, 0.69, 2.16, 0.98).rotation.z =
          -s * 0.47;
        gem(g, "#ffc534", 1.19 * s, 1.58, 0.36, 0.33, 0.79, 0.4).rotation.z =
          -s * 0.47;
      }
      gem(g, "#fff086", 0, 2.81, 0, 0.64, 1.51, 0.64);
      rig.perform = (t, l, h) => {
        fistsOfAsh.forEach((w, i) => {
          w.position.y =
            1.001 +
            0.68 * l -
            0.387 * h +
            0.074 * Math.sin(t * 0.004 + i * 3.14);
          w.rotation.z = sides[i] * 0.228 * l;
        });
        vents.forEach((v, i) => {
          v.position.y =
            1.44 + 0.074 * Math.sin(t * 0.005 + i) + l * 0.46 - h * 0.23;
          v.rotation.x = l * 0.26 - h * 0.19;
        });
      };
    } else if (map === 1) {
      const stone = 0x685550,
        paint = "#ffb534";
      boots(g, 0.51, stone, 0, 0.77);
      ball(g, stone, 0, 1.16, 0, 2.12, 2.01, 1.67);
      const hands = fists(g, 1.16, stone, 1.11, stone);
      for (const [i, hand] of hands.entries()) {
        for (const j of [-1, 0, 1])
          box(
            hand,
            0x53404c,
            j * 0.313,
            0.703,
            0.389,
            0.288,
            0.711,
            0.431,
          ).rotation.z = -j * 0.116;
        gem(
          hand,
          0xc884ed,
          sides[i] * 0.411,
          1.131,
          0,
          0.52,
          0.96,
          0.499,
        ).rotation.z = -sides[i] * 0.49;
      }
      for (const d of sides)
        box(g, stone, d * 0.311, 2.146, 0.678, 0.719, 0.268, 0.327).rotation.z =
          0.389 * d;
      gem(g, 0xc987ff, 0, 2.522, -0.255, 0.666, 1.275, 0.742);
      const core = gem(g, paint, 0, 1, 0.79, 0.64, 0.96, 0.34);
      for (const s of sides) {
        const slab = group(g, s * 0.91, 1.75, 0);
        box(slab, stone, 0, 0, 0, 0.91, 0.91, 1.31).rotation.z = s * 0.17;
        box(slab, paint, 0, 0.04, 0.66, 0.76, 0.15, 0.09).rotation.z = s * 0.17;
        for (const i of [-1, 1])
          gem(
            slab,
            0xc483fa,
            s * i * 0.23,
            0.54,
            0.19 * i,
            0.53,
            1.21,
            0.53,
          ).rotation.z = -s * (i === 1 ? 0.49 : 0.15);
      }
      ball(g, stone, 0, 1.84, 0, 1.4, 1.38, 1.34);
      mask(g, 1.89, 0.53, 1.13, paint);

      rig.perform = (t, l, h) => {
        core.scale.x = 0.64 + 0.48 * l;
        for (const hand of hands) {
          hand.position.y += l * 0.76;
          hand.userData.fit();
        }
      };
    } else {
      const king = map === 0,
        pale = !king && lane === 0;
      const paint = king ? 0x942349 : pale ? 0xe5ddff : 0x392651;
      const trim = king ? gold : pale ? 0x6781fa : 0xf4893b;
      cut(g, king ? "mantle" : pale ? "lunar silk" : "sun plate", (sweep) => {
        sweep(
          paint,
          [
            [0, 0.11, -0.156, 1.235, 0.951],
            [0, 0.228, -0.134, 1.167, 0.906, trim],
            [0, 1.031, 0, 0.629, 0.588],
            [0, 1.172, 0, 0.689, 0.616, trim],
            [0, 1.553, 0, 0.867, 0.683],
          ],
          10,
        );
        for (const d of sides)
          sweep(
            trim,
            [
              [d * 0.761, 0.194, 0.601, 0.071],
              [d * 0.37, 0.781, 0.532, 0.066],
              [d * 0.122, 1.481, 0.619, 0.091],
            ],
            5,
          );
      });
      ball(g, ink, 0, 1.94, 0, 1.27, 1.36, 1.23);
      mask(g, 1.92, 0.48, 1.12, king ? "#ffb145" : "#ffc1ff");
      for (const s of sides) {
        ball(g, trim, s * 0.69, 1.51, 0, 0.71, 0.64, 1.02);
        gem(g, trim, s * 0.239, 0.501, 0.71, 0.227, 0.543, 0.14).rotation.z =
          -s * 0.671;
        box(g, trim, s * 0.274, 2.172, 0.548, 0.649, 0.127, 0.226).rotation.z =
          s * 0.509;
        ball(g, paint, s * 0.87, 1.181, 0.093, 0.598, 0.803, 0.629);
      }
      const hands = fists(g, 0.82, ink, 0.56, paint);
      if (king) {
        crown(g, 2.39, 0);
        gem(g, 0xed2643, 0, 2.532, 0.709, 0.336, 0.511, 0.242);
        const sword = group(hands[1], 0.1, 0.84, 0.12);
        box(sword, gold, 0, 0.36, 0, 1, 0.22, 0.26);
        cut(sword, "broadsword", (sweep) => {
          sweep(leather, [
            [0, -0.49, 0, 0.14, 0.14, gold],
            [0, -0.34, 0, 0.12],
            [0, 0.36, 0, 0.12],
          ]);
          sweep(
            gold,
            [
              [0, 0.274, 0, 0.283, 0.176],
              [0, 1.861, 0, 0.35, 0.144],
              [0, 2.424, 0, 0.021, 0.023],
            ],
            6,
          );
          sweep(
            ivory,
            [
              [0, 0.483, 0.138, 0.076, 0.06],
              [0, 1.819, 0.118, 0.123, 0.051],
              [0, 2.167, 0.057, 0.017, 0.021],
            ],
            5,
          );
        });
        rig.perform = (t, l, h) => {
          for (const hand of hands) hand.userData.fit();
          // The wrist and the torso already contribute to the downswing.
          sword.rotation.x = 0.24 - 0.74 * l + 0.62 * h;
          sword.rotation.z = -0.23 + 0.47 * l;
        };
      } else {
        const halo = group(g, 0, 2.07, -0.44);
        if (pale) {
          cut(halo, "crescent", (sweep) =>
            sweep(
              ivory,
              Array.from({ length: 17 }, (_, i) => {
                const a = (i - 8) * 0.311;
                return [
                  1.218 * Math.sin(a),
                  -1.16 * Math.cos(a),
                  0,
                  0.041 + 0.364 * Math.sin((Math.PI * i) / 16),
                  0.158,
                ];
              }),
              8,
              [0, 0, 1],
            ),
          );
          for (const d of sides)
            gem(halo, gold, d * 1.212, -0.383, 0, 0.233, 0.794, 0.217);
        } else {
          for (let i = 0; i < 14; i++) {
            const ray = group(halo);
            ray.rotation.z = (i * Math.PI) / 7;
            gem(ray, trim, 0, 1.148, 0, 0.521, i % 2 ? 0.931 : 1.442, 0.49);
            box(ray, gold, 0, 1.148, 0, 0.591, 0.121, 0.189);
          }
        }
        rig.perform = (t, l, h) => {
          for (const hand of hands) hand.userData.fit();
          halo.rotation.z = pale ? 0.37 * Math.sin(t * 0.003) : t * 0.001;
          halo.scale.setScalar(1 + 0.27 * l - 0.22 * h);
        };
      }
    }
  }
  return { hero, invader, boss };
}
