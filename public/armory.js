import { advances } from "./advancement.js";
import { setPanel, comparisonLines, crest } from "./set-panel.js";
import { sets, patternOf, eligible, knows, imprint } from "./sets.js";
import { skillPanel } from "./skill-panel.js";
import { artLevels, runeLevel, runes, validRune } from "./arts.js";
import { techniques, rankLabel } from "./watch.js";
import { pathPanel } from "./path-panel.js";
import { rootOf, pathCodes, validSpec } from "./paths.js";
import {
  heroes,
  maps,
  slots,
  affixes,
  qualities,
  talents,
  level,
  effectiveStats,
  comparison,
  itemName,
} from "./campaign.js";
import { chapters } from "./progression.js";
import {
  relics,
  awakenings,
  relicText,
  statCaps,
  relicId,
  craftCost,
  packSize,
  temperCost,
  salvageValue,
  craft,
  recipe,
  equip,
  salvage,
  temper,
} from "./forge.js";

// Each silhouette uses the item's rarity, a light facet and a gold setting.
const shapes = [
  [
    "M16 13L34 9 57 29 52 47 43 32 23 51 18 46 37 27Z",
    "M16 13L34 9 57 29 41 25Z",
  ],
  [
    "M9 42V26Q11 8 32 6Q53 8 55 26V42L42 54 41 37 48 31 37 32 35 58H29L27 32 16 31 23 37 22 54Z",
    "M32 6L38 9 35 27 52 22 35 32 32 57Z",
  ],
  [
    "M7 15L19 7 25 15 39 15 45 7 57 15 60 30 49 27 46 46 32 57 18 46 15 27 4 30Z",
    "M7 15L19 7 22 13 15 27 4 30ZM32 23L46 17 43 42 32 53Z",
  ],
  [
    "M10 49Q11 42 22 39L29 24 25 12 52 7 48 26 51 46 45 53H10Z",
    "M25 12L52 7 50 17 28 21ZM10 49L51 44 45 53H10Z",
  ],
  [
    "M32 5L53 27 45 45 32 59 19 45 11 27Z",
    "M32 5L22 27 32 59 11 27ZM32 5L53 27 41 27Z",
  ],
  [
    "M9 12Q40 8 54 52L44 44 34 31 22 21Z M9 51L50 10 47 20 44 17 14 55Z",
    "M9 12Q40 8 54 52L46 36 34 22Z",
  ],
  [
    "M18 14L31 4 50 15 49 30 36 36 21 26Z M13 57L32 26 37 30 19 60Z",
    "M18 14L31 4 50 15 36 19Z",
  ],
  [
    "M9 52L36 25 29 12 43 3 56 13 53 27 39 32 13 59Z",
    "M43 3L48 16 39 32 29 12Z",
  ],
  [
    "M9 51L39 21 43 25 13 55Z M43 3L48 14 60 18 48 22 43 33 38 22 26 18 38 14Z",
    "M43 3L48 14 60 18 43 18 43 33 38 22Z",
  ],

  [
    "M7 54L34 24 28 13 32 3 40 17 49 19 60 12 57 27 45 33 39 31 13 60Z M41 10L47 3 51 10 46 16Z",
    "M8 55L35 24 30 10 40 23 55 24 39 29Z",
  ],
  [
    "M23 5H41V12H38V23L55 43Q62 57 47 59H17Q2 57 9 43L26 23V12H23Z",
    "M27 29L34 27 24 49 15 48ZM24 7H39V10H24Z",
  ],
];
export function art(item, h) {
  const [body, shine] = shapes[item.slot || h + 5];
  const stone = item.boss
    ? "#" + relics[relicId(item)].color.toString(16)
    : "currentColor";
  return `<svg class="lootArt tier${item.rarity}" viewBox="0 0 64 64" aria-hidden="true" stroke-linejoin="round">
 ${item.slot === 0 && h === 0 ? '<path d="M9 12L10 53 54 52" stroke="#f5d9a4" fill="none" stroke-width="2"/>' : ""}
 <path d="${body}" stroke="#080e1c" stroke-width="6" fill="#101c37"/>
 <path d="${body}" fill="${stone}" fill-opacity=".66" stroke="currentColor" stroke-width="2"/>
 <path d="${shine}" fill="#fff" fill-opacity=".48"/>
 <path d="M32 23L39 30 32 39 25 30Z" fill="#42253a" stroke="#ffd685" stroke-width="2"/>
 <path d="M32 26L36 30 32 35 28 30Z" fill="${stone}"/>
 </svg>`;
}
const gem =
  '<svg class="shard" viewBox="0 0 20 26" aria-hidden="true"><path fill="#ff9367" d="M12 1L19 10 13 24 4 22 1 12Z"/><path fill="#ffe6ae" d="M12 1L9 13 1 12Z"/><path fill="#e25042" d="M9 13L19 10 13 24 4 22Z"/><path fill="#ffb967" d="M12 1L19 10 9 13 13 24 5 20 9 13Z"/></svg>';
const lock =
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
const picked = (v) => `aria-pressed="${!!v}"`;
const disabled = (v) => (v ? "disabled" : "");
const display = (item) => `+${item.value}% ${affixes[item.stat]}`;
const choices = (labels, current) =>
  labels
    .map(
      (label, i) =>
        `<option value="${i}" ${i === current ? "selected" : ""}>${label}</option>`,
    )
    .join("");

export function weaponPair(h, current, candidate, label = "Selected") {
  const card = (item, title) =>
    `<div class="weaponCard tier${item.rarity}"><small>${title}</small>${art(item, h)}<b>${itemName(item, h)}${item.rank ? " +" + item.rank : ""}</b><span>${qualities[item.rarity]} · ${display(item)}</span><p>${item.boss ? relicText(item) : "No relic effect"}</p></div>`;
  return `<div class="weaponPair">${card(current, "Equipped")}${card(candidate, label)}</div>`;
}
export function openArmory(root, h, save, commit, done, initialTab = 0) {
  const name = (item) => itemName(item, h);
  const lv = level(save.xp);
  const held = () => [...save.gear, ...save.bag].filter(Boolean);
  let tab = initialTab,
    previewTower = heroes[h].kit[0],
    piece = Math.max(1, save.gear.findIndex(eligible)),
    pattern =
      patternOf(save.gear[piece]) || [1, 2, 3].find((i) => knows(save, i)) || 1,
    selected = save.bag[0] ?? held()[0],
    slot = 0,
    stat = 1,
    filter = 0,
    confirm = false,
    notice = "";
  const bestRelic = (id) =>
    held()
      .filter((i) => relicId(i) === id)
      .sort(
        (a, b) =>
          Number(!!b.awakened) - Number(!!a.awakened) || b.value - a.value,
      )[0];
  const specialFilter = slots.length + sets.length;
  const matches = (item) =>
    !!item &&
    (filter === specialFilter
      ? item.awakened
      : filter === specialFilter + 1
        ? item.locked
        : filter === specialFilter + 2
          ? !item.locked
          : !filter ||
            (filter <= slots.length
              ? item.slot === filter - 1
              : patternOf(item) === filter - slots.length));
  function draw() {
    const scroller = root.querySelector(".packGrid"),
      scroll = scroller?.scrollTop ?? 0;
    const reviewed = tab === 5 ? "seenSkills" : tab === 3 ? "seenDash" : null;
    if (reviewed && lv > (save[reviewed] || 0)) {
      save[reviewed] = lv;
      commit();
    }
    const { points, choices: pendingChoices } = advances(save);
    const shards = save.shards ?? 0;
    const totals = effectiveStats(save);
    const tabs = [
      "Equipment",
      "Forge",
      "Relics",
      "Talents" + (points ? " · " + points : ""),
      "Paths",
      "Skills",
      "Sets",
    ];
    const equipped = save.gear
      .map(
        (
          item,
          i,
        ) => `<button data-gear="${i}" ${picked(item && item === selected && tab === 0)} ${disabled(!item)}>
    ${art(item ?? { slot: i, rarity: 0 }, h)}<span><small>${slots[i]}${patternOf(item) ? `<i class="setBadge">${crest(item.pattern)}</i>` : ""}</small>${item ? `<b class="tier${item.rarity}">${name(item)}</b><em>${display(item)}</em>` : "Empty"}</span></button>`,
      )
      .join("");
    const totalsHtml = `<div class="bonuses">${totals.map((n, i) => `<span title="Cap ${statCaps[i]}%">${affixes[i]}<b>+${n}%${n === statCaps[i] ? " · Max" : ""}</b><i class="statTrack" style="--xp:${(n / statCaps[i]) * 100}%"></i></span>`).join("")}</div>`;
    function details(item, preview = false) {
      if (!item)
        return `<div class="forgeEmpty">${art({ slot: 0, rarity: 4 }, h)}<h3>Your first drop</h3><p>Clear a wave to earn gear. Your first item in each slot equips automatically.</p><p>Salvage spares for shards, then forge the bonus you want.</p></div>`;
      const old = save.gear[item.slot],
        worn = item === old,
        price = temperCost(item);
      const tempered =
        worn && item.slot === 0 && price
          ? {
              ...item,
              rank: (item.rank || 0) + 1,
              value: Math.min(item.value + 2, 25),
            }
          : null;
      const changes = comparison(save, tempered || item)
        .map((n, i) =>
          n
            ? `<span class="${n > 0 ? "gain" : "loss"}">${n > 0 ? "+" : ""}${n}% ${affixes[i]}</span>`
            : "",
        )
        .filter(Boolean);
      if (old?.awakened && !item.awakened)
        changes.push('<span class="loss">Lose awakened effect</span>');
      if (item.awakened && !old?.awakened)
        changes.push('<span class="gain">Gain awakened effect</span>');
      if (old?.boss && relicId(old) !== relicId(item))
        changes.push(`<span class="loss">Lose ${name(old)}’s effect</span>`);
      if (old?.rune && old.rune !== item.rune)
        changes.push(
          `<span class="loss">Lose ${runes[old.rune - 1].name} rune</span>`,
        );
      const id = patternOf(item);
      const change = comparisonLines(save.gear, item, lv);
      if (change) changes.push(change);
      const full = old && save.bag.length >= packSize;
      const capped =
        totals[item.stat] + comparison(save, item)[item.stat] >=
        statCaps[item.stat];
      const sideBySide = item.slot === 0 && old && !worn;
      const header = tempered
        ? weaponPair(h, item, tempered, "After temper")
        : sideBySide
          ? weaponPair(h, old, item, preview ? "Forge preview" : "Selected")
          : `<div class="focusArt tier${item.rarity}">${art(item, h)}</div>
    <small class="eyebrow tier${item.rarity}">${qualities[item.rarity]} ${slots[item.slot]} ${item.crafted ? "· Forged" : item.boss ? "· Relic" : ""}</small>
    <h3 class="tier${item.rarity}">${name(item)}${item.rank ? " +" + item.rank : ""}</h3>
    <strong>${display(item)}</strong>`;
      return `${header}
    ${!preview && eligible(item) ? `<button class="inspectSet" data-sets="${item.slot}" style="color:${sets[id]?.color ?? "var(--dim)"}">${id ? crest(id) + sets[id].name + " · " : ""}View sets →</button>` : ""}
    ${item.boss && !sideBySide && !tempered ? `<p>${relicText(item)}</p>` : ""}
    ${validRune(item.rune) ? `<p><b>${runes[item.rune - 1].name} rune</b> · ${runes[item.rune - 1].text}</p>` : item.slot === 4 && !preview ? "<p>Equip and bind a rune in Skills at level 12.</p>" : ""}
    <div class="compare">${tempered ? `<small>After temper · After caps</small>${changes.join("") || "No stat change"}` : worn ? "Equipped" : `<small>${old ? "Replaces " + name(old) : "Empty slot"} · After caps</small>${changes.join("") || "No stat change"}`}</div>
    ${
      preview
        ? `<button id="craft" class="primary" ${disabled(full || shards < craftCost)}>Forge · ${gem} ${craftCost}</button><small>${full ? "Make space in your pack first." : shards < craftCost ? "Need " + (craftCost - shards) + " more shards." : old ? "Goes into your pack, locked." : "Equips automatically, locked."}</small>`
        : confirm
          ? `<p>Destroy ${name(item)} for ${salvageValue(item)} shards?</p><div class="forgeButtons"><button id="cancelSalvage">Cancel</button><button id="confirmSalvage">Salvage</button></div>`
          : `${!worn ? '<button class="primary" id="wear">Equip</button>' : ""}
    ${price && capped ? "<small>This bonus is at its cap with your current build.</small>" : ""}
    <button id="temper" ${disabled(!price || shards < price)}>${price ? `Temper +${Math.min(2, 25 - item.value)}% · ${gem} ${price}` : "Fully tempered"}</button>
    <div class="forgeButtons"><button id="lock">${lock}${item.locked ? "Unlock" : "Lock"}</button>${worn ? "" : `<button id="salvage" ${disabled(item.locked)}>Salvage · ${gem} ${salvageValue(item)}</button>`}</div>`
    }
    `;
    }
    function bag() {
      const tiles = save.bag
        .map((item, i) =>
          !matches(item)
            ? ""
            : `<button data-item="${i}" ${picked(item === selected)} class="tier${item.rarity}" title="${name(item)} · ${display(item)}" aria-label="${name(item)} · ${display(item)}${patternOf(item) ? " · " + sets[item.pattern].name : ""}${item.locked ? " · locked" : ""}">${art(item, h)}${patternOf(item) ? `<i class="setBadge">${crest(item.pattern)}</i>` : ""}${item.locked ? lock : ""}<span>${item.awakened ? "✦ " : ""}+${item.value}%</span></button>`,
        )
        .join("");
      return `<div class="forgeRow"><h3>Pack · ${save.bag.length}/${packSize}</h3><select id="filter" aria-label="Filter pack">${choices(["All slots", ...slots, ...sets.slice(1).map((s) => s.name), "Awakened", "Locked", "Unlocked"], filter)}</select></div>
    <div class="packGrid">${tiles || `<p>${filter ? "No matching spares." : "Spare gear appears here. Select a piece to compare or salvage it."}</p>`}</div>
    <small>${save.bag.length === packSize && save.bag.every((i) => i.locked) ? "All 40 spares are locked. New spares will turn into shards, including relics." : "When full, the weakest unlocked spare turns into shards. Lock items you want to keep."}</small>`;
    }
    function forge() {
      return `<h3>Ember Forge</h3><p>Choose a slot and a bonus. Each piece starts at Rare quality with +11%.</p>
    <div class="molds">${slots.map((s, i) => `<button data-slot="${i}" ${picked(slot === i)}>${art({ slot: i, rarity: 2 }, h)}${s}</button>`).join("")}</div>
    <label>Bonus<select id="affix">${choices(affixes, stat)}</select></label>
    <p>Salvage spares for shards. Temper gear up to three times for +2% per rank, up to 25%.</p>
    <small>Each hero keeps their own shards. Only bosses drop relics.</small>`;
    }
    function collection() {
      return `<div class="relicShelf">${chapters
        .map((id) => {
          const item = bestRelic(id),
            sample = { boss: true, slot: 0, origin: id, rarity: 4 };
          return `<button data-origin="${id}" ${disabled(!item)}><span style="color:#${relics[id].color.toString(16)}">◆ ${name(sample)}</span><small>${maps[id].name} · ${item ? (item === save.gear[0] ? "Equipped" : "In pack") : "Final wave"}</small><p>${relics[id].text}</p><small>✦ ${item?.awakened ? "Awakened" : "Veteran / Nightmare"} · ${awakenings[id]}</small></button>`;
        })
        .join("")}</div>`;
    }
    function tree() {
      return `<section class="skillTree"><h3>${points} talent point${points === 1 ? "" : "s"} available</h3><p>Gain a point per level through 30. Each Renown rank then earns 6 shards. Redistribute your points for free.</p>
    ${talents.map((t, i) => `<button data-t="${i}" ${disabled(!points || save.tree[i] >= 10)}><strong>${t} · ${save.tree[i]}/10<i class="pips" aria-hidden="true">${Array.from({ length: 10 }, (_, n) => `<i class="${n < save.tree[i] ? "filled" : ""}"></i>`).join("")}</i></strong><span>+${i === 2 ? 6 : 4}% ${affixes[i]} · ${save.tree[i] >= 5 ? "✓" : "At 5"} ${["Dash primes a piercing strike", "Dash readies a nearby tower", "Dash guards nearby allies"][i]}</span></button>`).join("")}
    <button id="respec">Reset talents</button>
    <details class="techniques" ${lv >= 10 ? "open" : ""}><summary>Combat dash · ${techniques[save.technique - 1]?.name ?? "Choose one"}</summary>
    ${techniques.map(({ level, name, text }, i) => `<button data-technique="${i + 1}" ${disabled(lv < level)} ${picked(save.technique === i + 1)}><strong>${lv < level ? "Lv " + level + " · " : ""}${name}</strong><span>${text}</span></button>`).join("")}</details></section>`;
    }
    root.innerHTML = `<header class="forgeRow"><i class="portrait art${h}"></i><div><h2>${heroes[h].name} · Lv ${lv}</h2><small>${lv === 30 ? rankLabel(save.xp) : (save.xp % 100) + " / 100 XP"} · Best wave ${save.best}</small><div class="xpTrack" aria-hidden="true" style="--xp:${lv === 30 ? ((save.xp - 2900) % 300) / 3 : save.xp % 100}%"></div></div>
    <strong class="purse">${gem}${shards} <span>shards</span></strong><button id="done" class="primary">Done</button></header>
    <div class="forgeTabs">${tabs
      .map(
        (t, i) =>
          `<button data-tab="${i}" ${
            pendingChoices.some((c) => c.tab === i)
              ? `class="hasChoices" title="${pendingChoices
                  .filter((c) => c.tab === i)
                  .map((c) => c.label)
                  .join(" · ")}"`
              : ""
          } ${picked(tab === i)}>${t}</button>`,
      )
      .join("")}</div>
    ${
      tab === 6
        ? setPanel(h, save, lv, piece, pattern, art, notice)
        : tab === 5
          ? skillPanel(h, save, lv, previewTower)
          : tab === 4
            ? pathPanel(h, save, lv)
            : `<div class="forgeBody"><section class="gear">${equipped}</section>
    ${tab === 2 ? collection() : tab === 3 ? tree() + totalsHtml : `<section class="forgeMid">${tab === 0 ? bag() : forge()}</section><aside class="inspector">${details(tab === 1 ? recipe(slot, stat) : selected, tab === 1)}</aside>`}
    </div>
    <footer role="status">${notice || (tab === 2 ? "Select a collected relic to inspect it. All heroes can earn every effect." : tab === 3 ? "Bonuses include gear and talents." : totalsHtml)}</footer>`
    }`;
    if (root.querySelector(".packGrid"))
      root.querySelector(".packGrid").scrollTop = scroll;
  }
  root.onchange = (e) => {
    if (e.target.id === "filter") {
      filter = Number(e.target.value);
      if (!matches(selected))
        selected =
          save.bag.find(matches) ?? save.gear.find(matches) ?? held()[0];
    } else if (
      e.target.id === "previewTower" &&
      heroes[h].kit.includes(Number(e.target.value))
    )
      previewTower = Number(e.target.value);
    else if (e.target.id === "affix") stat = Number(e.target.value);
    else return;
    confirm = false;
    notice = "";
    draw();
    root.querySelector("#" + e.target.id)?.focus({ preventScroll: true });
  };
  root.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button || button.disabled) return;
    if (button.id === "done") return done();
    const d = button.dataset;
    const confirmed = confirm;
    confirm = false;
    notice = "";
    let changed = false;
    if ("art" in d && lv >= artLevels[+d.art - 1]) {
      save.art = +d.art;
      changed = true;
    }
    if ("rune" in d && validRune(+d.rune) && lv >= runeLevel && save.gear[4]) {
      save.gear[4].rune = +d.rune;
      changed = true;
    }
    if ("technique" in d) {
      save.technique = +d.technique;
      changed = true;
    }
    if ("tab" in d) {
      tab = +d.tab;
      if (tab === 6 && !save.gear[piece])
        piece = Math.max(1, save.gear.findIndex(eligible));
    }
    if ("sets" in d) {
      tab = 6;
      piece = +d.sets;
      pattern = patternOf(selected) || pattern;
    }
    if ("piece" in d) piece = +d.piece;
    if ("pattern" in d) pattern = +d.pattern;
    if (button.id === "imprint" && imprint(save, piece, pattern)) {
      notice =
        sets[pattern].name +
        " applied to " +
        slots[piece] +
        ". Future changes on this piece are free.";
      changed = true;
    }
    if ("spec" in d) {
      const value = +d.spec;
      // Selecting an active root should not discard the chosen perk.
      if (
        value !== pathCodes[rootOf(save.spec) - 1]?.[0] &&
        value !== save.spec &&
        validSpec(value, lv) === value
      ) {
        save.spec = value;
        changed = true;
      }
    }
    if ("gear" in d) {
      selected = save.gear[+d.gear];
      tab = 0;
    }
    if ("item" in d) selected = save.bag[+d.item];
    if ("origin" in d) {
      selected = bestRelic(+d.origin);
      tab = 0;
      filter = 0;
    }
    if ("slot" in d) slot = +d.slot;
    if ("t" in d) {
      save.tree[+d.t]++;
      changed = true;
    }
    if (button.id === "respec") {
      save.tree = [0, 0, 0];
      changed = true;
    }
    if (button.id === "wear") changed = equip(save, selected);
    if (button.id === "temper") changed = temper(save, selected);
    if (button.id === "lock") {
      selected.locked = !selected.locked;
      changed = true;
    }
    if (button.id === "salvage") confirm = true;
    if (
      button.id === "confirmSalvage" &&
      confirmed &&
      salvage(save, selected)
    ) {
      notice = `${name(selected)} salvaged · +${salvageValue(selected)} shards`;
      selected = save.bag.find(matches) ?? save.gear.find(Boolean);
      changed = true;
    }
    if (button.id === "craft") {
      const made = craft(save, slot, stat);
      if (made) {
        changed = true;
        selected = made;
        tab = 0;
        filter = 0;
        notice = name(made) + " forged · " + display(made);
      }
    }
    if (changed) commit();
    draw();
    // Preserve keyboard navigation when the contents of the active tab change.
    const key = Object.keys(d)[0];
    const nextFocus =
      "sets" in d
        ? `[data-pattern="${pattern}"]`
        : confirm
          ? "#cancelSalvage"
          : button.id === "craft" || button.id === "wear"
            ? "#temper"
            : button.id === "cancelSalvage"
              ? "#salvage"
              : button.id
                ? "#" + button.id
                : key
                  ? `[data-${key}="${d[key]}"]`
                  : null;
    const focus = nextFocus && root.querySelector(nextFocus);
    (focus && !focus.disabled
      ? focus
      : root.querySelector(".forgeTabs [aria-pressed=true]")
    )?.focus({ preventScroll: true });
    if (
      ("item" in d || "gear" in d || "origin" in d || button.id === "craft") &&
      matchMedia("(max-width:760px)").matches
    )
      root.querySelector(".inspector")?.scrollIntoView({ block: "nearest" });
  };
  draw();
}
