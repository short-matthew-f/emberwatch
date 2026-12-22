// Fit an underground pack inside an existing break between columns. The
// following gate keeps its original tick, even after a delayed root change.
function ticks(gap) {
  let n = 0;
  do {
    n++;
    gap -= 0.05;
  } while (gap > 0);
  return n;
}

// Return at most one sound per simulation step. Never schedule across a
// pause or a speed change, and avoid a second timebase for the warning.
export function eruptionSound(mouth, time) {
  const t = Math.round((time - mouth.at) * 20);
  if (t === -160 || t === -94 || t === -35) return "burrow";
  if (t === -100 || t === -40 || t === -12) return "crack";
  if (t === 0) return mouth.roots ? "uproot" : "sandburst";
  if (t === 9 || t === 22) return "rubble";
}

export function addEruption(plan, map, wave) {
  const roots = map.trial === "glass";
  if ((!roots && map.trial !== "palace") || (wave !== 5 && wave !== 7)) return;
  const late = wave === 7;
  const route = roots || !late ? 1 : 0;
  const path = map.paths[route];
  // The root and gallery paths share the bend. The palace flank emerges
  // on B, then on A, behind the courts and independent of either sealed door.
  const index = path.length - (roots ? 3 : 1);
  const [a, b] = path[index - 1],
    [u, v] = path[index];
  const back = roots ? 4.8 : late ? 15 : 19;
  const fraction = 1 - back / Math.hypot(u - a, v - b);
  const x = a + (u - a) * fraction,
    z = b + (v - b) * fraction;
  const types = late
    ? [2, 0, 1, 0, 1, 0]
    : roots
      ? [0, 1, 0, 0, 1, 0]
      : [0, 0, 1, 0];
  const slot = 6 * (roots ? (late ? 5 : 4) : late ? 4 : 3);
  const lead = plan.queue[slot - 1];
  const original = ticks(lead.gap);
  const tickGap = 5;
  // Use the midpoint of a tick interval to avoid an extra frame at a
  // floating point boundary. Leave a little space on both sides.
  const gap = (n) => (n - 0.5) / 20;
  const start = Math.floor((original - (types.length - 1) * tickGap) / 2);
  lead.gap = gap(start);
  let impact = ticks(plan.delay ?? 0.25);
  for (let i = 0; i < slot; i++) impact += ticks(plan.queue[i].gap);
  const mouth = { x, z, index, at: impact / 20, count: types.length, roots };
  plan.eruption = mouth;
  plan.queue.splice(
    slot,
    0,
    ...types.map((type, i) => ({
      lane: route,
      route,
      type,
      mouth,
      health: lead.health * (roots ? 0.92 : late ? 1.05 : 0.9),
      gap: gap(
        i === types.length - 1 ? original - start - i * tickGap : tickGap,
      ),
    })),
  );
}
