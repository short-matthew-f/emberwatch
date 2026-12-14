// Times are presentation milliseconds. Nothing in this module advances the
// simulation, changes targeting or schedules a second network message.
export function flightTime(kind, distance) {
  if (kind === "beam" || kind === "lightning") return 0;
  if (kind === "sweep") return 60;
  if (kind === "lob") return 275;
  if (kind === "volley") return 150;
  return Math.min(185, 68 + distance * 12);
}
export function attackPlan(kind, distance, enemy) {
  const melee = enemy != null && kind === "hurt";
  const wind = melee
    ? enemy === 3
      ? 270
      : enemy === 2
        ? 185
        : enemy === 1
          ? 65
          : 110
    : kind === "sweep"
      ? 120
      : kind === "lob"
        ? 125
        : kind === "arrow"
          ? 80
          : 90;
  const contact = wind + (melee ? 55 : flightTime(kind, distance));
  const follow = melee || kind === "sweep" ? contact : wind + 32;
  const end =
    follow + (melee || kind === "lob" || kind === "sweep" ? 210 : 140);
  return { wind, contact, follow, end };
}

function smooth(t) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}
const rest = { load: 0, strike: 0, spent: false };
export function pose(plan, age, reduced) {
  if (!plan || reduced || age < 0 || age >= plan.end) return rest;
  const { wind, follow, end } = plan;
  // Settle into the loaded pose before a fast swing, hold the contact
  // silhouette briefly, then ease back to idle.
  const snap = smooth((age - wind) / (follow - wind));
  return {
    load: smooth(age / (wind * 0.82)) * (1 - snap),
    strike: snap * (1 - smooth((age - follow - 32) / (end - follow - 32))),
    spent: age >= wind && age < end - 35,
  };
}

// Hold only the on-model health bar. Successive shots keep independent
// arrival times, so sustained fire cannot indefinitely postpone a reaction.
export function health(m, hp, time, reduced) {
  const delta = m.hp - hp;
  m.hp = hp;
  const hit = m.contact;
  m.contact = null;
  if (reduced || hp > m.shownHp) {
    m.hits = undefined;
    m.shownHp = hp;
    return;
  }
  if (delta > 0) {
    const due = hit?.at ?? time;
    (m.hits ??= []).push({
      due,
      delta,
      angle: hit?.angle,
      critical: hit?.critical,
    });
  }
  if (delta < 0) m.shownHp += -delta;
  if (!m.hits?.length) return;
  for (let i = m.hits.length - 1; i >= 0; i--) {
    const h = m.hits[i];
    if (time < h.due) continue;
    m.shownHp -= h.delta;
    // Several attacks can arrive on the same render frame. Keep the latest
    // reaction, and let a critical keep its short contact pose through chip hits.
    if (
      h.due >= (m.hurt ?? -Infinity) &&
      (h.critical || h.due >= (m.holdUntil ?? -Infinity))
    ) {
      m.hurt = h.due;
      m.holdUntil = h.due + (h.critical ? 58 : 0);
      m.force = h.delta;
      m.direction = h.angle;
      m.critical = !!h.critical;
    }
    m.hits.splice(i, 1);
  }
  if (!m.hits.length) m.shownHp = hp;
}
