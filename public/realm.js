import { heroes, level, settings, profile } from "./campaign.js";
import {
  acts,
  catalog,
  chapter,
  forks,
  progress,
  relics,
  weather,
  treasures,
  roads,
  schedule,
} from "./realm-data.js";
import {
  record,
  switchRoster,
  load,
  save,
  roster,
  unlocked,
  heroSave,
} from "./road-save.js";
import { pendingRoad, clearCheckpoints } from "./road-checkpoint.js";
import { inviteCode } from "./invites.js";
import { dilemmas, preview } from "./briefing.js";
import { towers } from "./game.js";
import { campLights } from "./watch-voices.js";
import { journalSize } from "./night-paths.js";
import { emblem } from "./insignia.js";
const $ = (id) => document.getElementById(id);
import { editKeys } from "./bindings.js";
$("keysMenu").onclick = editKeys;
const q = new URLSearchParams(location.search),
  code = inviteCode(q.get("party") || ""),
  joining = !!code || q.has("join");
const journal = load("nightJournal", { best: 0, heroes: [], cards: [] });
const next = progress(record()),
  marks = record();
const random = () => crypto.getRandomValues(new Uint32Array(1))[0];
let hero = Math.max(
    0,
    Math.min(5, Number(q.get("hero") ?? load("champion", 0)) | 0),
  ),
  kind = q.get("kind") || "story",
  multi = q.has("host"),
  tier = 0,
  seed = q.has("seed") ? Number(q.get("seed")) >>> 0 : random(),
  region = roads[Math.min(next, roads.length - 1)].region,
  id;
if (!["long", "story", "free"].includes(kind)) kind = "story";
$("roster").textContent =
  roster +
  " save · " +
  [...catalog.keys()].filter((id) => marks[id]).length +
  " / 26 roads";
$("roster").insertAdjacentHTML(
  "beforebegin",
  campLights(load("shoreHomes", 0)),
);
$("roster").onclick = () => $("saves").showModal();
$("switchRoster").textContent =
  "Switch to " + (roster === "Friends" ? "Main" : "Friends");
$("switchRoster").onclick = switchRoster;
$("resetHero").onclick = () => {
  if (
    !confirm(
      `Reset ${heroes[hero].name} in ${roster} to level 1? This removes their gear, XP, shards, paths and solo campaign and free play checkpoints. Other heroes and chapter clears stay intact.`,
    )
  )
    return;
  save("emberHero" + hero, profile());
  clearCheckpoints(hero);
  $("saves").close();
  draw();
};
$("name").value = localStorage.ranger ?? "";
if (code) $("code").value = code;
$("code").oninput = () => $("code").setCustomValidity("");
function remember() {
  save("champion", hero);
  if ($("name").value.trim()) localStorage.ranger = $("name").value.trim();
}
import { openArmory } from "./armory.js";
$("camp").onclick = () => {
  remember();
  const dialog = $("panel"),
    h = hero,
    value = heroSave(h);
  $("armory").style.setProperty("--portrait", `url(carved-hero-${h}.webp)`);
  openArmory(
    $("armory"),
    h,
    value,
    () => save("emberHero" + h, value),
    () => dialog.close(),
  );
  dialog.showModal();
};
$("panel").onclose = () => draw();
$("name").oninput = () => {
  localStorage.ranger = $("name").value.trim();
};
$("join").onsubmit = (e) => {
  e.preventDefault();
  const value = inviteCode($("code").value);
  if (!value) {
    $("code").setCustomValidity(
      "Enter the six-character code starting with R or paste a party link.",
    );
    return $("code").reportValidity();
  }
  remember();
  location.href = "ferry.html?party=" + value + "&hero=" + hero;
};
$("solo").onclick = () => {
  multi = false;
  draw();
};
$("host").onclick = () => {
  multi = true;
  draw();
};
$("modes").onclick = (e) => {
  if (e.target.dataset.kind) {
    kind = e.target.dataset.kind;
    tier = 0;
    id = null;
    draw();
  }
};
$("heroes").onclick = (e) => {
  const btn = e.target.closest("[data-hero]");
  if (btn) {
    hero = +btn.dataset.hero;
    draw();
  }
};
function draw() {
  $("resetHero").textContent = "Reset " + heroes[hero].name;
  const long = kind === "long",
    story = kind === "story";
  $("camp").hidden = long;
  const prior = pendingRoad(kind);
  $("continueRoad").hidden = !prior || joining || multi;
  if (prior)
    $("continueRoad").innerHTML =
      `<a href="${prior.url}">Resume · ${catalog.get(prior.id)} · ${heroes[prior.hero].name} · Wave ${prior.wave} ›</a>`;
  for (const btn of $("modes").children)
    btn.setAttribute("aria-pressed", btn.dataset.kind === kind);
  $("heroes").innerHTML = heroes
    .map(
      (h, i) =>
        `<button data-hero="${i}" aria-pressed="${hero === i}"><img src="carved-hero-${i}.webp" alt=""><span>${h.name}<small>${long ? h.role : "Level " + level(heroSave(i).xp)}</small></span></button>`,
    )
    .join("");
  const h = heroes[hero],
    opener = h.kit[0];
  $("dossier").innerHTML =
    `<div>${emblem(opener)}<span><small>First defense</small><b>${towers[opener].short} · ${towers[opener].price} gold</b></span></div><div><strong>${h.name}</strong> · ${h.style}<small><b>${h.skill}</b> · ${h.ability}</small></div>`;
  const options = long
    ? forks(seed, 0)
    : acts[region][2].flat().map((id) => ({ id }));
  const available = (o) => !story || unlocked(o.id, 0);
  if (!options.some((o) => o.id === id && available(o)))
    id =
      options.find((o) => story && chapter(o.id) === next && available(o))
        ?.id ?? options.find(available)?.id;
  if (story && !unlocked(id, tier)) tier = 0;
  $("brief").innerHTML = long
    ? `<div class="line"><h1>The Long Night</h1><label>Run seed <input id="seed" type="number" min="0" max="4294967295" value="${seed}"></label><button id="reroll">Roll again</button></div>
 <p>Choose one road per act. Draft two powers on each map and keep them for the night. Choose a calling, then evolve it from Act III. Repeat relics give 45 gold on the next map. One shared retry. Your campaign gear and XP stay home.</p>`
    : `<div class="line" id="acts">${acts.map(([name, , groups], i) => `<button data-act="${i}" aria-pressed="${i === region}" ${story && !unlocked(groups[0][0], 0) ? "disabled" : ""}><small>ACT ${i + 1}</small>${name}</button>`).join("")}</div>
 <div class="line"><h1>${acts[region][0]}</h1><select id="tier" aria-label="Difficulty">${settings
   .slice(0, 3)
   .map(
     (v, i) =>
       `<option value="${i}" ${tier === i ? "selected" : ""} ${story && !unlocked(id, i) ? "disabled" : ""}>${v}</option>`,
   )
   .join("")}</select></div>
 <p>${story ? acts[region][1] + ` Clear one road per chapter · ${tier ? 8 : 6} waves per road.` : "All 26 maps · Earn loot and experience without changing campaign progress."}</p>`;
  if (long) {
    $("seed").onchange = (e) => {
      seed = Number(e.target.value) >>> 0;
      id = null;
      draw();
    };
    $("reroll").onclick = () => {
      seed = random();
      id = null;
      draw();
    };
  } else {
    $("tier").onchange = (e) => {
      tier = Number(e.target.value);
      draw();
    };
    $("acts").onclick = (e) => {
      const b = e.target.closest("[data-act]");
      if (b) {
        region = +b.dataset.act;
        id = null;
        draw();
      }
    };
  }
  $("options").className = long ? "deals" : "roads";
  $("options").innerHTML = options
    .map((o) => {
      const v = o.id,
        done = marks[v] || 0;
      return `<button data-id="${v}" aria-pressed="${v === id}" ${available(o) ? "" : "disabled"}>
 ${preview(v)}<small>${long ? weather[o.hazard][0] : available(o) ? "Chapter " + (chapter(v) + 1) + (done ? " · " + "★".repeat([1, 2, 4].filter((n) => n & done).length) : "") : "Locked"}</small>
 <strong>${catalog.get(v)}</strong>
 ${long ? `<span>${weather[o.hazard][1]} · ${schedule(v).length} waves</span><b>${treasures[o.gift][0]}</b><span>${treasures[o.gift][1]}</span><b>Win · ${relics[o.gift][0]}</b><span>${relics[o.gift][1]}</span>` : `<span>${dilemmas[v]}</span>`}</button>`;
    })
    .join("");
  $("options").onclick = (e) => {
    const b = e.target.closest("[data-id]");
    if (b) {
      id = b.dataset.id;
      draw();
    }
  };
  $("host").setAttribute("aria-pressed", multi);
  $("solo").setAttribute("aria-pressed", !multi);
  $("tip").textContent = code
    ? "Select a hero and join " + code
    : multi
      ? "Share the invite in your lobby. Only the host can open construction."
      : long
        ? "Best " +
          journal.best +
          "/5 · " +
          journal.heroes.length +
          " heroes at dawn · " +
          journal.cards.length +
          "/" +
          journalSize +
          " powers discovered"
        : story
          ? next +
            " of " +
            roads.length +
            " chapters complete · Adventure unlocks harder replays."
          : "Choose a road · Gold marks gates, blue marks objectives.";
  $("start").textContent = (multi ? "Host · " : "Play · ") + catalog.get(id);
  $("start").disabled = !id;
}
if (joining) {
  $("inviteTitle").hidden = false;
  document.body.classList.add("joining");
  $("foot").hidden = true;
  $("solo").hidden = $("host").hidden = true;
  $("brief").hidden = $("options").hidden = $("modes").hidden = true;
}
$("start").onclick = () => {
  if (
    !multi &&
    pendingRoad(kind) &&
    !confirm(
      "Start fresh and replace your solo checkpoint for this mode? Your gear and progress are safe.",
    )
  )
    return;
  remember();
  const args = new URLSearchParams({ map: id, kind, hero, tier, seed });
  if (multi) args.set("host", "1");
  location.href = "ferry.html?" + args;
};
draw();
if (joining) $("code").focus();
else if (q.has("armory")) {
  q.delete("armory");
  history.replaceState(null, "", location.pathname + (q.size ? "?" + q : ""));
  $("camp").click();
}
