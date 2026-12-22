import { inviteCode } from "./invites.js";
import { keyOf, editKeys, label as keyLabel } from "./bindings.js";
import { directional, summons, rallyRange } from "./emplacements.js";
import { chapterTip } from "./fronts.js";
import {
  startReport,
  stopReport,
  finishReport,
  buildIssue,
} from "./playtest.js";
import { waveCount, bossWave, waveTheme } from "./waves.js";
import { musicDeck, mood, moods, songs } from "./music.js";
import { mountWorks, infusionMenu, elementButton } from "./works-ui.js";
import { mountDiversion } from "./diversion-ui.js";
import { bridgeHeight, bridgePad, inCut } from "./elevation.js";
import {
  sets,
  knows,
  patternOf,
  pairLevel,
  imprintLevel,
  fullLevel,
} from "./sets.js";
import { threatHint } from "./threats.js";
import { variants, variant, huntGold, rushGold } from "./difficulty.js";
import { encounters, BLOOM } from "./encounters.js";
import { openTactical, mountSignals } from "./tactical.js";
import { motionOptions } from "./combat.js";
import { combatAudio } from "./combat-audio.js";
import { watchBattle } from "./watchtower.js";
import { fieldGuide } from "./field-guide.js";
import { goldOf, placementSlots, isLight, saleShares } from "./economy.js";
import {
  setupGold,
  openGift,
  refreshGift,
  openSlots,
  refreshSlots,
} from "./wallet-ui.js";
import { mountMeters, mountParty } from "./meters.js";
import { emblem, crystal } from "./insignia.js";
import {
  fieldPing,
  specialty,
  mastered,
  forkLevel,
  masteryLevel,
} from "./paths.js";
import { advances } from "./advancement.js";
import { openArmory } from "./armory.js";
import {
  receive,
  swapPrize,
  waveReward,
  prizeCard,
  nightPrize,
  damageReport,
  campFinds,
  victoryFind,
} from "./rewards.js";
import { firstWaveGuide } from "./guide.js";
import {
  checkpoint,
  restoreCheckpoint,
  soloSlot,
  recallRoom,
} from "./recovery.js";
import {
  chapters,
  campaignRecord,
  chapterCount,
  needsChapter,
  nextChapter,
  canStart,
  recordVictory,
} from "./progression.js";
import {
  journey,
  bindJourney,
  chapterName,
  results,
  journal,
  partyBoard,
} from "./chapters.js";
import { closeZoom, dragPosition, battleZoom, maxZoom } from "./camera.js";
import { directFire } from "./terrain.js";
import { mountGates, gateDetail } from "./gates.js";
import { mountScout } from "./scout.js";
import { crownDisplay } from "./crown.js";
import { soundtrack } from "./score.js";
import {
  heroes,
  maps,
  settings as modes,
  profile,
  level,
  kit,
  restore,
  qualities,
  itemName,
} from "./campaign.js";
import {
  arts,
  artLevels,
  artCost,
  artCooldown,
  forms,
  runes,
  runeLevel,
} from "./arts.js";
import { pending, offers } from "./night.js";
import { renown, techniques } from "./watch.js";
import { towerPaths, pathPanel, upgradeButtons } from "./defense-paths.js";
import {
  targeting,
  battlePlan,
  waveRecap,
  huntGate,
  formationCaller,
} from "./tactics.js";
import { controls, timeline, decoder, unpack, soloFrame } from "./net.js";
import { compactDecoder, inputPacket } from "./wire.js";
import {
  huntTarget,
  spot,
  placementBlock,
  priorities,
  beaconTime,
  beaconReward,
  nightRun,
  fresh,
  join,
  tick,
  act,
  towers,
  limit,
  defensePower,
  heightBonus,
  rangeOf,
  canRetry,
  siegeRune,
  repair,
  isTrap,
  trapWear,
  opening,
  distance,
  lanes,
} from "./game.js";
const touchInput = matchMedia("(pointer:coarse)");
const $ = (s) => document.querySelector(s),
  main = $("main"),
  game = $("#game"),
  panel = $("#panel"),
  shade = $("#shade"),
  hud = $("#hud");
const icons = {
  guardian: "M12 2L3 6v6q1 6 9 10 8-4 9-10V6zM12 7l3 5-3 5-3-5z",
  paths: "M12 22V12L5 5M12 12L19 5M5 11V5H11M13 5H19V11",
  magnify:
    "M20 20l-5.5-5.5 M16 9A7 7 0 1 1 2 9a7 7 0 1 1 14 0 M5.5 9h7M9 5.5v7",
  overview: "M3 4l6-2 6 2 6-2v17l-6 2-6-2-6 2zM9 2v17M15 4v17",
  swords:
    "M3 3l4 1 13 15-1 1L4 7z M14 19l5-5M18 18l3 3 M14 8l3-4 4-1-1 4-4 4 M10 14l-5 6-1-1 4-6 M5 14l5 5M6 18l-3 3",
  team: "M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M6 20v-2a6 5 0 0 1 12 0v2z M5 6a3 3 0 0 0 1 6M4 14q-3 0-3 5h2M19 6a3 3 0 0 1-1 6M20 14q3 0 3 5h-2",
  book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14 M5 9l4 .6 M5 13l4 .6 M19 9l-4 .6 M19 13l-4 .6",
  sound: "M3 9h4l5-5v16l-5-5H3z M16 8q3 4 0 8 M19 5q6 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3z M16 10l5 5 M16 15l5-5",
  full: "M4 9V4h5 M15 4h5v5 M4 15v5h5 M15 20h5v-5",
  settings:
    "M10 2h4l.6 2.6 2 .9 2.3-1.2 2.5 3.5-1.9 2 .2 2.7 2 1.8-1.8 3.8-2.7-.6-2.3 1.7-.4 2.8h-5l-.4-2.8-2.3-1.7-2.7.6-1.8-3.8 2-1.8 .2-2.7-1.9-2 2.5-3.5 2.3 1.2 2-.9z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
};
function icon(name) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="' +
    icons[name] +
    '"/></svg>'
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((b) => b.insertAdjacentHTML("afterbegin", icon(b.dataset.icon)));
for (let i = 0; i < 56; i++) {
  let d = document.createElement("i"),
    size = 1 + Math.random() * 3;
  d.style.cssText =
    "left:" +
    Math.random() * 99 +
    "%;top:" +
    (Math.random() * 90 + 30) +
    "%;width:" +
    size +
    "px;height:" +
    size * 1.5 +
    "px;animation-duration:" +
    (4 + Math.random() * 7) +
    "s;animation-delay:-" +
    Math.random() * 10 +
    "s";
  $("#sparks").append(d);
}
let voices,
  audio,
  muted =
    localStorage.emberMuted == null
      ? localStorage.volume === "0"
      : localStorage.emberMuted === "yes",
  volume =
    muted && localStorage.volume === "0" && localStorage.emberMuted == null
      ? 0.4
      : Number(localStorage.volume ?? 0.4),
  view,
  s,
  id,
  ws,
  code = "",
  goldMode = "personal",
  choice = -1,
  chosen,
  keys = {},
  shiftTap = false,
  autoAttack = false,
  fire = false,
  mx = 0,
  my = 0,
  paused = false,
  toastTimer,
  zoom = 1,
  lastZoom = closeZoom,
  panDrag,
  drawScout,
  drawGates,
  formationCall,
  updateMeters,
  previous = "",
  touchX = 0,
  touchZ = 0;
function unlockAudio(e) {
  if (!audio && window.AudioContext) {
    audio = new AudioContext();
    voices = combatAudio(
      audio,
      () => volume,
      () => s?.map,
    );
    voices.visibility(document.hidden || muted);
    soundtrack(
      audio,
      () =>
        s?.enemies.some((e) => e.type === 3)
          ? 2
          : s?.phase === "Battle"
            ? 1
            : 0,
      () =>
        s && (!paused || ws) && !music.custom && !muted ? music.volume : 0,
    );
  }
  audio?.resume();
  if (e.type === "pointerdown" && e.target.closest("button:not(#previewSound)"))
    voices?.play("click");
}
document.addEventListener("pointerdown", unlockAudio, true);
document.addEventListener("keydown", unlockAudio, {
  capture: true,
  once: true,
});
document.addEventListener("visibilitychange", syncAudio);
function toast(t) {
  let el = $("#toast");
  el.innerText = t;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 2300);
}
function endPan() {
  if (!panDrag) return;
  const { pointerId } = panDrag;
  panDrag = null;
  if (view?.canvas.hasPointerCapture(pointerId))
    view.canvas.releasePointerCapture(pointerId);
  game.classList.remove("panning");
}
function clear() {
  endAim();
  endPan();
  keys = {};
  shiftTap = false;

  fire = false;
  touchX = touchZ = 0;
}
function setAutoAttack(on) {
  autoAttack = on;
  const badge = $("#autoAim");
  if (badge) badge.hidden = !on;
}
let trigger, updateTactical, updateSignals;
const surfaces = [main, game, $(".tools")];
function close() {
  updateTactical = null;
  shade.hidden = true;
  paused = false;
  panel.innerHTML = "";
  for (const surface of surfaces) surface.inert = false;
  if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  trigger = null;
}
function modal(title, body, noClose = false) {
  closeParty();
  $("#lootBanner")?.remove();
  updateTactical = null;
  panel.scrollTop = 0;
  panel.className = "";
  clear();
  paused = true;
  if (shade.hidden) trigger = document.activeElement;
  for (const surface of surfaces) surface.inert = true;
  shade.hidden = false;
  panel.setAttribute("aria-label", title);
  panel.innerHTML =
    (noClose ? "" : '<button class="close" aria-label="Close">×</button>') +
    "<h2>" +
    title +
    "</h2>" +
    body;
  if (!noClose) $(".close").onclick = close;
  panel.focus({ preventScroll: true });
}
const music = musicDeck(toast, showTrack);
function showTrack() {
  const status = $("#trackName");
  if (!status) return;
  const file = music.fileName(+$("#trackMood").value);
  if (file) status.textContent = file + " · This tab only";
  else if (music.paused) status.textContent = "Music paused";
  else if (music.playing) status.textContent = "Now playing · " + music.playing;
  else
    status.textContent = s
      ? "Original score"
      : "Music starts when you enter a map.";
}
function syncAudio() {
  music.muted = muted || document.hidden;
  voices?.visibility(music.muted);
  $("#sound").innerHTML = icon(muted ? "mute" : "sound");
  $("#sound").setAttribute("aria-label", muted ? "Unmute sound" : "Mute sound");
  $("#sound").title = muted ? "Unmute sound" : "Mute sound";
}
function setMuted(value) {
  muted = value;
  localStorage.emberMuted = muted ? "yes" : "no";
  localStorage.volume = volume;
  syncAudio();
}
syncAudio();
$("#sound").onclick = () => {
  setMuted(!muted);
  if (!muted) voices?.play("coin");
};
$("#full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    toast("Fullscreen unavailable in this browser");
  }
};

const sharing = () => localStorage.emberReports === "yes";
let reportingAvailable = false;
function checkReporting() {
  return fetch("/api/reporting", {
    credentials: "omit",
    referrerPolicy: "no-referrer",
  })
    .then((r) => r.json())
    .then((r) => (reportingAvailable = r.available === true))
    .catch(() => (reportingAvailable = false));
}
if (sharing()) checkReporting();
function syncSharing() {
  if (!sharing()) stopReport(s);
  if (ws?.readyState === 1)
    ws.send(JSON.stringify({ op: "reports", enabled: sharing() }));
  if ($("#shareReports")) $("#shareReports").checked = sharing();
}
window.addEventListener("storage", (e) => {
  if (e.key === "emberReports" || e.key === null) syncSharing();
});
function beginSoloReport() {
  if (!sharing() || !reportingAvailable) return;
  startReport(s, (match) => {
    if (!sharing()) return;
    fetch("/api/solo-report", {
      method: "POST",
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json", "X-Playtest": "opted-in" },
      body: JSON.stringify(match),
    }).catch(() => {});
  });
}
function placementIssue(type, kind) {
  if (!sharing() || type < 0) return;
  if (ws) send({ op: "buildIssue", type, kind });
  else buildIssue(s, type, kind);
}
function settings() {
  modal(
    "Settings",
    '<label>Sound effects<input id="volume" type="range" min="0" max="1" step=".05" value="' +
      volume +
      '"></label>' +
      (s
        ? '<label>Camera zoom<input id="zoom" type="range" min="1" max="' +
          maxZoom(maps[s.map]) +
          '" step=".1" value="' +
          zoom +
          '"></label><p>' +
          (ws
            ? "Online match continues while this menu is open."
            : "Game paused.") +
          "</p>"
        : "") +
      '<button id="keysMenu">Keyboard</button><button id="guide">How to Play</button><button class="primary" id="return">' +
      (s ? "Resume" : "Done") +
      "</button>" +
      (s
        ? s.night
          ? '<p>Leaving ends your participation in this run. Your campaign is safe.</p><button id="exit">Leave Game Night</button>'
          : ws
            ? '<button id="exit">Leave Match</button>'
            : '<p class="saveNote">Solo checkpoints keep your latest build phase. Leaving during combat restarts this wave.</p><button id="exit">Save &amp; leave</button>'
        : ""),
  );
  $("#volume").parentElement.insertAdjacentHTML(
    "afterend",
    "<label>Graphics" +
      selectBox(
        "graphics",
        ["Adaptive", "Performance", "High"],
        +localStorage.graphics || 0,
      ) +
      "</label>",
  );
  $("#keysMenu").onclick = editKeys;
  $("#graphics").onchange = (e) => {
    localStorage.graphics = e.target.value;
    view?.quality();
    view?.preferences();
  };
  $("#volume").parentElement.insertAdjacentHTML(
    "afterend",
    `<label id="musicSlot">Apply to<select id="trackMood"></select></label>
    <label id="musicChoice">Soundtrack<select id="soundtrack"></select></label>
    <div class="row"><button id="track">Local file</button><input id="song" type="file" accept="audio/*" hidden>
    <button id="toggleTrack">Pause</button><button id="original" hidden>Clear slot</button></div>
    <p id="trackName" role="status"></p>
    <label id="trackVolume">Music volume<input id="gain" type="range" min="0" max="1" step=".01"></label>`,
  );
  function trackStatus() {
    if (!$("#trackName")) return;
    const select = $("#trackMood"),
      id = +select.value;
    select.replaceChildren(
      ...moods.map(
        (name, i) =>
          new Option(
            name + (music.choice(i) !== "" ? " ✓" : ""),
            i,
            false,
            i === id,
          ),
      ),
    );
    const choice = music.choice(id),
      picker = $("#soundtrack");
    picker.replaceChildren(
      new Option(id ? "Use All phases" : "Metal · Automatic", ""),
      new Option("Original score", "original"),
      ...songs.map((song) => new Option("Metal " + song, song)),
    );
    if (choice === id) picker.add(new Option("Local file · This tab", id));
    picker.value = choice;
    showTrack();
    $("#original").hidden = choice === "";
    $("#toggleTrack").textContent = music.paused ? "Play" : "Pause";
    $("#gain").value = music.volume;
  }
  trackStatus();
  $("#gain").oninput = (e) => {
    music.volume = +e.target.value;
    if (music.volume && muted) setMuted(false);
    localStorage.musicGain = music.volume;
  };
  $("#track").onclick = () => $("#song").click();
  $("#toggleTrack").onclick = () => {
    music.toggle();
    trackStatus();
  };
  $("#trackMood").onchange = trackStatus;
  $("#soundtrack").onchange = (e) => {
    music.choose(+$("#trackMood").value, e.target.value);
    trackStatus();
  };
  $("#original").onclick = () => {
    const id = +$("#trackMood").value;
    if (music.choice(id) === id) music.remove(id);
    else music.choose(id, "");
    trackStatus();
  };
  $("#song").onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (muted) setMuted(false);
    music.add(+$("#trackMood").value, file);
    e.target.value = "";
    trackStatus();
  };
  $("#volume").oninput = (e) => {
    volume = +e.target.value;
    localStorage.volume = volume;
    voices?.refresh();
    if (volume && muted) setMuted(false);
  };
  $("#volume").onchange = () => voices?.play("coin");
  if (!s) {
    $("#return").insertAdjacentHTML(
      "beforebegin",
      `<p class="saveNote">Active save · ${friends ? "Friends" : "Main"}</p>` +
        '<div class="row"><button id="backup">Export save</button><button id="import">Import save</button><input type="file" id="saveFile" accept=".json" hidden></div>',
    );
    $("#backup").onclick = () => {
      const url = URL.createObjectURL(
        new Blob(
          [
            JSON.stringify({
              version: 1,
              heroes: saves,
              campaign: readRecord(),
            }),
          ],
          {
            type: "application/json",
          },
        ),
      );
      const link = document.createElement("a");
      link.download = friends
        ? "Emberwatch-friends.json"
        : "Emberwatch-save.json";
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    };
    $("#import").onclick = () => $("#saveFile").click();
    $("#saveFile").onchange = async (e) => {
      try {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 128000) throw Error();
        const contents = await file.text(),
          incoming = restore(contents),
          history = JSON.parse(contents).campaign;
        if (history !== undefined && !Array.isArray(history)) throw Error();
        if (
          !confirm(
            history === undefined
              ? `Replace the ${incoming.length} heroes in this save and keep your campaign progress?`
              : `Import ${incoming.length} heroes and campaign progress, replacing their current records?`,
          )
        )
          return;
        incoming.forEach((h, i) => {
          saves[i] = h;
          persist(i);
        });
        if (history !== undefined) saveRecord(campaignRecord(history));
        showResume();
        toast("Save restored");
      } catch {
        toast("Could not read this hero save");
      }
    };
  }
  $("#guide").insertAdjacentHTML(
    "beforebegin",
    '<label class="coachOption"><input type="checkbox" id="coachEnabled">Guide the first solo wave at Emberfall Keep</label>',
  );
  $("#coachEnabled").checked = guideEnabled();
  $("#coachEnabled").onchange = (e) => {
    if (coach) coach.stop();
    localStorage.emberGuide = e.target.checked ? "on" : "off";
    if (s && !ws) mountCoach();
  };
  $("#return").onclick = close;
  $("#guide").onclick = () => help(true);
  panel.classList.add("preferences");
  const group = (name, key) => {
    const group = document.createElement("section");
    group.className = key;
    group.innerHTML = "<h3>" + name + "</h3>";
    panel.insertBefore(group, $("#return"));
    return group;
  };
  const mix = group("Sound & music", "mix");
  mix.append(
    $("#volume").parentElement,
    $("#trackVolume"),
    $("#musicSlot"),
    $("#musicChoice"),
    $("#track").parentElement,
    $("#trackName"),
  );
  if ($("#original")) mix.append($("#original"));
  const clips = [
    ["Ranger", "arrow"],
    ["Warden", "sweep"],
    ["Arcanist", "lightning"],
    ["Mystic", "spirit"],
    ["Summoner", "beam"],
    ["Alchemist", "lob"],
    ["Boss", "arrival"],
    ["Legendary loot", "reward"],
  ];
  const preview = document.createElement("button");
  let sample = 0;
  preview.id = "previewSound";
  preview.textContent = "Hear " + clips[0][0];
  preview.onclick = async () => {
    if (!voices) return;
    if (muted) setMuted(false);
    if (!volume) {
      $("#volume").focus();
      toast("Turn up Sound effects to hear a sample.");
      return;
    }
    preview.disabled = true;
    await voices.ready;
    if (!preview.isConnected) return;
    voices.play(clips[sample][1], { source: "p1", rarity: 4 }, { id: 1 });
    sample = (sample + 1) % clips.length;
    preview.textContent = "Hear " + clips[sample][0];
    preview.disabled = false;
  };
  mix.append(preview);
  const playOptions = group("Game options", "gameOptions");
  playOptions.append($("#graphics").parentElement);
  if (s) playOptions.append($("#zoom").parentElement);
  playOptions.insertAdjacentHTML(
    "beforeend",
    `<label>Combat motion<select id="motionMode"><option value="auto">System</option><option value="reduced">Reduced</option><option value="full">Full</option></select></label>
    <label class="coachOption"><input type="checkbox" id="shake">Screen shake</label>
    <label class="coachOption"><input type="checkbox" id="showPerf">Performance overlay (F2)</label>`,
  );
  $("#showPerf").checked = showPerf;
  $("#showPerf").onchange = (e) => togglePerf(e.target.checked);
  const motion = $("#motionMode"),
    shake = $("#shake");
  motion.value = localStorage.emberMotion || "auto";
  function refreshShake() {
    const state = motionOptions(
      motion.value,
      matchMedia("(prefers-reduced-motion: reduce)").matches,
      localStorage.emberShake !== "off",
    );
    shake.disabled = state.reduced;
    shake.checked = state.shake;
    shake.nextSibling.textContent = state.reduced
      ? "Shake off in reduced motion"
      : "Screen shake";
  }
  refreshShake();
  motion.onchange = () => {
    localStorage.emberMotion = motion.value;
    refreshShake();
    view?.preferences();
  };
  shake.onchange = () => {
    localStorage.emberShake = shake.checked ? "on" : "off";
    view?.preferences();
  };
  playOptions.append($(".coachOption"), $("#guide"));
  playOptions.insertAdjacentHTML(
    "beforeend",
    `
    <div class="reportOption">
    <label class="coachOption"><input type="checkbox" id="shareReports" aria-describedby="reportInfo">Share match reports</label>
    <p id="reportInfo">Help balance Emberwatch. Starting next match, share wave times, base damage, hero and tower stats, gold, build attempts, connection quality and how the match ended. Online parties must all opt in.</p>
    <p>Reports exclude names, room codes, IP addresses and raw inputs. Reports cover the last 30 days. Turning this off discards the current report.</p>
    <small role="status"></small></div>`,
  );
  const reports = $("#shareReports"),
    status = $(".reportOption small");
  reports.checked = sharing();
  reports.disabled = !reports.checked;
  checkReporting().then((available) => {
    reports.disabled = !available && !sharing();
    status.textContent = available
      ? ""
      : "Reporting unavailable on this server.";
  });
  reports.onchange = () => {
    localStorage.emberReports = reports.checked ? "yes" : "no";
    syncSharing();
    status.textContent = reports.checked
      ? "Enabled for new matches on this browser."
      : "Sharing off.";
  };
  if (!s) playOptions.append($("#backup").parentElement);
  if (s) panel.insertBefore(panel.querySelector(":scope > p"), $("#return"));
  if (s) {
    $("#exit").onclick = leave;
    $("#zoom").oninput = (e) => setZoom(+e.target.value);
  }
}
$("#settings").onclick = settings;
function help(fromSettings = false) {
  modal(
    "How to Play",
    '<div id="fieldGuide"></div><button class="primary" id="ok">Got it</button>',
  );
  panel.classList.add("manual");
  fieldGuide($("#fieldGuide"), s?.map ?? mapId);
  $("#ok").onclick = $(".close").onclick = fromSettings ? settings : close;
}
$("#help").onclick = () => help();
// Pin each tab to its roster. A room reconnect must never switch saves
// because a different tab started playing with friends.
let friends = false;
try {
  friends =
    (sessionStorage.emberRoster ?? localStorage.emberRoster) === "friends";
  sessionStorage.emberRoster = friends ? "friends" : "main";
} catch {}
const saveKey = (key) => (friends ? "friends." + key : key);
function readRecord() {
  try {
    return campaignRecord(
      JSON.parse(localStorage.getItem(saveKey("emberCampaign"))),
    );
  } catch {
    return campaignRecord();
  }
}
function saveRecord(record) {
  progress = record;
  localStorage.setItem(saveKey("emberCampaign"), JSON.stringify(record));
}
let progress = readRecord(),
  nightChoice = false,
  freePlay = false;
let selected =
    Math.min(
      heroes.length - 1,
      Math.max(0, Number(localStorage.getItem(saveKey("champion"))) || 0),
    ) | 0,
  mapId = nextChapter(progress) ?? chapters.at(-1),
  mode = 0;
let aimDrag,
  relocating,
  heading = Math.PI,
  decode,
  retry,
  resumeToken,
  disconnected,
  lastClaim = 0;
function readHeroes() {
  return heroes.map((h, i) => {
    try {
      return (
        JSON.parse(localStorage.getItem(saveKey("emberHero" + i))) || profile()
      );
    } catch {
      return profile();
    }
  });
}
let saves = readHeroes();
function persist(h) {
  localStorage.setItem(saveKey("emberHero" + h), JSON.stringify(saves[h]));
  localStorage.setItem(saveKey("champion"), selected);
}
let victoryPrize;
function reducedRewards() {
  return motionOptions(
    localStorage.emberMotion || "auto",
    matchMedia("(prefers-reduced-motion: reduce)").matches,
    false,
  ).reduced;
}
function showPrize() {
  const prize = $("#prize");
  if (!prize) return;
  const p = me(),
    save = saves[p.hero];
  prize.innerHTML = s.night ? nightPrize(s) : prizeCard(p, save, victoryPrize);
  const button = $("#swapPrize");
  if (button)
    button.onclick = () => {
      if (s.phase !== "Victory" || !swapPrize(save, victoryPrize)) return;
      persist(p.hero);
      prize.classList.add("settled");
      showPrize();
      $("#swapPrize")?.focus({ preventScroll: true });
    };
}
function showDrop(content) {
  $("#lootBanner")?.remove();
  const note = document.createElement("div");
  note.id = "lootBanner";
  note.setAttribute("role", "status");
  note.classList.toggle("still", reducedRewards());
  note.innerHTML = content;
  game.append(note);
  setTimeout(() => note.remove(), 5200);
}
function reward(item, h, claimId) {
  const { clear, ...drop } = item;
  const claim =
    claimId ?? (clear ? `clear-${clear.map}-${clear.mode}` : item.wave);
  if (ws && claim === lastClaim) return;
  lastClaim = claim;
  if (clear) {
    const record = readRecord();
    if (recordVictory(record, clear.map, clear.mode)) saveRecord(record);
  }
  const pattern = patternOf(drop);
  const discovery = pattern && !knows(saves[h], pattern);
  const beforeRank = renown(saves[h].xp);
  const priorLevel = level(saves[h].xp);
  const receipt = receive(saves[h], drop);
  const { shards, stored } = receipt;
  const lv = level(saves[h].xp);
  const unlocked =
    renown(saves[h].xp) > beforeRank
      ? " · Renown " + renown(saves[h].xp) + " · +6 shards"
      : lv > priorLevel && (artLevels.includes(lv) || lv === runeLevel)
        ? (lv === runeLevel ? " · Charm runes" : " · New B skill") +
          " in Armory → Skills"
        : lv > priorLevel && techniques.some((t) => t.level === lv)
          ? " · New combat dash in Armory → Talents"
          : priorLevel < forkLevel && lv >= forkLevel
            ? " · New perk in Armory → Paths"
            : priorLevel < masteryLevel && lv >= masteryLevel
              ? " · Skill upgrade in Armory → Paths"
              : "";
  persist(h);
  if (ws) saveSeat();
  voices?.play("reward", { rarity: item.rarity, boss: item.boss });
  const progression =
    (lv > priorLevel ? " · Level " + lv : "") +
    (lv > priorLevel && lv === pairLevel
      ? " · Set pairs active"
      : lv > priorLevel && lv === imprintLevel
        ? " · Imprint in Armory → Sets"
        : lv > priorLevel && lv === fullLevel
          ? " · Full sets active"
          : "") +
    (item.bounty
      ? ` · Hunt +${huntGold} ${s?.personal ? "team " : ""}gold · +${item.bounty} shards`
      : "") +
    unlocked;
  const details =
    progression +
    (shards
      ? (stored ? " · Spare salvaged" : " · Drop salvaged") +
        " · +" +
        shards +
        " shards"
      : "");
  if (s.phase === "Victory" && item.boss) {
    victoryPrize = { ...receipt, details: progression };
    showPrize();
  } else {
    const reveal =
      s.phase === "Build" &&
      item.wave === s.wave - 1 &&
      waveReward(
        s,
        me(),
        receipt,
        saves[h],
        (
          (discovery ? " · " + sets[pattern].name + " pattern learned" : "") +
          details
        ).replace(/^ · /, ""),
      );
    if (reveal) showDrop(reveal);
    else
      toast(
        "+" +
          item.xp +
          " XP · " +
          qualities[item.rarity] +
          " " +
          itemName(item, h) +
          (pattern
            ? " · " + sets[pattern].name + (discovery ? " pattern learned" : "")
            : "") +
          details,
      );
  }
  if (s.phase === "Build" && !me().ready)
    send({ op: "loadout", load: kit(h, saves[h]) });
}
function portrait(i) {
  return '<i class="portrait art' + i + '"></i>';
}
function selectBox(q, choices, current) {
  return (
    '<select id="' +
    q +
    '">' +
    choices
      .map(
        (v, i) =>
          '<option value="' +
          i +
          '" ' +
          (current === i ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select>"
  );
}
let slot = soloSlot(localStorage, saveKey("emberSoloRun"));
let saving = true;
function saveRun() {
  if (!s || s.night || ws || !saving || s.phase === "Battle") return;
  try {
    saving = slot.write(checkpoint(s));
  } catch {
    saving = false;
  }
  if (!saving) toast("Solo autosave paused. Check storage or other game tabs.");
}
function readRun() {
  return restoreCheckpoint(slot.read(), readRecord(), saves);
}
function showResume() {
  const run = readRun(),
    resume = $("#resumeSolo");
  resume.hidden = !run;

  if (run) {
    const p = run.players[0];
    resume.innerHTML =
      portrait(p.hero) +
      `<span>Resume Classic${friends ? " · Friends" : ""}<small>${maps[run.map].name} · Wave ${run.wave}</small></span>`;
    resume.title =
      heroes[p.hero].name +
      " · " +
      (run.campaign ? "Campaign" : "Free Play") +
      " · " +
      modes[run.mode];
  }
}
$("#resumeSolo").onclick = () => {
  const run = readRun();
  if (!run) {
    showResume();
    return toast("This checkpoint is no longer available.");
  }
  s = run;
  id = 1;
  selected = me().hero;
  progress = readRecord();
  saving = true;
  lastClaim = 0;
  begin();
};
window.addEventListener("storage", (e) => {
  if (
    !s &&
    !ws &&
    (e.key === saveKey("emberSoloRun") || e.key === saveKey("emberCampaign"))
  )
    showResume();
});
window.addEventListener("pagehide", (e) => {
  saveRun();
  if (s && !ws && !e.persisted) finishReport(s, "left");
});
function openCamp(multi = false, invite = "") {
  progress = readRecord();
  nightChoice = false;
  freePlay = false;
  mapId = nextChapter(progress) ?? chapters.at(-1);
  mode = 0;
  camp(multi, invite);
}
function camp(multi = false, invite = "") {
  const record = freePlay ? null : progress;
  const joining = multi && !!invite;
  const h = heroes[selected],
    save = saves[selected],
    updates = nightChoice ? [] : advances(save).choices;
  modal(
    multi ? "Gather your party" : "Choose your hero",
    `
 <div class="heroes">${heroes.map((v, i) => `<button data-h="${i}" class="classcard ${selected === i ? "current" : ""}" aria-pressed="${selected === i}">${portrait(i)}<span class="rank">Lv ${nightChoice ? 1 : level(saves[i].xp)}</span><b>${v.name}</b><small>${nightChoice ? v.role : (specialty(i, saves[i].spec)?.name ?? v.role)}</small></button>`).join("")}</div>
 <section class="biography"><div class="heroFocus"><p>${h.style}</p><p><strong>${h.skill}</strong> · ${h.ability}</p></div>
 <div class="heroActions" ${nightChoice ? 'style="display:none"' : ""}><button id="loadout">${icon("guardian")}Armory</button><button id="choosePath">${icon("paths")}Paths</button><button id="rosters" aria-label="Switch saves or reset hero">Save · ${friends ? "Friends" : "Main"}</button></div>
 ${updates.length ? `<div class="campUpgrades">${updates.map((c) => `<button data-advance="${c.tab}">✦ ${c.label}</button>`).join("")}</div>` : ""}
 <div class="loadoutStrip">${h.kit.map((i) => `<button class="kitItem" data-defense="${i}" aria-pressed="false" title="${towers[i].desc}">${emblem(i)}<span>${towers[i].short}<b>${towers[i].price} gold</b></span></button>`).join("")}</div>
 <div id="kitTip" role="status" hidden></div></section>
 ${multi ? `<div class="row"><input id="name" placeholder="Hero name" maxlength="14" aria-label="Hero name"><input id="code" placeholder="Room code" aria-label="Room code or invite link"><button id="join">Join Room</button></div>` : ""}
 ${journey(record, mapId, mode, multi ? "create" : "enter", joining, nightChoice, selected)}`,
  );
  panel.classList.add("wide", "routePanel");
  const refreshGold =
    multi && setupGold(panel, goldMode, (v) => (goldMode = v), record);
  panel.querySelectorAll(".kitItem").forEach(
    (btn) =>
      (btn.onclick = () => {
        const show = btn.getAttribute("aria-pressed") !== "true";
        panel
          .querySelectorAll(".kitItem")
          .forEach((el) => el.setAttribute("aria-pressed", show && el === btn));
        const t = towers[btn.dataset.defense],
          tip = $("#kitTip");
        tip.hidden = !show;
        tip.innerHTML = `<strong>${t.name}</strong> · ${t.desc} <span>${t.life} HP${t.damage ? " · " + Math.round(t.damage * defensePower(1)) + " solo damage · " + t.range + " range" : ""}</span>${forms[btn.dataset.defense] ? `<br><b>Lv 3 · ${forms[btn.dataset.defense].name}</b> · ${forms[btn.dataset.defense].text}` : ""}`;
      }),
  );
  const currentCode = () => (multi ? $("#code").value.trim() : "");
  panel.querySelectorAll("[data-h]").forEach(
    (btn) =>
      (btn.onclick = () => {
        selected = +btn.dataset.h;
        localStorage.setItem(saveKey("champion"), selected);
        camp(multi, currentCode());
      }),
  );
  $("#rosters").onclick = () => {
    const invite = currentCode(),
      back = () => camp(multi, invite);
    const name = friends ? "Friends" : "Main";
    modal(
      "Hero saves",
      `
       <p class="saveNote">You’re playing on <strong>${name}</strong>. Each save keeps its own six heroes, gear, campaign and solo checkpoint on this browser.</p>
       <p>${friends ? "Switch back to your original heroes whenever you like. Your Friends progress stays here." : "Friends starts all six heroes at level 1. You can level up together and return to Main anytime."}</p>
       <div class="row"><button id="switchRoster" class="primary">Switch to ${friends ? "Main" : "Friends"}</button><button id="resetHero">Reset ${h.name}</button></div>`,
    );
    $(".close").onclick = back;
    $("#switchRoster").onclick = () => {
      const next = friends ? "main" : "friends";
      try {
        sessionStorage.emberRoster = next;
      } catch {
        return toast("Allow browser storage to switch saves.");
      }
      friends = !friends;
      try {
        localStorage.emberRoster = next;
      } catch {}
      saves = readHeroes();
      slot = soloSlot(localStorage, saveKey("emberSoloRun"));
      showResume();
      openCamp(multi, invite);
    };
    $("#resetHero").onclick = () => {
      if (
        !confirm(
          `Reset ${h.name} in ${name} to level 1? This permanently removes this hero’s XP, gear, paths and shards. Campaign clears, other heroes and your other save stay intact. To keep this hero, cancel and switch saves instead.`,
        )
      )
        return;
      const reset = profile();
      try {
        localStorage.setItem(
          saveKey("emberHero" + selected),
          JSON.stringify(reset),
        );
      } catch {
        return toast("Could not save the reset. Check browser storage.");
      }
      for (const kind of ["story", "free"]) {
        const key = saveKey("emberRoadSave." + kind);
        try {
          if (
            JSON.parse(localStorage.getItem(key))?.state?.players?.[0]?.hero ===
            selected
          )
            localStorage.removeItem(key);
        } catch {}
      }
      saves[selected] = reset;
      showResume();
      back();
      toast(h.name + " reset in " + name);
    };
  };
  $("#choosePath").onclick = () => {
    const c = currentCode();
    armory(selected, () => camp(multi, c), 4);
  };
  for (const btn of panel.querySelectorAll("[data-advance]"))
    btn.onclick = () => {
      const c = currentCode();
      armory(selected, () => camp(multi, c), +btn.dataset.advance);
    };
  $("#loadout").onclick = () => {
    let c = currentCode();
    armory(selected, () => camp(multi, c));
  };
  if (!nightChoice)
    bindJourney(
      record,
      (map, difficulty) => {
        mapId = map;
        mode = difficulty;
        if (refreshGold) refreshGold();
      },
      multi,
    );
  function switchPlay(free) {
    if (free === freePlay && !nightChoice) return;
    nightChoice = false;
    freePlay = free;
    if (!free && !canStart(progress, mapId, mode)) {
      if (!canStart(progress, mapId, 0)) mapId = nextChapter(progress);
      mode = 0;
    }
    camp(multi, currentCode());
  }
  if ($("#journal"))
    $("#journal").onclick = () => {
      const invite = currentCode(),
        back = () => camp(multi, invite);
      modal("Campaign journal", journal(progress));
      panel.classList.add("journalPanel");
      $(".close").onclick = $("#journalBack").onclick = back;
      for (const cell of panel.querySelectorAll("[data-mode]")) {
        cell.onclick = () => {
          mapId = +cell.dataset.map;
          mode = +cell.dataset.mode;
          back();
          $("#mode").focus();
        };
      }
    };
  $("#nightPlay").onclick = () => {
    nightChoice = true;
    camp(multi, currentCode());
  };
  $("#campaignPlay").onclick = () => switchPlay(false);
  $("#freePlay").onclick = () => switchPlay(true);
  if (!multi) {
    if (!nightChoice && !$("#resumeSolo").hidden) {
      $("#enter").textContent = "Start new run";
      panel.insertAdjacentHTML(
        "beforeend",
        '<p class="saveNote">Starting a new solo run replaces your checkpoint. Your heroes and campaign clears are safe.</p>',
      );
    }
    $("#enter").onclick = () => {
      saving = true;
      s = nightChoice ? nightRun() : fresh(mapId, mode, record);
      id = 1;
      lastClaim = 0;
      join(s, id, heroes[selected].name, kit(selected, save));
      beginSoloReport();
      saveRun();
      begin();
    };
    return;
  }
  $("#name").value = localStorage.ranger || "";
  $("#name").oninput = (e) => (localStorage.ranger = e.target.value);
  $("#code").value = invite;
  $("#create").onclick = () => connect("");
  $("#join").onclick = () => {
    const c = inviteCode(currentCode());
    if (c.length === 6)
      location.assign("realm.html?party=" + c + "&hero=" + selected);
    else if (c.length === 5) connect(c);
    else toast("Enter a room code or paste an invite link");
  };
  $("#code").onkeydown = (e) => {
    if (e.key === "Enter") $("#join").click();
  };
  $(".close").onclick = leave;
}
function campControls() {
  return [
    s.players[0].id,
    s.map,
    s.mode,
    s.wave,
    !!s.builds.length,
    me().ready,
    me().hero,
    s.builds.some((b) => b.owner === id),
  ].join("/");
}
function refreshBoard() {
  const board = $("#partyBoard");
  if (!board) return;
  if (board.dataset.controls !== campControls()) return council();
  const map = $("#map") ? +$("#map").value : s.map,
    mode = $("#mode") ? +$("#mode").value : s.mode;
  const stamp = [
    map,
    mode,
    ...s.players.flatMap((p) => [
      p.id,
      p.hero,
      p.level,
      p.spec,
      p.ready,
      p.offline,
      p.cleared,
    ]),
  ].join("/");
  if (board.dataset.stamp === stamp) return;
  board.dataset.stamp = stamp;
  const preview = map !== s.map || mode !== s.mode;
  $("#destination").textContent =
    (preview ? "Preview · " : "") + maps[map].name + " · " + modes[mode];
  $("#destination").title = preview
    ? "Current map · " + maps[s.map].name + " · " + modes[s.mode]
    : "";
  if ($("#travel")) $("#travel").disabled = !preview;
  board.innerHTML = partyBoard(
    s,
    map,
    mode,
    me() === s.players[0],
    !!$("#travel"),
  );
}
function council() {
  if (s.phase !== "Build") return toast("Camp opens between waves");
  const host = me() === s.players[0],
    initial = !s.night && s.wave === 1 && !s.builds.length;
  const canSwitch =
    !s.night &&
    s.wave === 1 &&
    !s.builds.some((b) => b.owner === id) &&
    !me().ready;
  const hero = me().hero;
  modal(
    "Party camp",
    `
 <div class="row"><h3 id="destination"></h3>${code ? '<button id="invite">Invite friends</button>' : ""}</div>
 <div id="partyBoard"></div>${damageReport(s)}${waveRecap(s)}${campFinds(s, id)}
 ${initial && host ? journey(s.campaign, s.map, s.mode, "travel") : `<p>${s.night ? "Game Night · " + (s.night.stage + 1) + "/5" : s.campaign ? chapterName(s.map) : "Free Play"} · ${maps[s.map].desc}</p>`}
 ${canSwitch ? `<div class="heroes">${heroes.map((h, i) => `<button data-class="${i}" class="classcard ${i === hero ? "current" : ""}">${portrait(i)}<b>${h.name}</b><small>${h.role} · Lv&nbsp;${level(saves[i].xp)}</small></button>`).join("")}</div>` : ""}
 <p>${s.campaign && !canStart(progress, s.map, s.mode) ? "You can help here and earn gear. Clear " + maps[nextChapter(progress)].name + " on Adventure to advance your campaign." : initial ? "The host can change maps before anyone builds. Practice on the target beside the crystal." : "Practice on the target beside the crystal."}</p>
 <div class="row">${me().ready ? "Ready for battle" : s.night ? '<button id="kit">Run choices</button>' : '<button id="kit">Armory & talents</button>'}<button id="back" class="primary">Back to map</button></div>`,
  );
  panel.classList.add("wide", "routePanel", "partyPanel");
  $("#partyBoard").dataset.controls = campControls();
  if (initial && host) bindJourney(s.campaign, refreshBoard, !!s.personal);
  else refreshBoard();
  $("#partyBoard").onclick = (event) => {
    const pick = event.target.closest("#suggestion");
    if (!pick) return;
    $("#mode").value = "0";
    $("#map").value = pick.dataset.map;
    $("#map").onchange();
    ($("#travel").disabled ? $("#back") : $("#travel")).focus();
  };
  $("#back").onclick = close;
  if ($("#invite")) $("#invite").onclick = copyInvite;
  if ($("#kit")) $("#kit").onclick = () => armory(hero, council);
  if ($("#travel"))
    $("#travel").onclick = () => {
      send({ op: "travel", map: +$("#map").value, mode: +$("#mode").value });
      close();
    };
  panel.querySelectorAll("[data-class]").forEach(
    (el) =>
      (el.onclick = () => {
        selected = +el.dataset.class;
        persist(selected);
        send({ op: "loadout", load: kit(selected, saves[selected]) });
        close();
      }),
  );
}

function runChoices() {
  const p = me(),
    step = p.picks.length,
    ready = pending(s, p);
  const cards = ready ? offers(s.night, p.hero, p.picks) : [];
  const earned = p.picks.map(
    (choice, i) => offers(s.night, p.hero, p.picks.slice(0, i))[choice],
  );
  const label =
    [
      "Choose your path",
      "Choose a perk",
      "Choose a B skill",
      "Choose a combat dash",
      "Choose a relic",
      "Choose a charm rune",
    ][step] || "Choose a boon";
  modal(
    ready ? label : "Run choices",
    `<p>Game Night · Map ${s.night.stage + 1}/5 · ${heroes[p.hero].name} · Level ${p.level}</p>
 ${ready && step === 2 ? `<p>B · ${artCost} mana · ${artCooldown}s cooldown · Your Q skill stays equipped.</p>` : ""}
 <div class="nightCards">${cards.map(({ name, text }, i) => `<button data-pick="${i}"><strong>${name}</strong><span>${text}</span></button>`).join("")}</div>
 ${ready ? "<p>This choice lasts for the rest of the run.</p>" : ""}
 ${earned.length ? `<details ${ready ? "" : "open"}><summary>Selected · ${step}</summary>${earned.map(({ name, text }) => `<p><b>${name}</b> · ${text}</p>`).join("")}</details>` : ready ? "" : "<p>Clear the opening wave to unlock your path.</p>"}
 <button id="nightBack">Back to map</button>`,
  );
  panel.classList.add("nightDraft");
  $("#nightBack").onclick = close;
  for (const btn of panel.querySelectorAll("[data-pick]"))
    btn.onclick = () => {
      close();
      send({ op: "draft", step, pick: +btn.dataset.pick });
    };
}
function armory(h, back = close, initialTab = 0) {
  if (s?.night) return runChoices();
  const save = saves[h];
  modal("Armory", '<div id="armory"></div>');
  panel.classList.add("smithy");
  const finish = () => {
    if (s && s.phase === "Build" && !me().ready)
      send({ op: "loadout", load: kit(h, save) });
    back();
  };
  $(".close").onclick = finish;
  openArmory($("#armory"), h, save, () => persist(h), finish, initialTab);
}
$("#friends").onclick = () => location.assign("realm.html?join=1");
$("#gearMenu").onclick = () => armory(selected, () => openCamp());
$("#warTable").onclick = () => location.assign("realm.html");
$("#solo").onclick = () => openCamp();
$("#multi").onclick = () => openCamp(true);
const invite = new URL(location.href).searchParams.get("room");
let net, nextInput, latency, region, reconnectTimer, simulationMs;
const seatKey = "emberRoomSeat";
function saveSeat() {
  try {
    if (resumeToken)
      sessionStorage.setItem(
        seatKey,
        JSON.stringify({ code, token: resumeToken, lastClaim }),
      );
    else sessionStorage.removeItem(seatKey);
  } catch {
    /* A live socket still works with tab storage disabled. */
  }
}
function reconnecting() {
  if (disconnected) return;
  disconnected = Date.now();
  voices?.clear();
  clear();
  modal(
    "Rejoining your party",
    `<p class="saveNote">Room <strong>${code}</strong> · Your seat is held for up to 20 seconds.</p><progress id="reconnectBar" max="20" value="20"></progress><button id="cancelRetry">Leave room</button>`,
    true,
  );
  $("#cancelRetry").onclick = leave;
  reconnectTimer = setInterval(() => {
    const remaining = 20 - (Date.now() - disconnected) / 1000;
    if ($("#reconnectBar")) $("#reconnectBar").value = Math.max(0, remaining);
    if (remaining <= 0) {
      leave();
      toast("Room connection timed out. Join again with the room code.");
    }
  }, 250);
}
function connect(room, resuming = false) {
  net = timeline();
  nextInput = controls();
  latency = null;
  simulationMs = null;
  region = "";
  decode = decoder();
  if (!resuming) {
    lastClaim = 0;
    resumeToken = null;
    $("#status").textContent = "Connecting…";
    panel
      .querySelectorAll("button:not(.close)")
      .forEach((b) => (b.disabled = true));
  }
  ws?.close();
  const c = (ws = new WebSocket(
    (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/",
  ));
  c.binaryType = "arraybuffer";
  c.onopen = () => {
    if (c !== ws) return;
    c.send(
      JSON.stringify({
        op: "join",
        reports: sharing() || undefined,
        goldMode: room ? undefined : goldMode,
        code: room,
        name: localStorage.ranger || heroes[selected].name,
        load:
          nightChoice && !room
            ? { hero: selected }
            : kit(selected, saves[selected]),
        night: nightChoice && !room,
        freePlay,
        campaign: freePlay || room ? undefined : progress,
        cleared: room && !resuming ? chapterCount(progress) : undefined,
        map: mapId,
        mode,
        binary: true,
        compact: 1,
        reconnect: true,
        resume: resumeToken,
      }),
    );
  };
  c.onmessage = (e) => {
    if (c !== ws) return;
    const msg =
      typeof e.data === "string" ? JSON.parse(e.data) : decode(e.data);
    if (!msg) return;
    if (msg.error) {
      if (resuming) {
        leave();
        toast(msg.error);
      } else {
        ws = null;
        c.close();
        camp(true, room);
        $("#status").textContent = msg.error;
      }
      return;
    }
    if (msg.notice) toast(msg.notice);
    if (msg.id) {
      c.compact = msg.compact === 1;
      if (c.compact) decode = compactDecoder();
      id = msg.id;
      code = msg.code;
      region = msg.region;
      if (invite && invite !== code) {
        const url = new URL(location.href);
        url.searchParams.delete("room");
        history.replaceState(null, "", url);
      }
      resumeToken = msg.resume;
      saveSeat();
    }
    if (msg.reward) {
      reward(msg.reward, msg.hero, msg.claim);
      send({ op: "claim", wave: msg.reward.wave, claim: msg.claim });
    }
    if (msg.simulationMs != null) simulationMs = msg.simulationMs;
    if (msg.rtt != null)
      latency = latency === null ? msg.rtt : latency * 0.65 + msg.rtt * 0.35;
    if (msg.frame) {
      const state = unpack(msg.frame);
      if (!net.receive(state, msg.tick, performance.now())) return;
      if (disconnected) {
        disconnected = 0;
        clearInterval(reconnectTimer);
        close();
        previous = "";
        toast("Back in room " + code);
      }
      const first = !s;
      const arrived =
        !first &&
        state.phase === "Build" &&
        state.wave === 1 &&
        state.players.some((p) => !s.players.some((prev) => prev.id === p.id));
      s = state;
      if (first && me()) selected = me().hero;
      if (s.phase === "Build" && me()) {
        if ($("#partyBoard")) refreshBoard();
        else if (
          arrived &&
          s.wave === 1 &&
          !s.builds.length &&
          s.campaign &&
          me() === s.players[0] &&
          s.players.some((p) => needsChapter(p, s.map, s.mode))
        ) {
          toast("Open Party camp [C] to find a chapter everyone can play.");
        }
      }
      if (first) begin();
      else if (!document.hidden) effects(s.fx);
    }
  };
  c.onclose = (event) => {
    if (c !== ws) return;
    if (event.code === 4001) {
      leave();
      toast("Your hero rejoined in another tab.");
      return;
    }
    if (resumeToken) {
      reconnecting();
      retry = setTimeout(() => connect(code, true), 1000);
      return;
    }
    leave();
    toast("Connection lost. Join the room again.");
  };
}
function leave() {
  saveRun();
  if (s && !ws) finishReport(s, "left");
  clearInterval(reconnectTimer);
  victoryPrize = null;
  $("#lootBanner")?.remove();
  previous = "";
  clearTimeout(retry);
  resumeToken = null;
  saveSeat();
  disconnected = 0;
  if (ws?.readyState === 1) ws.send(JSON.stringify({ op: "leave" }));
  ws?.close();
  ws = null;
  s = null;
  code = "";
  close();
  music.switchTo(1);
  game.hidden = true;
  view?.clearCombat();
  voices?.clear();
  $("#camera").hidden = true;
  drawGates = drawScout = updateSignals = null;
  main.hidden = false;
  showResume();
  hud.classList.remove("coaching");
  updateMeters = updateParty = null;
  coach = null;
  hud.innerHTML = "";
  clear();
}
let coach;
function guideEnabled() {
  return (
    localStorage.emberGuide === "on" ||
    (localStorage.emberGuide !== "off" && !progress[0])
  );
}
function mountCoach() {
  $("#firstWave")?.remove();
  $("#buildHere")?.remove();
  coach = null;
  if (
    !ws &&
    s.campaign &&
    s.map === 0 &&
    s.mode === 0 &&
    s.wave <= 2 &&
    guideEnabled()
  ) {
    coach = firstWaveGuide(hud, view, true, () => {
      localStorage.emberGuide = "off";
    });
  }
}
let updateCrown,
  autoFollow = false;
let priorSolo, updateParty;
async function copyInvite() {
  try {
    await navigator.clipboard.writeText(
      location.origin + location.pathname + "?room=" + code,
    );
    toast("Invite link copied");
  } catch {
    toast("Room code " + code);
  }
}
function closeParty() {
  const team = $("#team");
  if (!team || team.hidden) return false;
  team.hidden = true;
  const toggle = $("#partyToggle");
  toggle.setAttribute("aria-expanded", "false");
  if (team.contains(document.activeElement))
    toggle.focus({ preventScroll: true });
  return true;
}
let soloSpeed = 1,
  watch,
  confirmSale;
function setSoloSpeed(rate) {
  soloSpeed = rate;
  view.setSpeed(rate);
  const button = $("#speed");
  button.textContent = rate + "×";
  button.setAttribute("aria-pressed", String(rate === 2));
  button.title =
    rate === 2
      ? "Return to normal speed [" + keyLabel("p") + "]"
      : "Double wave speed [" + keyLabel("p") + "]";
}
let last = 0,
  acc = 0;
async function begin() {
  priorSolo = null;
  close();
  clear();
  choice = -1;
  chosen = null;
  previous = "";
  relocating = null;
  heading = Math.PI;
  zoom = 1;
  try {
    if (!view || view.mapId !== s.map) {
      view?.dispose();
      let module = await import("./view.js");
      view = module.createView(game, s.map, (kind, event) => {
        if (!document.hidden) voices?.play(kind, event, me());
      });
    }
  } catch (e) {
    console.error(e);
    leave();
    toast("Unable to start 3D graphics. Enable WebGL 2.");
    return;
  }
  if (!s) return;
  view.clearCombat();
  voices?.clear();
  view.preferences();
  setZoom(1);
  autoFollow = !!maps[s.map].marchPace;
  lastZoom = battleZoom(maps[s.map]);
  last = performance.now();
  statsStart = undefined;
  acc = 0;
  main.hidden = true;
  game.hidden = false;
  hud.innerHTML = `<div class="stats plate">${crystal}<div>Crystal <span id="hp"></span><meter min="0" max="1000" id="health" aria-label="Crystal health"></meter></div></div>
<div class="wave plate"><button id="tactical" title="Tactical map [M]" aria-label="Tactical map [M]"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6 3V5"/></svg><b id="phase"></b></button><div class="waveTrack" aria-hidden="true"></div>
<div class="wavePace"><span id="remaining"></span><button id="speed" aria-label="Double wave speed" aria-keyshortcuts="P" hidden></button></div>
<span id="hunt" role="status"></span><button id="forecast">Scout wave [N]</button></div>
<div id="partyBar"><button id="partyToggle" aria-expanded="false" aria-controls="team" hidden><span id="faces"></span>Party ▾</button>
<div id="team" class="plate" hidden><button id="room" title="Copy invite link"></button><span class="ping"></span><div id="partyRows"></div></div>
<button id="camp" title="Party camp [C]">Camp [C]</button></div>
<div id="battleMessages"><div id="boss"></div></div><div id="actions"></div>
<div id="buildRail"><div id="wallet"><span class="money" id="gold"></span>${s.personal ? '<button id="slots" aria-haspopup="dialog"><b id="slotOpen"></b><span id="slotTeam"></span><span id="slotMenu"></span></button>' : '<span id="slots"></span>'}</div><div id="tray" role="group" aria-label="Build defenses"></div></div>
<div id="dock"><div id="heroHud"></div><div id="skills"><button id="burst"></button><button id="art" hidden></button><button id="dash"></button></div></div><button id="ready" class="primary"></button><div id="hint"></div>
<div id="stick"></div><button id="attack">Fire</button>`;
  hud.classList.remove("coaching");
  if (touchInput.matches) {
    $("#camp").textContent = "Camp";
    $("#forecast").textContent = "Scout wave";
  }
  updateMeters = mountMeters(hud, touchInput.matches);
  updateParty = code ? mountParty(hud, code) : null;
  $("#room").onclick = copyInvite;
  $("#partyToggle").onclick = () => {
    if (closeParty()) return;
    $("#team").hidden = false;
    $("#partyToggle").setAttribute("aria-expanded", "true");
    updateParty(s, me(), region, latency);
  };
  hud.classList.toggle("keep", s.map === 0);
  hud.classList.remove("crown");
  const map = maps[s.map];
  hud.classList.toggle("frontier", !!map.jumps);
  hud.classList.toggle("triple", !!map.spire);
  hud.classList.toggle("twins", !!map.twins);
  if (map.jumps) {
    hud.insertAdjacentHTML(
      "beforeend",
      `<div id="jumps" class="plate">${map.jumps.map((pt, i) => `<button data-jump="${i}" title="Jump to ${pt.name} [${jumpKeys[i]}]"><b>${jumpKeys[i]}</b><span>${pt.name}</span><small></small></button>`).join("")}</div>`,
    );
    $("#jumps").onclick = (e) => {
      const el = e.target.closest("[data-jump]");
      if (el) jump(+el.dataset.jump);
    };
  }
  updateDiversion =
    mountDiversion(hud, map, send) ?? mountWorks(hud, s.map, send);
  updateCrown = map.ward ? crownDisplay(hud, send, s.map) : null;
  drawScout = mountScout(hud, view);
  formationCall = formationCaller();
  drawGates = mountGates(hud, (lane) => scoutWave(lane));
  updateSignals = mountSignals(hud);
  $("#tactical").title = map.name + " · Tactical map [M]";
  $("#tactical").onclick = tactical;
  $("#camera").hidden = false;
  renderTray();
  mountCoach();
  $("#tray").onclick = (e) => {
    let b = e.target.closest("button");
    if (b) choose(+b.dataset.type);
  };
  $("#camp").onclick = council;
  $("#forecast").onclick = () => scoutWave();
  $("#heroHud").onclick = () => {
    if (s.phase !== "Build" || me().ready)
      return toast("Manage equipment before readying up");
    coach?.gear();
    armory(me().hero, close, s.night ? 0 : advances(saves[me().hero]).tab);
  };
  $("#ready").onclick = () => send({ op: "ready" });
  watch = watchBattle(hud, view, (kind) => voices?.play(kind));
  setAutoAttack(!touchInput.matches && localStorage.emberAuto !== "off");
  setSoloSpeed(1);
  $("#speed").onclick = () => {
    if (!ws && !paused && s.phase === "Battle")
      setSoloSpeed(soloSpeed === 1 ? 2 : 1);
  };
  $("#art").onclick = () => send({ op: "art" });
  $("#burst").onclick = () => send({ op: "burst" });
  $("#dash").onclick = () => send({ op: "dash" });
  $("#actions").onclick = (e) => {
    let b = e.target.closest("button");
    if (b && !b.disabled) {
      if (b.dataset.op === "priority") {
        send({ op: "priority", id: chosen, mode: +b.dataset.mode });
        return;
      }
      const tower = s.builds.find((t) => t.id === chosen);
      if (!tower) return;
      if (b.dataset.op === "move") {
        endAim();
        relocating = tower.id;
        choice = tower.type;
        if (directional(choice)) heading = tower.heading ?? tower.angle;
        chosen = null;
        return;
      }
      if (b.dataset.op === "infuse")
        return infusionMenu(tower, modal, close, send);
      if (b.dataset.op === "paths") return openTowerPaths(tower);
      if (b.dataset.op === "upgrade") {
        send({
          op: "upgrade",
          id: chosen,
          fromLevel: tower.level,
          fromBranch: tower.branch,
          fromSponsor: +b.closest(".maintain").dataset.sponsor,
          ...(b.dataset.branch ? { branch: +b.dataset.branch } : {}),
        });
        return;
      }
      if (b.dataset.op === "sell") {
        if (
          confirmSale?.button !== b ||
          confirmSale.id !== chosen ||
          performance.now() > confirmSale.deadline
        ) {
          const label = b.textContent;
          confirmSale = {
            id: chosen,
            button: b,
            deadline: performance.now() + 3200,
          };
          b.textContent = "Confirm " + label;
          setTimeout(() => {
            if (b.isConnected) b.textContent = label;
          }, 3250);
          return;
        }
        confirmSale = null;
      }
      send({ op: b.dataset.op, id: chosen });
      if (b.dataset.op === "sell") chosen = null;
    }
  };
  if (s.personal)
    $("#slots").onclick = () => {
      openSlots({ modal, close, send });
      refreshSlots($("#slotPanel"), s, me(), limit(s));
    };
  $("#team").onclick = (event) => {
    const member = event.target.closest("[data-gift]");
    if (member) {
      const target = s.players.find((u) => u.id === +member.dataset.gift);
      if (!target || target.offline) return;
      openGift(target, { modal, close, send });
      refreshGift($("#giftPanel"), s, me(), close);
      return;
    }
  };
  let stick = $("#stick");
  function move(e) {
    const r = stick.getBoundingClientRect();
    touchX = ((e.clientX - r.left) / r.width) * 2 - 1;
    touchZ = ((e.clientY - r.top) / r.height) * 2 - 1;
    const radius = 24 / Math.max(1, Math.hypot(touchX, touchZ));
    stick.style.setProperty("--stickX", touchX * radius + "px");
    stick.style.setProperty("--stickY", touchZ * radius + "px");
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId);
    move(e);
  };
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) move(e);
  };
  stick.onlostpointercapture = () => {
    touchX = touchZ = 0;
    stick.style.removeProperty("--stickX");
    stick.style.removeProperty("--stickY");
  };
  $("#attack").onpointerdown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    keys.touchFire = true;
  };
  $("#attack").onlostpointercapture = () => (keys.touchFire = false);
}
function me() {
  return s?.players.find((p) => p.id === id);
}
function effects(fx) {
  if (!view || document.hidden || view.mapId !== s.map) return;
  for (const f of fx) view.fx(f, s);
}
function send(a) {
  if (!s) return;
  if (s.night && a.op === "ready" && pending(s, me())) return runChoices();
  if (ws) {
    if (ws.readyState === 1) ws.send(JSON.stringify(a));
    return;
  }
  if (a.op === "ready") saveRun();
  const prior = s.phase;
  const reason = act(s, me(), a);
  if ((prior === "Victory" || prior === "Defeat") && s.phase === "Build")
    beginSoloReport();
  if (reason && (a.op === "place" || a.op === "move"))
    placementIssue(a.type, "failed");
  if (!reason && a.op === "reset" && s.wave === 1) mountCoach();
  if (
    !reason &&
    [
      "place",
      "move",
      "sell",
      "upgrade",
      "retrain",
      "repair",
      "priority",
      "divert",
      "works",
      "infuse",
      "rotate",
      "rally",
      "loadout",
      "travel",
      "warp",
      "continue",
      "harder",
      "retryWave",
      "reset",
    ].includes(a.op)
  )
    saveRun();
  if (reason) toast(reason);
  effects(s.fx);
  s.fx = [];
}
function choose(type) {
  placementIssue(choice, "canceled");
  endAim();
  relocating = null;
  type = heroes[me().hero].kit[type];
  choice = choice === type ? -1 : type;
  chosen = null;
  fire = false;
}
function cancel(manual = false) {
  if (manual) placementIssue(choice, "canceled");
  endAim();
  relocating = null;
  choice = -1;
  chosen = null;
  fire = false;
}
function input(point) {
  const auto =
    !!keys.touchFire || (autoAttack && !fire && s?.phase === "Battle");
  return {
    op: "input",
    x:
      touchX +
      Number(!!(keys.d || keys.arrowright)) -
      Number(!!(keys.a || keys.arrowleft)),
    z:
      touchZ +
      Number(!!(keys.s || keys.arrowdown)) -
      Number(!!(keys.w || keys.arrowup)),
    auto,
    fire: auto || fire,
    ax: point.x,
    az: point.z,
  };
}
function sendControls(i, time) {
  if (ws.readyState !== 1 || ws.bufferedAmount >= 1024) return;
  const msg = nextInput(i, time);
  if (!msg) return;
  ws.send(ws.compact ? inputPacket(msg) : JSON.stringify(msg));
  net.sent(msg, time);
}
// A slow GPU or a background tab shouldn't hold the previous direction
// until the next rendered frame. Aim and touch motion still sample in loop().
function keyInput() {
  if (ws && !disconnected && s && view && !game.hidden)
    sendControls(input(fire ? view.pick(mx, my) : {}), performance.now());
}
const jumpKeys = ["Z", "E", "J"];
function jump(side) {
  if (!maps[s.map].jumps || paused || me()?.dead || me()?.warp > 0) return;
  if (zoom > 1) view.follow();
  send({ op: "warp", side });
}
function updateJumps(p, battle) {
  const map = maps[s.map];
  if (!map.jumps) return;
  const buttons = $("#jumps").children;
  for (const [i, pad] of map.jumps.entries()) {
    const button = buttons[i],
      text = button.lastElementChild;
    const held = map.beacons && s.beacons[i] >= beaconTime;
    const enemies = battle
      ? s.enemies.filter((e) => distance(e, pad) < 10).length
      : 0;
    const note =
      p.warp > 0
        ? Math.ceil(p.warp) + "s"
        : map.beacons
          ? held
            ? "✓"
            : s.beacons[i]
              ? Math.floor((s.beacons[i] / beaconTime) * 100) + "%"
              : "+" + beaconReward
          : enemies
            ? enemies + " near"
            : "Jump";
    if (text.textContent !== note) text.textContent = note;
    button.disabled = p.warp > 0 || !!p.dead;
    button.classList.toggle("danger", !!enemies && !map.beacons);
    button.classList.toggle("lit", !!held);
  }
}
function tactical() {
  if (paused || !s || !["Build", "Battle"].includes(s.phase)) return;
  updateTactical = openTactical(s, id, !!ws, {
    panel,
    modal,
    close,
    send,
    focus(pt) {
      if (zoom === 1) setZoom(lastZoom);
      if (pt.id === id) view.follow();
      else view.pan(pt.x, pt.z);
    },
  });
}
function openTowerPaths(tower) {
  if (s.phase !== "Build") return;
  modal("Tower paths", '<div id="towerPaths"></div>');
  panel.classList.add("pathPanel");
  const root = $("#towerPaths");
  root.dataset.tower = tower.id;
  root.dataset.level = tower.level;
  root.dataset.branch = tower.branch;
  root.onclick = (event) => {
    const button = event.target.closest("button[data-branch]");
    if (!button || button.disabled) return;
    const operation = {
      op: +root.dataset.level === 2 ? "upgrade" : "retrain",
      id: +root.dataset.tower,
      branch: +button.dataset.branch,
      fromLevel: +root.dataset.level,
      fromBranch: +root.dataset.branch,
      fromSponsor: +root.dataset.sponsor,
    };
    close();
    send(operation);
  };
  refreshPaths(root, tower);
}
function refreshPaths(root, tower) {
  // Keep an open co-op comparison synchronized with party spending.
  if (
    !tower ||
    s.phase !== "Build" ||
    tower.id !== +root.dataset.tower ||
    tower.level !== +root.dataset.level ||
    tower.branch !== +root.dataset.branch
  ) {
    close();
    if (s.phase === "Build") toast("A teammate changed this defense");
    return;
  }
  const p = me();
  const sponsor = tower.funding?.id ?? 0;
  if (+root.dataset.sponsor > 0 && +root.dataset.sponsor !== sponsor) {
    close();
    toast("Funding changed. Reopen the tower paths to review the cost.");
    return;
  }
  root.dataset.sponsor = sponsor;
  const stamp = [
    s.players.length,
    goldOf(s, p),
    p.mana < 5,
    !!p.dead,
    sponsor,
  ].join("/");
  if (root.dataset.stamp === stamp) return;
  root.dataset.stamp = stamp;
  const focused = document.activeElement?.dataset.branch;
  root.innerHTML = pathPanel(s, tower, p);
  if (focused)
    root
      .querySelector(`[data-branch="${focused}"]`)
      ?.focus({ preventScroll: true });
}
function scoutWave(lane = -1) {
  if (s.phase !== "Build") return;
  modal("Wave " + s.wave + " forecast", '<div id="plan"></div>');
  panel.className = lane < 0 ? "forecastPanel" : "gatePanel";
  $("#plan").dataset.lane = lane;
  $("#plan").onclick = (e) => {
    const inspect = e.target.closest("[data-inspect]");
    if (inspect) {
      scoutWave(+inspect.dataset.inspect);
      return;
    }
    if (e.target.closest("#voteRush")) {
      const vote = e.target.closest("#voteRush");
      if (
        s.campaign &&
        !s.campaign[s.map] &&
        !me().rushVote &&
        !vote.dataset.confirm
      ) {
        vote.dataset.confirm = "yes";
        vote.textContent = "Confirm Rush";
        vote.closest(".rushOffer").querySelector("p").textContent =
          "Rush speeds up the wave. A single breach costs the bonus. Choose standard pace to learn this map.";
        return;
      }
      send({ op: "rush", map: s.map, wave: s.wave, yes: !me().rushVote });
      return;
    }
    const scout = e.target.closest("[data-scout]");
    if (scout) {
      const map = maps[s.map];
      close();
      setZoom(battleZoom(map));
      view.pan(...map.entrances[+scout.dataset.scout].start);
      autoFollow = true;
      return;
    }
    const gate = e.target.closest("[data-gate]");
    if (!gate) return;
    const [x, z] = maps[s.map].entrances[+gate.dataset.gate].start;
    close();
    send({ op: "pingMap", x, z });
  };
  updatePlan();
}
function updatePlan() {
  const plan = $("#plan");
  if (!plan) return;
  const stamp = [
    s.map,
    s.mode,
    s.roll,
    s.wave,
    s.players.length,
    +!!s.diversion?.auto,
    s.works,
    ...s.players.map((u) =>
      [u.slot, +u.rushVote, +u.ready, +!!u.offline].join(":"),
    ),
    ...s.builds.flatMap((b) => [b.id, b.x, b.z]),
    "calls",
    ...s.marks.filter((m) => m.kind === 2).flatMap((m) => [m.x, m.z]),
  ].join(",");
  if (plan.dataset.stamp === stamp) return;
  plan.dataset.stamp = stamp;
  const focused = document.activeElement?.id === "voteRush";
  const lane = +plan.dataset.lane;
  plan.innerHTML = lane < 0 ? battlePlan(s, id) : gateDetail(s, lane);
  if (focused) $("#voteRush")?.focus({ preventScroll: true });
}
let updateDiversion;
function updateUI(b, point) {
  music.switchTo(mood(s), s.map);
  const p = me(),
    battle = s.phase === "Battle";
  const placement =
    choice < 0 || relocating ? null : placementSlots(s, p, limit(s), choice);
  const slotError = placement?.error;
  if (+$("#tray").dataset.hero !== p.hero) {
    renderTray();
    toast(heroes[p.hero].name + " equipped");
  } else if (+$("#tray").dataset.party !== s.players.length) renderTray(true);
  watch(s);
  updateJumps(p, battle);
  updateDiversion?.(s, p);
  $("#camp").hidden = $("#forecast").hidden = s.phase !== "Build";
  if (!shade.hidden && !battle) updatePlan();
  if (!shade.hidden && $("#slotPanel"))
    refreshSlots($("#slotPanel"), s, p, limit(s));
  if (!shade.hidden && $("#giftPanel"))
    refreshGift($("#giftPanel"), s, p, close);
  if (!shade.hidden && $("#towerPaths")) refreshPaths($("#towerPaths"), b);
  const resultStamp = ["Victory", "Defeat"].includes(s.phase)
    ? s.players.map((u) => u.id).join("/")
    : "";
  if (
    previous !== s.phase ||
    (resultStamp && panel.dataset.roster !== resultStamp)
  ) {
    if (previous === "Battle" && s.phase === "Victory") voices?.play("victory");
    if (s.night && previous === "Battle" && s.phase === "Victory")
      voices?.play("reward", { rarity: 4, boss: true });
    closeParty();
    previous = s.phase;
    $("#speed").hidden = !!ws || !battle;
    view.setSpeed(battle ? soloSpeed : 1);
    if (s.phase !== "Victory") victoryPrize = null;
    if (s.phase !== "Build" || s.wave === 1) $("#lootBanner")?.remove();
    cancel();
    if (battle && autoFollow) {
      autoFollow = false;
      setZoom(lastZoom);
      view.follow();
    }
    if (battle) close();
    if (battle) voices?.play("wave");
    if (!battle && s.phase !== "Build") {
      modal(
        s.phase,
        `<p style="text-align:center">${maps[s.map].name} · ${s.night ? "Game Night" : modes[s.mode]} · Wave ${s.wave} · ${s.kills} defeated</p>
        ${s.phase === "Victory" ? '<div id="prize" aria-live="polite"></div>' : ""}
        ${damageReport(s)}${s.phase === "Defeat" ? waveRecap(s) : ""}
        <div class="standings">${s.players.map((p) => `<div class="row result">${portrait(p.hero)}<div><b>${p.name} · ${specialty(p.hero, p.spec)?.name ?? heroes[p.hero].name}</b><p><span title="Hero and defenses">${p.damage.toLocaleString()} total dmg</span> · ${p.kills} kills · ${p.revives} revives</p>${s.players.length > 1 ? victoryFind(p) : ""}<div class="scoreMeter" aria-hidden="true" style="--share:${(100 * p.damage) / Math.max(1, ...s.players.map((u) => u.damage))}%;--shade:#${heroes[p.hero].color.toString(16)}"></div></div></div>`).join("")}</div>
        <p>${maps[s.map].sites.map((site) => site.name + " " + s[site.key] + " / " + site.max).join(" · ")} · ${s.night ? "Campaign unchanged" : "Hero progress saved"}</p>` +
          '<div class="resultButtons">' +
          ((s.retryWave || canRetry(s)) && s.players[0] === p
            ? `<button class="primary" id="retryWave">Retry wave ${s.wave}${s.night ? " · once per run" : ""}</button>`
            : "") +
          results(s, s.players[0] === p, progress) +
          '<button id="exit">Main Menu</button></div>',
        true,
      );
      panel.classList.add("outcome", s.phase === "Victory" ? "won" : "lost");
      if (s.players.length > 2) panel.classList.add("fullTeam");
      panel.dataset.roster = resultStamp;
      if (s.phase === "Victory") {
        panel.classList.toggle("still", reducedRewards());
        showPrize();
      }
      if ($("#together"))
        $("#together").onclick = () =>
          send({ op: "together", map: +$("#together").dataset.map });
      for (const op of ["reset", "continue", "harder", "retryWave"]) {
        const button = $("#" + op);
        if (button) button.onclick = () => send({ op });
      }
      $("#exit").onclick = leave;
    }
  }
  function label(q, value) {
    const el = $(q);
    if (el.textContent !== value) el.textContent = value;
  }
  const sovereigns = updateCrown?.(s);
  if (!updateCrown) {
    label("#hp", s.hp + " / 1000");
    if ($("#health").value !== s.hp) $("#health").value = s.hp;
    $("#health")
      .closest(".stats")
      .classList.toggle("critical", s.hp <= 300);
  }
  label("#gold", "● " + goldOf(s, p));
  label(
    "#phase",
    "Wave " + s.wave + (s.mode === 3 ? " / ∞" : " / " + waveCount(s)),
  );
  const hero = heroes[p.hero],
    branch = specialty(p.hero, p.spec);
  updateMeters(
    s,
    p,
    s.night ? p.level : level(saves[p.hero].xp),
    !s.night && s.phase === "Build" && !p.ready
      ? advances(saves[p.hero])
      : null,
  );
  if (!maps[s.map].twins) {
    const boss = s.enemies.find((e) => e.type === 3);
    const panel = $("#boss");
    if (!boss) {
      panel.classList.remove("encounter");
      label(
        "#boss",
        s.map === 3 && s.time % 14 > 7
          ? "High tide · South towers slower · " +
              Math.ceil(14 - (s.time % 14)) +
              "s"
          : "",
      );
    } else {
      const attack = encounters[s.map];
      const cast = s.marks.find((m) => m.kind === attack.kind);
      if (!panel.classList.contains("encounter")) {
        panel.classList.add("encounter");
        panel.innerHTML =
          "<div><strong></strong><b></b></div><i></i><small></small>";
        panel.style.setProperty("--cue", attack.color);
        label("#boss strong", maps[s.map].boss);
      }
      const health = boss.hp / boss.max;
      panel.style.setProperty("--health", health);
      label(
        "#boss b",
        "Phase " + boss.stage + " · " + Math.ceil(health * 100) + "%",
      );
      const instruction =
        boss.towerGuard && attack.shield ? attack.shield : attack.instruction;
      let cue = "";
      if (cast) {
        const side =
          cast.kind === BLOOM ? (cast.x < 0 ? "West · " : "East · ") : "";
        cue =
          side +
          instruction +
          " · " +
          (Math.ceil(cast.warning * 10 - 1e-8) / 10).toFixed(1) +
          "s";
      } else if (boss.exposed > 0) cue = "Exposed · +25% damage";
      else if (boss.towerGuard)
        cue = attack.shield ?? "Tower shield · " + instruction;
      panel.classList.toggle("opening", !cast && boss.exposed > 0);
      label("#boss small", cue);
    }
  }
  const hunt = huntTarget(s);
  const elite = variants[variant(s)];
  label(
    "#hunt",
    s.rush
      ? s.rush === 1
        ? `Rush · +${rushGold(s.wave)} at stake`
        : "Rush · Bonus lost"
      : hunt
        ? s.hunt === 1
          ? "◆ Hunt secured"
          : s.hunt === -1
            ? "Hunt missed"
            : "◆ Hunt · " + huntGate(s, hunt)
        : "",
  );
  const enemyCount = s.left + s.enemies.length;
  label(
    "#remaining",
    battle
      ? enemyCount + (enemyCount === 1 ? " enemy" : " enemies")
      : (waveTheme(s)?.name ??
          (elite
            ? elite.name + (s.mode === 2 ? " + Aftershock" : " elite")
            : s.wave === 3 || (opening(s) && s.wave < 3)
              ? "Towers break armor"
              : maps[s.map].name)),
  );
  const remaining = $("#remaining");
  const mapLabel = !battle && remaining.textContent === maps[s.map].name;
  if (remaining.hidden !== mapLabel) remaining.hidden = mapLabel;
  updateParty?.(s, p, region, latency);
  const touch = touchInput.matches;
  if (s.phase === "Build") {
    const votes = s.players.filter((u) => u.rushVote).length;
    const offer = rushGold(s.wave);
    const status = offer
      ? votes
        ? `Rush ${votes}/${s.players.length}`
        : "Rush"
      : s.lastWave?.rush === 1
        ? `+${rushGold(s.lastWave.wave)} ${s.personal ? "team " : ""}gold`
        : s.lastWave?.rush === -1
          ? "Rush missed"
          : "";
    label(
      "#forecast",
      (status ? "Scout · " + status : "Scout wave") +
        (touch ? "" : " [" + keyLabel("n") + "]"),
    );
    $("#forecast").classList.toggle("rushAvailable", !!offer);
  }
  $("#ready").hidden = battle;
  label(
    "#ready",
    pending(s, p)
      ? "Choose reward"
      : code
        ? (p.ready ? "Unready" : "Ready") +
          "  " +
          s.players.filter((u) => u.ready).length +
          "/" +
          s.players.length +
          (touch ? "" : " [" + keyLabel("g") + "]")
        : touch
          ? "Start Wave"
          : "Start Wave  [" + keyLabel("g") + "]",
  );
  const artButton = $("#art");
  const art = arts[p.hero][p.art - 1];
  artButton.hidden = !art || !battle;
  if (art && battle) {
    const rune = runes[p.rune - 1];
    artButton.title =
      art.text +
      " · " +
      artCost +
      " mana · " +
      artCooldown +
      "s" +
      (rune ? " · " + rune.name + " · " + rune.text : "");
    artButton.disabled = p.mana < artCost || p.artTime > 0 || !!p.dead;
    label(
      "#art",
      (p.artTime > 0
        ? art.name + " · " + Math.ceil(p.artTime) + "s"
        : p.mana < artCost
          ? "Need " + artCost + " mana"
          : art.name) + (touch ? "" : " [" + keyLabel("b") + "]"),
    );
  }
  const ultimate = mastered(p.spec, p.level) ? branch?.mastery : null;
  // Four signatures can follow a ping even before the player picks a path.
  const canAim = branch?.radius || p.hero >= 2;
  const aiming = canAim && fieldPing(s, p);
  const aimControl = touch
    ? "Tactical map → Defend"
    : "Point and press " + keyLabel("f");
  const fieldTip = branch?.radius
    ? aiming
      ? "At your ping"
      : touch
        ? "Signal on map to aim"
        : "F to aim"
    : "";
  const description = branch?.radius
    ? [hero.ability, branch.text, ultimate?.[1], fieldTip + " · Lasts 4s"]
        .filter(Boolean)
        .join(" ")
    : ultimate
      ? ultimate[0] + " · " + ultimate[1]
      : hero.ability;
  const help = canAim
    ? description +
      ". " +
      aimControl +
      " to ping, then cast while the marker is visible."
    : description;
  if ($("#burst").title !== help) $("#burst").title = help;
  label(
    "#burst",
    p.skill > 0
      ? (touch ? "Skill · " : keyLabel("q") + " · ") + Math.ceil(p.skill) + "s"
      : (ultimate?.[0] ?? hero.skill) +
          (touch ? "" : " [" + keyLabel("q") + "]"),
  );
  label(
    "#dash",
    p.dash > 0
      ? "Dash " + Math.ceil(p.dash) + "s"
      : touch
        ? "Dash"
        : "Dash [" + keyLabel(" ") + "]",
  );
  for (let el of $("#tray").children) {
    const type = hero.kit[+el.dataset.type];
    const selected = choice === type;
    if (el.classList.contains("active") !== selected) {
      el.classList.toggle("active", selected);
      el.setAttribute("aria-pressed", selected);
    }
    el.classList.toggle("short", towers[type].price > goldOf(s, p));
  }
  const helping = b && s.personal && b.owner !== id;
  const shares = b && !battle && b.contributions ? saleShares(s, b) : null;
  const notes = [];
  if (summons(b?.type) && !helping)
    notes.push("Drag from the tower to rally within 5 units");
  if (directional(b?.type) && !helping) notes.push("Drag the tower to aim");
  if (helping)
    notes.push(
      (b.inherited != null ? "Managed by " : "Built by ") +
        (s.players.find((u) => u.id === b.owner)?.name ?? "teammate"),
    );
  if (b?.inherited >= 0)
    notes.push("Inherited pair · Both defenses use one slot");
  if (b?.lender != null) {
    const lender = s.players.find((u) => u.id === b.lender);
    notes.push(
      lender?.id === id
        ? "Using your lent slot"
        : "Slot lent by " + (lender?.name ?? "a teammate"),
    );
  }
  if (b?.funding) {
    const sponsor = s.players.find((u) => u.id === b.funding.id);
    const name = sponsor?.id === id ? "You" : (sponsor?.name ?? "A teammate");
    notes.push(
      name +
        " funded Lv 3 · " +
        (helping ? "Builder chooses path" : "Choose a path"),
    );
  } else if (helping && b.level === 2) notes.push("Builder chooses the path");
  if (shares)
    notes.push(
      "On sale · " +
        s.players
          .filter((u) => shares.get(u.id))
          .map((u) => (u.id === id ? "You" : u.name) + " +" + shares.get(u.id))
          .join(" · "),
    );

  let actions = b
    ? `<div class="towerReport"><strong>${towers[b.type].name}${b.branch ? " · " + towerPaths(b.type)[b.branch - 1].name : ""} · Lv ${b.level}</strong><span id="towerHP"></span><span id="towerRecord"></span></div>` +
      (notes.length
        ? `<div class="towerSupport">${notes.join("<br>")}</div>`
        : "") +
      (helping ? "" : targeting(b)) +
      `<div class="maintain" data-sponsor="${b.funding?.id ?? 0}">` +
      upgradeButtons(b, battle, helping ? id : undefined) +
      (helping ? "" : elementButton(b, battle)) +
      (!helping && !battle
        ? '<button data-op="move">Move · Free</button>'
        : "") +
      '<button data-op="repair">Repair <span></span></button>' +
      (!helping && !battle
        ? '<button data-op="sell">Sell +' +
          (shares ? shares.get(id) : Math.floor(0.8 * b.spent)) +
          "</button>"
        : "") +
      "</div>"
    : "";
  if ($("#actions").dataset.info !== actions) {
    $("#actions").innerHTML = actions;
    $("#actions").dataset.info = actions;
  }
  if (b) {
    // Keep the same button (and its neighbors) under the pointer as HP
    // changes, including when another player's heal completes a repair.
    const button = $('#actions [data-op="repair"]');
    const full = b.hp >= b.max;
    if (button.disabled !== full) button.disabled = full;
    label('#actions [data-op="repair"] span', full ? "Full" : "● " + repair(b));
    const help = full
      ? "Already at full health"
      : "Repair for " + repair(b) + " gold";
    if (button.title !== help) {
      button.title = help;
      button.setAttribute("aria-label", help);
    }
    label(
      "#towerHP",
      Math.ceil(b.hp) +
        " / " +
        b.max +
        " HP" +
        (heightBonus(maps[s.map], b)
          ? " · " + +rangeOf(b, maps[s.map]).toFixed(2) + " range (+2)"
          : "") +
        (isTrap(b.type)
          ? " · " + Math.ceil(b.hp / trapWear) + " triggers"
          : ""),
    );
    label(
      "#towerRecord",
      (b.damage || 0) + " damage · " + (b.kills || 0) + " kills",
    );
  }
  const danger =
    battle &&
    ((!sovereigns && threatHint(s)) ||
      (s.rush &&
        s.enemies.some((e) => e.elite === 2 && !e.broken) &&
        "Bastion · Move within 5 units to break the orange shield") ||
      (p.hero === 4 && p.legion && aimControl + " to station your skeletons") ||
      (p.hero === 2 &&
        s.marks.some((m) => m.kind === 10 && m.slot === p.slot) &&
        "Meteor falling · Keep them in the violet ring") ||
      (!sovereigns && formationCall(s)));
  label(
    "#hint",
    p.dead
      ? "Respawn in " + Math.ceil(p.dead) + "s"
      : choice >= 0
        ? (placement?.pair
            ? towers[choice].name + " · Shares a slot with your first light"
            : placement?.lender != null
              ? "Uses a slot offered by " +
                s.players.find((u) => u.id === placement.lender).name
              : heightBonus(maps[s.map], { ...point, type: choice })
                ? "High ground · +2 range · " +
                  +rangeOf(
                    {
                      ...s.builds.find((t) => t.id === relocating),
                      ...point,
                      type: choice,
                    },
                    maps[s.map],
                  ).toFixed(2) +
                  " total"
                : bridgePad(maps[s.map], point)
                  ? "Bridge post · Both side lanes"
                  : bridgeHeight(maps[s.map], point.x, point.z)
                    ? inCut(maps[s.map], point.x, point.z, -0.6)
                      ? "Underpass · North road"
                      : "Bridge · Aim at a teal + to build"
                    : relocating
                      ? "Move defense"
                      : !battle && directFire(choice)
                        ? "Mint dashes · clear shot    Red × · blocked"
                        : towers[choice].desc) +
          (!spot(s, point, relocating)
            ? " · " + placementBlock(s, point, relocating)
            : !relocating && slotError
              ? " · " + slotError
              : !relocating && towers[choice].price > goldOf(s, p)
                ? " · Need " +
                  (towers[choice].price - goldOf(s, p)) +
                  " more gold"
                : directional(choice)
                  ? aimDrag
                    ? " · Release to place"
                    : " · Drag to aim"
                  : touch
                    ? " · 10 mana · Tap to place"
                    : " · 10 mana · Click to place")
        : danger ||
          (!battle && !b && chapterTip(s)) ||
          (!b && p.deck && "High bridge · Leave by either ramp") ||
          (!b &&
            inCut(maps[s.map], p.x, p.z) &&
            maps[s.map].bridge &&
            "Underpass · North lane") ||
          (!battle &&
            !b &&
            maps[s.map].bridge &&
            s.wave <= 2 &&
            "Take the ramps · Build on the teal + marks") ||
          (!battle &&
            !b &&
            maps[s.map].rearFronts &&
            s.campaign &&
            s.mode !== 3 &&
            (s.wave === 4 || s.wave === 7) &&
            (maps[s.map].jumps
              ? "Flank attack · Check targets with N and move defenses for free"
              : "Rear attack · Scout gates with N and move defenses for free")) ||
          (!battle &&
            !b &&
            siegeRune(s) &&
            "Siege · Use a basic attack while the Invoker casts on the orange rune") ||
          (!battle &&
            !b &&
            s.map === 0 &&
            !s.night &&
            s.mode !== 3 &&
            (s.wave === 4
              ? "Rear gate opening · Move towers for free"
              : s.wave === 5
                ? "Both flanks open · Cover the courtyard"
                : s.wave === 6
                  ? "Six gates · Watch for flyers behind you"
                  : s.wave === 7
                    ? "Rear gates only · Move your northern defenses"
                    : "")) ||
          (b
            ? ""
            : p.field
              ? branch.name +
                " · " +
                Math.ceil(p.field.remaining) +
                "s remaining"
              : aiming && p.skill <= 0
                ? (branch?.radius ? branch.name : hero.skill) +
                  " · " +
                  (touch ? "Use skill" : "Q") +
                  " at your ping"
                : hunt &&
                    !s.hunt &&
                    (!battle || s.enemies.some((e) => e.marked))
                  ? "Optional · Kill ◆ before it enters the gold circle"
                  : (s.wave === 3 || (opening(s) && s.wave < 3)) &&
                      (!battle || s.enemies.some((e) => e.plated))
                    ? "Break blue armor with a tower hit or a Barricade or Titan"
                    : s.map === 7 && s.enemies.some((e) => e.shielded)
                      ? "Get within 10 units to break each boss shield"
                      : sovereigns
                        ? s.enemies.some((e) => e.exposed > 0)
                          ? "Attack the exposed boss · +25% damage"
                          : "Dodge all violet rings to expose the boss"
                        : maps[s.map].jumps && !battle
                          ? s.map === 6
                            ? "Guard Ward and Crystal · Optional beacons +20 gold"
                            : bossWave(s)
                              ? "Approach each boss to break its shield · Ward first"
                              : "Ward Z · Crystal E · Spire J"
                          : s.map === 5 && !battle && bossWave(s)
                            ? "Two bosses · Dodge violet rings together"
                            : s.map === 5 && !battle && s.wave === 1
                              ? "Guard both crystals · Tap a health bar to ping"
                              : battle && canAim && p.skill <= 0
                                ? aimControl +
                                  " to ping · " +
                                  (touch ? "Cast" : "Q") +
                                  " at your marker"
                                : fieldTip && p.skill <= 0
                                  ? fieldTip +
                                    " · " +
                                    (touch ? "Skill" : "Q") +
                                    " places a 4s field"
                                  : battle
                                    ? touch
                                      ? "Hold Fire to shoot"
                                      : s.wave === 1
                                        ? "Shift toggles auto-attack · Q for " +
                                          (ultimate?.[0] ?? hero.skill)
                                        : ""
                                    : s.wave > 1
                                      ? ""
                                      : touch
                                        ? "Pick a defense, then tap the ground"
                                        : "Choose a defense on the left   ·   WASD to move"),
  );
}
const perf = document.createElement("aside");
perf.id = "performance";
perf.hidden = true;
perf.setAttribute("aria-label", "Performance");
game.append(perf);
let showPerf = localStorage.emberStats === "on",
  statsStart,
  frames = 0,
  worstFrame = 0;
function togglePerf(enabled) {
  localStorage.emberStats = enabled ? "on" : "off";
  showPerf = enabled;
  if ($("#showPerf")) $("#showPerf").checked = enabled;
  perf.hidden = true;
  statsStart = undefined;
}
function updatePerf(time) {
  if (!showPerf) return;
  if (statsStart === undefined || document.hidden || time - last > 2000) {
    statsStart = time;
    frames = worstFrame = 0;
    if (ws) net.stats();
    perf.hidden = false;
    perf.textContent = "Measuring…";
    return;
  }
  frames++;
  worstFrame = Math.max(worstFrame, time - last);
  const elapsed = time - statsStart;
  if (elapsed < 500) return;
  const { calls, triangles } = view.renderStats();
  const lines = [
    `${Math.round((frames * 1000) / elapsed)} FPS   ${(elapsed / frames).toFixed(1)} ms/frame`,
    `Peak ${Math.round(worstFrame)} ms   ${calls} draws`,
    `${(triangles / 1000).toFixed(1)}k triangles`,
  ];
  if (ws) {
    const { jitter, delay, correction, snaps } = net.stats();
    lines.push(
      `${region.toUpperCase()}   Ping ${latency == null ? "…" : Math.round(latency)} ms`,
      `Jitter ${Math.round(jitter)} ms   Buffer ${Math.round(delay)} ms`,
      `Server peak ${simulationMs == null ? "…" : simulationMs.toFixed(2)} ms`,
      snaps
        ? `Hard snaps ${snaps}`
        : `Correction ${correction.toFixed(3)} units`,
    );
  }
  perf.textContent = lines.join("\n");
  statsStart = time;
  frames = worstFrame = 0;
}
let battleHud;
function loop(time) {
  requestAnimationFrame(loop);
  if (disconnected || !s || !view || game.hidden || !me()) return;
  if (s.phase === "Build" && !shade.hidden && $("#exit") && !$("#volume")) {
    close();
    const p = me();
    if (!s.night && !p.ready)
      send({ op: "loadout", load: kit(p.hero, saves[p.hero]) });
  }
  if (view.mapId !== s.map) {
    if ($("#plan") || updateTactical) close();
    game.hidden = true;
    begin();
    return;
  }
  const cursor = view.pick(mx, my);
  if (aimDrag) updateAim(cursor);
  const point = aimDrag && !aimDrag.towerId ? aimDrag.anchor : cursor;
  const i = input(cursor);
  updatePerf(time);
  // Run more fixed steps at 2× so spawns, cooldowns and hit timing keep
  // their normal resolution. Networked games only use the server clock.
  const speed = !ws && s.phase === "Battle" ? soloSpeed : 1;
  acc += Math.min(0.2, (time - last) / 1000) * speed;
  last = time;
  if (ws) {
    sendControls(i, time);
    acc = 0;
  }
  if (paused) priorSolo = null;
  while (acc >= 0.05) {
    acc -= 0.05;
    if (!paused) {
      const phase = s.phase;
      const player = me();
      priorSolo = { player, x: player.x, z: player.z, dead: player.dead };
      tick(s, { [id]: i }, 0.05);
      effects(s.fx);
      s.fx = [];
      if (me().reward) {
        reward(me().reward, me().hero);
        me().reward = null;
      }
      if (phase !== s.phase) {
        acc = 0;
        saveRun();
      }
    }
  }
  const b = chosen ? s.builds.find((b) => b.id === chosen) : undefined;
  // Online state is replaced on receipt. Between snapshots, keep drawing
  // motion at display speed without rebuilding the same party HUD.
  const reuse =
    ws && s.phase === "Battle" && choice < 0 && !chosen && shade.hidden;
  if (!reuse || s !== battleHud) updateUI(b, point);
  battleHud = reuse ? s : null;
  view.draw(
    ws
      ? net.sample(id, i, time, latency ?? 0)
      : soloFrame(s, priorSolo, paused ? 1 : acc / 0.05),
    id,
    choice,
    point,
    b && aimDrag?.towerId === b.id
      ? {
          ...b,
          angle: aimDrag.angle,
          heading: aimDrag.angle,
          rally: aimDrag.rally ?? b.rally,
        }
      : b,
    !!ws,
    aimDrag?.angle ?? heading,
    relocating,
    aimDrag || choice < 0 ? null : { x: mx, y: my },
  );
  drawScout(s, id, zoom, time);
  drawGates(s, view.frame(), choice >= 0 || !!b);
  updateSignals?.(s, id, view.frame(), time);
  updateTactical?.(s, time);
  coach?.update(s, choice, i);
}
requestAnimationFrame(loop);
function setZoom(value) {
  autoFollow = false;
  endPan();
  zoom = Math.max(
    1,
    Math.min(maxZoom(maps[s.map]), Math.round(value * 10) / 10),
  );
  if (zoom > 1) lastZoom = zoom;
  view.zoom(zoom, true);
  const button = $("#camera");
  const title = zoom === 1 ? "Adventure view [V]" : "Commander view [V]";
  button.title = title;
  button.setAttribute("aria-label", title);
  button.innerHTML = icon(zoom === 1 ? "magnify" : "overview");
  if ($("#zoom")) $("#zoom").value = zoom;
}
$("#camera").onclick = () => {
  if (view && s && !paused) setZoom(zoom === 1 ? lastZoom : 1);
};
game.addEventListener(
  "wheel",
  (e) => {
    if (paused || !s || !view || !e.deltaY || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const step = e.deltaMode || Math.abs(e.deltaY) >= 60 ? 0.2 : 0.1;
    setZoom(zoom - Math.sign(e.deltaY) * step);
  },
  { passive: false },
);
window.addEventListener("blur", () => {
  clear();
  keyInput();
});
const movementKeys = [
  "w",
  "a",
  "s",
  "d",
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
];
// A Shift-click is a build modifier. Only a standalone tap toggles fire.
window.addEventListener(
  "pointerdown",
  (e) => {
    if (!e.target.closest("#partyBar")) closeParty();
    shiftTap = false;
  },
  true,
);
window.onkeydown = (e) => {
  let k = keyOf(e);
  if (!e.repeat && k !== "shift" && !movementKeys.includes(k)) shiftTap = false;
  if (k === "f2" && s && !game.hidden) {
    e.preventDefault();
    if (!e.repeat) togglePerf(!showPerf);
    return;
  }
  if (k === "m" && updateTactical && !e.repeat) {
    close();
    return;
  }
  if (k === "n" && $("#plan") && !e.repeat) {
    close();
    return;
  }
  if (k === "escape") {
    if (closeParty()) return;
    if (!shade.hidden) {
      if ($(".close")) $(".close").click();
    } else if (choice >= 0 || chosen) cancel(true);
    else if (s && view) settings();
    return;
  }
  if (!s || disconnected || paused || game.hidden) return;
  if (k === " " || e.key === " ") e.preventDefault();
  if (e.repeat) return;
  $("#lootBanner")?.remove();
  if (k === "shift")
    shiftTap =
      !e.ctrlKey && !e.altKey && !e.metaKey && !aimDrag && !panDrag && !fire;
  keys[k] = true;
  if (movementKeys.includes(k)) keyInput();
  if (/^[1-5]$/.test(k)) choose(+k - 1);
  const side = jumpKeys.indexOf(k.toUpperCase());
  if (side >= 0 && maps[s.map].jumps?.[side] && !e.repeat) jump(side);
  if (k === "y" && !maps[s.map].diversion && s.phase === "Build")
    $("#divert")?.click();
  if (k === "e" && maps[s.map].diversion && !$("#divert").hidden)
    $("#divert").click();
  if (k === "v") $("#camera").click();
  if (k === "p" && !e.ctrlKey && !e.metaKey && !e.altKey) $("#speed").click();
  if (k === "x" && zoom > 1) {
    endPan();
    view.follow();
  }
  if (k === "n") scoutWave();
  if (k === "m") tactical();
  if (k === "t" && chosen) {
    const b = s.builds.find((t) => t.id === chosen);
    if (b) {
      const modes = priorities(b.type);
      if (modes.length && (!s.personal || b.owner === id))
        send({
          op: "priority",
          id: b.id,
          mode: modes[(modes.indexOf(b.priority) + 1) % modes.length],
        });
    }
  }
  if (k === "c") council();
  if (k === "i") {
    if (s.phase === "Build" && !me().ready) {
      coach?.gear();
      armory(me().hero);
    } else $("#heroHud").click();
  }
  if (k === "r" && !aimDrag) {
    const b = s.builds.find((t) => t.id === chosen);
    if (directional(b?.type) && (!s.personal || b.owner === id))
      send({ op: "rotate", id: b.id });
    else if (directional(choice)) heading += Math.PI / 4;
  }
  if (k === "f") {
    const { x, z } = view.pick(mx, my);
    send({ op: "pingMap", x, z });
  }
  if (k === "g") send({ op: "ready" });
  if (k === " ") send({ op: "dash" });
  if (k === "b" && s.phase === "Battle" && me()?.art) send({ op: "art" });
  if (k === "q") {
    const aim = me()?.hero === 2 ? view.pick(mx, my) : null;
    send({ op: "burst", ...(aim ? { x: aim.x, z: aim.z } : {}) });
  }
};
window.onkeyup = (e) => {
  const key = keyOf(e);
  keys[key] = false;
  if (key === "shift" && shiftTap) {
    shiftTap = false;
    if (s && !disconnected && !paused && !game.hidden) {
      setAutoAttack(!autoAttack);
      localStorage.emberAuto = autoAttack ? "on" : "off";
      toast(autoAttack ? "Auto-attack on" : "Auto-attack off");
      keyInput();
    }
  }
  if (movementKeys.includes(key)) keyInput();
};
// Only the release sends a command. The preview never touches the simulation
// or the online snapshot. Keep the world anchor fixed even if the camera moves.
function startAim(e, anchor, tower) {
  fire = false;
  aimDrag = {
    pointerId: e.pointerId,
    startX: mx,
    startY: my,
    anchor: { x: anchor.x, z: anchor.z },
    towerId: tower?.id,
    squad: summons(tower?.type),
    angle: tower?.heading ?? tower?.angle ?? heading,
    repeated: e.shiftKey,
    dragged: false,
  };
  view.canvas.setPointerCapture(e.pointerId);
}
function updateAim(cursor) {
  const d = aimDrag;
  if (!d.dragged && Math.hypot(mx - d.startX, my - d.startY) < 6) return;
  d.dragged = true;
  if (d.squad) {
    const t = Math.min(
      1,
      rallyRange / Math.max(0.001, distance(d.anchor, cursor)),
    );
    d.rally = {
      x: d.anchor.x + (cursor.x - d.anchor.x) * t,
      z: d.anchor.z + (cursor.z - d.anchor.z) * t,
    };
    return;
  }
  if (distance(d.anchor, cursor) > 0.15)
    d.angle = Math.atan2(cursor.x - d.anchor.x, cursor.z - d.anchor.z);
}
function endAim() {
  if (!aimDrag) return;
  const { pointerId } = aimDrag;
  aimDrag = null;
  if (view?.canvas.hasPointerCapture(pointerId))
    view.canvas.releasePointerCapture(pointerId);
}
function placeAt(point, repeat) {
  if (!spot(s, point, relocating)) {
    placementIssue(choice, "failed");
    toast(placementBlock(s, point, relocating));
    return;
  }
  send({
    op: relocating ? "move" : "place",
    id: relocating,
    type: choice,
    x: point.x,
    z: point.z,
    heading,
  });
  if (!repeat || relocating) cancel();
}
game.addEventListener("lostpointercapture", (e) => {
  if (e.pointerId === aimDrag?.pointerId) endAim();
});
game.oncontextmenu = (e) => {
  e.preventDefault();
  if (e.button === 2) cancel(true);
};
window.onpointermove = (e) => {
  if (panDrag?.pointerId === e.pointerId) {
    const pos = dragPosition(
      panDrag.start,
      e.clientX - panDrag.x,
      e.clientY - panDrag.y,
      innerWidth,
      innerHeight,
    );
    view.pan(pos.x, pos.z);
  }
  mx = e.clientX;
  my = e.clientY;
};
game.onpointerdown = (e) => {
  $("#lootBanner")?.remove();
  if (e.button === 2) {
    cancel(true);
    return;
  }
  if (e.target !== view?.canvas || paused || !s || aimDrag || disconnected)
    return;
  if (e.button === 1 || (e.button === 0 && e.altKey)) {
    e.preventDefault();
    if (zoom === 1) setZoom(lastZoom);
    fire = false;
    panDrag = {
      pointerId: e.pointerId,
      start: view.frame(),
      x: e.clientX,
      y: e.clientY,
    };
    view.canvas.setPointerCapture(e.pointerId);
    game.classList.add("panning");
    return;
  }
  if (e.button !== 0 || panDrag) return;
  mx = e.clientX;
  my = e.clientY;
  const point = view.pick(mx, my);
  if (choice >= 0) {
    if (directional(choice)) startAim(e, point);
    else placeAt(point, e.shiftKey);
    return;
  }
  const tower = s.builds.find(
    (t) =>
      distance(t, point) < 1.02 ||
      distance({ x: point.x, z: point.z + 0.95 }, t) < 0.86,
  );
  chosen = tower?.id;
  if (
    (directional(tower?.type) || summons(tower?.type)) &&
    (!s.personal || tower.owner === id)
  )
    startAim(e, tower, tower);
  fire = !chosen;
};
window.onpointerup = window.onpointercancel = (e) => {
  if (e.pointerId === panDrag?.pointerId) endPan();
  fire = false;
  if (e.pointerId !== aimDrag?.pointerId) return;
  if (
    e.type === "pointercancel" ||
    e.button !== 0 ||
    !s ||
    paused ||
    disconnected ||
    game.hidden
  ) {
    endAim();
    return;
  }
  mx = e.clientX;
  my = e.clientY;
  updateAim(view.pick(mx, my));
  const d = aimDrag;
  endAim();
  if (d.towerId) {
    if (d.rally) send({ op: "rally", id: d.towerId, ...d.rally });
    else if (d.dragged) send({ op: "rotate", id: d.towerId, heading: d.angle });
  } else {
    heading = d.angle;
    placeAt(d.anchor, d.repeated);
  }
};

function renderTray(refresh = false) {
  $("#tray").dataset.hero = me().hero;
  $("#tray").dataset.party = s.players.length;
  if (!refresh) cancel();
  $("#tray").innerHTML = heroes[me().hero].kit
    .map((type, i) => {
      const t = towers[type];
      const summary =
        t.desc +
        (s.personal && isLight(type)
          ? " · First two lights share a slot"
          : "") +
        " · 10 mana to place · 5 per upgrade" +
        " · " +
        t.life +
        " HP" +
        (t.damage
          ? " · " +
            Math.round(t.damage * defensePower(s.players.length)) +
            " base damage · " +
            t.range +
            " range"
          : "");
      return `<button data-type="${i}" aria-pressed="false" aria-label="${i + 1} ${t.name}, ${t.price} gold. ${summary}" style="--accent:#${(t.tint ?? 0xe0ba74).toString(16)}">
       <small>${i + 1}</small>${emblem(type)}<span>${t.short}</span><b>● ${t.price}</b><aside class="towerTip" aria-hidden="true"><strong>${t.name}</strong> · ${summary}</aside>
       </button>`;
    })
    .join("");
}

showResume();
let seat;
try {
  seat = recallRoom(
    sessionStorage.getItem(seatKey),
    performance.getEntriesByType("navigation")[0]?.type,
    invite,
  );
} catch {}
if (seat) {
  code = seat.code;
  resumeToken = seat.token;
  lastClaim = seat.lastClaim;
  reconnecting();
  connect(code, true);
} else {
  saveSeat();
  if (inviteCode(invite || "").length === 6)
    location.replace("realm.html?party=" + inviteCode(invite));
  else if (invite && /^[A-Z0-9]{5}$/.test(invite)) openCamp(true, invite);
  else if (new URL(location.href).searchParams.has("camp")) openCamp();
}