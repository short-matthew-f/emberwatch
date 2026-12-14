import { goldOf } from "./economy.js";
import { maps } from "./campaign.js";
import { forms } from "./arts.js";
import { emblem } from "./insignia.js";
import {
  towers,
  defenseHit,
  defenseInterval,
  defenseLife,
  defensePower,
  rangeOf,
  isBarrier,
  isTrap,
  trapWear,
  upgrade,
  retrainCost,
} from "./game.js";

const motifs = {
  Haste:
    '<path fill="currentColor" d="M23 4h10L22 17h10L10 37l7-15H7z"/><path d="M3 11h11M1 16h8M29 26h8M24 31h10"/>',
  Reach:
    '<circle cx="20" cy="20" r="12"/><circle cx="20" cy="20" r="3" fill="currentColor"/><path d="M20 2v10m0 16v10M2 20h10m16 0h10"/>',
  Thorns:
    '<path d="M6 31 3 11l10 10L20 3l7 18 10-10-3 20zM9 36h22"/><path fill="currentColor" d="m17 26 3-7 3 7-3 3z"/>',
  Fortify:
    '<path d="M4 8 20 3l16 5v10Q35 30 20 37 5 30 4 18z"/><path d="M20 9 10 12v6q1 8 10 13z" fill="currentColor"/>',
};
function badge(type, name) {
  const mark = motifs[name]
    ? `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true">${motifs[name]}</svg>`
    : emblem(type);
  return `<div class="pathBadge">${mark}</div>`;
}
export function towerPaths(type) {
  const barrier = isBarrier(type);
  return [
    barrier
      ? {
          name: "Thorns",
          text: "Retaliate against every attacker. Damage scales with level and party size.",
        }
      : {
          name: "Haste",
          text: "Shorten the time between attacks by 33%. Best for long fights and steady pressure.",
        },
    barrier
      ? {
          name: "Fortify",
          text: "Gain a much larger health pool. Hold the road longer between repairs.",
        }
      : {
          name: "Reach",
          text: "Extend range by 35%. Cover another bend or push the front line farther from the crystal.",
        },
    forms[type],
  ];
}
export function upgradeButtons(b, battle, helperId) {
  const cost = upgrade(b);
  if (b.level === 2) {
    if (helperId !== undefined) {
      if (!b.funding)
        return `<button data-op="fundPath">Fund Lv 3 ● ${cost}</button>`;
      return b.funding.id === helperId
        ? `<button data-op="cancelFunding">Withdraw +${cost}</button>`
        : "";
    }
    const price = b.funding ? "· Funded" : "● " + cost;
    if (!battle)
      return `<button data-op="paths" class="choosePath">Choose path · Lv 3 ${price}</button>`;
    return towerPaths(b.type)
      .map(
        ({ name, text }, i) =>
          `<button data-op="upgrade" data-branch="${i + 1}" title="${text}">${name} ${price}</button>`,
      )
      .join("");
  }
  return (
    (b.level < 5
      ? `<button data-op="upgrade">Upgrade ● ${cost}</button>`
      : "") +
    (!battle && helperId === undefined
      ? `<button data-op="paths">${b.level === 1 ? "Preview paths" : "Change path"}</button>`
      : "")
  );
}

const format = (n) => String(+n.toFixed(2));
function stats(b, party, map) {
  const power = defensePower(party);
  const life = defenseLife(b);
  const result = [];
  if (b.type !== 3) {
    result.push(["Base hit", Math.round(defenseHit(b) * power)]);
    result.push(["Interval", format(defenseInterval(b)) + "s"]);
    result.push(["Range", format(rangeOf(b, map))]);
  }
  if (isBarrier(b.type))
    result.push([
      "Retaliation",
      b.branch === 1 ? Math.round(35 * b.level * power) : "—",
    ]);
  result.push(["Max HP", life]);
  if (isTrap(b.type)) result.push(["Full charges", Math.ceil(life / trapWear)]);
  return result;
}

export function pathPanel(s, b, player) {
  const level = Math.max(3, b.level);
  const next = { ...b, level, branch: 0 };
  const preview = b.level === 1;
  const change = b.level >= 3;
  const cost = b.funding
    ? 0
    : change
      ? retrainCost(b)
      : upgrade({ ...b, level: 2 });
  const price = b.funding ? "Funded" : "● " + cost;
  const party = s.players.length;
  const base = stats(next, party, maps[s.map]);
  const reason = preview
    ? "Upgrade to level 2 first"
    : goldOf(s, player) < cost
      ? `Need ${cost - goldOf(s, player)} more gold`
      : !change && player.mana < 5
        ? "Need 5 mana"
        : player.dead
          ? "Waiting to respawn"
          : "";
  const description = b.funding
    ? `${s.players.find((p) => p.id === b.funding.id)?.name} funded the upgrade. Choose a path for 5 mana.`
    : change
      ? "Switch between waves. Keep your current health percentage. Switching adds no resale value."
      : preview
        ? "Preview the level 3 choices. Upgrade to level 2 to unlock them."
        : "Choose one path. Upgrading restores full health and costs 5 mana.";
  const cards = towerPaths(b.type)
    .map(({ name, text }, i) => {
      const branch = i + 1;
      const active = b.branch === branch;
      const numbers = stats({ ...next, branch }, party, maps[s.map])
        .map(
          ([label, value], j) =>
            `<div${value !== base[j][1] ? ' class="improved"' : ""}><dt>${label}</dt><dd>${value}</dd></div>`,
        )
        .join("");
      return `<article class="defensePath path${branch} ${active ? "equipped" : ""}">
     ${badge(b.type, name)}
     <small>${["Path I", "Path II", "Signature"][i]}</small>
     <h3>${name}</h3>
     <p>${text}</p>
     <dl>${numbers}</dl>
     <button type="button" data-branch="${branch}" aria-label="${name} · ${active ? "Current path" : b.funding ? "Funded" : cost + " gold"}" ${active || reason ? "disabled" : ""}>${active ? "✓ Current path" : (preview ? "Level 3" : change ? "Switch" : "Choose") + "  " + price}</button>
   </article>`;
    })
    .join("");
  return `<header class="pathLead">${emblem(b.type)}<div><strong>${towers[b.type].name} · ${change ? "Level " + level : "Level 3 paths"}</strong><p>${description}</p></div><b>● ${goldOf(s, player)}</b></header>
  <div class="pathGrid">${cards}</div>
  <div class="pathNote" role="status">${reason && !preview ? `<b>${reason}</b> · ` : ""}Level ${level} base stats for ${party === 1 ? "solo play" : party + " players"} before gear, buffs and special effects.</div>`;
}
