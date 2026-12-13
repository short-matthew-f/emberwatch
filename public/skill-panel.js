import {
  arts,
  artLevels,
  activeArt,
  artCost,
  artCooldown,
  runeLevel,
  runes,
  forms,
} from "./arts.js";
import { heroes, itemName } from "./campaign.js";
import { towers } from "./game.js";

// All symbols use the same 32-unit grid so they remain legible on touch screens.
const seals = [
  [
    "M4 28L26 6M14 6H26V18M4 19V28H13M9 15A8 8 0 1 1 17 23",
    "M16 2L30 16L16 30L2 16ZM9 9L23 23M9 23L23 9M2 16H30M16 2V30",
  ],
  [
    "M5 5L16 2L27 5V15Q27 24 16 30Q5 24 5 15ZM16 9V22M10 15H22",
    "M3 25L9 17L13 19L20 6L17 17L23 15L28 26M14 27L17 22M6 10L3 5M25 11L29 8",
  ],
  [
    "M16 15C14 10 8 12 8 17C8 26 25 26 26 15C28 2 7 0 4 14C1 29 20 34 27 24",
    "M17 2L6 18H15L13 30L26 12H17ZM3 6L7 10M26 23L30 26",
  ],
  [
    "M16 29V15Q14 4 28 4Q28 17 16 18M16 24Q4 24 3 12Q15 12 16 24M9 5H3M6 2V8",
    "M16 2L21 13L30 8L23 18L29 25L17 22L12 30L10 20L2 18L11 12ZM15 14L18 17L15 19",
  ],
  [
    "M7 24Q2 14 16 3Q30 14 25 24L20 28L16 24L12 28ZM11 17L13 19M21 17L19 19",
    "M3 28H29M7 27V12C7 2 25 2 25 12V27M16 11V22M11 15H21",
  ],
  [
    "M12 4H20M13 4V12L5 24Q3 28 8 28H24Q29 28 27 24L19 12V4M10 18Q15 15 22 18M24 6H27",
    "M16 3Q10 14 8 11Q0 25 16 29Q32 25 24 11L20 15ZM16 19Q8 27 16 29Q24 27 16 19",
  ],
];
const charms = [
  "M3 11H18A4 4 0 1 0 14 7M6 17H25A4 4 0 1 1 21 21M3 23H12",
  "M5 23H27Q24 20 24 13C24 2 8 2 8 13Q8 20 5 23ZM13 27Q16 30 19 27M16 2V4",
  "M3 11Q9 6 16 11T29 11M3 17Q9 12 16 17T29 17M3 23Q9 18 16 23T29 23",
];
function sigil(path) {
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" fill-opacity=".09" stroke="currentColor" stroke-opacity=".4" d="M20 1L37 10V30L20 39L3 30V10Z"/><path transform="translate(7.2 7.2)scale(.8)" d="${path}" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3"/></svg>`;
}
export function skillPanel(h, save, level, tower = heroes[h].kit[0]) {
  const hero = heroes[h],
    skill = activeArt(save.art, level),
    charm = save.gear[4],
    canBind = charm && level >= runeLevel;
  const form = forms[tower];
  const card = (
    key,
    id,
    entry,
    label,
    enabled,
    chosen,
  ) => `<button data-${key}="${id}" aria-pressed="${chosen}" ${enabled ? "" : "disabled"}>
   ${sigil(key === "art" ? seals[h][id - 1] : charms[id - 1])}<small>${chosen ? "✓ Equipped" : label}</small><strong>${entry.name}</strong><span>${entry.text}</span></button>`;
  return `<section class="skillBook" style="--accent:#${hero.color.toString(16)}">
  <div class="skillHead"><h3>Second skill <kbd>B</kbd></h3><span>${artCost} mana · ${artCooldown}s cooldown · Switch for free</span></div>
  <div class="skillPair">${arts[h].map((a, i) => card("art", i + 1, a, level >= artLevels[i] ? "Select skill" : "Level " + artLevels[i], level >= artLevels[i], skill === i + 1)).join("")}</div>
  <div class="skillHead"><h3>Charm rune</h3><span>${level < runeLevel ? "Unlocks at level " + runeLevel : !charm ? "Equip or forge a Charm first" : itemName(charm, h) + " · Change freely"}</span></div>
  <div class="runeRow">${runes.map((a, i) => card("rune", i + 1, a, "Bind to charm", canBind, !!canBind && charm.rune === i + 1)).join("")}</div>
  <div class="formNote">
    <label>Level 3 forms<select id="previewTower" aria-label="Preview a tower form">${hero.kit.map((type) => `<option value="${type}" ${tower === type ? "selected" : ""}>${towers[type].name}</option>`).join("")}</select></label>
    <span aria-live="polite"><strong>${towers[tower].name} → ${form.name}</strong><br>${form.text}</span></div>
  </section>`;
}
