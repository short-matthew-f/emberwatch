// Use the campaign Invoker's cast and interruption rules. Two escorted
// groups take the changed road, the first just after the free move window.
export function siegePoint(path, route, distance = 20) {
  for (let i = path.length - 1; i > 0; i--) {
    const [x, z] = path[i],
      [a, b] = path[i - 1],
      length = Math.hypot(a - x, b - z);
    if (length >= distance)
      return {
        route,
        x: x + ((a - x) * distance) / length,
        z: z + ((b - z) * distance) / length,
      };
    distance -= length;
  }
}
export function siegePacks(plan, path, route, lane) {
  const rune = siegePoint(path, route);
  plan.rune = rune;
  let at = plan.delay ?? 0.25;
  const strikes = [20, 40];
  for (let i = 0; i < plan.queue.length && strikes.length; i += 6) {
    const pack = plan.queue.slice(i, i + 6);
    if (
      at >= strikes[0] - 0.05 &&
      !pack.some((e) => e.formation || e.type === 3)
    ) {
      for (const [j, e] of pack.entries()) {
        e.route = route;
        e.lane = lane;
        e.type = [0, 1, 8, 1, 0, 1][j];
        if (j === 2) {
          e.siege = true;
          e.rune = rune;
        }
      }
      strikes.shift();
    }
    for (const e of pack) at += e.gap;
  }
  return plan;
}
