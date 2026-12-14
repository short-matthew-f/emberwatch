// These counters never enter saves, game snapshots, or the input stream.
// A tracker is attached only for a consenting run. Dropping it discards the run.
const sessions = new WeakMap();
export const stats = (s) => sessions.get(s);
export const stopReport = (s) => sessions.delete(s);
export function startReport(s, submit) {
  sessions.set(s, {
    submit,
    waves: [],
    towers: new Map(),
    heroes: new Map(),
    earned: 0,
    spent: 0,
    drops: 0,
    ping: 0,
    samples: 0,
    party: s.players.length,
  });
}

export function towerStats(r, type) {
  if (!r.towers.has(type))
    r.towers.set(type, {
      placed: 0,
      cost: 0,
      damage: 0,
      failed: 0,
      canceled: 0,
    });
  return r.towers.get(type);
}
export function heroStats(r, hero) {
  if (!r.heroes.has(hero)) r.heroes.set(hero, { damage: 0, burst: 0, art: 0 });
  return r.heroes.get(hero);
}
export function investment(s, type, cost, placed = false) {
  const r = stats(s);
  if (!r) return;
  r.spent += cost;
  const tower = towerStats(r, type);
  if (placed) tower.placed++;
  tower.cost += cost;
}
export function buildIssue(s, type, kind) {
  const r = stats(s);
  if (r && (kind === "failed" || kind === "canceled"))
    towerStats(r, type)[kind]++;
}

export function firstArrival(s) {
  const r = stats(s);
  if (!r || r.start != null) return;
  r.start = s.time;
  r.attackers = new WeakSet();
  r.breaches = [0, 0, 0];
  for (const p of s.players) heroStats(r, p.hero);
}
// Count an enemy once, even if it lands multiple hits on a crystal.
export function breach(s, enemy) {
  const r = stats(s);
  if (!r?.attackers || r.attackers.has(enemy)) return;
  r.attackers.add(enemy);
  r.breaches[enemy.lane]++;
}
export function recordWave(s, cleared) {
  const r = stats(s);
  if (!r || r.start == null) return;
  // Keep the most recent waves in very long Endless sessions.
  if (r.waves.length === 64) r.waves.shift();
  r.waves.push({
    wave: s.wave,
    seconds: Math.round(s.time - r.start),
    losses: [...s.round.breaches],
    breaches: r.breaches,
    defense: Math.round(s.defenseDamage - s.round.defense),
    hero: Math.round(s.heroDamage - s.round.hero),
    rush: !!s.rush,
    cleared,
  });
  r.start = null;
}
export function finishReport(s, result) {
  const r = stats(s);
  if (!r) return;
  if (s.round) recordWave(s, false);
  stopReport(s);
  if (!r.waves.length) return;
  const rows = (map) =>
    Array.from(map, ([type, values]) => ({ type, ...values }));
  r.submit({
    schema: 1,
    map: s.map,
    mode: s.mode,
    game: s.night ? "night" : s.campaign ? "campaign" : "free",
    party: r.party,
    personal: !!s.personal,
    result,
    earned: r.earned,
    spent: r.spent,
    drops: r.drops,
    ping: r.samples ? Math.round(r.ping / r.samples) : null,
    waves: r.waves,
    towers: rows(r.towers),
    heroes: rows(r.heroes),
  });
}
