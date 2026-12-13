// Local presentation only. A stride follows distance rather than animation
// time, so standing, turning, slow effects and rushing share one animation.
export function walk(m, o, dt, time, travel, reduced) {
  const body = m.body,
    { feet, hands } = body.userData;
  const hovering = o.type === 6 || o.type === 11;
  const heavy = o.type === 2 || o.type === 3;
  const runner = o.type === 1 || o.type === 10;
  const delta = Math.atan2(
    Math.sin(o.angle - body.rotation.y),
    Math.cos(o.angle - body.rotation.y),
  );
  const ease = 1 - Math.exp(-dt * 17);
  body.rotation.y += delta * (reduced || !m.pose ? 1 : ease);
  m.pose = true;
  const frozen = reduced || o.stun > 0;
  const step = frozen || travel > 2 ? 0 : travel;
  m.stride =
    (m.stride ?? o.id * 2.4) + step * (runner ? 4.8 : heavy ? 2.65 : 3.95);
  m.weight = frozen
    ? 0
    : (m.weight ?? 0) +
      (Math.min(1, step / (dt * 1.35 || 1)) - (m.weight ?? 0)) * ease;
  const weight = m.weight;
  const gait = Math.sin(m.stride) * weight;
  const lift = frozen ? 0 : Math.sin(time * 0.0044 + o.id);
  body.rotation.z +=
    gait * (heavy ? 0.075 : 0.048) -
    Math.max(-0.28, Math.min(0.28, delta)) * 0.57 * weight;
  body.rotation.x += weight * (runner ? 0.21 : 0.075);
  body.position.y += hovering
    ? 0.42 + lift * 0.17
    : Math.abs(gait) * (runner ? 0.13 : heavy ? 0.052 : 0.078);
  if (body.userData.wand) {
    const cast = !frozen && o.hexTarget ? 1 : 0;
    body.userData.wand.rotation.x = cast * (0.63 + 0.16 * lift);
    body.userData.wand.position.y = 0.96 + cast * 0.35;
    body.rotation.x -= cast * 0.14;
  }
  if (body.userData.flag)
    body.userData.flag.rotation.y = lift * 0.32 - weight * 0.64;
  if (!frozen && o.type === 10) {
    if (o.windup) {
      body.position.y -= 0.12;
      body.rotation.x += 0.36;
      body.rotation.z += 0.035 * Math.sin(time * 0.05);
    }
    if (o.rushing) body.rotation.x += 0.18;
  }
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
  const ease = 1 - (1 - t) ** 2;
  const drift = ghost ? 0 : heavy ? 0.27 : flying ? 1.12 : 0.53;
  s.position.x = m.x + Math.sin(body.rotation.y) * drift * ease;
  s.position.z = m.z + Math.cos(body.rotation.y) * drift * ease;
  const turn = m.side * ease;
  if (ghost) {
    body.position.y = m.height + 1.65 * t;
    body.rotation.y = m.yaw + 3 * t;
    s.scale.set(1 - t, 1 + t * 0.4 - 1.4 * t ** 3, 1 - t);
  } else {
    const shrink = 1 - Math.max(0, (t - 0.55) / 0.45) ** 2;
    s.scale.setScalar(shrink);
    body.position.y =
      Math.max(0, m.height - (flying ? 1.65 : 0.5) * t * t * 2) +
      (heavy ? 0.13 : 0.42) * 4 * t * (1 - t);
    body.rotation.x = (heavy ? 1.45 : 0.88) * ease;
    body.rotation.z = (flying ? 3.1 : heavy ? 0.5 : 1.56) * turn;
  }
}
