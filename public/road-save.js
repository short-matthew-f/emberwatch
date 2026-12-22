import { kit, profile, grant, itemName, level } from "./campaign.js";
import { openRoad } from "./realm-data.js";

// A new save generation keeps pre-launch tabs from writing into a fresh roster.
const generation = "emberwatch.2.";
const rosterKey = generation + "roster";
const current =
  (sessionStorage[rosterKey] ?? localStorage[rosterKey]) === "friends"
    ? "friends"
    : "main";
sessionStorage[rosterKey] = current;
export const roster = current === "friends" ? "Friends" : "Main";
export const saveKey = (key) => generation + current + "." + key;
export function switchRoster() {
  const next = current === "friends" ? "main" : "friends";
  sessionStorage[rosterKey] = localStorage[rosterKey] = next;
  location.reload();
}
export function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(saveKey(key))) ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key, value) {
  localStorage.setItem(saveKey(key), JSON.stringify(value));
}
export const heroSave = (h) => load("emberHero" + h, profile());
export const heroKit = (h) => kit(h, heroSave(h));
export const record = () => load("emberRoads", {});
export const unlocked = (id, tier) => openRoad(record(), id, tier);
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
