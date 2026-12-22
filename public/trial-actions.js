// Single-player board reactions. The watch is local to this wave and is
// discarded on Ready. Never use a timer from an earlier wave for a bonus.
const tricks = {
  ferry: [
    "Undertow",
    "Cut the rope to slow and expose skiffs in its wake",
    4,
    5,
  ],
  kiln: [
    "Tempered glass",
    "Stoke the east kiln, then build on black glass for scorching shots",
    6,
  ],
  market: [
    "Turn the tables",
    "Redeploy the stolen tower for double speed and half damage taken",
    4,
    6,
  ],
  hearths: [
    "Relay",
    "Ride within 3s of the north fork to recharge your skill and dash",
  ],
  dye: [
    "Indigo trail",
    "Cut a rack to stain passing foes for +25% damage taken",
    1,
    5,
  ],
  harvest: ["Firebreak", "Roll through three enemies to ignite a wider strip"],
  glass: [
    "Briar trap",
    "Prune before the breach to snare the first tunnel rush",
    1,
    5,
  ],
  pans: [
    "Salt shatter",
    "Break crust under a group and hold them there for 2s",
    6,
  ],
  yard: [
    "Broadside",
    "Launch through six enemies to arm the deck guns against E",
    4,
    4,
  ],
  shore: [
    "Bucket brigade",
    "Each rescued village can put out one reef shell per wave",
    1,
    8,
  ],
  light: [
    "Afterglow",
    "Sweep the beam across enemies to expose them for 4s",
    4,
  ],
  roundhouse: [
    "Freight tax",
    "Divert B and kill its escort on the siding for salvage",
  ],
  thaw: [
    "Icebound",
    "Pole a floe to grant its towers frost shots for 35s",
    4,
    6,
  ],
  bridge: [
    "Grapnel",
    "Sink three boats in one swing to halve the rope cooldown",
    4,
  ],
  palace: [
    "Sandfall",
    "Seal a door to drop the ceiling on packed stair traffic",
    4,
  ],
  fair: [
    "Finale",
    "Light a gate in the dark to set off fireworks on its road",
    4,
    4,
  ],
};
export function opportunity(id, wave) {
  const spec = tricks[id];
  if (wave === 5 && ["thaw", "market"].includes(id)) return "";
  if (!spec || wave < (spec[2] ?? 1) || wave > (spec[3] ?? 8)) return "";
  return spec[0] + " · " + spec[1];
}
export function payoff(s, point, text, color, count = 1, r = 5) {
  const w = s.watch;
  w.plays = (w.plays ?? 0) + 1;
  w.affected = (w.affected ?? 0) + count;
  w.reward = { x: point.x, z: point.z, text, color };
  s.fx.push({ x: point.x, z: point.z, r, color });
}
export function trailHit(s, e, b) {
  const w = s.watch;
  if (w.frost?.has(b.id) && s.time < w.frostUntil && e.type !== 3) {
    e.slow = Math.max(e.slow, 1.4);
    e.exposed = Math.max(e.exposed || 0, 2);
    if (!w.frostHit) {
      w.frostHit = true;
      payoff(s, e, "Frost · Slowed and exposed", 0x9fefff);
    }
  }
  if (w.glass?.has(b.id) && e.type !== 7 && !e.tempered) {
    e.tempered = true;
    e.burn = Math.max(e.burn, 2);
    if (!w.fired) {
      w.fired = true;
      payoff(s, b, "Tempered · Scorching shots", 0xff9944);
    }
  }
}
