import { trials } from "./trial-list.js";
import { sets, patternMaps } from "./sets.js";
import { budgets } from "./difficulty.js";
import { itinerary } from "./night.js";
import { atlas } from "./atlas.js";
import { pathLabel } from "./paths.js";
import {
  chapters,
  canStart,
  nextChapter,
  chapterCount,
  partyChapter,
  needsChapter,
} from "./progression.js";
import { maps, heroes, settings as modes } from "./campaign.js";

// Landmarks use the same stable IDs as the maps.
const landmarks = [
  "M3 21V4h4v4h3V4h4v4h3V4h4v17H3Zm6 0v-5a3 3 0 0 1 6 0v5",
  "M2 20 6 5h12l4 15M3 9h18M8 20l2-7h4l2 7M5 20h14",
  "M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4M18 19l-1-4 4-2M3 13l4 2-1 4M18 5l-1 4 4 2",
  "M5 14V6h3v3h3V3h3v6h3V6h3v8M2 16q3-3 6 0t6 0t7 0M2 20q3-3 6 0t6 0t7 0",
  "M2 9 12 3l10 6H2ZM6 10v7m6-7v7m6-7v7M4 17h16M2 21h20",
  "M2 7l5 5 5-9 5 9 5-5-3 11H5ZM6 21h12",
  "M2 15h20M4 19h16M7 15a5 5 0 1 1 10 0M12 3v3M5 6l2 2m12-2-2 2M2 11l2 1m18-1-2 1",
  "M20 16A9 9 0 0 1 9 3a9 9 0 1 0 11 13ZM17 3l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z",
];
const glyph = (d) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const lock = glyph("M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 5v2");
const check = glyph("m4 13 5 5L20 6");
const book = glyph("M12 6Q8 2 2 4v15q6-2 10 1 4-3 10-1V4Q16 2 12 6Zm0 0v14");
const star = glyph("m12 2 3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1Z");
const play = glyph("M8 5v14l11-7Z");
const hints = [
  "Eight waves",
  "40% more enemy health · Awakened relic",
  "95% more enemy health · Awakened relic",
  "Survive as long as possible · Boss every six waves",
];
export const chapterName = (id) => "Chapter " + (chapters.indexOf(id) + 1);

function trialLinks(hero) {
  const links = trials.map(
    ([id, name], i) =>
      `<a id="${id}Trial" href="ferry.html?map=${id}&amp;hero=${hero}"><small>${String(i + 1).padStart(2, "0")}</small>${name}</a>`,
  );
  return `<section class="trialMaps"><div><strong>Changing maps</strong> · Solo trials <a id="mapAtlas" href="atlas.html?hero=${hero}">Map atlas ↗</a></div><div class="trialLinks" role="navigation" aria-label="Changing maps">${links.join("")}</div></section>`;
}

export function journey(
  record,
  map,
  mode,
  action,
  invite = false,
  night = false,
  hero = 0,
) {
  const choosing = action !== "travel";
  const header = choosing
    ? `<div class="playTypes"><button id="campaignPlay" aria-pressed="${!night && !!record}">Campaign</button><button id="nightPlay" aria-pressed="${night}">Game Night</button><button id="freePlay" aria-pressed="${!night && !record}">Free Play</button></div><a class="warLink" href="realm.html?hero=${hero}&amp;kind=${night?"long":record?"story":"free"}${action==="create"?"&amp;host=1":""}">${night?"The Long Night":"26 maps"} ↗</a>`
    : `<b>${record ? "Campaign" : "Free Play"}</b>`;
  if (night)
    return `<section class="expeditionSetup nightSetup">
  <div class="routeHead">${header}<strong>Five maps · 70–90 min target</strong></div>
  <div class="nightRoad">${itinerary.map(({ map, gold, cap }, i) => `<div style="--region:${maps[map].tint}">${glyph(landmarks[map])}<b>${i + 1} · ${maps[map].name}</b><small>${gold} ${action === "create" ? "base " : ""}gold · ${cap} defenses</small></div>`).join("")}</div>
  <p id="status" aria-live="polite">Start at level 1. Choose a path, a dash technique and a relic as you play. Defeat ends the run. No carryover or solo autosave. Your campaign stays safe.</p>
  <button class="primary" id="${action}">${action === "enter" ? "Start Game Night" : "Create Game Night room"}</button></section>`;
  const route = record
    ? chapters
        .map((id, i) => {
          const locked = !canStart(record, id, 0);
          const label =
            chapterName(id) +
            " · " +
            maps[id].name +
            (locked
              ? " · Clear " + maps[chapters[i - 1]].name + " first"
              : record[id]
                ? " · Cleared"
                : "");
          return `<button data-chapter="${id}" style="--region:${maps[id].tint}" aria-label="${label}" title="${label}" aria-pressed="${id === map}" ${locked ? "disabled" : ""}>${glyph(landmarks[id])}<span>${["I", "II", "III", "IV", "V", "VI", "VII", "VIII"][i]}</span>${locked ? lock : record[id] ? check : ""}</button>`;
        })
        .join("")
    : "";
  const count =
    record && chapterCount(record) + " / " + chapters.length + " cleared";
  const summary =
    record && choosing
      ? `<button id="journal" title="View campaign journal">${book} Journal <span>${count}</span></button>`
      : `<span>${count || "All maps open · No campaign credit"}</span>`;
  return `<section class="expeditionSetup">
 <div class="routeHead">${header}${summary}</div>
 ${!record && !night && action === "enter" ? trialLinks(hero) : ""}
 ${record ? `<div class="chapters" role="group" aria-label="Campaign chapters">${route}</div>` : ""}
 ${choosing ? '<div class="dispatch"><div class="routePreview"></div><div class="routeInfo"><div id="mapTitle"></div><p id="status" aria-live="polite"></p></div></div>' : ""}
 <div class="journey"><label>Map<select id="map">${chapters.map((id, i) => `<option value="${id}" ${id === map ? "selected" : ""} ${canStart(record, id, 0) ? "" : "disabled"}>${record ? i + 1 + ". " : ""}${maps[id].name}${!canStart(record, id, 0) ? " · Locked" : record?.[id] ? " ✓" : ""}</option>`).join("")}</select></label>
 <label>Difficulty<select id="mode">${modes.map((m, i) => `<option value="${i}" ${i === mode ? "selected" : ""}>${m}</option>`).join("")}</select></label>
 <button class="primary" id="${action}">${action === "enter" ? "Start Expedition" : action === "travel" ? "Travel" : "Create Room"}</button></div>
 ${choosing ? "" : '<p id="status" aria-live="polite"></p>'}
 ${action === "create" ? `<p class="joinHint">${invite ? "Join the invited room with your chosen hero. " : ""}Joining a room uses the host’s map and gold settings. Earn campaign clears in your own chapter order.</p>` : ""}
 </section>`;
}
export function bindJourney(record, change, multiplayer = false) {
  const map = document.querySelector("#map"),
    mode = document.querySelector("#mode"),
    tiles = document.querySelectorAll("[data-chapter]");
  function refresh() {
    const id = +map.value;
    if (!canStart(record, id, +mode.value)) mode.value = "0";
    for (const option of mode.options) {
      const i = +option.value;
      option.disabled = !canStart(record, id, i);
      option.textContent =
        modes[i] +
        (option.disabled ? " · Locked" : record?.[id] & (1 << i) ? " ✓" : "");
    }
    for (const el of tiles)
      el.setAttribute("aria-pressed", +el.dataset.chapter === id);
    const upcoming = chapters[chapters.indexOf(id) + 1];
    const hint =
      record && !record[id]
        ? "Clear Adventure to unlock " +
          (upcoming === undefined
            ? ""
            : "<b>" + maps[upcoming].name + "</b> and ") +
          "harder replays."
        : record && +mode.value === 1
          ? "Elite packs · Better loot"
          : record && +mode.value === 2
            ? "Mixed elites explode on death · Better loot"
            : hints[+mode.value];
    const preview = document.querySelector(".routePreview");
    if (preview && preview.dataset.id !== map.value) {
      preview.dataset.id = map.value;
      preview.style.setProperty(
        "--terrain",
        "#" + maps[id].base.toString(16).padStart(6, "0") + "62",
      );
      preview.innerHTML = atlas(maps[id]);
      document.querySelector("#mapTitle").innerHTML =
        `<small>${record ? chapterName(id) : "Free Play"} · ${record ? budgets[id].gold + (multiplayer ? " base gold · " : " gold · ") + budgets[id].cap + " defenses" : maps[id].paths.length + " lanes"}</small><strong>${maps[id].name}</strong>`;
    }
    document.querySelector("#status").innerHTML =
      (record && !preview
        ? budgets[id].gold +
          (multiplayer ? " base gold · " : " gold · ") +
          budgets[id].cap +
          " defenses · "
        : "") +
      (id === 0 && record && +mode.value !== 3
        ? "Guard the northern crossroads. Three scouts come from the south on wave 3."
        : maps[id].desc) +
      (preview
        ? "<span>" +
          hint +
          " · Favors " +
          sets[patternMaps[id]].name +
          " gear</span>"
        : " " + hint);
    change?.(id, +mode.value);
  }
  for (const el of tiles)
    el.onclick = () => {
      map.value = el.dataset.chapter;
      refresh();
    };
  map.onchange = mode.onchange = refresh;
  refresh();
}
export function results(s, host, progress) {
  const won = s.phase === "Victory",
    record = s.campaign;
  if (s.night) {
    const stage = s.night.stage;
    const next = won && itinerary[stage + 1];
    const text = next
      ? "Your choices travel with you."
      : won
        ? "All five maps cleared. The watch is over!"
        : "This watch has ended.";
    return (
      `<p class="victoryNote">Game Night · ${stage + 1}/5 · ${text}</p>` +
      (!host
        ? "<p>Waiting for the host.</p>"
        : next
          ? `<button class="primary" id="continue">Continue · ${maps[next.map].name}</button>`
          : '<button class="primary" id="reset">New Game Night</button>')
    );
  }
  const next = won && record ? nextChapter(record) : undefined;
  const shared = won && record ? partyChapter(s) : undefined;
  const behind = shared !== undefined && shared !== next;
  const note =
    won && record
      ? !canStart(progress, s.map, s.mode)
        ? "Clear " +
          maps[nextChapter(progress)].name +
          " on Adventure for personal progress."
        : next === undefined
          ? "The room has cleared all eight chapters!"
          : s.mode === 0
            ? "Veteran and Nightmare are open here."
            : ""
      : "";
  const buttons = host
    ? `
 ${behind ? `<button id="together" class="primary" data-map="${shared}">Play together · ${maps[shared].name}</button>` : ""}
 ${next === undefined ? "" : `<button id="continue" class="${behind ? "" : "primary"}">Continue · ${maps[next].name}</button>`}
 ${won && s.mode < 2 ? `<button id="harder">Replay on ${modes[s.mode + 1]}</button>` : ""}
 <button id="reset" class="${next === undefined && !behind ? "primary" : ""}">${won ? "Play Again" : "Restart map"}</button>`
    : "<p>Waiting for the host to choose the next expedition.</p>";
  const hint = behind
    ? `<p class="sharedHint">Everyone has access to <b>${maps[shared].name}</b> on Adventure.</p>`
    : "";
  return (note ? `<p class="victoryNote">${note}</p>` : "") + hint + buttons;
}

// A journal cell always selects an expedition. Starting it is a separate step
// so players can still change heroes, inspect equipment or invite friends.
export function journal(record) {
  const levels = modes.slice(0, 3);
  const totals = levels.map(
    (_, i) => record.filter((mask) => mask & (1 << i)).length,
  );
  const total = totals.reduce((a, b) => a + b, 0);
  const rows = chapters
    .map((id, index) => {
      const name = maps[id].name,
        open = canStart(record, id, 0);
      const detail = !open
        ? "Clear " + maps[chapters[index - 1]].name + " first"
        : !record[id]
          ? "Next chapter"
          : record[id] === 7
            ? "All difficulties cleared"
            : "";
      const cells = levels
        .map((difficulty, i) => {
          const allowed = canStart(record, id, i),
            done = !!(record[id] & (1 << i));
          const hint = done
            ? "Cleared · Replay"
            : allowed
              ? "Select"
              : open
                ? "Clear Adventure first"
                : detail;
          const label = name + " · " + difficulty + " · " + hint;
          return `<td><button data-map="${id}" data-mode="${i}" title="${label}" aria-label="${label}" ${allowed ? "" : "disabled"} class="${done ? "earned" : ""}">${done ? star : allowed ? play : lock}</button></td>`;
        })
        .join("");
      return `<tr class="${open ? (record[id] ? "" : "nextEntry") : "sealed"}"><th scope="row"><div style="--region:${maps[id].tint}">${glyph(landmarks[id])}<span>${index + 1}. ${name}${detail ? `<small>${detail}</small>` : ""}</span></div></th>${cells}</tr>`;
    })
    .join("");
  return `<div class="journalSummary"><b>${star} ${total} / ${chapters.length * levels.length} victories</b><span>${total === chapters.length * levels.length ? "Every difficulty cleared!" : "Choose a difficulty to play or replay."}</span></div>
 <table class="journalGrid" aria-label="Campaign victories"><thead><tr><th scope="col">Chapter</th>${levels.map((name, i) => `<th scope="col">${name}<small>${totals[i]} / ${chapters.length}</small></th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>
 <p class="journalGuide">Clear Adventure to open the next chapter and both harder modes. Endless is available from the difficulty menu.</p>
 <button id="journalBack">Back to party setup</button>`;
}

export function partyBoard(s, map, mode, host, canTravel) {
  const active = !!s.campaign && s.players.length > 1;
  const index = chapters.indexOf(map);
  const cards = s.players
    .map((p, i) => {
      const status = needsChapter(p, map, mode)
        ? "Needs Ch. " + (p.cleared + 1)
        : mode === 3
          ? "Endless"
          : p.cleared === index
            ? "Can advance"
            : "Replay";
      const meter = active
        ? `<div class="chapterTrack" aria-label="${p.cleared} chapters cleared">${chapters.map((_, k) => `<i class="${k < p.cleared ? "complete" : ""} ${k === index ? "selected" : ""}"></i>`).join("")}</div>
   <small class="${needsChapter(p, map, mode) ? "behind" : "eligible"}">${p.cleared}/${chapters.length} · ${status}</small>`
        : "";
      return `<div class="partyCard"><div><i class="portrait art${p.hero}"></i><div><b>${p.name}${i === 0 ? " <em>Host</em>" : ""}</b><small>${heroes[p.hero].name} · Lv ${p.level} · ${p.offline ? "Away" : p.ready ? "Ready" : "In camp"}</small>${p.spec ? `<small class="partyPath">${pathLabel(p.hero, p.spec)}</small>` : ""}</div></div>${meter}</div>`;
    })
    .join("");
  const shared = partyChapter(s),
    missing = active && s.players.some((p) => needsChapter(p, map, mode));
  const advice =
    missing && shared !== undefined
      ? `<div class="partyAdvice"><span><b>${maps[shared].name} · Adventure</b> is open to everyone. Players who skip ahead earn XP and gear only.</span>${host && canTravel ? `<button id="suggestion" data-map="${shared}">${s.map === shared && s.mode === 0 ? "Keep current map" : "Select chapter " + (chapters.indexOf(shared) + 1)}</button>` : ""}</div>`
      : "";
  return `<div class="squad">${cards}</div>${advice}`;
}
