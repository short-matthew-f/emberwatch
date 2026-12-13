// Relics use stable map IDs. Weapons from older saves use the Keep effect.
export const relics = [
  {
    name: "First Light",
    color: 0xffd369,
    text: "Every fifth hit deals double damage.",
  },
  {
    name: "Ironroot",
    color: 0x82efbd,
    text: "Every fifth hit deals 50% extra damage and repairs 5% of your most damaged defense within 8 units.",
  },
  {
    name: "Rimeheart",
    color: 0x78eaff,
    text: "Every fifth hit deals 50% extra damage and slows enemies within 3 units of the target for 1.2s.",
  },
  {
    name: "Tidecaller",
    color: 0x64e6db,
    text: "Every fifth hit deals 50% extra damage and restores 8% of your maximum health.",
  },
  {
    name: "Stormsong",
    color: 0xc9adff,
    text: "Every fifth hit deals 50% extra damage and arcs to two enemies within 4 units for half damage each.",
  },
  {
    name: "Crownfall",
    color: 0xff8353,
    text: "Every fifth hit deals 50% extra damage, or 150% extra when targeting a boss.",
  },
  {
    name: "Daybreak",
    color: 0xffea72,
    text: "Every fifth hit deals 50% extra damage and cuts your active skill cooldown by 0.6s.",
  },
  {
    name: "Moonguard",
    color: 0x9ea6ff,
    text: "Every fifth hit deals 50% extra damage and halves incoming damage for 0.6s.",
  },
];

export const statCaps = [75, 75, 95, 40, 35];
export const packSize = 40,
  craftCost = 12;
export const salvageValue = (item) => [1, 2, 3, 5, 8][item.rarity];
export const temperCost = (item) =>
  item.value < 25 ? [3, 6, 9][item.rank ?? 0] : undefined;
export const relicId = (item) => (item?.boss ? (item.origin ?? 0) : null);

export function equip(save, item) {
  const i = save.bag.indexOf(item);
  if (i < 0) return false;
  const old = save.gear[item.slot];
  if (old) save.bag[i] = old;
  else save.bag.splice(i, 1);
  save.gear[item.slot] = item;
  return true;
}
export function salvage(save, item) {
  const i = save.bag.indexOf(item);
  if (i < 0 || item.locked) return false;
  save.bag.splice(i, 1);
  save.shards = (save.shards ?? 0) + salvageValue(item);
  return true;
}
export function temper(save, item) {
  if (!item || (!save.bag.includes(item) && !save.gear.includes(item)))
    return false;
  const cost = temperCost(item);
  if (!cost || !(save.shards >= cost)) return false;
  save.shards -= cost;
  item.value = Math.min(25, item.value + 2);
  item.rank = (item.rank ?? 0) + 1;
  return true;
}
export function recipe(slot, stat) {
  if (![slot, stat].every((i) => Number.isInteger(i) && i >= 0 && i < 5))
    return null;
  return {
    slot,
    stat,
    rarity: 2,
    boss: false,
    value: 11,
    crafted: true,
    locked: true,
  };
}
export function craft(save, slot, stat) {
  const item = recipe(slot, stat);
  if (
    !item ||
    !(save.shards >= craftCost) ||
    (save.gear[slot] && save.bag.length >= packSize)
  )
    return null;
  save.shards -= craftCost;
  if (save.gear[slot]) save.bag.unshift(item);
  else save.gear[slot] = item;
  return item;
}
// Keep the best unlocked items. Do not consume a locked item even if every
// other slot is full. Resolve equal scores by recycling the oldest item.
export function storeDrop(save, item) {
  if (
    item.boss &&
    ![...save.gear, ...save.bag].some(
      (other) =>
        relicId(other) === relicId(item) && (!item.awakened || other.awakened),
    )
  )
    item.locked = true;
  if (!save.gear[item.slot]) {
    save.gear[item.slot] = item;
    return { shards: 0, stored: true };
  }
  save.bag.unshift(item);
  if (save.bag.length <= packSize) return { shards: 0, stored: true };
  let weakest;
  for (const spare of save.bag) {
    if (spare.locked) continue;
    if (!weakest || spare.value <= weakest.value) weakest = spare;
  }
  // All previous slots are locked and the incoming item is a new relic.
  // Convert only the incoming item, never a previously protected one.
  if (!weakest) {
    save.bag.shift();
    save.shards = (save.shards ?? 0) + salvageValue(item);
  } else salvage(save, weakest);
  return {
    shards: salvageValue(weakest ?? item),
    stored: !!weakest && weakest !== item,
  };
}

// A second effect on the boss weapons from Veteran and Nightmare.
export const awakenings = [
  "Your defenses deal 18% more damage to enemies above 80% health.",
  "Your defense hits restore 2% of the firing tower’s health, once per tower every 3s.",
  "Your defenses deal 12% more damage to slowed targets.",
  "Every fifth hero hit also repairs your weakest defense anywhere for 6%.",
  "Every fifth hero hit also accelerates your defenses for 1.5s.",
  "Your defenses deal 15% more damage to bosses.",
  "Every fifth hero hit also restores 6 mana.",
  "Every fifth hero hit also stuns nearby non-boss enemies for 0.6s.",
];
export const relicText = (item) =>
  relics[relicId(item)].text +
  (item.awakened ? " ✦ Awakened · " + awakenings[relicId(item)] : "");
export function awakenedHit(p, b, e, time) {
  if (!p?.awakened) return 1;
  if (p.origin === 0 && e.hp > 0.8 * e.max) return 1.18;
  if (p.origin === 1 && b.hp > 0 && b.hp < b.max && !(b.mendAt > time)) {
    b.hp = Math.min(b.max, b.hp + Math.ceil(b.max * 0.02));
    b.mendAt = time + 3;
  }
  if (p.origin === 2 && e.slow > 0) return 1.12;
  if (p.origin === 5 && e.type === 3) return 1.15;
  return 1;
}
