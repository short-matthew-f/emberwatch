import { slots, maps, itemName } from "./campaign.js";
import { chapters } from "./progression.js";
import {
  sets,
  counts,
  bonuses,
  layout,
  patternOf,
  setChanges,
  knows,
  patternMaps,
  pairLevel,
  fullLevel,
  imprintLevel,
  imprintCost,
} from "./sets.js";

const sigils = [
  "",
  "M32 24 16 11 4 9l9 13 12 5L9 24l8 9 10 2-7 12 12-6 12 6-7-12 10-2 8-9-16 3 12-5L60 9 48 11Z M27 46l5 12 5-12-5-2Z",
  "M10 21h38l8-6v12l-9 6-6 1-4 8 10 5v4H17v-4l9-5-5-10-11-5Z M32 18c-11 0-10-8-5-13 0 5 4 6 6-3 9 9 6 15-1 16Z",
  "M41 7C12 5 6 37 26 47c13 7 27-1 29-15C40 48 18 23 41 7Z M47 11l3 9 8 3-8 2-3 9-3-9-8-2 8-3Z M24 53l8 7 8-7-8 1Z",
];
export function crest(id) {
  return `<svg viewBox="0 0 64 64" class="setCrest" aria-hidden="true" style="color:${sets[id].color}"><path d="${sigils[id]}" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/></svg>`;
}
export function comparisonLines(gear, item, lv) {
  return setChanges(gear, item, lv)
    .map(
      ({ gain, name }) =>
        `<span class="${gain ? "gain" : "loss"}">${gain ? "Gain" : "Lose"} ${name}</span>`,
    )
    .join("");
}
export function setPanel(h, save, lv, slot, choice, art, notice) {
  const code = layout(save.gear),
    worn = counts(code),
    active = bonuses(code, lv);
  const item = save.gear[slot],
    source = patternOf(item);
  const cost = item?.bound ? 0 : imprintCost;
  const missing = cost - (save.shards ?? 0);
  const locked =
    !item ||
    lv < imprintLevel ||
    !knows(save, choice) ||
    choice === source ||
    missing > 0;
  const cards = sets
    .map((set, i) => {
      if (!set) return "";
      const known = knows(save, i);
      const origin = chapters
        .filter((map) => patternMaps[map] === i)
        .map((map) => maps[map].name);
      const tier = (n, unlock, description) =>
        `<div class="setTier ${active[i] >= n ? "enabled" : ""}"><b>${n} pieces</b><small>${lv < unlock ? "Level " + unlock : active[i] >= n ? "✓ Active" : n - worn[i] + " more"}</small><p>${description}</p></div>`;
      return `<button data-pattern="${i}" style="--hue:${set.color}" aria-pressed="${choice === i}">
   <span class="setTitle">${crest(i)}<span><strong>${set.name}</strong><small>${set.style}</small></span><b>${worn[i]}/4</b></span>
   <span class="setTrack">${[1, 2, 3, 4].map((j) => `<i class="${worn[i] >= j ? "filled" : ""}"></i>`).join("")}</span>
   ${tier(2, pairLevel, set.pair)}${tier(4, fullLevel, set.full)}
   <span class="setSource"><b>${known ? "✓ Pattern learned" : "Find this pattern"}</b><small>Favored at ${origin.join(" · ")}</small></span>
   </button>`;
    })
    .join("");
  const items = save.gear
    .slice(1)
    .map((v, i) => {
      const id = patternOf(v);
      return `<button data-piece="${i + 1}" ${v ? "" : "disabled"} aria-pressed="${slot === i + 1}">${art(v || { slot: i + 1, rarity: 0 }, h)}<span>${slots[i + 1]}<small style="color:${sets[id]?.color ?? "var(--dim)"}">${v ? (sets[id]?.name ?? "Plain") : "Empty"}</small></span></button>`;
    })
    .join("");
  const preview =
    item && source !== choice
      ? comparisonLines(save.gear, { ...item, pattern: choice }, lv)
      : "";
  const help = !item
    ? "Equip a helm, armor, boots or a charm to start."
    : lv < imprintLevel
      ? "Imprinting unlocks at level " + imprintLevel + "."
      : !knows(save, choice)
        ? "Find one " + sets[choice].name + " drop to learn this pattern."
        : source === choice
          ? "Already on this piece. Choose another pattern or item."
          : missing > 0
            ? "Need " + missing + " more shards."
            : cost
              ? "Locks this item. Future changes on it are free."
              : "Change this item’s pattern for free.";
  return `<section class="setBook"><div class="setIntro"><h3>Gear sets</h3><p>Mix two pairs or wear one full set. Fine or better nonweapon drops teach patterns, even when salvaged.</p></div>
 <div class="setCards">${cards}</div>
 <div class="setForge"><div class="setPieces">${items}</div>
 <div class="setAction"><div role="status"><strong>${item ? "Equipped " + itemName(item, h) + " → " + sets[choice].name : "Choose an equipped piece"}</strong>
 <div class="setPreview">${preview}</div><small>${notice || help}</small></div>
 <button id="imprint" class="primary" ${locked ? "disabled" : ""}>${lv < imprintLevel ? "Imprint · Lv " + imprintLevel : source === choice ? "Applied" : !knows(save, choice) ? "Pattern locked" : cost ? "Imprint · " + cost + " shards" : "Imprint · Free"}</button></div>
 </div></section>`;
}
