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
        const pull = 0.44 * load - 0.1 * hit;
        string.position.z = -0.38 - pull / 2;
        string.scale.y = Math.hypot(0.88, pull);
        string.rotation.x = side * Math.atan2(pull, 0.88);
        limb.rotation.x = side * (-0.14 * load + 0.09 * hit);
      }
      arrow.position.z = 1.04 - 0.53 * load;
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
  grip.position.z = o.hero === 1 ? 0.27 * hit : 0;
  const gait = o.moving && !reduced ? Math.sin(time * 0.016) : 0;
  for (const joint of joints) {
    const side = joint.userData.sign;
    const stride = 0.67 * side * gait * (1 - brace);
    if (!joint.userData.arm) {
      joint.rotation.x = stride + side * brace * 0.22;
      joint.rotation.z = side * brace * 0.26;
    } else if (side === -1) {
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
  cape.rotation.x = 0.42 + 0.37 * Math.abs(gait) + 0.52 * hit - 0.15 * load;
  cape.rotation.z = twist * 0.49;
  body.rotation.y += twist;
  body.rotation.x = -0.14 * load + 0.22 * hit;
  body.position.y = body.position.y * (1 - brace) + cast * 0.21 - 0.09 * load;
}

export function recoil(body, o, { load, strike, spent }) {
  const { crown, thrower, limbs, bolt, flame, forks, stone } = body.userData;
  if (crown) {
    const mechanical = limbs || o.type === 1 || o.type === 8;
    crown.position.y = mechanical ? 0.04 * load : 0.36 * load - 0.12 * strike;
    crown.position.z = mechanical ? -0.44 * strike : 0;
    crown.rotation.x = mechanical ? -0.12 * strike : 0;
    crown.rotation.y = mechanical ? 0 : load * 1.18 - strike * 0.58;
    if (limbs) {
      const nock = -0.21 - 0.82 * load + 0.47 * strike;
      bolt.visible = !spent;
      bolt.position.z = nock;
      for (const limb of limbs) {
        const { side, reach, cord } = limb.userData;
        const bend = 0.46 + 0.41 * load - 0.28 * strike;
        limb.rotation.y = side * bend;
        const dx = side * Math.cos(bend) * reach;
        const dz = limb.position.z - Math.sin(bend) * reach - nock;
        cord.position.x = dx / 2;
        cord.position.z = nock + dz / 2;
        cord.rotation.y = -Math.atan2(dz, dx);
        cord.scale.x = Math.hypot(dx, dz);
      }
    } else if (flame) {
      flame.scale.y = 0.23 + load * 0.91 + strike * 1.32;
      flame.scale.x = flame.scale.z = 0.68 + load * 0.23;
    } else if (!mechanical)
      crown.scale.setScalar(1 + 0.14 * load - 0.09 * strike);
    if (forks) forks.scale.x = 1 - 0.24 * load + 0.3 * strike;
  } else if (thrower) {
    thrower.rotation.x = -0.58 * load + 1.6 * strike;
    stone.visible = !spent;
  } else if (o.type === 13) body.scale.y *= 1 + strike * 0.85;
  else if (!o.delay) body.scale.y *= 1 + strike * 0.2 - load * 0.09;
}

export function enemyPose(m, o, attack, warning, time, reduced) {
  const body = m.body;
  const boss = o.type === 3,
    heavy = boss || o.type === 2;
  let { load, strike } = attack;
  if (!reduced && !(o.stun > 0)) {
    if (warning > 0) {
      load = Math.max(load, Math.max(0, 1 - warning / 1.6));
      m.release = time + warning * 1000;
    } else if (boss && time >= m.release)
      strike = Math.max(strike, 1 - (time - m.release) / 290);
    if (o.windup > 0) load = Math.max(load, 1 - o.windup / 2.4);
    if (o.rushing) strike = 1;
  } else load = strike = 0;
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
  // Resist small hits, buckle under large ones. Project world-space
  // momentum onto the target's pitch and roll axes.
  const age = Math.max(0, time - (m.holdUntil ?? m.hurt));
  const power = heavy
    ? Math.min(boss ? 0.39 : 0.87, 0.08 + m.force / (boss ? 270 : 90))
    : 1;
  body.position.x = body.position.z = 0;
  if (!reduced && time >= m.hurt && age < 230) {
    const kick = power * (m.critical ? 1.48 : 1) * (1 - age / 230) ** 2;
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
