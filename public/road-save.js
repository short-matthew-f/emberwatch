import { kit, profile, grant, itemName, level } from "./campaign.js";
import { campaignRecord, recordVictory } from "./progression.js";
import { openRoad, originals } from "./realm-data.js";
const prefix =
  (sessionStorage.emberRoster ?? localStorage.emberRoster) === "friends"
    ? "friends."
    : "";
export const roster = prefix ? "Friends" : "Main";
export function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key, value) {
  localStorage.setItem(prefix + key, JSON.stringify(value));
}
export const historyOf = () => campaignRecord(load("emberCampaign", []));
export const heroSave = (h) => load("emberHero" + h, profile());
export const heroKit = (h) => kit(h, heroSave(h));
export const record = () => load("emberRoads", {});
export const unlocked = (id, tier) => openRoad(record(), historyOf(), id, tier);
export function give({ drop, token, hero, kind, road, tier, clear }, received) {
  const receipts = load("emberRoadClaims", []);
  if (receipts.includes(token) || kind === "long") return;
  const value = heroSave(hero);
  const auto = !value.gear[drop.slot];
  const result = grant(value, drop, drop.wave);
  save("emberHero" + hero, value);
  if (clear && kind === "story" && unlocked(road, tier)) {
    const marks = record();
    marks[road] = (marks[road] || 0) | (1 << tier);
    save("emberRoads", marks);
    const legacy = historyOf();
    if (recordVictory(legacy, originals.indexOf(road), tier))
      save("emberCampaign", legacy);
  }
  save("emberRoadClaims", [token, ...receipts.slice(0, 127)]);
  received?.({
    hero,
    road,
    token,
    drop,
    auto,
    stored: result.stored,
    shards: result.shards,
    level: level(value.xp),
    item: result.stored ? (auto ? value.gear[drop.slot] : value.bag[0]) : drop,
  });
  return `+${drop.xp} XP · Level ${level(value.xp)} · ${result.stored ? itemName(drop, hero) : "Salvaged for shards"}`;
}
