// A shared build choice. Index zero leaves the original battlefield intact.
export const works = {
  1: {
    name: "Minecart",
    options: ["West", "Center", "East"],
    color: "#ffc267",
    tip: "Run a cart against the selected column every 16s. Each pass strikes ground troops once.",
  },
  5: {
    name: "Lava vent",
    options: ["West", "Center", "East"],
    color: "#ff895a",
    tip: "Vent the selected road every 12s. The crater shifts each wave. It blocks new builds and stalls towers inside for 3s, but scorches enemies.",
  },
  6: {
    name: "Sun shrine",
    options: ["Ward", "Crystal"],
    color: "#fff295",
    tip: "Restore one ancient shrine for free. Every 4s it strikes up to three enemies near that base.",
  },
  7: {
    name: "Rift",
    options: ["Ward", "Crystal", "Spire"],
    color: "#ccadff",
    tip: "Open a return portal on the selected front for 10s from first contact. Each eligible enemy goes back 13 units once.",
  },
};
export function chooseWorks(s, p, a) {
  const w = works[s.map];
  if (
    !w ||
    s.phase !== "Build" ||
    p.dead ||
    p.offline ||
    a.map !== s.map ||
    a.wave !== s.wave ||
    a.from !== s.works ||
    !Number.isInteger(a.choice) ||
    a.choice < 0 ||
    a.choice > w.options.length
  )
    return "Check the current battlefield setting";
  s.works = a.choice;
}
// Distance measured back from the objective, including every curved segment.
export function along(m, route, d) {
  const path = m.paths[route],
    left = m.remaining[route];
  let i = 1;
  while (i < left.length - 1 && left[i] > d) i++;
  const f = Math.max(
    0,
    Math.min(1, (left[i - 1] - d) / (left[i - 1] - left[i] || 1)),
  );
  const [x, z] = path[i - 1],
    [a, b] = path[i];
  return {
    x: x + (a - x) * f,
    z: z + (b - z) * f,
    index: i,
    angle: Math.atan2(x - a, z - b),
  };
}
export function landmarks(s, m) {
  if (!s.works) return [];
  const lane = s.works - 1;
  if (s.map === 6) {
    const base = m.sites[lane].point;
    return [{ x: base.x, z: base.z - 2.8, r: 7 }];
  }
  if (s.map === 7)
    return m.goals.flatMap((site, i) =>
      site === m.sites[lane].point
        ? [{ ...along(m, i, 18), end: along(m, i, 31), route: i, r: 1.7 }]
        : [],
    );
  if (s.map === 5)
    return [{ ...along(m, lane, 13 + ((s.wave - 1) % 3) * 7), r: 3.6 }];
  if (s.map === 1) {
    const d = s.phase === "Build" ? 8 : (s.time % 16) * 5.6;
    return [
      { ...along(m, lane, d), r: 1.85, hidden: d > m.remaining[lane][0] },
    ];
  }
  return [];
}
export const lavaHot = (s) =>
  s.map === 5 &&
  !!s.works &&
  s.phase === "Battle" &&
  s.time % 12 >= 6 &&
  s.time % 12 < 9;
export function ventBlocked(s, m, b) {
  if (s.map !== 5 || !s.works) return false;
  const [point] = landmarks(s, m);
  return Math.hypot(point.x - b.x, point.z - b.z) < point.r;
}
export function operate(s, m, hit, effect, eligible) {
  if (!s.works) return;
  const points = landmarks(s, m),
    color = parseInt(works[s.map].color.slice(1), 16);
  const [point] = points;
  const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) <= a.r;
  const strike = (e, amount) => hit(s, null, e, amount, false, s.engine);
  if (s.map === 7) {
    for (const e of s.enemies) {
      if (e.hp <= 0 || e.returned || !eligible(e)) continue;
      const gate = points.find((a) => a.route === e.route && near(a, e));
      if (!gate) continue;
      if (!s.engine.until) s.engine.until = s.time + 10;
      if (s.time >= s.engine.until) break;
      effect(s, e, color, 1.5);
      e.x = gate.end.x;
      e.z = gate.end.z;
      e.index = gate.end.index;
      e.returned = true;
      effect(s, e, color, 1.5);
    }
    return;
  }
  if (s.map === 1) {
    if (point.hidden) return;
    const pass = 1 + Math.floor(s.time / 16);
    for (const e of s.enemies)
      if (e.hp > 0 && eligible(e) && e.cartPass !== pass && near(point, e)) {
        e.cartPass = pass;
        strike(e, 18 + s.wave * 3);
        effect(s, e, color, 0.9);
      }
    return;
  }
  if (s.time < s.engine.next) return;
  if (s.map === 5) {
    if (!lavaHot(s)) return;
    s.engine.next = s.time + 11.9;
    effect(s, point, color, point.r);
    for (const e of s.enemies)
      if (e.hp > 0 && e.type !== 7 && near(point, e))
        strike(e, 45 + s.wave * 9);
  } else {
    let count = 0;
    for (const e of s.enemies)
      if (e.hp > 0 && near(point, e)) {
        effect(s, point, color, 0, e);
        strike(e, 12 + s.wave * 2);
        if (++count === 3) break;
      }
    if (count) s.engine.next = s.time + 4;
  }
}
