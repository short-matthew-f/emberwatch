// Articulated ground pieces on the actor layer. The resting terrain stays
// cached. Derive every pose from simulation time, including at 2x and pause.
const { sin, cos, PI } = Math;
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const easeOut = (t) => 1 - (1 - t) ** 3;
const turn = 2 * PI;
export function eruptionView(k, live, roots, shake) {
  const { group, box, cyl, ball, ring, beam, shade, glow, shine } = k;
  const g = group(live);
  const amber = roots ? "#ccff59" : "#ffbf3d";
  const flashColor = roots ? "#f8ffd2" : "#fff0ad";
  const rock = roots
    ? [0x5a281c, 0x8d5128, 0x476f2c]
    : [0xb86930, 0xf9bd5b, 0x883929];
  const cracks = group(g),
    pit = group(g),
    halo = group(g),
    blast = group(g);
  shade(g, 0, 0.05, 0, 12, 11);
  cyl(pit, 0x361523, 0, 0.14, 0, 6.6, 0.19, 1, 12);
  cyl(pit, amber, 0, 0.23, 0, 5.83, 0.12, 1, 12);
  cyl(pit, 0x190e1d, 0, 0.33, 0, 5.33, 0.16, 1, 12);
  ring(pit, roots ? "#688633" : "#c06025", 0, 0.43, 0, 1.88, 0.12);
  const warning = ring(halo, amber, 0, 0.31, 0, 5.7, 0.045);
  const shock = ring(blast, flashColor, 0, 0.42, 0, 1, 0.033);
  const wave = ring(blast, amber, 0, 0.36, 0, 1, 0.026);
  const flash = (roots ? shine : glow)(blast, 0, 1.45, 0, 1);
  const crown = [];
  // A displaced seam forks into hairline cracks. Their lips move first,
  // then the roots whip back or the masonry overturns.
  for (let i = 0; i < 10; i++) {
    const spoke = group(cracks);
    spoke.rotation.y = (i * turn) / 10;
    const d = i % 2 ? 1 : -1;
    const r = 5.3 + 1.7 * cos(i * 13);
    const line = [
      [0, 0],
      [d * 0.6, 2.5],
      [-d * 0.28, 3.6],
      [d * 0.76, r],
      [d * 0.18, r + 1.65],
    ];
    for (let j = 1; j < line.length; j++) {
      beam(spoke, 0x331323, line[j - 1], line[j], 0.72 - j * 0.11, 0.12, 0.14);
      beam(spoke, amber, line[j - 1], line[j], 0.38 - j * 0.066, 0.08, 0.23);
    }
    const ray = group(g);
    ray.rotation.y = spoke.rotation.y;
    const slab = group(ray, 0, 0, 2.94);
    box(slab, rock[i % 3], 0, 0, 0, 1.77, 1.04, 2.32);
    box(slab, roots ? 0x799433 : 0xf6cc73, 0, 0.54, -0.35, 1.73, 0.14, 1.52);
    if (!roots)
      box(slab, 0xb24f1c, 0, 0.65, -0.37, 0.33, 0.13, 1.13).rotation.y = 0.68;
    const spine = group(ray);
    if (roots) {
      const stem = cyl(spine, 0x673719, 0, 1, 0, 0.84, 2.4, 0.64, 6);
      stem.rotation.z = 0.16 * d;
      const hook = cyl(
        spine,
        0x96b42c,
        -0.54 * d,
        2.68,
        0.09,
        0.59,
        1.83,
        0.05,
        6,
      );
      hook.rotation.z = 0.46 * d;
      ball(spine, 0x739524, 0.28 * d, 1.76, 0.04, 1.36, 0.47, 0.86).rotation.z =
        d * 0.57;
    } else {
      box(spine, 0xb46328, 0, 1, 0, 0.72, 2.34, 0.83);
      box(spine, 0xffce64, 0, 2.17, 0, 1.04, 0.45, 1.04);
      box(spine, amber, 0, 1, 0.43, 0.26, 1.54, 0.08);
    }
    const spark = box(ray, flashColor, 0, 0, 0, 0.26, 1, 0.22);
    crown.push({ slab, spine, spark });
  }
  // Use the same rock as a rattling pebble, an airborne fragment and
  // a bouncing chip. Separate shadows sell the height without a light pass.
  const chips = Array.from({ length: 38 }, (_, i) => {
    const a = i * 2.39996,
      size = 0.4 + ((i * 7) % 17) * 0.059;
    const piece =
      i % 4 === 0
        ? box(g, amber, 0, 0, 0, 1, 1, 1)
        : ball(g, rock[i % 3], 0, 0, 0, 1);
    const shadow = shade(g, 0, 0.26, 0, 1);
    return { piece, shadow, x: cos(a), z: sin(a), size };
  });
  const clouds = Array.from({ length: 14 }, (_, i) => {
    const a = (i * turn) / 14 + 0.08 * sin(i * 24);
    return {
      x: cos(a),
      z: sin(a),
      puff: k.dust(g, 0, 0, 0, 1),
    };
  });
  let previous;
  return (s, map, reduced) => {
    const exit = s.phase === "Battle" && s.round.plan.eruption;
    const t = exit && s.time - exit.at;
    g.visible = !!exit && t >= -8.001 && t < 5;
    if (!g.visible) return;
    g.position.set(exit.x, map.surface(exit.x, exit.z) + 0.22, exit.z);
    const open = t >= -0.001,
      end = 1 - ramp(t, 3.65, 5);
    const split = ramp(t, -5, 0),
      heave = ramp(t, -2, 0);
    const swell = heave ** 3;
    const pulse = reduced ? 0 : sin(t * 8 + 1.5 * t * t);
    if (open && previous !== exit) {
      previous = exit;
      if (!reduced && t < 0.8) shake(9);
    }
    halo.visible = !open;
    warning.scale.setScalar(
      reduced ? 5 : 6 - 2 * ramp(t, -8, 0) + pulse * 0.18,
    );
    cracks.visible = t >= -5;
    cracks.scale.setScalar((reduced ? 1 : 0.25 + split * 0.75) * end);
    pit.visible = open;
    pit.scale.setScalar(end);

    blast.visible = open && !reduced && t < 0.88;
    if (blast.visible) {
      const u = easeOut(ramp(t, 0, 0.72));
      shock.scale.setScalar(2 + 12 * u);
      shock.visible = t < 0.55;
      wave.scale.setScalar(1 + 10 * easeOut(ramp(t, 0.06, 0.88)));
      flash.scale.setScalar(48 * (1 - ramp(t, 0, 0.48)) + 0.01);
    }
    crown.forEach(({ slab, spine, spark }, i) => {
      const p = reduced ? 1 : easeOut(ramp(t, 0, 0.28 + 0.06 * (i % 3)));
      const settle = reduced ? 1 : ramp(t, 0.26, 1.14);
      const lift = (1 - settle) ** 2;
      const jump = sin(PI * p) * (2 + (i % 3));
      slab.visible = open || (!reduced && heave > 0);
      slab.position.set(
        0,
        0.31 + jump + (open ? 0.5 * lift : swell),
        2.14 + p * 1.05,
      );
      slab.rotation.x = open ? 0.39 + lift * 0.97 : 0.74 * swell;
      slab.rotation.z = sin(i) * 0.29;
      slab.scale.setScalar(open ? end : heave);
      spine.visible = open && i % 3 !== 1;
      spine.position.set(0, 0.31, 2.8 + p * 0.46);
      spine.rotation.x = 0.36 + 0.75 * settle - 0.23 * sin(i);
      spine.scale.setScalar(p * (0.56 + 0.84 * lift) * end);
      spark.visible = blast.visible && t < 0.41;
      if (spark.visible) {
        spark.position.set(0, 1 + p * 3, 2 + p * 4);
        spark.rotation.x = 0.33 + 0.14 * (i % 4);
        spark.scale.y = (6 + (i % 3)) * (1 - ramp(t, 0, 0.4));
      }
    });
    if (reduced) {
      for (const { piece, shadow } of chips)
        piece.visible = shadow.visible = false;
      for (const { puff } of clouds) puff.visible = false;
      return;
    }
    chips.forEach(({ piece, shadow, x, z, size }, i) => {
      const age = Math.max(0, t - (i % 5) * 0.024);
      const flight = 0.57 + 0.041 * (i % 15);
      const u = age / flight;
      const fly =
        u <= 1 ? 4 * u * (1 - u) : u < 1.34 ? (u - 1) * (1.34 - u) * 5 : 0;
      const r =
        2.55 + (i % 7) * 0.35 + Math.min(1.42, u) * (3.5 + (i % 9) * 0.63);
      const hop = (0.5 + 0.5 * sin(t * 23 + i * 13)) ** 3 * heave;
      const h = open ? fly * (4.4 + (i % 7)) : hop * 1.54;
      const w =
        size *
        (open
          ? 1 - ramp(age, flight * 1.21, flight * 1.5)
          : 0.28 + split * 0.31);
      piece.visible = shadow.visible = w > 0.01 && (open || i % 3 === 0);
      piece.position.set(x * r, 0.42 + h, z * r);
      piece.rotation.set(age * 7, i + age * 3, age * 9);
      if (i % 4 === 0) piece.scale.set(w * 0.24, w * 1.49, w * 0.22);
      else piece.scale.set(w, w * 0.81, w * 0.86);
      shadow.position.set(x * r, 0.25, z * r);
      shadow.scale.setScalar((w * 1.92) / (1 + h * 0.16));
    });
    clouds.forEach(({ puff, x, z }, i) => {
      const u = ramp(t, 0.04, 1.05 + 0.12 * (i % 4));
      const r = 3.1 + easeOut(u) * (5 + (i % 3));
      const size = sin(u * PI) * (6.4 + (i % 3) * 1.5);
      puff.visible = u > 0 && u < 1;
      puff.position.set(x * r, 0.28 + u * 1.58, z * r);
      puff.scale.set(size, 1, size * 0.88);
    });
  };
}
