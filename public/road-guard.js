import { battlefields } from "./campaign.js";
// Gold shields can be broken by a hero even at the crystal. Crossfire
// rewards interception before the last stretch of road.
export const shieldDistance = 10;
function outside(s, e) {
  return !(s.board ?? battlefields[s.map]).sites.some(
    (v) => Math.hypot(e.x - v.point.x, e.z - v.point.z) < shieldDistance,
  );
}
const counters = {
  ferry: [
    [4, 5],
    "Cut the rope",
    (s) => s.cutWave === s.wave,
    (e) => e.route === 2,
  ],
  pond: [
    [4, 6],
    "Intercept on the lake bed or brace the church",
    (s) => s.doorWave === s.wave,
    (e, w) => e.route === (w === 4 ? 2 : 3),
  ],
  market: [[4, 6], "Recover the Collector’s prize", (s) => s.watch.recovered],
  hearths: [[4, 6], "Ride a rope during the fork", (s) => s.watch.relay],
  harvest: [
    [4, 6, 7],
    "Roll a bale to disrupt the column",
    (s) => s.baleWave === s.wave && s.baleAt > s.time,
  ],
  glass: [
    [4, 5],
    "Prune the vines before the breach",
    (s) => s.pruned && s.wave <= 5,
  ],
  hill: [
    [4, 6],
    "Ring the bell to delay the roll",
    (s) => s.lullaby === s.wave,
  ],
  bridge: [
    [4, 6, 7],
    "Swing the rope to disrupt boats",
    (s) => s.ropeAt > s.time,
    (e) => e.route === 0,
  ],
  palace: [[6, 7], "Seal a palace door", (s) => s.sealed, (e) => e.route >= 2],
  fair: [
    [4, 6, 7],
    "Light a gate during the blackout",
    (s) => s.lantern,
    (e, w) => w === 4 || e.route === 4,
  ],
};
export function guardOrder(s) {
  const id = s.realm?.id,
    rule = counters[id];
  if (!rule?.[0].includes(s.wave)) return "";
  if (id === "fair" && s.wave !== 4) return "Intercept the new fork";
  if (id === "glass" && s.pruned) return "";
  if (id === "hill" && s.lullaby === s.wave) return "";
  if (id === "palace" && s.sealed) return "";

  if (id === "pond")
    return s.wave === 4
      ? "Intercept on the lake bed"
      : "Brace the church doors";
  return rule[1];
}
export function guardSpawn(s, e) {
  if (e.type === 3 || e.type === 7 || !guardOrder(s)) return;
  const r = counters[s.realm.id];
  if (r[3] && !r[3](e, s.wave)) return;
  if (s.time < 8 || s.left % 3 === 1) return;
  if (r[2](s)) return;
  e.roadGuard = true;
}
export function guardHit(s, e, source, isHero) {
  if (!e.roadGuard) return 1;
  const id = s.realm.id;
  if (
    isHero ||
    counters[id][2](s) ||
    (source &&
      ((id === "pond" &&
        s.wave === 4 &&
        Math.abs(source.x) < 35 &&
        Math.abs(source.z) < 24) ||
        (e.guardType !== undefined &&
          e.guardType !== source.type &&
          outside(s, e))))
  ) {
    delete e.roadGuard;
    e.exposed = Math.max(e.exposed || 0, 1.5);
    s.fx.push({ x: e.x, z: e.z, r: 1.8, color: 0x82ffdf });
    return 1;
  }
  if (source) e.guardType = source.type;
  return source ? (id === "glass" ? 0.48 : s.realm.region < 2 ? 0.4 : 0.24) : 1;
}
