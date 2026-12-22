// Strike history is local to the simulation. Only the one-shot ward and its
// expiry need to travel to clients. Retries start with a fresh wave object.
const contacts = new WeakMap();
export function crystalLoss(s, site, amount, enemy) {
  const key = site.key,
    hp = s[key],
    r = s.realm;
  if (!hp || !r || !enemy || !s.watch) return Math.min(hp, amount);
  const ward = r.wards?.[key];
  if (ward?.wave === s.wave && s.time < ward.until) return 0;
  let recent = contacts.get(s.watch);
  if (!recent) contacts.set(s.watch, (recent = {}));
  const times = (recent[key] ??= []);
  while (times.length && times[0] <= s.time - 0.9) times.shift();
  // The first two impacts land in full. A crowd can still overwhelm the crystal.
  if (enemy.type !== 3 && times.length >= 2)
    amount = Math.max(
      1,
      Math.round(amount * Math.max(0.62, 1 - 0.1 * (times.length - 1))),
    );
  times.push(s.time);
  // Keep optional villages subject to their own evacuation rules.
  const floor = Math.ceil(site.max * 0.15);
  if (!ward && r.id !== "shore" && hp > floor && hp - amount <= floor) {
    r.wards ??= {};
    r.wards[key] = { wave: s.wave, until: s.time + 3 };
    return hp - floor;
  }
  return Math.min(hp, amount);
}
