import { inviteCode } from "./invites.js";
import { editKeys } from "./bindings.js";
import { moods, songs } from "./music.js";
import { motionOptions } from "./combat.js";
import { combatAudio } from "./combat-audio.js";
import { fieldGuide } from "./field-guide.js";
import { heroes, restore } from "./campaign.js";
import { catalog } from "./realm-data.js";
import { roster, heroSave, record, save } from "./road-save.js";
import { clearCheckpoints } from "./road-checkpoint.js";

const $ = (selector) => document.querySelector(selector);
const panel = $("#panel"),
  shade = $("#shade");
const icons = {
  guardian: "M12 2L3 6v6q1 6 9 10 8-4 9-10V6zM12 7l3 5-3 5-3-5z",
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
  toastTimer;
function unlockAudio(e) {
  if (!audio && window.AudioContext) {
    audio = new AudioContext();
    voices = combatAudio(
      audio,
      () => volume,
      () => 0,
    );
    voices.visibility(document.hidden || muted);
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

let trigger;
const surfaces = [$("main"), $(".tools")];
function close() {
  shade.hidden = true;
  panel.replaceChildren();
  for (const surface of surfaces) surface.inert = false;
  trigger?.focus({ preventScroll: true });
  trigger = null;
}
function modal(title, body) {
  panel.scrollTop = 0;
  panel.className = "";
  if (shade.hidden) trigger = document.activeElement;
  for (const surface of surfaces) surface.inert = true;
  shade.hidden = false;
  panel.setAttribute("aria-label", title);
  panel.innerHTML = `<button class="close" aria-label="Close">×</button><h2>${title}</h2>${body}`;
  $(".close").onclick = close;
  panel.focus({ preventScroll: true });
}
shade.onclick = (e) => {
  if (e.target === shade) $(".close").click();
};
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !shade.hidden && !$("dialog[open]"))
    $(".close").click();
});
function syncAudio() {
  voices?.visibility(muted || document.hidden);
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

function settings() {
  modal(
    "Settings",
    `
  <button id="keysMenu">Keyboard</button><button id="guide">How to Play</button>
  <section class="mix">
    <h3>Sound &amp; music</h3>
    <label>Sound effects<input id="volume" type="range" min="0" max="1" step=".05"></label>
    <label>Music volume<input id="gain" type="range" min="0" max="1" step=".01"></label>
    <label id="musicSlot">Apply to<select id="trackMood"></select></label>
    <label id="musicChoice">Soundtrack<select id="soundtrack"></select></label>
    <p id="trackName">Music starts when you enter a map.</p>
  </section>
  <section class="gameOptions">
    <h3>Game options</h3>
    <label>Graphics${selectBox("graphics", ["Adaptive", "Performance", "High"], +localStorage.graphics || 0)}</label>
    <label>Combat motion<select id="motionMode"><option value="auto">System</option><option value="reduced">Reduced</option><option value="full">Full</option></select></label>
    <label class="coachOption"><input type="checkbox" id="shake">Screen shake</label>
    <p class="saveNote">${roster} · Heroes and campaign clears</p>
    <div class="row"><button id="backup">Export save</button><button id="import">Import save</button><input type="file" id="saveFile" accept=".json" hidden></div>
  </section>
  <button class="primary" id="return">Done</button>`,
  );
  $("#keysMenu").onclick = editKeys;
  $("#guide").onclick = () => help(true);
  $("#return").onclick = close;
  panel.classList.add("preferences");
  $("#graphics").onchange = (e) => (localStorage.graphics = e.target.value);
  const mix = $(".mix");
  $("#volume").value = volume;
  $("#gain").value = localStorage.musicGain ?? 0.23;
  $("#gain").oninput = (e) => {
    localStorage.musicGain = e.target.value;
    if (+e.target.value && muted) setMuted(false);
  };
  const phase = $("#trackMood"),
    track = $("#soundtrack");
  phase.replaceChildren(...moods.map((v, i) => new Option(v, i)));
  phase.onchange = () => {
    track.replaceChildren(
      new Option(
        phase.value === "0" ? "Metal · Automatic" : "Use All phases",
        "",
      ),
      new Option("Original score", "original"),
      ...songs.map((v) => new Option("Metal " + v, v)),
    );
    track.value = localStorage["emberMusic" + phase.value] || "";
  };
  phase.onchange();
  track.onchange = () =>
    (localStorage["emberMusic" + phase.value] = track.value);
  $("#volume").oninput = (e) => {
    volume = +e.target.value;
    localStorage.volume = volume;
    voices?.refresh();
    if (volume && muted) setMuted(false);
  };
  $("#volume").onchange = () => voices?.play("coin");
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
  };
  shake.onchange = () => {
    localStorage.emberShake = shake.checked ? "on" : "off";
  };

  $("#backup").onclick = () => {
    const data = {
      version: 1,
      generation: 2,
      heroes: heroes.map((_, i) => heroSave(i)),
      roads: record(),
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.download = `Emberwatch-${roster}.json`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  $("#import").onclick = () => $("#saveFile").click();
  $("#saveFile").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 128000) throw Error();
      const contents = await file.text();
      const { generation, roads } = JSON.parse(contents);
      const incoming = restore(contents);
      if (
        generation !== 2 ||
        incoming.length !== heroes.length ||
        !roads ||
        typeof roads !== "object" ||
        Array.isArray(roads) ||
        !Object.entries(roads).every(
          ([id, mask]) =>
            catalog.has(id) && Number.isInteger(mask) && mask >= 0 && mask <= 7,
        )
      )
        throw Error();
      if (
        !confirm(
          `Replace the ${roster} heroes and campaign clears and discard its current solo checkpoints?`,
        )
      )
        return;
      incoming.forEach((value, i) => save("emberHero" + i, value));
      save("emberRoads", roads);
      clearCheckpoints();
      toast("Save restored");
    } catch {
      toast("Choose a current Emberwatch hero backup.");
    }
  };
}
$("#settings").onclick = settings;
function help(fromSettings = false) {
  modal(
    "How to Play",
    '<div id="fieldGuide"></div><button class="primary" id="ok">Got it</button>',
  );
  panel.classList.add("manual");
  fieldGuide($("#fieldGuide"), 0);
  $("#ok").onclick = $(".close").onclick = fromSettings ? settings : close;
}
$("#help").onclick = () => help();

$("#friends").onclick = () => location.assign("realm.html?join=1");
$("#gearMenu").onclick = () => location.assign("realm.html?armory=1");
$("#warTable").onclick = () => location.assign("realm.html");
const query = new URLSearchParams(location.search);
const invite = query.get("party") || query.get("room");
if (invite) {
  const code = inviteCode(invite);
  location.replace(code ? "realm.html?party=" + code : "realm.html?join=1");
} else if (query.has("camp")) location.replace("realm.html");
