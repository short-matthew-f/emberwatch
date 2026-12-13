// Weapons keep their boss effects. The remaining four slots each contribute
// one pattern, so a hero can run two pairs or one complete set.
export const pairLevel = 3,
  imprintLevel = 5,
  fullLevel = 10,
  imprintCost = 4;
export const sets = [
  null,
  {
    name: "Kestrel",
    color: "#ffd06c",
    style: "Dash & strike",
    pair: "After a dash, land a basic attack within 3s for 60% more damage to its main target.",
    full: "That hit also slows the target for 1.5s and strikes up to two more foes within 5 units for 75% damage.",
  },
  {
    name: "Foundry",
    color: "#ff9874",
    style: "Fortify & build",
    pair: "Cast your signature skill to repair your two most damaged defenses anywhere for 8% of their max HP.",
    full: "Your signature also makes all your defenses recharge 25% faster for 4s.",
  },
  {
    name: "Moonwell",
    color: "#76dfed",
    style: "Heal & control",
    pair: "Every sixth basic hit heals you and the most injured ally within 7 units for 5% of each hero’s max HP.",
    full: "That hit also shaves 0.75s off both skill cooldowns and slows enemies within 4 units of the target for 1s.",
  },
];
export const patternMaps = [1, 2, 3, 3, 1, 2, 1, 3];
export const validPattern = (n) => Number.isInteger(n) && n >= 1 && n <= 3;
export const eligible = (item) =>
  !!item &&
  !item.boss &&
  Number.isInteger(item.slot) &&
  item.slot >= 1 &&
  item.slot <= 4;
export const patternOf = (item) =>
  eligible(item) && validPattern(item.pattern) ? item.pattern : 0;
export const knows = (save, id) =>
  validPattern(id) && !!((save.patterns || 0) & (1 << (id - 1)));

export function dropPattern(map, fraction) {
  const favored = patternMaps[map] ?? 1;
  return fraction < 2 / 3
    ? favored
    : 1 + ((favored + (fraction < 5 / 6 ? 0 : 1)) % 3);
}
export function learn(save, item) {
  const id = patternOf(item);
  if (id) save.patterns = (save.patterns || 0) | (1 << (id - 1));
}
export function imprint(save, slot, id) {
  const item = save.gear[slot];
  if (
    !Number.isInteger(slot) ||
    slot !== item?.slot ||
    !eligible(item) ||
    !knows(save, id) ||
    !(save.xp >= (imprintLevel - 1) * 100) ||
    patternOf(item) === id
  )
    return false;
  if (!item.bound) {
    if (!(save.shards >= imprintCost)) return false;
    save.shards -= imprintCost;
    item.bound = true;
    item.locked = true;
  }
  learn(save, item);
  item.pattern = id;
  return true;
}
// A byte encodes the four actual slots. Never accept client-supplied
// effect strengths, timers or counts independently of this layout.
export function layout(gear) {
  let code = 0;
  for (let i = 1; i <= 4; i++)
    if (gear[i]?.slot === i) code |= patternOf(gear[i]) << (2 * (i - 1));
  return code;
}
export const validLayout = (code) =>
  Number.isInteger(code) && code >= 0 && code <= 255 ? code : 0;
export function counts(code) {
  const n = [0, 0, 0, 0];
  for (let i = 0; i < 8; i += 2) n[(code >> i) & 3]++;
  n[0] = 0;
  return n;
}
export function bonuses(code, lv) {
  return counts(validLayout(code)).map((n) =>
    n === 4 && lv >= fullLevel ? 4 : n >= 2 && lv >= pairLevel ? 2 : 0,
  );
}
export function setChanges(gear, item, lv) {
  const next = gear.slice();
  next[item.slot] = item;
  const before = bonuses(layout(gear), lv),
    after = bonuses(layout(next), lv);
  return sets.flatMap((set, i) =>
    [2, 4].flatMap((tier) => {
      const had = before[i] >= tier,
        gain = after[i] >= tier;
      if (had === gain) return [];
      return [{ gain, name: set.name + " · " + tier + " pieces" }];
    }),
  );
}
