import { CHARGER, WINDUP, HEX_CAST } from "./threats.js";

// Local presentation only. A stride follows distance rather than animation
// time, so standing, turning, slow effects and rushing share one animation.
export function walk(m, o, dt, time, travel, reduced) {
  const body = m.body,
    { feet, hands } = body.userData;
  const hovering = o.type === 6 || o.type === 11;
  const heavy = o.type === 2 || o.type === 3;
  const runner = o.type === 1 || o.type === 10;
  const held = !reduced && time < m.holdUntil;
  const delta = Math.atan2(
    Math.sin(o.angle - body.rotation.y),
    Math.cos(o.angle - body.rotation.y),
  );
  const ease = held ? 0 : 1 - Math.exp(-dt * 17);
  body.rotation.y +=
    delta *
    (reduced || !m.pose ? 1 : held ? 0 : heavy ? 1 - Math.exp(-dt * 7) : ease);
  m.pose = true;
  const frozen = reduced || o.stun > 0;
  const step = frozen || held || travel > 2 ? 0 : travel;
  m.stride =
    (m.stride ?? o.id * 2.4) + step * (runner ? 4.8 : heavy ? 2.65 : 3.95);
  m.weight = frozen
    ? 0
    : (m.weight ?? 0) +
      (Math.min(1, step / (dt * 1.35 || 1)) - (m.weight ?? 0)) * ease;
  const weight = m.weight;
  const gait = Math.sin(m.stride) * weight;
  const lift = frozen ? 0 : Math.sin((held ? m.hurt : time) * 0.0044 + o.id);
  body.rotation.z +=
    gait * (heavy ? 0.075 : 0.048) -
    Math.max(-0.28, Math.min(0.28, delta)) * 0.57 * weight;
  body.rotation.x += weight * (runner ? 0.21 : 0.075);
  body.position.y += hovering
    ? 0.42 + lift * 0.17
    : Math.abs(gait) * (runner ? 0.13 : heavy ? 0.052 : 0.078);
  if (feet)
    for (const foot of feet) {
      const { side, rest } = foot.userData;
      const swing = side * gait;
      foot.position.z = rest + swing * (runner ? 0.32 : 0.22);
      foot.position.y =
        (o.type === 10 ? 0.22 : 0.18) +
        Math.max(0, Math.cos(m.stride) * side) * weight * 0.17;
      foot.rotation.x = -swing * 0.48;
    }
  if (hands)
    for (const arm of hands)
      arm.position.z = 0.25 - arm.userData.side * gait * 0.26;
  if (o.type === 7) body.position.y += lift * 0.15;
}

export function fall(m, t) {
  const s = m.g,
    body = m.body;
  const ghost = m.type === 6 || m.type === 11;
  const flying = m.type === 7;
  const heavy = m.type === 2 || m.type === 3;
  const flight = Math.min(1, t / 0.64);
  const ease = 1 - (1 - flight) ** 2;
  const drift = ghost
    ? 0
    : heavy
      ? 0.34
      : flying
        ? 1.12
        : m.contact?.critical
          ? 1.23
          : 0.78;
  const angle = m.direction ?? m.yaw;
  s.position.x = m.x + Math.sin(angle) * drift * ease;
  s.position.z = m.z + Math.cos(angle) * drift * ease;
  const turn = m.side * ease;
  if (ghost) {
    body.position.y = m.height + 1.65 * t;
    body.rotation.y = m.yaw + 3 * t;
    s.scale.set(1 - t, 1 + t * 0.4 - 1.4 * t ** 3, 1 - t);
  } else {
    const shrink = 1 - Math.max(0, (t - 0.7) / 0.3) ** 2;
    s.scale.setScalar(shrink);
    const bounce = Math.max(0, 1 - ((t - 0.72) / 0.08) ** 2);
    body.position.y =
      m.height * (1 - flight ** 2) +
      (heavy ? 0.09 : 0.45) * 4 * flight * (1 - flight) +
      bounce * (heavy ? 0.04 : 0.12);
    // Tip around an axis perpendicular to the blow. Large enemies buckle
    // first, then topple quickly once their weight passes their feet.
    const tilt = (heavy ? flight ** 2 : ease) * 1.47 - bounce * 0.12;
    body.rotation.order = "YXZ";
    body.rotation.x = m.pitch * (1 - ease) + Math.cos(angle - m.yaw) * tilt;
    body.rotation.z =
      m.roll * (1 - ease) -
      Math.sin(angle - m.yaw) * tilt +
      (flying ? turn * 3.1 : 0);
  }
}

// Gear and the dominant arm share a shoulder pivot. The Warden twists
// through contact while the casters lead with the tip of their staff.
export function strike(
  body,
  o,
  { load, strike: hit, spent },
  cast,
  time,
  reduced,
  stridePhase = time * 0.016,
) {
  const { grip, joints, cape, limbs, arrow, bottle } = body.userData;
  let pitch = 0,
    yaw = 0,
    roll = 0,
    twist = 0;
  switch (o.hero) {
    case 0:
      pitch = -0.16 * load + 0.23 * hit;
      roll = -0.39 * load + 0.16 * hit;
      twist = -0.43 * load + 0.13 * hit;
      for (const limb of limbs) {
        const side = limb.userData.side;
        const string = limb.userData.string;
        const flex = -0.14 * load + 0.09 * hit;
        limb.rotation.x = side * flex;
        // Flex the wood independently, then join its tip to the nock in
        // local limb space so the string cannot slide through the arrow.
        const nock = -0.38 - 0.49 * load + 0.11 * hit;
        const dz = nock * Math.cos(flex) + 0.38;
        const dy = 0.88 - nock * Math.sin(flex);
        string.position.set(0, side * (0.88 - dy / 2), -0.38 + dz / 2);
        string.scale.y = Math.hypot(dy, dz);
        string.rotation.x = -side * Math.atan2(dz, dy);
      }
      arrow.position.z = 1.295 - 0.49 * load + 0.11 * hit;
      arrow.visible = !spent;
      break;
    case 1:
      pitch = -1.29 * load + 0.99 * hit;
      yaw = 0.57 * load - 0.68 * hit;
      roll = -0.62 * load - 0.19 * hit;
      twist = 0.85 * load - 0.56 * hit;
      break;
    case 2:
      pitch = -0.54 * load + 1.04 * hit;
      roll = -0.51 * load;
      twist = 0.29 * load - 0.25 * hit;
      break;
    case 3:
      pitch = -0.45 * load + 0.57 * hit;
      roll = -0.87 * load + 0.39 * hit;
      twist = 0.43 * load - 0.42 * hit;
      break;
    case 4:
      pitch = 0.43 * load - 0.64 * hit;
      roll = -0.88 * hit;
      twist = -0.38 * load + 0.41 * hit;
      break;
    case 5:
      pitch = -2.34 * load + 0.38 * hit;
      twist = 0.69 * load - 0.44 * hit;
      roll = -0.43 * load;
      bottle.visible = !spent;
      break;
  }
  const lift = cast * 1.15,
    brace = Math.min(1, load + hit + cast);
  grip.rotation.set(pitch - lift, yaw, roll - lift * 0.36);
  grip.position.z = o.hero === 0 ? 0.43 * load : o.hero === 1 ? 0.27 * hit : 0;
  grip.position.y = 1.15 + (o.hero === 0 ? 0.229 * load : 0);
  const gait = o.moving && !reduced ? Math.sin(stridePhase) : 0;
  for (const joint of joints) {
    const side = joint.userData.sign;
    const stride = 0.67 * side * gait * (1 - brace);
    if (!joint.userData.arm) {
      joint.rotation.x = stride + side * brace * 0.22;
      joint.rotation.z = side * brace * 0.26;
    } else if (side === -1) {
      joint.position.y = grip.position.y;
      joint.position.z = grip.position.z;
      joint.rotation.copy(grip.rotation);
      joint.rotation.x += stride;
    } else {
      joint.rotation.set(
        stride - lift - (o.hero === 0 ? 1.12 : 0.54) * load + hit * 0.41,
        -0.47 * load,
        0.46 * (cast + load),
      );
    }
  }
  body.userData.drawBow?.();
  const { head, mantle, tail, shield, focus } = body.userData;
  if (head) {
    head.rotation.x = 0.13 * load - 0.12 * hit;
    head.rotation.y = -twist * 0.56;
  }
  if (mantle)
    mantle.forEach(
      (a, i) =>
        (a.rotation.z = (i ? 1 : -1) * (0.17 * load + 0.75 * hit + 0.9 * cast)),
    );
  if (body.userData.scarf)
    body.userData.scarf.rotation.x = 0.2 + 0.17 * gait + 0.35 * hit;
  if (tail) tail.rotation.y = 0.39 * gait - 0.47 * twist;
  if (shield) {
    shield.position.z = 0.62 + 0.31 * load;
    shield.rotation.y = -0.32 * load + 0.27 * hit;
  }
  if (focus)
    focus.rotation.y = (reduced ? 0 : time * 0.00095) + load * 0.89 + cast * 2;
  cape.rotation.x = 0.42 + 0.37 * Math.abs(gait) + 0.52 * hit - 0.15 * load;
  cape.rotation.z = twist * 0.49;
  body.rotation.y += twist;
  body.rotation.x =
    -(o.hero === 1 ? 0.24 : 0.16) * load + (o.hero === 1 ? 0.33 : 0.23) * hit;
  body.position.y = body.position.y * (1 - brace) + cast * 0.21 - 0.09 * load;
}

export function recoil(body, o, pose, time = 0, age = 0, plan) {
  const drive = body.userData.drive;
  if (drive) drive(pose, time, o, age, plan);
  else if (!o.delay && !body.userData.hammer)
    body.scale.y *= 1 + pose.strike * 0.15 - pose.load * 0.085;
}

// The head loads against the front hooves. Recoil is a temporary render
// offset along the impact normal, never a displacement of the path follower.
export function ramPose(m, o, time, reduced) {
  const { body, collision } = m;
  const head = body.userData.ramHead;
  if (head) head.rotation.x = 0;
  if (reduced) return;
  const age = time - (collision?.time ?? -Infinity);
  if (age >= 0 && age < 470) {
    const t = age / 470;
    const kick = Math.sin(Math.PI * Math.sqrt(t)) * (1 - t);
    const push =
      (collision.blocked ? 0.7 : 0.36) * kick -
      0.14 * Math.max(0, 1 - age / 65);
    body.position.x -= Math.sin(collision.angle) * push;
    body.position.z -= Math.cos(collision.angle) * push;
    body.position.y += 0.24 * kick;
    body.rotation.x -= 0.36 * kick;
    if (head) head.rotation.x = 0.28 * Math.max(0, 1 - age / 80) - 0.42 * kick;
  } else if (o.windup > 0) {
    const load = 1 - o.windup / WINDUP;
    const paw = Math.sin(load * Math.PI * 5) ** 2;
    body.position.x -= Math.sin(o.angle) * load * 0.28;
    body.position.z -= Math.cos(o.angle) * load * 0.28;
    body.position.y += 0.055 * paw;
    if (head) head.rotation.x = 0.47 * load + 0.06 * paw;
    for (const foot of body.userData.feet ?? []) {
      if (foot.userData.rest > 0 && foot.userData.side > 0) {
        foot.position.y += paw * 0.18;
        foot.position.z -= paw * 0.28;
      }
    }
  } else if (head)
    head.rotation.x =
      (o.rushing ? 0.26 : 0) - 0.055 * Math.cos(m.stride * 2) * m.weight;
}

export function bracePose(m, time, reduced) {
  const { body, collision } = m;
  const t = (time - collision.time) / 360;
  const kick =
    reduced || t < 0 || t >= 1 ? 0 : Math.sin(2 * Math.PI * t) * (1 - t) ** 2;
  const tilt = (collision.blocked ? 0.18 : 0.33) * kick;
  const along = collision.angle - body.rotation.y;
  body.rotation.x = tilt * Math.cos(along);
  body.rotation.z -= tilt * Math.sin(along);
  body.position.x = Math.sin(collision.angle) * tilt;
  body.position.z = Math.cos(collision.angle) * tilt;
  if (!kick && (reduced || t >= 1)) delete m.collision;
}

export function enemyPose(m, o, attack, warning, time, reduced, channel = 0) {
  const body = m.body;
  const boss = o.type === 3,
    heavy = boss || o.type === 2;
  let { load, strike } = attack;
  if (!reduced && !(o.stun > 0)) {
    if (warning > 0) {
      // Begin the downswing before impact. At warning expiry the boss
      // reaches the strike pose instead of snapping there in a single tick.
      const release = Math.max(0, 1 - warning / 0.164);
      const snap = release * release * (3 - 2 * release);
      load = Math.max(load, Math.max(0, 1 - warning / 1.6) * (1 - snap));
      strike = Math.max(strike, snap);
      m.release = time + warning * 1000;
    } else if (boss && time >= m.release)
      strike = Math.max(strike, 1 - (time - m.release) / 290);
    if (o.windup > 0 && o.type !== CHARGER)
      load = Math.max(load, 1 - o.windup / HEX_CAST);
    if (channel > 0) load = Math.max(load, Math.min(1, channel));
    if (o.rushing) strike = o.type === CHARGER ? 0.14 : 1;
  } else {
    load = strike = 0;
    delete m.release;
  }
  body.rotation.x += -0.26 * load + 0.39 * strike;
  body.rotation.z += m.side * (load * 0.15 - strike * 0.12);
  body.position.y -= load * (heavy ? 0.18 : 0.08);
  if (body.userData.hands)
    for (const hand of body.userData.hands) {
      const both = heavy || o.type === 5;
      const weight = both || hand.userData.side === m.side ? 1 : -0.32;
      hand.position.y = (heavy ? 0.51 : 0.22) * load * weight;
      hand.position.z += weight * (0.69 * strike - 0.3 * load);
      hand.rotation.x = weight * (-0.46 * load + 0.32 * strike);
    }
  body.userData.perform?.(
    reduced || o.stun > 0 ? 0 : time,
    load,
    strike,
    m.weight * Math.sin(m.stride),
    m.stride,
    m.weight,
  );
  // Resist small hits, buckle under large ones. Project world-space
  // momentum onto the target's pitch and roll axes.
  const age = Math.max(0, time - (m.holdUntil ?? m.hurt));
  const power = heavy
    ? Math.min(boss ? 0.39 : 0.87, 0.08 + m.force / (boss ? 270 : 90))
    : 1;
  body.position.x = body.position.z = 0;
  if (!reduced && time >= m.hurt && age < 230) {
    // Heavy pieces settle back on their base with a smaller counterstroke.
    const kick =
      power *
      (m.critical ? 1.56 : 1.09) *
      (1 - age / 230) ** 1.6 *
      Math.cos(age * (heavy ? 0.012 : 0.014));
    const angle = (m.direction ?? body.rotation.y + Math.PI) - body.rotation.y;
    if (m.direction != null) {
      const distance = kick * (heavy ? 0.1 : m.critical ? 0.25 : 0.1);
      body.position.x = Math.sin(m.direction) * distance;
      body.position.z = Math.cos(m.direction) * distance;
    }
    body.rotation.x += 0.42 * kick * Math.cos(angle);
    body.rotation.z -= 0.39 * kick * Math.sin(angle);
    body.position.y += kick * (heavy ? -0.19 : 0.19);
  }
}
