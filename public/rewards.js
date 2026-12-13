import {
  affixes,
  comparison,
  grant,
  itemName,
  level,
  maps,
  qualities,
} from "./campaign.js";
import { equip, relics, relicText, relicId } from "./forge.js";
import { runeLevel } from "./arts.js";
import { art, weaponPair } from "./armory.js";
import { itinerary } from "./night.js";
import { patternOf, sets, setChanges } from "./sets.js";

export function damageReport({ defenseDamage, heroDamage }) {
  const total = defenseDamage + heroDamage;
  if (!total) return "";
  const share = Math.round((100 * defenseDamage) / total);
  return `<section class="damageReport" aria-label="Party damage on this map">
    <span>Defenses <b>${share}%</b> <small>${defenseDamage.toLocaleString()}</small></span>
    <span>Heroes <b>${100 - share}%</b> <small>${heroDamage.toLocaleString()}</small></span>
    <div aria-hidden="true" style="--defenses:${(100 * defenseDamage) / total}%"></div>
  </section>`;
}

// Never identify a drop by its name or stats. Two identical relics can
// occupy different bag slots and the incoming one can be auto-salvaged.
export function receive(save, drop) {
  const prior = save.gear[drop.slot];
  const first =
    drop.boss &&
    ![...save.gear, ...save.bag].some((i) => relicId(i) === relicId(drop));
  const { shards, stored } = grant(save, drop, drop.wave);
  const item = stored ? (prior ? save.bag[0] : save.gear[drop.slot]) : null;
  return { drop, item, prior, first, shards, stored };
}
export function swapPrize(save, receipt) {
  if (!receipt?.item?.boss || !receipt.prior) return false;
  const { item, prior } = receipt;
  if (save.gear[0] === prior) return equip(save, item);
  if (save.gear[0] === item) return equip(save, prior);
  return false;
}
const hues = ["#d5dae0", "#9af7bf", "#82d5ff", "#d9a0ff", "#ffd276"];
const bonus = (f) => "+" + f.value + "% " + affixes[f.stat];
const pattern = (f) => (patternOf(f) ? " · " + sets[f.pattern].name : "");
function delta(save, item) {
  const changes = comparison(save, item)
    .map((n, i) =>
      n
        ? '<span class="' +
          (n > 0 ? "better" : "worse") +
          '">' +
          (n > 0 ? "+" : "") +
          n +
          "% " +
          affixes[i] +
          "</span>"
        : "",
    )
    .filter(Boolean);
  const lv = level(save.xp);
  for (const { gain, name } of setChanges(save.gear, item, lv)) {
    changes.push(
      `<span class="${gain ? "better" : "worse"}">${gain ? "Gain" : "Lose"} ${name}</span>`,
    );
  }
  if (item.slot === 4 && lv >= runeLevel && save.gear[4]?.rune && !item.rune)
    changes.push('<span class="worse">Lose charm rune</span>');
  return changes.join(" · ") || "Same effective stats";
}

// A halo behind the weapon. No timers or animation gates
// are needed for the item, action buttons, or reduced motion users.
function halo(icon) {
  const rays = Array.from(
    { length: 24 },
    (_, i) =>
      '<path transform="rotate(' +
      i * 15 +
      ')" d="M-2 -40 0 -' +
      (i % 2 ? 57 : 70) +
      ' 2 -40Z"/>',
  ).join("");
  return (
    '<div class="prizeHalo" aria-hidden="true"><svg viewBox="-72 -72 144 144" class="rays" fill="currentColor">' +
    rays +
    '<g stroke="currentColor" fill="none"><circle r="41"/><circle r="46" stroke-dasharray="2 5"/></g><path d="M0-54 5-46 0-38-5-46ZM0 54 5 46 0 38-5 46Z"/></svg>' +
    icon +
    "</div>"
  );
}
export function prizeCard(p, save, receipt) {
  const f = receipt?.drop ?? p.find;
  if (!f?.boss) return "";
  const relic = relics[relicId(f)];
  const worn = receipt?.item && save.gear[0] === receipt.item;
  const canSwap = receipt?.prior && receipt.item;
  const label = !receipt
    ? "Relic drop"
    : !receipt.stored
      ? "Auto-salvaged"
      : worn
        ? "Equipped"
        : receipt.item.locked
          ? "Locked in pack"
          : "In pack";
  let status = "";
  if (receipt?.shards)
    status +=
      " · +" +
      receipt.shards +
      " shards" +
      (receipt.stored ? " from spare" : "");
  if (receipt?.drop.xp) status += " · +" + f.xp + " XP";
  const swap = canSwap ? (worn ? receipt.prior : receipt.item) : null;
  return `<section class="treasure" style="--glow:#${relic.color.toString(16)}">
 ${halo(art(f, p.hero))}
 <div class="treasureText">
 <small>${receipt?.first && receipt.stored ? "New relic · " : ""}${f.awakened ? "✦ Awakened " : ""}Legendary · ${label}</small>
 <strong>${itemName(f, p.hero)}</strong>
 <b>${bonus(f)}</b>
 ${swap ? "" : `<p>${relicText(f)}</p>`}
 ${swap ? `<div class="trade">${worn ? "Restore" : "Replace"} ${itemName(receipt.prior, p.hero)} · ${delta(save, swap)}</div>` : ""}
 ${receipt && !receipt.stored ? "<p>Clear space in your pack before the next boss.</p>" : ""}
 </div>
 <div class="prizeAction">${canSwap ? `<button id="swapPrize">${worn ? "Restore previous" : "Equip relic"}</button>` : ""}<span>${(status + (receipt?.details || "")).replace(/^ · /, "")}</span></div>
 ${swap ? weaponPair(p.hero, save.gear[0], swap, worn ? "Previous" : "New relic") : ""}
 </section>`;
}
export function nightPrize(s) {
  const stage = s.night.stage,
    next = itinerary[stage + 1];
  const icon =
    '<svg class="lootArt" viewBox="0 0 64 64" aria-hidden="true"><path fill="#ffb847" stroke="#fff0b7" stroke-width="2" d="M4 16L21 27 32 7 43 27 60 16 51 48H13ZM14 54H50V58H14Z"/><path fill="#7a335a" d="M32 23L39 34 32 44 25 34Z"/></svg>';
  const stages = itinerary
    .map(
      (entry, i) =>
        '<span class="' +
        (i <= stage ? "cleared" : "") +
        '" title="' +
        maps[entry.map].name +
        '">◆</span>',
    )
    .join("");
  return `<section class="treasure nightPrize" style="--glow:#8be9df">${halo(icon)}<div class="treasureText"><small>Game Night · ${stage + 1} of ${itinerary.length}</small><strong>${next ? "Next · " + maps[next.map].name : "Watch complete"}</strong><p>${!next ? "Your party defended all five maps." : stage === 0 ? "Choose a boss relic when your party arrives." : stage === 1 ? "Pick a pact on arrival to change how your skills work." : "Your party keeps its draft for the next defense."}</p><div class="nightTrail" aria-hidden="true">${stages}</div></div></section>`;
}
export function findLine(p, own = false) {
  const f = p.find;
  if (!f) return "";
  return `<div class="findLine" style="--hue:${hues[f.rarity]}">${art(f, p.hero)}<div><b>${own ? "You" : p.name} · ${qualities[f.rarity]}</b><span>${itemName(f, p.hero)}${pattern(f)} · ${bonus(f)}</span></div></div>`;
}
export function campFinds(s, id) {
  const drops = s.players.filter((p) => p.find);
  if (!drops.length || s.night) return "";
  return `<details class="campFinds"><summary>Wave ${s.wave - 1} finds · ${drops.length}</summary><div>${drops.map((p) => findLine(p, p.id === id)).join("")}</div></details>`;
}
export function victoryFind(p) {
  const f = p.find;
  if (!f) return "";
  return `<div class="victoryFind">${f.awakened ? "✦ " : ""}${art(f, p.hero)} ${itemName(f, p.hero)} · +${f.value}%</div>`;
}
export function waveReward(s, p, receipt, save, detail) {
  const { drop: f, stored, item } = receipt;
  const party = s.players
    .filter((u) => u.id !== p.id && u.find)
    .sort((a, b) => b.find.rarity - a.find.rarity);
  if (f.rarity < 2 && !party.length) return "";
  const disposition = !stored
    ? "Salvaged"
    : receipt.prior
      ? "In pack"
      : "Equipped";
  const changes = stored && receipt.prior ? delta(save, item) : "";
  return `<div class="waveDrop" style="--hue:${hues[f.rarity]}">
 <div class="ownDrop">${art(f, p.hero)}<div><small>${qualities[f.rarity]} · ${disposition} · +${f.xp} XP</small>
 <strong>${itemName(f, p.hero)}${pattern(f)}</strong>
 <p>${bonus(f)}${changes ? "<br>On swap · " + changes : ""}</p></div></div>
 ${detail ? '<p class="dropNotes">' + detail + "</p>" : ""}
 ${party.length ? '<div class="partyDrops">' + party.map((u) => findLine(u)).join("") + "</div>" : ""}
 </div>`;
}
