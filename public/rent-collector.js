import { changeAt } from "./shift.js";
import { collectorPosition, lockAt, runAt } from "./market.js";
import { ease, phase } from "./atlas-kit.js";

// The shoulders, arms, pack and feet have independent pivots. Facing +Z.
export function rentCollector({ live, group, box, cyl, ball, ring, build }) {
  const root = group(live),
    body = group(root),
    head = group(body, 0, 2.7, 1.13);
  head.scale.setScalar(1.17);
  const ox = 0x3b2421,
    walnut = 0x743720,
    leather = 0xaa5420,
    coat = 0xb32021,
    scarlet = 0xeb4030,
    gold = 0xffb129,
    ivory = 0xffe4ad,
    dark = 0x261925;
  const arms = [],
    legs = [];
  cyl(body, gold, 0, 0.93, 0, 2.46, 0.14, 0.98);
  cyl(body, coat, 0, 1.32, 0, 2.51, 0.7, 0.75);
  ball(body, coat, 0, 2, 0, 2.59, 1.81, 1.78);
  cyl(body, walnut, 0, 1.41, 0, 2.24, 0.35);
  ball(body, gold, 0, 1.4, 1.08, 0.96, 0.96, 0.32);
  ball(head, ox, 0, 0, 0, 1.65, 1.67, 1.61);
  ball(head, walnut, 0, -0.25, 0.65, 1.18, 0.8, 0.76);
  ring(head, gold, 0, -0.5, 1.07, 0.34, 0.3).rotation.x = 0;
  for (const d of [-1, 1]) {
    const leg = group(root, d * 0.65, 0.97, 0);
    legs.push(leg);
    ball(leg, ox, 0, -0.27, 0, 0.95, 1.02, 0.86);
    box(leg, dark, 0, -0.77, 0.14, 0.76, 0.42, 0.94);
    const arm = group(body, d * 1.3, 2.26, 0);
    arms.push(arm);
    ball(arm, coat, 0, 0, 0, 1.25, 1.16, 1.22);
    ball(arm, scarlet, 0, 0.23, 0, 1.31, 0.65, 1.25);
    cyl(arm, gold, 0, -0.62, 0.34, 1.24, 0.77, 0.86, 9).rotation.x = -0.47;
    for (let j = -1; j <= 1; j++) {
      box(arm, walnut, j * 0.29, -1.09, 0.72, 0.32, 0.64, 0.69).rotation.x =
        -0.5;
      ball(arm, ivory, j * 0.32, -0.47, 0.83, 0.17);
    }
    box(body, gold, d * 0.73, 1.87, 0.75, 0.24, 1.45, 0.18).rotation.z =
      -d * 0.55;
    ball(head, "#ffc327", d * 0.33, 0.19, 0.68, 0.29, 0.24, 0.26);
    box(head, ox, d * 0.42, 0.36, 0.71, 0.64, 0.2, 0.24).rotation.z = d * 0.41;
    ball(head, dark, d * 0.27, -0.26, 1.01, 0.18, 0.14, 0.13);
    cyl(head, ivory, d * 1, 0.16, 0.06, 0.7, 0.93, 0.79, 7).rotation.z =
      -d * 1.48;
    cyl(head, ivory, d * 1.54, 0.36, 0.06, 0.59, 0.63, 0.76, 7).rotation.z =
      -d * 0.77;
    cyl(head, ivory, d * 1.61, 0.93, 0.06, 0.48, 0.82, 0.04, 7).rotation.z =
      d * 0.32;
  }
  ball(head, coat, 0, 0.72, 0, 1.96, 0.7, 1.54);
  cyl(head, scarlet, 0, 0.65, 0, 1.67, 0.14, 1, 10);
  ball(head, gold, 0, 0.72, 0.78, 0.32);
  const plume = group(head, 0, 1, 0);
  ball(plume, scarlet, 0.36, 0.44, 0, 0.47, 1.54, 0.43).rotation.z = -0.78;
  ball(plume, coat, 0.98, 0.81, 0, 1.44, 0.35, 0.4).rotation.z = -0.19;
  const pack = group(body, 0, 1.98, -1.19);
  box(pack, walnut, 0, -0.85, 0, 1.93, 0.24, 1.62);
  for (const d of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      box(
        pack,
        i % 2 ? leather : walnut,
        i * 0.36,
        0,
        d * 0.8,
        0.35,
        1.87,
        0.14,
      );
      box(pack, leather, d * 0.9, 0, i * 0.32, 0.17, 1.87, 0.31);
    }
    for (const y of [-0.61, 0.82]) {
      box(pack, gold, 0, y, d * 0.89, 2.01, 0.15, 0.15);
      box(pack, gold, d * 0.95, y, 0, 0.14, 0.15, 1.84);
    }
  }
  const cargo = group(pack, 0, 0.8, 0);
  const circle = ring(live, "#ffda65", 0, 0.58, 0, 6, 0.048);
  const shadow = cyl(root, 0x543725, 0, 0.09, 0, 3.86, 0.08);
  shadow.scale.z = 2.9;
  let carried;
  return function pose(m, t, reduced) {
    root.visible = !!m;
    circle.visible = !!m?.loot;
    if (!m) return;
    const { x, z } = collectorPosition(m, t);
    const returning = t >= changeAt;
    const wind = phase(t, lockAt, runAt) * (1 - phase(t, runAt, runAt + 0.23));
    const slam =
      phase(t, changeAt - 0.16, changeAt) *
      (1 - phase(t, changeAt, changeAt + 0.48));
    const turn = phase(t, changeAt + 0.16, changeAt + 0.72);
    const stride = Math.sin((t - changeAt) * (returning ? 11 : 19));
    const walking = t >= runAt && (!returning || turn > 0.6);
    const step = walking && !reduced ? stride : 0;
    const recoil =
      m.caught && !reduced
        ? Math.sin(Math.PI * ease((t - m.caught) / 0.62))
        : 0;
    root.position.set(x, 0.45, z);
    root.rotation.y = Math.atan2(m.tx - m.x, m.tz - m.z) + turn * Math.PI;
    root.scale.setScalar(
      1.74 * (m.caught ? 1 - phase(t, m.caught + 0.33, m.caught + 1) : 1),
    );
    body.position.y = reduced
      ? 0
      : 0.13 * Math.abs(step) - 0.23 * wind - 0.31 * slam + 0.48 * recoil;
    body.rotation.x = reduced
      ? 0
      : 0.15 * wind + (walking && !returning ? 0.4 : 0) - recoil * 0.56;
    head.rotation.x = -0.48 + wind * 0.24 + slam * 0.29;
    plume.rotation.x = -0.4 - 0.28 * step;
    pack.rotation.x = -0.13 + 0.1 * step;
    arms.forEach((a, i) => {
      const side = i ? 1 : -1;
      a.rotation.x =
        -0.18 + side * step * 0.78 + 0.62 * wind - 1.42 * slam - recoil;
      legs[i].rotation.x = -side * step * 0.69;
      legs[i].position.y = 0.97 + Math.max(0, -side * step) * 0.35;
    });
    if (m.loot && m.loot !== carried) {
      cargo.clear();
      build(cargo, m.loot);
      cargo.scale.setScalar(0.76);
      carried = m.loot;
    }
    cargo.visible = !!m.loot;
    circle.position.set(x, 0.58, z);
  };
}
