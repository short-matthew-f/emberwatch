import { trials } from "./trial-list.js";
import * as T from "./three.module.js";
import { atlas } from "./atlas-maps.js";
import { workshop, clamp } from "./atlas-kit.js";
import { market, hearths, dye, harvest, glass } from "./atlas-country.js";
import { pans, yard, shore, lighthouse, roundhouse } from "./atlas-coast.js";
import { hill, thaw, bridge, palace, fair } from "./atlas-wonders.js";
import { roads } from "./atlas-roads.js";
import { buildSpace } from "./atlas-build.js";
import { setLight } from "./atlas-light.js";
import { boardAudio } from "./board-audio.js";

const scenes = [
  market,
  hearths,
  dye,
  harvest,
  glass,
  pans,
  yard,
  shore,
  lighthouse,
  roundhouse,
  hill,
  thaw,
  bridge,
  palace,
  fair,
];
const $ = (id) => document.getElementById(id),
  stage = $("stage"),
  slider = $("time"),
  menu = $("maps"),
  table = $("table");
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector("canvas"),
  antialias: true,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.setPixelRatio(Math.min(1.65, devicePixelRatio));
const camera = new T.OrthographicCamera(-70, 70, 40, -40, 1, 360);
const target = new T.Vector3();
const reduced =
  localStorage.emberMotion === "reduced" ||
  (localStorage.emberMotion !== "full" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches);
const shake = !reduced && localStorage.emberShake !== "off";
let map,
  k,
  scene,
  sun,
  sky,
  buttons,
  markers,
  show = true,
  t = 0,
  playing = false,
  raf = 0,
  previous = 0,
  zoom = 1,
  x = 0,
  y = 0,
  ratio = 1;
let audio,
  output,
  playBeat,
  muted = localStorage.emberMuted === "yes" || localStorage.volume === "0";
function resetCues() {
  // A seek or a board change invalidates any tails in a suspended context.
  if (!playBeat) return;
  output.disconnect();
  playBeat = null;
}
function sound() {
  $("audio").setAttribute("aria-pressed", !muted);
  if (!muted && playing && window.AudioContext) {
    if (!audio) {
      audio = new AudioContext();
    }
    if (!playBeat) {
      output = audio.createGain();
      output.gain.value = 0.4;
      output
        .connect(audio.createDynamicsCompressor())
        .connect(audio.destination);
      playBeat = boardAudio(audio, output);
    }
    audio.resume();
  } else audio?.suspend();
}
$("audio").onclick = () => {
  muted = !muted;
  if (muted) resetCues();
  sound();
};
function fit() {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (!w || !h) return;
  if (
    renderer.domElement.clientWidth !== w ||
    renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio()) ||
    renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())
  )
    renderer.setSize(w, h, false);
  stage.classList.toggle("zoomed", zoom > 1);
  ratio = Math.min(w / 131, h / 74) * zoom;
  const a = w / ratio / 2,
    b = h / ratio / 2;
  x = Math.sign(x) * Math.min(Math.abs(x), Math.max(63 - a, 0));
  y = Math.sign(y) * Math.min(Math.abs(y), Math.max(37 - b, 0));
  Object.assign(camera, {
    left: x - a,
    right: x + a,
    top: b - y,
    bottom: -y - b,
  });
  camera.position.set(0, 128, 96);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  $("paths").setAttribute("viewBox", [x - a, y - b, 2 * a, 2 * b].join(" "));
  positionOverlay();
  draw();
}
function draw() {
  const dark = map.id === 18 && t >= 1.8 && t < 6.8;
  const flicker =
    map.id === 18 &&
    !reduced &&
    ((t > 0.4 && t < 0.64) || (t > 1.2 && t < 1.45));

  const impact =
    shake && playing
      ? map.beats.reduce((sum, [start, kind]) => {
          const elapsed = t - start;
          if (
            !["ground", "breach", "break", "bridge", "rock", "glass"].includes(
              kind,
            ) ||
            elapsed < 0 ||
            elapsed > 0.52
          )
            return sum;
          return sum + Math.sin(51 * elapsed) * Math.exp(-elapsed * 7) * 7;
        }, 0)
      : 0;
  table.style.transform = `translate(${impact * 0.63}px,${impact}px)`;
  table.style.filter = dark
    ? "brightness(.055)"
    : flicker
      ? "brightness(.42)"
      : "";
  $("dark").hidden = !dark;
  $("paths").style.display = $("labels").style.display =
    show && !dark ? "" : "none";
  k.frame(t, camera);
  for (const mesh of scene.children)
    if (mesh.isInstancedMesh)
      mesh.castShadow =
        !mesh.material.transparent && !mesh.material.isMeshBasicMaterial;
  renderer.render(scene, camera);
  if (show && !dark)
    for (const { g, el, kind, parent } of markers) {
      el.style.display = (parent ?? g).visible ? "" : "none";
      if (!(parent ?? g).visible) continue;
      target.setFromMatrixPosition(g.matrixWorld);
      target.y += kind === "core" ? 7 : 3.4;
      target.project(camera);
      el.style.left = (target.x + 1) * 50 + "%";
      el.style.top = (1 - target.y) * 50 + "%";
    }
  slider.value = t;
  $("clock").value = t.toFixed(1) + " / " + map.duration + " s";
  const index = map.stages.findLastIndex((s) => t >= s.time);
  const focus = Math.min(
    map.stages.length - 1,
    index + (t > map.stages[index].time + 0.68 ? 1 : 0),
  );
  const caption = plan ? instructions : map.stages[focus].caption;
  if ($("caption").textContent !== caption) $("caption").textContent = caption;
  buttons.forEach((el, i) => el.setAttribute("aria-pressed", i === focus));
  $("play").textContent = playing
    ? "Ⅱ Pause"
    : t >= map.duration
      ? "↻ Replay"
      : "▶ Play";
}
function pause() {
  playing = false;
  cancelAnimationFrame(raf);
  sound();
}
const overlay = $("buildMap"),
  cursor = $("footprint");
const instructions =
  "Mint shows room for a tower. Tap to place or remove. Changing layouts clears test towers.";
let plan;
function positionOverlay() {
  cursor.hidden = true;
  Object.assign(overlay.style, {
    left: stage.clientWidth / 2 - (60 + x) * ratio + "px",
    top: stage.clientHeight / 2 - (32 + y) * ratio + "px",
    width: 120 * ratio + "px",
    height: 64 * ratio + "px",
  });
}
function stopPlan() {
  plan?.dispose();
  plan = null;
  overlay.hidden = cursor.hidden = true;
  $("build").setAttribute("aria-pressed", "false");
}
function startPlan() {
  plan = buildSpace(k, overlay);
  overlay.hidden = false;
  $("build").setAttribute("aria-pressed", "true");
  $("caption").textContent = instructions;
}
$("build").onclick = () => {
  if (plan) {
    stopPlan();
    draw();
    return;
  }
  const nearest = map.stages.reduce((a, b) =>
    Math.abs(t - a.time) <= Math.abs(t - b.time) ? a : b,
  );
  seek(nearest.time);
  url(map.stages.indexOf(nearest));
  startPlan();
};
function probe(e) {
  const r = overlay.getBoundingClientRect();
  const hit = plan.inspect(
    (e.clientX - r.left) / r.width,
    (e.clientY - r.top) / r.height,
  );
  const s = stage.getBoundingClientRect();
  cursor.hidden = false;
  Object.assign(cursor.style, {
    width: 2.5 * ratio + "px",
    height: 2 * ratio + "px",
    left: e.clientX - s.left + "px",
    top: e.clientY - s.top + "px",
  });
  const offsetX = e.clientX - s.left,
    offsetY = e.clientY - s.top;
  cursor.style.setProperty(
    "--nudge",
    Math.max(94 - offsetX, Math.min(0, s.width - offsetX - 94)) + "px",
  );
  cursor.className = hit.place ? "free" : hit.remove ? "remove" : "blocked";
  cursor.classList.toggle("below", offsetY < 52);
  cursor.dataset.hint = hit.message;
  return hit;
}
export function seek(time) {
  stopPlan();
  pause();
  resetCues();
  t = clamp(time / map.duration) * map.duration;
  draw();
}
function tick(now) {
  const before = t;
  t = Math.min(map.duration, t + Math.max(0, now - previous) / 1000);
  previous = now;
  if (!muted)
    for (const [start, kind] of map.beats)
      if (before < start && t >= start) playBeat?.(kind);
  if (t >= map.duration) pause();
  draw();
  if (playing) raf = requestAnimationFrame(tick);
}
function toggle() {
  stopPlan();
  if (playing) {
    pause();
    draw();
    return;
  }
  if (t >= map.duration) {
    resetCues();
    t = 0;
  }
  playing = true;
  sound();
  previous = performance.now();
  raf = requestAnimationFrame(tick);
}
export function loadMap(id, step = 0) {
  const planning = !!plan;
  stopPlan();
  pause();
  resetCues();
  if (k) {
    for (const child of scene.children)
      if (child.isInstancedMesh) child.dispose();
    sun.shadow.dispose();
    k.dispose();
  }
  map = atlas.find((m) => m.id === id) || atlas[0];
  scene = new T.Scene();
  scene.background = new T.Color(0x301b13);
  sky = new T.HemisphereLight(0xfff3e3, 0xbdada8);
  sun = new T.DirectionalLight(0xffebcd);
  setLight(map.id, sky, sun);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -80,
    right: 80,
    top: 80,
    bottom: -80,
    far: 255,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.13;
  scene.add(sun, sky);
  k = workshop(scene, map);
  scenes[map.id - 4](k);
  $("paths").replaceChildren();
  $("labels").replaceChildren();
  roads(k, map, $("paths"));
  markers = k.labels.map((label) => {
    const el = document.createElement("span");
    el.className = label.kind;
    el.textContent = label.text;
    el.title = (label.kind === "gate" ? "Gate " : "Crystal ") + label.text;
    $("labels").append(el);
    return { ...label, el };
  });
  const trial = trials[map.id - 1]?.[0];
  $("playMarket").hidden = !trial;
  if (trial) {
    $("playMarket").textContent = "Play " + map.name + " ↗";
    $("playMarket").href = "ferry.html?map=" + trial + heroQuery;
  }
  menu.value = map.id;
  slider.max = map.duration;
  $("meta").textContent = map.width + " × " + map.depth + " units";
  buttons = map.stages.map((s, i) => {
    const b = document.createElement("button");
    b.innerHTML = `<small>Waves ${s.waves}</small>${s.name}`;
    b.onclick = () => {
      const keep = !!plan;
      seek(s.time);
      if (keep) startPlan();
      url(i);
    };
    return b;
  });
  $("steps").replaceChildren(...buttons);
  zoom = 1;
  x = y = 0;
  t = map.stages[step]?.time || 0;
  fit();
  if (planning) startPlan();
  url(step);
}
function url(step) {
  history.replaceState(
    null,
    "",
    "?map=" +
      map.id +
      "&stage=" +
      (map.stages[step] ? step + 1 : 1) +
      heroQuery,
  );
  document.title = map.name + " · Emberwatch atlas";
}
for (const m of atlas)
  menu.add(new Option(String(m.id).padStart(2, "0") + " · " + m.name, m.id));
menu.onchange = () => loadMap(+menu.value);
const change = (n) =>
  loadMap(atlas[(menu.selectedIndex + atlas.length + n) % atlas.length].id);
$("next").onclick = () => change(1);
$("prev").onclick = () => change(-1);
$("play").onclick = toggle;
$("routes").onclick = () => {
  show = !show;
  stage.classList.toggle("unmarked", !show);
  $("routes").setAttribute("aria-pressed", show);
  draw();
};
slider.oninput = () => seek(+slider.value);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && playing) {
    pause();
    draw();
  }
});
function magnify(n) {
  zoom = Math.min(4, Math.max(1, zoom * n));
  fit();
}
$("in").onclick = () => magnify(1.32);
$("out").onclick = () => magnify(1 / 1.32);
$("fit").onclick = () => magnify(0);
stage.onwheel = (e) => {
  e.preventDefault();
  magnify(e.deltaY > 0 ? 0.87 : 1.15);
};
let drag;
stage.onpointerdown = (e) => {
  if (e.target !== stage || e.button !== 0 || !e.isPrimary) return;
  stage.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY, x, y];
};
stage.onpointermove = (e) => {
  if (!drag) {
    if (plan && e.target === stage && e.pointerType !== "touch") probe(e);
    else cursor.hidden = true;
    return;
  }
  if (!drag[4] && Math.hypot(drag[0] - e.clientX, drag[1] - e.clientY) < 5)
    return;
  drag[4] = true;
  x = drag[2] + (drag[0] - e.clientX) / ratio;
  y = drag[3] + (drag[1] - e.clientY) / ratio;
  fit();
};
stage.onpointerleave = () => (cursor.hidden = true);
stage.onpointerup = (e) => {
  if (!drag || drag[4] || !plan || !e.isPrimary || e.button !== 0) return;
  const hit = probe(e);
  if (!hit.place && !hit.remove) {
    if (e.pointerType === "touch")
      $("caption").textContent =
        hit.message + " · Tap a mint area to try a tower.";
    return;
  }
  plan.apply(hit);
  cursor.hidden = true;
  draw();
};
stage.oncontextmenu = (e) => {
  if (!plan) return;
  e.preventDefault();
  $("build").click();
};
stage.onlostpointercapture = () => (drag = null);
document.onkeydown = (e) => {
  if (e.target.matches("select,input") || e.ctrlKey || e.altKey || e.metaKey)
    return;
  if (e.code === "Space" && !e.target.matches("button")) {
    e.preventDefault();
    toggle();
  }
  if (e.key === "ArrowLeft") change(-1);
  if (e.key === "ArrowRight") change(1);
  if (e.key.toLowerCase() === "b" || (plan && e.key === "Escape"))
    $("build").click();
  if (e.key.toLowerCase() === "r") $("routes").click();
};
const params = new URLSearchParams(location.search);
const heroQuery = params.has("hero")
  ? "&hero=" + Number(params.get("hero"))
  : "";

loadMap(+params.get("map"), Number(params.get("stage") || 1) - 1);
new ResizeObserver(fit).observe(stage);
