import { trialDisplay, defeatReason, objectiveRule } from "./trial-display.js";
import { encounters } from "./encounters.js";
import { eruptionSound } from "./eruption.js";
import { opportunity } from "./trial-actions.js";
import { boardAudio } from "./board-audio.js";
import {
  startFerry,
  changeAt,
  changing,
  stageNames as ferryNames,
  cutRope,
  returnTower,
  mooring,
  landing,
} from "./ferry.js";
import { battlefields as maps, heroes } from "./campaign.js";
import {
  act,
  tick,
  towers,
  towerRole,
  upgrade,
  repair,
  distance,
  heightBonus,
  placementBlock,
} from "./game.js";
import { directional, summons } from "./emplacements.js";
import { emblem, crystal } from "./insignia.js";
import { towerPaths } from "./defense-paths.js";
import { createView } from "./view.js";
import { combatAudio } from "./combat-audio.js";
import { pondBoard } from "./pond-board.js";
import {
  startPond,
  stageNames as pondNames,
  winch,
  door,
  sailsOn,
  shut,
  operatePond,
  rupture,
  impact,
} from "./pond.js";
import { kilnBoard } from "./kiln-board.js";
import {
  startKiln,
  onGlass,
  stageNames as kilnNames,
  stoke,
  stoker,
  flowSeconds,
} from "./kiln.js";
import { marketBoard } from "./market-board.js";
import {
  startMarket,
  stageNames as marketNames,
  intercept,
  mark,
  waveNames,
  lockAt,
  runAt,
  canBait,
} from "./market.js";
import { gates } from "./market-layout.js";
import { ferryBoard } from "./ferry-board.js";
import { battleZoom, dragPosition, maxZoom } from "./camera.js";
import { soloFrame } from "./net.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const start = Number(params.get("wave"));
import {
  startHearth,
  startDye,
  rideRope,
  ropes,
  cutScreen,
  nextScreen,
  fork,
} from "./country.js";
import { hearthBoard, dyeBoard } from "./country-board.js";
import {
  trials,
  coastAction,
  coastUnavailable,
  coastLabels,
  coastNotice,
} from "./coast-hud.js";
import { blackout } from "./wonders.js";
import { useCoast, switchDike } from "./coast.js";
import { boardClock } from "./coast-board.js";
const boards = {
  ...trials,
  hearths: {
    start: startHearth,
    names: ["Two hamlets", "Rockfall", "Rubble bridge"],
    scene: hearthBoard,
  },
  dye: {
    start: startDye,
    names: ["Drying halls", "Open sightlines"],
    scene: dyeBoard,
    waves: [1, 5, 6],
  },
  market: { start: startMarket, names: marketNames, scene: marketBoard },
  ferry: { start: startFerry, names: ferryNames, scene: ferryBoard },
  kiln: { start: startKiln, names: kilnNames, scene: kilnBoard },
  pond: { start: startPond, names: pondNames, scene: pondBoard },
};
import { startRoad } from "./road-client.js";
import { roadHud } from "./road-hud.js";
import { goldOf, slotInfo } from "./economy.js";
import { limit, priorities } from "./game.js";
import { patrons, waveNumber, waveText } from "./realm-data.js";
import { works } from "./works.js";
import { soundtrack } from "./score.js";
import { musicDeck, mood } from "./music.js";
const road =
  params.has("party") || params.has("kind")
    ? await startRoad(params).catch((error) => {
        document.body.innerHTML =
          '<main style="padding:3em"><h1>War table</h1><p></p><a href="realm.html">Back to the war table</a></main>';
        document.querySelector("p").textContent = error.message;
        throw error;
      })
    : null;
const core = road?.s.realm.core;
const id =
  road?.s.realm.id ??
  (Object.hasOwn(boards, params.get("map")) ? params.get("map") : "ferry");
const market = id === "market",
  twin = id === "hearths",
  dye = id === "dye",
  paired = twin || dye;
$("hearthHelp").hidden = !twin;
$("dyeHelp").hidden = !dye;
$("marketHelp").hidden = !market;
const kiln = id === "kiln",
  pond = id === "pond";
const board = core
    ? { names: ["Stronghold"], help: works[road.s.map]?.tip }
    : boards[id],
  stageNames = board.names;
const coastal = !!board.book;
if (coastal) $("game").classList.add("coastal");
if (core) $("game").classList.add("stronghold");
const help =
  board.help ??
  {
    ferry:
      "On waves 4 and 5, stand by the west mooring and press E or tap Cut rope to stall a boat for eight seconds. Use it once per wave.",
    kiln: "Stand at the east bellows and press E or tap Stoke. The east kiln stays lit and defenses in its glow fire 30% faster.",
    pond: "On waves 1–3, press E at the winch to arm the sails. They clear nearby flyers for 12 seconds from first contact. Once the church opens, use E at its doors to delay the next arrivals by eight seconds.",
  }[id];
if (help) {
  $("coastHelp").hidden = false;
  $("coastHelp").textContent = help;
}
for (const [key, trial] of Object.entries(trials))
  document.querySelector("[name=map]").add(new Option(trial.book.name, key));
let s =
  road?.s ??
  board.start(
    Number(params.get("hero")),
    (board.waves ?? [1, 4, 6]).includes(start) ? start : 1,
  );
for (const h of document.querySelectorAll("h1,dialog:first-of-type h2"))
  h.textContent = maps[s.map].name;
for (const el of document.querySelectorAll(
  "#coastHelp, #hearthHelp, #dyeHelp, #marketHelp",
))
  el.textContent = waveText(s, el.textContent);
document.title = maps[s.map].name + " · Emberwatch";
let player = road?.player ?? s.players[0];
const hero = heroes[player.hero];
let ctx,
  audio,
  accent,
  muted = localStorage.emberMuted === "yes";
const volume = Number(localStorage.volume ?? 0.52);
function sound(kind, event) {
  if (kind.startsWith("board-")) accent?.(kind.slice(6));
  else audio?.play(kind, event, player);
}
const music = musicDeck(show);
music.muted = muted;
$("sound").textContent = muted ? "Muted" : "Sound";
function unlock() {
  music.switchTo(mood(s), id);
  if (ctx || !window.AudioContext) return;
  ctx = new AudioContext();
  audio = combatAudio(ctx, () => (muted ? 0 : volume));
  soundtrack(
    ctx,
    () => (mood(s) === 3 ? 2 : s.phase === "Battle" ? 1 : 0),
    () =>
      !muted && !music.custom && !document.hidden && !menu.open
        ? music.volume
        : 0,
  );
  accent = boardAudio(ctx, audio.effects);
}
for (const event of ["pointerdown", "keydown"])
  window.addEventListener(event, unlock, { once: true });
const view = createView(
  $("game"),
  s.map,
  sound,
  board.scene,
  core ? undefined : id,
);
const display = trialDisplay(id, html, sound);
import { fieldInspect } from "./field-inspect.js";
import { voice } from "./watch-voices.js";
import { guardOrder } from "./road-guard.js";
import { infusionHint, infusions } from "./infusion.js";
import { arts } from "./arts.js";
import { load, save } from "./road-save.js";
let artKey, artSeen;
$("artInfo").onclick = () => {
  artSeen = true;
  save(artKey, true);
};
const canvas = view.canvas;
const inspectField = fieldInspect(canvas);
const menu = document.querySelector("dialog");
const keys = new Set();
let rallying = false;
let zoom = 1,
  speed = 1,
  auto = localStorage.emberAuto !== "off",
  fire = false,
  walkTo = null,
  selected = null,
  moving = null,
  choice = -1,
  heading = 0,
  drag = null,
  pointer = null,
  priorSolo = null,
  point = { x: 0, z: 0 },
  toastTimer;

function show(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 2300);
}
function clear() {
  rallying = false;
  choice = -1;
  selected = moving = drag = null;
  fire = false;
}
function effects() {
  for (const event of s.fx) view.fx(event, s);
  s.fx = [];
}
function action(op, props = {}) {
  const why = road
    ? road.action({ op, ...props })
    : act(s, player, { op, ...props });
  if (op === "retry" && !road.online && !why) {
    priorSolo = null;
    player = road.player;
    clear();
    menu.close();
  }
  effects();
  if (typeof why === "string") {
    show(waveText(s, why));
    return false;
  }
  return true;
}
function build(k, b = null) {
  if (!$("draft").hidden) return show("Choose a power first");
  clear();
  moving = b;
  choice = k;
  heading = b?.heading ?? 0;
}
function pace(next) {
  speed = next;
  view.setSpeed(speed);
  $("speed").textContent = speed + "×";
}
function ready() {
  if (s.phase !== "Build") return;
  if (!$("draft").hidden) return show("Choose a power first");
  $("toast").hidden = true;
  clear();
  action("ready");
  if (changing(s) && zoom > 1) focus(1);
  sound("wave");
}
function cameraHint() {
  const label = hint(
    zoom === 1
      ? "Adventure view [V] · Follow [X]"
      : "Commander view [V] · Follow [X]",
  );
  $("zoom").textContent = hint(zoom === 1 ? "Adventure [V]" : "Overview [V]");
  $("zoom").title = label;
  $("zoom").setAttribute("aria-label", label);
}
function focus(next) {
  zoom = Math.min(maxZoom(maps[s.map]), Math.max(1, next));
  view.zoom(zoom, true);
  cameraHint();
}
let cleared = 0,
  clean = 0,
  streak = 0,
  best = 0;
function recap() {
  const { wave, lost } = s.lastWave;
  const damage = s.watch.damage;
  cleared++;
  if (damage) streak = 0;
  else {
    clean++;
    streak++;
    best = Math.max(best, streak);
  }
  const result = damage
    ? `${damage} HP lost`
    : streak > 1
      ? `${streak} waves without a breach`
      : "No breaches";
  return `Wave ${waveNumber(s, wave)} clear · ${result}${lost ? " · " + lost + (lost === 1 ? " defense lost" : " defenses lost") : ""}`;
}
import { fanfare } from "./finale.js";
let celebrating = null;
function celebrate() {
  keys.clear();
  walkTo = drag = null;
  fire = false;
  const reduced =
    view.effectStats().reduced ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("hud").hidden = true;
  if (!muted) fanfare(ctx, audio?.effects);
  if (menu.open) menu.close();
  if (reduced) {
    pause();
    return;
  }
  celebrating = { start: performance.now(), zoom: view.frame().zoom };
  view.follow();
  view.setSpeed(0.74);
  $("game").classList.add("salute");
}
function pause() {
  if (celebrating) return;
  menu.classList.toggle("won", !!road && s.phase === "Victory");
  keys.clear();
  fire = false;
  walkTo = drag = null;
  controls.showPanel();
  const done = ["Defeat", "Victory"].includes(s.phase);
  $("resume").hidden = done;
  $("record").textContent = cleared
    ? `${clean} / ${cleared} cleared without a breach · Best streak ${best} · Hero damage ${Math.round((s.heroDamage * 100) / Math.max(1, s.heroDamage + s.defenseDamage))}%`
    : "";
  $("record").hidden = !cleared;
  $("rules").textContent = [
    objectiveRule(maps[s.map], id),
    opportunity(id, s.wave),
  ]
    .filter(Boolean)
    .join(" · ");
  $("result").textContent =
    s.phase === "Defeat"
      ? defeatReason(s, id)
      : done
        ? s.phase + " · Wave " + waveNumber(s) + " · " + s.kills + " defeated"
        : road?.online
          ? "Party · Combat continues"
          : road
            ? "Paused"
            : "Paused · Solo map test";
  if (!menu.open) menu.showModal();
  if (s.phase === "Victory") {
    ctx?.resume();
    audio?.visibility(false);
    if (road?.receipt?.drop.wave === s.wave)
      sound("reward", { rarity: road.receipt.item.rarity });
    else if (s.realm?.kind === "long")
      sound("reward", { rarity: s.realm.stage === 4 ? 4 : 2 });
    return;
  }
  audio?.visibility(true);
  ctx?.suspend();
}
menu.oncancel = (e) => {
  if ($("resume").hidden) e.preventDefault();
};
menu.onclose = () => {
  ctx?.resume();
  audio?.visibility(false);
};
import { keyOf, editKeys, label, hint } from "./bindings.js";
$("keysMenu").onclick = editKeys;
function keyHints() {
  $("scoutWave").textContent = hint("Scout [N]");
  $("speed").title = hint("Double speed [P]");
  cameraHint();
  $("movementHelp").textContent =
    `Move with ${["w", "a", "s", "d"].map(label).join("")} or arrow keys. Hold left click to fire. ${label("shift")} toggles auto-attack and ${label(" ")} dashes. ${label("f")} pings at the cursor. Press ${label("v")} to switch between Commander and Adventure views. Scroll to zoom, middle-drag to pan, ${label("x")} to follow your hero.${road?.online ? "" : " " + label("p") + " toggles double speed."}`;
}
keyHints();
window.addEventListener("emberbindings", keyHints);
$("resume").onclick = () => menu.close();
$("menu").onclick = $("partyLine").onclick = pause;
const controls = roadHud(road, action, html, id);
$("approaches").onclick = (e) => {
  const b = e.target.closest("[data-gate]");
  if (b) openScout(Number(b.dataset.gate));
};
$("scoutWave").onclick = () => openScout();
function openScout(gate) {
  keys.clear();
  fire = false;
  controls.scout(s, player, gate);
}
$("closeScout").onclick = () => $("scouting").close();
$("art").onclick = () => action("art");
$("auto").onclick = () => {
  auto = !auto;
  localStorage.emberAuto = auto ? "on" : "off";
};
$("sound").onclick = () => {
  music.muted = muted = !muted;
  localStorage.emberMuted = muted ? "yes" : "no";
  audio?.refresh();
  $("sound").textContent = muted ? "Muted" : "Sound";
};
$("speed").onclick = () => pace(3 - speed);
$("zoom").onclick = () => focus(zoom === 1 ? battleZoom(maps[s.map]) : 1);
// Use a stationary touch target. A button attached to the retreating
// Collector can move out from under a finger between press and release.
$("go").onclick = () => (s.collector?.loot ? interact() : ready());
$("skill").onclick = () => action("burst");
$("dash").onclick = () => action("dash");
const form = document.querySelector("form");
heroes.forEach((h, i) =>
  form.elements.hero.add(new Option(h.name, i, false, i === player.hero)),
);
form.elements.map.value = id;
form.elements.map.onchange = () => {
  const { names, waves = [1, 4, 6], ambush } = boards[form.elements.map.value];
  form.elements.wave.replaceChildren(
    ...waves.map((w, i) => {
      const title = ambush
        ? w === 5 || w === 7
          ? ambush
          : names[[1, 4, 6].indexOf(w)]
        : (names[i] ?? names.at(-1));
      return new Option("Wave " + w + " · " + title, w);
    }),
  );
};
if (!core) form.elements.map.onchange();
form.elements.wave.value = String(s.wave);
$("rack").innerHTML = hero.kit
  .map(
    (k, i) =>
      `<button data-type="${k}"><b>${i + 1}</b>${emblem(k)}${towers[k].short}<small>${i === 0 ? "Start here" : towerRole(k)}</small><span>● ${towers[k].price}</span></button>`,
  )
  .join("");
$("rack").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) build(+b.dataset.type);
};
$("inspect").onclick = (e) => {
  const b = e.target.closest("button");
  const op = b?.dataset.op;
  if (op === "cancel") return clear();
  if (!b || !selected || e.detail > 1) return;
  if (op === "infuse")
    return action(op, {
      id: selected.id,
      from: selected.element || 0,
      element: +b.dataset.element,
    });
  if (op === "rally") {
    rallying = !rallying;
    return;
  }
  if (op === "priority")
    return action("priority", { id: selected.id, mode: +b.dataset.mode });
  if (op === "move") return build(selected.type, selected);
  if (
    action(op, {
      id: selected.id,
      fromLevel: selected.level,
      fromBranch: selected.branch,
      branch: +b.dataset.branch || undefined,
    }) &&
    op === "sell"
  )
    clear();
};
$("reserve").onclick = (e) => {
  const b = s.hand.find(
    (t) => t.id === +e.target.closest("button")?.dataset.id,
  );
  if (b) build(b.type, b);
};
$("operate").onclick = () => interact(true);
function interact(tap = false, target) {
  if (coastal) {
    const aim =
      target ??
      (tap && (id === "palace" || id === "fair")
        ? player
        : tap
          ? (s.enemies.find((e) => e.type === 3) ??
            s.enemies
              .slice()
              .sort((a, b) => distance(a, player) - distance(b, player))[0])
          : point);
    if (road) return action("operate", { x: aim?.x, z: aim?.z });
    const error = useCoast(s, aim);
    if (error) return show(error);
    sound(
      id === "hill" || id === "fair"
        ? "board-toll"
        : id === "yard"
          ? "board-strain"
          : "board-snap",
    );
    effects();
    return;
  }
  if (road) {
    if (action("operate", point)) {
      walkTo = null;
      sound("board-snap");
    }
    return;
  }
  if (paired) {
    const reason = twin ? rideRope(s, player) : cutScreen(s, player);
    if (reason) return show(reason);
    walkTo = null;
    sound(twin ? "board-strain" : "board-snap");
    effects();
    return;
  }
  if (market) {
    const error = intercept(s, player);
    if (error) return show(error);
    sound("board-snap");
    show("Tower recovered · Place it from Rescued");
    effects();
    return;
  }
  const reason = pond
    ? operatePond(s, player)
    : kiln
      ? stoke(s, player)
      : cutRope(s, player);
  if (reason) show(reason);
  else {
    show(
      pond
        ? s.wave <= 3
          ? "Sails armed · 12s from the first strike"
          : "Church braced · C delayed 8s"
        : kiln
          ? "East kiln lit · +30% fire rate"
          : "Rope cut · one skiff held for 8s",
    );
    sound("bell");
  }
}
$("places").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (id === "pans") {
    if (road) return action("dike", { index: +b.textContent - 1 });
    const error = switchDike(s, +b.textContent - 1);
    if (error) show(error);
    else {
      sound("board-snap");
      labels(maps[s.map]);
    }
  } else if (id === "palace")
    interact(false, { x: b.textContent === "Seal W" ? -1 : 1, z: 0 });
  else if (id === "fair") {
    const [x, z] = board.book.stages[1].paths.find(
      (v) => v.gate === b.textContent,
    ).path[0];
    interact(false, { x, z });
  } else interact();
};
let toggleOnRelease = false;
window.addEventListener(
  "pointerdown",
  () => {
    toggleOnRelease = false;
  },
  true,
);
window.addEventListener("keydown", (e) => {
  if (celebrating) {
    if (e.key === "Escape" || e.key === "Enter") celebrating.start = -5000;
    return;
  }
  if (
    $("scouting").open &&
    keyOf(e) === "n" &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey
  ) {
    e.preventDefault();
    $("scouting").close();
    return;
  }
  if (
    $("bindings")?.open ||
    s.realm?.lobby ||
    menu.open ||
    $("scouting").open ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey
  )
    return;
  const k = keyOf(e);
  if (!$("draft").hidden && k !== "escape" && k !== "n") return;
  if (k === " " || e.key === " " || k.startsWith("arrow")) e.preventDefault();
  if (e.repeat) return;
  if (
    ![
      "shift",
      "w",
      "a",
      "s",
      "d",
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
    ].includes(k)
  )
    toggleOnRelease = false;
  keys.add(k);
  if (k === "escape") {
    e.preventDefault();
    if (choice >= 0 || selected || drag || rallying) clear();
    else pause();
  } else if (k === "g") ready();
  else if (k === "n") $("scoutWave").click();
  else if (k === "b") action("art");
  else if (k === "f") action("pingMap", point);
  else if (k === "e") interact();
  else if (k === "q") action("burst", player.hero === 2 ? point : {});
  else if (k === " ") action("dash");
  else if (k === "shift") toggleOnRelease = !fire && !drag;
  else if (k === "p" && !road?.online) $("speed").click();
  else if (k === "x") view.follow();
  else if (k === "v") $("zoom").click();
  else if (k === "t") $("inspect").querySelector("[data-op=priority]")?.click();
  else if (/^[1-5]$/.test(k)) build(hero.kit[Number(k) - 1]);
});
window.addEventListener("keyup", (e) => {
  const k = keyOf(e);
  keys.delete(k);
  if (k === "shift" && toggleOnRelease) {
    toggleOnRelease = false;
    if (!menu.open && !$("scouting").open && !s.realm?.lobby) $("auto").click();
  }
});
window.addEventListener("blur", () => {
  toggleOnRelease = false;
  keys.clear();
  fire = false;
  drag = null;
  walkTo = null;
});
document.addEventListener("visibilitychange", () => {
  if (
    document.hidden &&
    !s.realm?.lobby &&
    !menu.open &&
    !road?.online &&
    !$("scouting").open
  )
    pause();
});
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onwheel = (e) => {
  e.preventDefault();
  pointer = { x: e.clientX, y: e.clientY };
  focus(zoom + (e.deltaY < 0 ? 0.35 : -0.35));
};
function pick(e) {
  pointer = e.pointerType === "touch" ? null : { x: e.clientX, y: e.clientY };
  return view.pick(e.clientX, e.clientY);
}
function freePointer() {
  return drag?.pan || (drag && choice >= 0) ? null : pointer;
}
canvas.onpointerdown = (e) => {
  if (!$("draft").hidden) return;
  if (drag || e.button === 2) return clear();
  canvas.setPointerCapture(e.pointerId);
  const anchor = (point = pick(e));
  if (rallying && selected) {
    if (action("rally", { ...anchor, id: selected.id })) rallying = false;
    return;
  }
  const near = s.builds.find(
    (b) =>
      distance(b, anchor) <
      Math.max(1.25, (view.frame().halfWidth * 22) / innerWidth),
  );
  drag = {
    anchor,
    x: e.clientX,
    y: e.clientY,
    frame: view.frame(),
    pan: e.button === 1,
  };
  if (drag.pan || choice >= 0) return;
  if (
    id === "light" &&
    s.enemies.some((e) => e.type === 3 && distance(e, point) < 5)
  ) {
    interact();
    drag = null;
    return;
  }
  selected = near || null;
  if (selected) drag.anchor = selected;
  if (!selected) {
    if (e.pointerType === "touch") walkTo = anchor;
    else fire = true;
  }
};
canvas.onpointermove = (e) => {
  point = pick(e);
  if (!drag) return;
  if (drag.pan) {
    const at = dragPosition(
      drag.frame,
      e.clientX - drag.x,
      e.clientY - drag.y,
      innerWidth,
      innerHeight,
    );
    view.pan(at.x, at.z);
    return;
  }
  if (
    selected &&
    !directional(selected.type) &&
    (s.scrambleUntil || (market && canBait(s))) &&
    distance(point, drag.anchor) > 1.6
  ) {
    moving = selected;
    choice = moving.type;
    selected = null;
    drag.carry = true;
    heading = moving.heading;
  }
  if (drag.carry) return;
  if (
    Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4 &&
    distance(point, drag.anchor) > 0.45
  ) {
    drag.turned = true;
    heading = Math.atan2(point.x - drag.anchor.x, point.z - drag.anchor.z);
  }
  if (choice >= 0) point = drag.anchor;
};
canvas.onpointercancel = () => {
  drag = null;
  fire = false;
};
canvas.onpointerup = (e) => {
  fire = false;
  if (!drag) return;
  const { turned, pan } = drag,
    anchor = drag.carry ? pick(e) : drag.anchor;
  drag = null;
  if (pan || e.button !== 0) return;
  if (choice < 0) {
    if (selected && turned && directional(selected.type))
      action("rotate", { id: selected.id, heading });
    return;
  }
  const target = {
    x: anchor.x,
    z: anchor.z,
    heading,
    type: choice,
    id: moving?.id,
  };
  if (moving && s.hand.includes(moving)) {
    const why = road
      ? road.action({ op: "return", ...target })
      : returnTower(s, player, moving, target, heading);
    if (why) return show(why);
  } else if (!action(moving ? "move" : "place", target)) return;
  sound("click");
  clear();
};
function step() {
  const previous = s.map,
    phase = s.phase;
  let x =
      +(keys.has("d") || keys.has("arrowright")) -
      (keys.has("a") || keys.has("arrowleft")),
    z =
      +(keys.has("s") || keys.has("arrowdown")) -
      (keys.has("w") || keys.has("arrowup"));
  if (stick) {
    x = stick.x;
    z = stick.z;
  }
  if (x || z || (walkTo && distance(player, walkTo) < 0.35)) walkTo = null;
  if (walkTo) {
    x = walkTo.x - player.x;
    z = walkTo.z - player.z;
  }
  const input = {
    x,
    z,
    fire: fire || (auto && s.phase === "Battle"),
    auto: !fire,
    ax: point.x,
    az: point.z,
  };
  if (s.realm?.lobby) return;
  if (!road?.online && zoom > 1)
    priorSolo = { player, x: player.x, z: player.z, dead: player.dead };
  else priorSolo = null;
  if (road) road.step(input);
  else tick(s, { 1: input }, 0.05);
  if (!road?.online) afterStep(previous, phase);
}
function afterStep(previous, phase) {
  effects();
  const mouth = s.round?.plan.eruption;
  if (mouth && s.phase === "Battle") {
    const cue = eruptionSound(mouth, s.time);
    if (cue) sound("board-" + cue);
  }
  if (s.phase === "Battle" && changing(s)) {
    const tick = Math.round(s.time * 20);
    if (coastal) {
      const m = maps[s.map],
        time = boardClock(s, m);
      for (const [at, kind] of board.book.beats)
        if (at > m.stage * 8 && Math.round(time * 20) === Math.round(at * 20))
          sound("board-" + kind);
    } else if (twin) {
      if (s.wave === 4 && [27, 60].includes(tick)) sound("board-crack");
      if (s.wave === 4 && tick === 90) sound("board-break");
      if (s.wave === 6 && tick === 50) sound("board-surge");
    } else if (dye) {
      if (tick === 9) sound("board-spark");
      if ([80, 160, 240, 320].includes(tick)) sound("board-fire");
    } else if (market) {
      if (tick === 20 * lockAt) sound("board-toll");
      if (tick === 20 * runAt) sound("board-strain");
      if (tick === 136 || tick === 148) sound("board-crack");
    } else if (pond) {
      if (s.wave === 4) {
        if (tick === 32) sound("board-groan");
        if (tick === 60 || tick === 76) sound("board-crack");
        if (tick === Math.round(rupture * 20)) sound("board-breach");
        if (tick === Math.round(impact * 20)) sound("board-bridge");
        if (tick === 134) sound("board-wash");
      } else if (tick === 110) sound("board-toll");
    } else if (kiln) {
      if (tick === 104) sound(s.wave === 4 ? "board-pressure" : "board-quench");
    } else {
      if (s.wave === 6 && tick === 40) sound("board-strain");
      if (s.wave === 6 && tick === 70) sound("board-snap");
      if (tick === 104) sound("board-surge");
    }
  }
  if (s.map !== previous) {
    if (road && s.phase === "Battle" && s.wave === 4 && $("toast").hidden)
      show(hero.name + " · " + voice(s, player, 1));
    if (pond && s.wave === 6) sound("board-toll");
    if (paired || coastal) sound("board-toll");
    else if (market) sound("board-break");
    else if (!pond)
      sound(
        kiln
          ? s.wave === 4
            ? "board-burst"
            : "board-cool"
          : s.wave === 4
            ? "board-break"
            : "board-ground",
      );
    sound("wave");
    if (selected && s.hand.includes(selected)) clear();

    walkTo = drag = null;
    pace(1);
  }
  if (ctx) music.switchTo(mood(s), id);
  if (phase !== s.phase && s.phase !== "Battle") {
    $("scouting").close();
    if (phase === "Defeat" && s.phase === "Build") {
      clear();
      menu.close();
      return;
    }
    pace(1);
    clear();
    const summary = s.phase !== "Defeat" && s.lastWave ? recap() : s.phase;
    if (s.phase === "Build") {
      sound("reward", { rarity: road?.receipt?.item.rarity ?? 0 });
      show(road?.loot && !road.online ? summary + " · " + road.loot : summary);
    } else if (road && s.phase === "Victory") celebrate();
    else pause();
  }
  if (selected && !s.builds.includes(selected)) clear();
  if (
    moving &&
    !s.hand.includes(moving) &&
    (!s.builds.includes(moving) ||
      (s.phase === "Battle" && !s.scrambleUntil && !(market && canBait(s))))
  )
    clear();
}
const cache = {};
function html(id, content) {
  if (["skill", "auto", "dash", "go", "art", "operate", "warning"].includes(id))
    content = hint(content);
  if (cache[id] !== content) {
    $(id).innerHTML = content;
    cache[id] = content;
    $(id).toggleAttribute("hidden", !content);
  }
}
function labels(map) {
  if (core || choice >= 0) return html("places", "");
  const f = view.frame();
  const labels = [];
  const add = (text, x, z, kind = "", button = false) => {
    const a = 50 + (50 * (x - f.x)) / f.halfWidth,
      b = 50 + (50 * (z - f.z)) / f.halfDepth;
    if (a < 5 || a > 95 || b < 9 || b > 91) return;
    const tag = button ? "button" : "span";
    labels.push(
      `<${tag} class="${kind}" style="left:${a.toFixed(2)}%;top:${b.toFixed(2)}%">${text}</${tag}>`,
    );
  };
  const build = s.phase === "Build",
    warn = changing(s);
  function promptAt(name, point, radius, z, battleOnly = false) {
    const gap = Math.max(0, Math.ceil(distance(player, point) - radius));
    const enabled = !player.dead && !gap && (!battleOnly || !build);
    const suffix = gap
      ? ` · ${gap} away`
      : battleOnly && build
        ? " · in battle"
        : enabled
          ? " [E]"
          : "";
    add(name + suffix, point.x, z, "", enabled);
  }
  if (coastal) {
    if (id === "fair") {
      const dark = blackout(s);
      $("game").classList.toggle(
        "flicker",
        s.wave === 4 &&
          s.phase === "Battle" &&
          ((s.time >= 0.4 && s.time < 0.64) ||
            (s.time >= 1.2 && s.time < 1.45)),
      );
      const line = (path) =>
        path
          .map(([x, z]) =>
            [
              50 + (50 * (x - f.x)) / f.halfWidth,
              50 + (50 * (z - f.z)) / f.halfDepth,
            ].join(","),
          )
          .join(" ");
      const routes =
        dark && s.lantern
          ? board.book.stages[1].paths.filter(
              (v) => v.gate === s.lantern || (!v.gate && s.lantern === "A"),
            )
          : [];
      html(
        "nightfall",
        dark
          ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${routes.map((v) => `<polyline points="${line(v.path)}"/>`).join("")}</svg>`
          : "",
      );
    }
    coastLabels(s, map, add, choice >= 0, f.slope);
    return html("places", labels.join(""));
  }
  if (paired) {
    if (!build && (warn || s.scrambleUntil))
      for (const [
        i,
        {
          start: [x, z],
        },
      ] of map.entrances.slice(0, 3).entries())
        add((twin ? ["W", "E", "N"] : ["A", "B", "C"])[i], x * 0.91, z * 0.83);
    for (const [i, site] of map.sites.entries()) {
      const { x, z } = site.point;
      if (build || s[site.key] < 1000)
        add(
          (twin ? ["West", "East"] : ["North", "South"])[i] +
            " · " +
            Math.ceil(s[site.key]),
          x,
          z + 5.2,
          i ? "new" : "",
        );
    }
    if (twin && choice < 0 && !player.ride) {
      for (const post of ropes)
        if (Math.sign(player.x) === Math.sign(post.x)) {
          const near = distance(player, post) < 6.5;
          if (near || build)
            add(near ? "Ride [E]" : "Rope", post.x, post.z + 4, "new", near);
        }
    }
    if (dye && choice < 0 && s.cutWave !== s.wave) {
      const rack = nextScreen(s, player);
      if (rack) add("Cut [E]", rack.x, rack.z - 6, "new", true);
    }
    return html("places", labels.join(""));
  }
  if (market) {
    if (!build && (warn || s.scrambleUntil)) {
      for (const [i, [[x, z]]] of map.paths.entries()) {
        if (i >= 4 + map.stage + Number(warn)) break;
        add(gates[i], x * 0.94, z * 0.95, i >= 4 ? "new" : "");
      }
    }
    return html("places", labels.join(""));
  }
  if (pond) {
    if (build || warn || s.scrambleUntil) {
      if (!build) add("A · West", -54, -24);
      if (!build) add("B · Forest", -13, innerHeight < 540 ? -27 : -34);
      if (build && !map.stage) add("Island +4", -8, -5);
      if (map.stage) add("A · Crossing", -17, -14, "new");
      if (map.stage === 1) add("Drowned church", 5, 16, "new");
      if (map.stage === 0 && (build || s.time < 3))
        add("Old dam", 39, 13, "new");
    }
    if (s.wave <= 3) {
      if (sailsOn(s))
        add(
          "Swatting · " + seconds(s.sailEnd - s.time) + "s",
          winch.x,
          winch.z - 6,
          "new",
        );
      else if (s.sailWave === s.wave && !s.sailEnd)
        add("Sails armed", winch.x, winch.z - 6, "new");
      else if (s.sailWave !== s.wave)
        promptAt("Turn sails", winch, 5, winch.z - 6, true);
    }
    if (map.stage === 2) {
      if (shut(s))
        add("Braced · " + seconds(s.doorEnd - s.time) + "s", door.x, 17, "new");
      else if (s.doorWave !== s.wave) promptAt("Brace", door, 5, 17, true);
    }
    return html("places", labels.join(""));
  }
  if (kiln) {
    if (build || warn || s.scrambleUntil) {
      if (!build) add("A · Clay", -50, -32);
      if (!build) add("B · Fuel", -50, 2);
      if (!build) add("C · Bricks", 1, 31);
      if (map.stage === 0 && s.time < 5) add("Cracked · +55%", -11, -1, "new");
      if (map.stage === 1) add("B + C · Merged", 21, 25, "new");
      if (map.stage === 2) add("B · 45% faster", 11, 1, "new");
      if (build && choice < 0 && !selected) {
        add("Fire rate +30%", -26, -21);
        add("Terrace +2", 42, -8);
      }
    }
    if (!s.stoked) promptAt("Stoke", stoker, 4, stoker.z + 3);
    return html("places", labels.join(""));
  }
  if (build || warn || s.scrambleUntil) {
    if (!build) add("A · West pier", -43, -10);
    if (!map.stage && (build || !warn)) add("Eel marsh", -18, -27);
    if (map.stage === 1) add("New landing", 17, -29, "new");
    if (warn && map.stage === 0 && s.time < 5)
      add("Future shore", -22, -16, "new");
    if (warn && map.stage === 1) add("Ferry approach", 9, 25, "new");
    if (!build && map.stage === 2) add("C · Ferry", 5, 24, "new");
    if (!build || map.stage !== 2)
      add(
        map.stage === 2 ? "B · South pier" : "Empty landing",
        map.stage === 2 ? 46 : 37,
        map.stage === 2 ? 29 : 27,
        map.stage === 2 ? "new" : "",
      );
    if (build && choice < 0 && !selected)
      add("Orchard Hill  +" + map.hillBonus, 0, -6);
  }
  if ([4, 5].includes(s.wave) && !build && s.cutWave !== s.wave) {
    const boat =
      s.enemies.some(
        (e) => e.route === 2 && e.hp > 0 && e.x < landing[0] - 2,
      ) ||
      s.round?.plan.queue
        .slice(s.round.plan.total - s.left)
        .some((e) => e.route === 2);
    if (boat) promptAt("Cut rope", mooring, 4, mooring.z + 3);
  }
  html("places", labels.join(""));
}
const seconds = (t) => Math.max(0, Math.ceil(t - 1e-7));
function countryNotice(map, build, free) {
  const q = twin && fork(s);
  if (q && q.delay <= 8)
    return (
      "North → " +
      (q.route === 2 ? "West" : "East") +
      " · " +
      seconds(q.delay) +
      "s<small>Ride to redirect" +
      (free ? " · " + seconds(s.scrambleUntil - s.time) + "s free moves" : "") +
      "</small>"
    );

  if (free)
    return (
      map.name +
      " · " +
      seconds(s.scrambleUntil - s.time) +
      "s free moves<small>" +
      (dye
        ? "The cloth is gone · Long shots open"
        : map.stage === 1
          ? "The north road is shorter"
          : "Rafts arrive · Breaches can cross over") +
      "</small>"
    );
  if (changing(s))
    return (
      (dye
        ? "The cloth burns"
        : s.wave === 4
          ? "Cliff collapse"
          : "The stream floods") +
      "<small>" +
      (build ? "Wave " + s.wave + " · " : "") +
      seconds(map.changeTime - (build ? 0 : s.time)) +
      "s to change · 12s free moves</small>"
    );
  if (build)
    return twin
      ? (map.stage === 2
          ? "A leak can cross to the other crystal"
          : "Guard both crystals") +
          "<small>North goes opposite you · Ride at a gold post [E]</small>"
      : map.stage
        ? "Long shots open · Protect both yards"
        : "Cloth hides enemies · Scout within 9<small>Cut one rack per wave [E] · Fire on wave 5</small>";
  if (twin) {
    if (s.forkUntil > s.time)
      return "North committed → " + (s.forkTarget === 2 ? "West" : "East");
  }
  return "";
}
function marketNotice(map, build, free) {
  const m = s.collector;
  if (changing(s)) {
    const a = m || mark(s),
      b = s.builds.find((b) => b.id === a.id);
    const label = b
      ? towers[b.type].short + " · " + b.spent + " gold"
      : "Crystal road";
    if (m)
      return (
        "Charge locked · " +
        label +
        "<small>Catch him inside the gold ring</small>"
      );
    return (
      "Rent Collector → " +
      label +
      "<small>" +
      (build
        ? "Move or sell to steer him"
        : "Move or sell · " + seconds(lockAt - s.time) + "s to lock") +
      " · Highest spend first</small>"
    );
  }
  if (free) {
    const remaining = seconds(s.scrambleUntil - s.time);
    return (
      (m?.loot
        ? "Chase him · E inside the ring"
        : m?.caught && s.hand.length
          ? "Tower recovered · Redeploy from Rescued"
          : "New street from " + gates[3 + map.stage]) +
      "<small>" +
      remaining +
      "s free moves" +
      (s.repaired ? " · Crystal +" + s.repaired : "") +
      "</small>"
    );
  }
  if (s.held) return towers[s.held.type].short + " returns after this wave";
  if (!build) return "";
  return [
    "",
    "Four streets · Gold roofs give +4 reach",
    "Watch for runners from opposite streets",
    "Wave 4 · He targets your most expensive tower",
    "",
    "Wave 6 · Steer the second charge",
    "",
    "Armored columns and demolition crews",
    "Closing bell · Guard both breaches",
  ][s.wave];
}
function hud() {
  const map = s.board ?? maps[s.map],
    build = s.phase === "Build",
    free = s.scrambleUntil > s.time;
  const canMove = free || build || (market && canBait(s));
  controls.update(s, player);
  html(
    "stage",
    core
      ? "Stronghold"
      : market
        ? waveNames[s.wave - 1]
        : stageNames[map.stage],
  );
  html(
    "wave",
    s.realm?.kind === "long"
      ? `Act ${s.realm.stage + 1} · Wave ${s.wave} · ${s.realm.turn + 1}/${s.realm.waves.length}`
      : `${s.phase} · ${waveNumber(s)} / ${s.realm?.waves.length ?? 8}`,
  );
  html(
    "economy",
    `${crystal}${coastal || core ? map.sites.map((v) => `<div style="color:${v.color}">${s[v.key] || "–"}<small>${v.number ? "Crystal " + v.number : v.name || "Crystal"}</small></div>`).join("") : `<div>${Math.ceil(s.hp)}${paired ? "" : " / 1000"}<small>${twin ? "West" : dye ? "North" : "Crystal"}</small></div>${paired ? `<div style="color:#ffbce5">${Math.ceil(s.spire)}<small>${twin ? "East" : "South"}</small></div>` : ""}`}<div><strong>${goldOf(s, player)}</strong><small>Gold</small></div><div>${road?.online ? slotInfo(s, player, limit(s)).open : s.builds.length + s.hand.length + Number(!!(s.collector?.loot || s.held))} / ${s.realm?.cap ?? map.capacity}<small>${road?.online ? "Open / team" : "Slots"}</small></div>`,
  );
  const tip = pond
    ? map.stage === 1
      ? "Move defenses onto the lakebed"
      : "C is inside · Brace the church doors"
    : kiln
      ? map.stage === 1
        ? s.time < changeAt + flowSeconds
          ? "Slag advancing · Drag towers south"
          : "Defend B and C together"
        : "Build on glass · Intercept B early"
      : map.stage === 1
        ? "Drag towers to the new landing"
        : "Drag towers to cover A, B and C";
  const what = pond
    ? map.stage === 1
      ? "The bell tolls · C opens inside the lake"
      : s.time >= impact
        ? "Bridge gone · Lake draining"
        : s.time >= rupture
          ? "Dam burst · Bridge in danger"
          : s.time > 2
            ? "Timbers splitting · Watch the bridge"
            : "Dam failing · A will cross the lake"
    : kiln
      ? map.stage === 0
        ? "Great Kiln rupturing · B joins C"
        : "Slag cooling · B takes the fast road"
      : map.stage === 0
        ? s.time > 4
          ? "High water · Marsh road closing"
          : "Marsh road closing · Boats arrive north"
        : s.time >= 3.5
          ? "Ferry loose · Watch the south bank"
          : s.time >= 2
            ? "Mooring under strain · South pier opens"
            : "Ferry grounding · South pier opens";
  const opening = pond && s.wave === 4 ? "to lakebed" : "to change";
  let notice = core
    ? build && s.wave === 1 && !s.builds.length
      ? "Open with " +
        towers[hero.kit[0]].short +
        " near each crystal · Scout [N]"
      : ""
    : coastal
      ? coastNotice(s, map)
      : paired
        ? countryNotice(map, build, free)
        : market
          ? marketNotice(map, build, free)
          : free
            ? `${stageNames[map.stage]} · Free moves for ${seconds(s.scrambleUntil - s.time)}s<small>${tip}${s.repaired ? " · Crystal +" + s.repaired : ""}</small>`
            : changing(s)
              ? what +
                `<small>${build ? "8s after wave start" : seconds(changeAt - s.time) + "s " + opening} · 12s of free moves</small>`
              : build && [1, 2, 3, 5].includes(s.wave)
                ? pond
                  ? [
                      "",
                      "Pink flight paths · Turn the sails near the mill",
                      "The dam is leaking · Watch the old bridge",
                      "Wave 4 · The dam will break",
                      "",
                      "Wave 6 · The church doors open",
                    ][s.wave]
                  : kiln
                    ? [
                        "",
                        "Build in the glow for faster attacks",
                        "The Great Kiln is cracking",
                        "Wave 4 · Escape the slag",
                        "",
                        "Wave 6 · B crosses the glass",
                      ][s.wave]
                    : [
                        "",
                        "Two roads meet at the fish arch",
                        "The river is rising near Eel Marsh",
                        "Wave 4 · The marsh road floods",
                        "",
                        "Wave 6 · The ferry runs aground",
                      ][s.wave]
                : "";
  if (build) {
    if (twin && road?.online)
      notice +=
        "<small>North targets the bank opposite " +
        s.players[0].name +
        "</small>";
    if (id === "thaw" && changing(s))
      notice =
        (s.poles?.[map.stage + 1]
          ? "Steering " + s.poles[map.stage + 1]
          : "Stand by your strongest towers · Pole [E] before the split") +
        "<small>Steered defenses get 35 seconds of frost</small>";
    const order = guardOrder(s);
    if (order) notice += `<small>${order}. See Scout [N] for shields.</small>`;
    const rule = s.wave === 1 ? objectiveRule(map, id) : "";
    if (s.wave === 8) {
      if (core && s.campaign) {
        const tip =
          id === "keep"
            ? (s.players.length > 1 ? "Everyone must leave" : "Leave") +
              " the marked circle before impact so towers can hit the King."
            : encounters[s.map].tip;
        notice = tip + (notice ? `<small>${notice}</small>` : "");
      }
      notice =
        `Boss · ${patrons[s.realm?.patron]?.[0] ?? map.boss}` +
        (notice ? `<small>${notice}</small>` : "");
    }
    if (rule) notice += `<small>${rule}</small>`;
  }
  if (
    build &&
    s.wave === 1 &&
    !s.builds.length &&
    road &&
    !s.realm.lobby &&
    $("draft").hidden
  ) {
    if (!core)
      notice += `<small>Open with ${towers[hero.kit[0]].short} · Scout [N]</small>`;
    else if (id === "keep")
      notice = `North gate · Cover the bend with ${towers[hero.kit[0]].short}<small>1 selects · ${directional(hero.kit[0]) ? "Drag to aim" : "Click to build"} · Scout [N]</small>`;
  }
  const art = player.art && arts[player.hero][player.art - 1];
  const key = `seenArt.${player.hero}.${player.art}`;
  if (art && key !== artKey) {
    artKey = key;
    artSeen = load(key, false);
    $("artInfo").textContent = hint(
      art.name + " [B] · " + art.text + " · 25 mana",
    );
  }
  $("artInfo").hidden = !(
    build &&
    art &&
    road &&
    !artSeen &&
    $("draft").hidden
  );
  html(
    "warning",
    waveText(s, notice).replace(/<small>/g, (tag, offset) =>
      offset ? "<small> · " : tag,
    ),
  );
  $("warning").classList.toggle("scramble", free);
  $("portrait").title = voice(s, player, 0);
  html(
    "portrait",
    `<img src="carved-hero-${player.hero}.webp" alt=""><div>${hero.name} · ${player.dead ? seconds(player.dead) + "s" : Math.ceil(player.hp) + " HP"}<small>${Math.floor(player.mana)} mana</small></div>`,
  );
  html(
    "skill",
    ["➶", "⚒", "ϟ", "☼", "☠", "⚗"][player.hero] +
      " " +
      hero.skill +
      (player.skill > 0 ? " " + seconds(player.skill) + "s" : " [Q]"),
  );
  $("skill").disabled = player.skill > 0 || build;
  $("dash").disabled = player.dash > 0;
  html(
    "dash",
    "Dash " + (player.dash > 0 ? seconds(player.dash) + "s" : "[Space]"),
  );
  html("auto", "Auto " + (auto ? "on" : "off") + " [Shift]");
  $("auto").classList.toggle("active", auto);
  if (coastal) {
    const action = coastAction(s, map) ?? "";
    const why = action && coastUnavailable(s, map, player);
    html("operate", why || action);
    $("operate").disabled = !!why;
  }
  $("go").disabled = !build && !s.collector?.loot;
  $("speed").disabled = build || free || changing(s);
  html(
    "go",
    build
      ? road?.online
        ? player.ready
          ? "Unready [G]"
          : "Ready [G]"
        : `Start wave ${waveNumber(s)} [G]`
      : s.collector?.loot
        ? "Knock loose [E]"
        : `${s.left + s.enemies.length} remaining`,
  );
  for (const el of $("rack").children)
    el.classList.toggle("active", +el.dataset.type === choice);
  html(
    "reserve",
    s.hand.length
      ? "Rescued" +
          s.hand
            .map(
              (b) =>
                `<button data-id="${b.id}">${towers[b.type].short} L${b.level}</button>`,
            )
            .join("")
      : "",
  );
  const b = selected;
  let info = "";
  const blocked = choice >= 0 && placementBlock(s, point, moving?.id);
  if (b) {
    const cost = upgrade(b);
    const helping = player.id !== b.owner;
    const modes = priorities(b.type),
      mode = b.priority || 0;
    const next = modes[(modes.indexOf(mode) + 1) % modes.length];
    const target =
      modes.length && !helping
        ? `<button data-op="priority" data-mode="${next}">Aim · ${["Auto", "First", "Heavy", "Air", "Disrupt"][mode]}</button>`
        : "";
    const rally =
      summons(b.type) && !helping
        ? `<button data-op="rally">${rallying ? "Click nearby ground" : "Rally"}</button>`
        : "";
    const paths =
      b.level === 2 && helping
        ? b.funding?.id === player.id
          ? '<button data-op="cancelFunding">Withdraw funding</button>'
          : b.funding
            ? "Path funded"
            : `<button data-op="fundPath">Fund path ${cost}</button>`
        : b.level === 2
          ? towerPaths(b.type)
              .map(
                ({ name, text }, i) =>
                  `<button data-op="upgrade" data-branch="${i + 1}">${name} ${cost}<small>${text}</small></button>`,
              )
              .join("")
          : "";
    const rate = kiln ? map.fireRate(s, b) : 1;
    const extra =
      rate > 1
        ? ` · +${Math.round(100 * (rate - 1))}% rate`
        : market
          ? ` · ${b.spent} gold`
          : "";
    // A branch choice opens above the row, leaving Move, Repair and Sell
    // fixed and no live purchase underneath the previous Upgrade button.
    const elements =
      b.level >= 4 && !helping && build
        ? `<div class="attune" title="${infusionHint}">Free infusion · ${infusions
            .slice(1)
            .map(
              (name, i) =>
                `<button data-op="infuse" data-element="${i + 1}" class="${b.element === i + 1 ? "active" : ""}">${name} · ${i ? "Slow" : "Damage"}</button>`,
            )
            .join("")} Combine both for steam</div>`
        : "";
    info = `${elements}${paths ? `<div class="paths">${paths}</div>` : ""}
      <div class="towerStats">${towers[b.type].short} · L${b.level}<small>${Math.ceil(b.hp)} / ${b.max} HP${extra}</small></div>
      ${target}${rally}<button data-op="move" ${!helping && canMove ? "" : "disabled"}>Move free</button>
      <button data-op="upgrade" ${paths || b.level >= 5 ? "disabled" : ""}>${paths ? "Pick a path" : b.level >= 5 ? "Max level" : "Upgrade " + cost}</button>
      <button data-op="repair" ${repair(b) ? "" : "disabled"}>${repair(b) ? "Repair " + repair(b) : "Full HP"}</button>
      <button data-op="sell" ${!helping && (build || (market && canBait(s))) ? "" : "disabled"}>Sell</button>`;
  } else if (choice >= 0) {
    info =
      (moving ? "Move " : "") +
      towers[choice].short +
      " · " +
      towerRole(choice) +
      " · " +
      (directional(choice) ? "Drag to aim · " : "") +
      (blocked || (drag ? "Release to place" : "Click to place"));
    const bonus = heightBonus(map, { type: choice, ...point });
    if (kiln && s.stoked && map.stage === 2 && onGlass(point) && !blocked)
      info += " · Scorch";
    if (!blocked && bonus) info += " · +" + bonus + " reach";
  }
  if (kiln && !b && info && !blocked) {
    const rate = map.fireRate(s, b ?? point);
    if (rate > 1) info += " · +" + Math.round(100 * (rate - 1)) + "% fire rate";
  }
  html(
    "inspect",
    info
      ? info + '<button data-op="cancel" aria-label="Cancel">×</button>'
      : "",
  );
  labels(map);
  display(s, map, view.frame(), !!info);
}
let last = performance.now(),
  acc = 0;
function frame(now) {
  if (celebrating) {
    const t = Math.max(0, Math.min(1, (now - celebrating.start) / 2700));
    const ease = (u) => u * u * (3 - 2 * u);
    const close = Math.max(celebrating.zoom, maxZoom(maps[s.map]));
    const lens =
      t < 0.47
        ? celebrating.zoom + (close - celebrating.zoom) * ease(t / 0.47)
        : close - (close - 1) * ease(Math.max(0, (t - 0.68) / 0.32));
    view.zoom(lens);
    view.draw({ ...s, salute: t }, player.id, -1, point, null, false);
    if (t >= 1) {
      celebrating = null;
      view.setSpeed(1);
      pause();
    }
  } else if (!menu.open && !$("scouting").open) {
    acc += Math.min(0.25, (now - last) / 1000) * speed;
    while (acc >= 0.05 && !menu.open && !celebrating) {
      step();
      acc -= 0.05;
    }
    if (road?.online) s.localSeat = player.id;
    const cursor = freePointer();
    const displayState =
      !road?.online && zoom > 1 ? soloFrame(s, priorSolo, acc / 0.05) : s;
    point = view.draw(
      displayState,
      player.id,
      choice,
      point,
      drag?.turned && selected
        ? { ...selected, heading, angle: heading }
        : selected,
      !!road?.online,
      heading,
      moving?.id,
      cursor,
    );
    hud();
    inspectField(s, s.board ?? maps[s.map], view, choice, selected, now);
  }

  last = now;
  requestAnimationFrame(frame);
}
let stick = null;
const walk = $("walk");
walk.hidden = !matchMedia("(pointer:coarse)").matches;
walk.onpointerdown = (e) => {
  walk.setPointerCapture(e.pointerId);
  walk.onpointermove(e);
};
walk.onpointermove = (e) => {
  if (!walk.hasPointerCapture(e.pointerId)) return;
  const b = walk.getBoundingClientRect();
  stick = {
    x: (e.clientX - b.left - b.width / 2) / 30,
    z: (e.clientY - b.top - b.height / 2) / 30,
  };
};
walk.onlostpointercapture = () => (stick = null);
if (road?.online) {
  road.notice = (text) => show(waveText(s, text));
  road.refreshPanel = () => {
    if (menu.open) {
      controls.showPanel();
      if (road.receipt?.drop.wave === s.wave)
        sound("reward", { rarity: road.receipt.item.rarity });
    }
  };
  road.disconnect = (text) => {
    if (s.phase === "Victory") {
      celebrating = null;
      pause();
      $("roadPanel")
        .querySelectorAll("[data-vote]")
        .forEach((b) => (b.disabled = true));
      const alert = document.createElement("p");
      alert.textContent = text;
      $("roadPanel").prepend(alert);
      return;
    }
    $("assembly").close();
    pause();
    $("resume").hidden = true;
    $("result").textContent = text;
  };
  road.update = () => {
    const previous = s.map,
      phase = s.phase;
    s = road.s;
    player = road.player;
    if (selected) selected = s.builds.find((b) => b.id === selected.id);
    if (moving)
      moving = [...s.hand, ...s.builds].find((b) => b.id === moving.id);
    afterStep(previous, phase);
    if (menu.open && !celebrating) {
      if (s.phase === "Victory" && !menu.classList.contains("won")) pause();
      else controls.showPanel();
    }
  };
  if (["Defeat", "Victory"].includes(s.phase)) pause();
}
requestAnimationFrame(frame);
