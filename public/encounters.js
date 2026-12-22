// Marker kinds 0–3 remain ground impacts, defense strikes, pings and twin volleys.
export const CHALLENGE = 4,
  CAVE_IN = 5,
  FROST = 6,
  SIPHON = 7,
  STORM = 8,
  BLOOM = 9;
export const HERALD = 9,
  BANNER_RANGE = 4,
  SAFE_EYE = 2,
  FROST_RADIUS = 5;
export const encounters = [
  {
    kind: CHALLENGE,
    name: "Royal challenge",
    instruction: "Leave the marked circle",
    shield: "Everyone dodge the circle to break his shield",
    tip: "Everyone must dodge the King's strike to break his tower shield and expose him for two seconds.",
    color: "#ffad51",
  },
  {
    kind: CAVE_IN,
    name: "Cave-in",
    instruction: "Bait the Tyrant, then dodge",
    tip: "Bait the cave-in onto the Tyrant, then step out. Falling rocks stun his escorts.",
    color: "#ff914c",
  },
  {
    kind: FROST,
    name: "Winter's eye",
    instruction: "Step into the mint center to break the shield",
    tip: "Shelter in the mint center to expose the Maw. The outer band damages and chills.",
    color: "#89dcff",
  },
  {
    kind: SIPHON,
    name: "Rising tide",
    instruction: "Stand in the mint pool",
    tip: "Stand in the mint pool to stop the enemy heal and expose the Crown.",
    color: "#64ffd1",
  },
  {
    kind: STORM,
    name: "Crosswind",
    instruction: "Dodge across the line of sparks",
    tip: "Stormwing alternates horizontal and vertical lightning. Struck wyverns are stunned.",
    color: "#f9da55",
  },
  {
    kind: 3,
    name: "Ashfall",
    instruction: "Dodge every violet ring",
    tip: "Dodge violet rings together. While either boss is exposed, no new embers fall.",
    color: "#df89ff",
  },
  {
    kind: BLOOM,
    name: "Sun bloom",
    instruction: "Jump to the mint beacon",
    tip: "Meet the bloom on alternating beacons to expose the Hart and stun its escorts. Captured beacons still work.",
    color: "#84ffaf",
  },
  {
    kind: 3,
    name: "Eclipse",
    instruction: "Dodge every violet ring",
    tip: "Get within 10 units to shatter each shield and stun nearby escorts. Dodge the violet rings together.",
    color: "#d19aff",
  },
];
export const isBoon = (kind) => kind === SIPHON || kind === BLOOM;
export const castDuration = (kind) => (kind === BLOOM ? 2.2 : 1.7);
export function markerColor(map, kind) {
  if (kind === 13) return "#bcff57";
  if (kind === 14) return "#ff7e31";
  if (kind === 2 || kind === 12) return "#ffdf7c";
  if (kind === 3) return "#dc87ff";
  return kind >= CHALLENGE ? encounters[map].color : "#ff6552";
}
