import {
  CHARGER,
  HEXER,
  HEX_RADIUS,
  HEX_COLOR,
  RUSH_COLOR,
} from "./threats.js";
import { fields, fieldRadius } from "./paths.js";
import { FROST, SAFE_EYE, HERALD, markerColor } from "./encounters.js";
import { atlas, atlasScale } from "./atlas.js";
import { maps, heroes } from "./campaign.js";
import { calls, callSymbol } from "./signals.js";
import { beaconTime } from "./game.js";

const slots = ["#5fe1f6", "#ffcd6c", "#ceacff", "#87efab"];
const clamp = (n, max) => Math.max(-max, Math.min(max, n));
export function mapPoint(map, u, v) {
  const scale = atlasScale(map);
  return {
    x: clamp((224 * u - 112) / scale, map.halfX),
    z: clamp((146 * v - 77) / scale, map.halfZ),
  };
}
export function sites(s) {
  const result = maps[s.map].sites.map(({ point, key, name, max, color }) => ({
    ...point,
    name,
    max,
    color,
    hp: s[key],
    near: 0,
  }));
  // Count physical proximity, including direct-flight wyverns. The two areas
  // overlap on Ashen Crown, so assign a nearby enemy to the closer objective.
  for (const e of s.enemies) {
    let closest,
      range = 7;
    for (const site of result) {
      const d = Math.hypot(e.x - site.x, e.z - site.z);
      if (d < range) {
        closest = site;
        range = d;
      }
    }
    if (closest) closest.near++;
  }
  return result;
}
const sight =
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/></svg>';
function drawUnits(s, id) {
  const map = maps[s.map],
    scale = atlasScale(map) * 3;
  const at = (p) =>
    "translate(" +
    (336 + p.x * scale).toFixed(1) +
    " " +
    (231 + p.z * scale).toFixed(1) +
    ")";
  let art = "";
  for (const p of s.players)
    if (p.field) {
      const color = fields[p.hero].color;
      art += `<circle transform="${at(p.field)}" r="${scale * fieldRadius(p)}" stroke="${color}" stroke-width="2" fill="${color}" fill-opacity=".1"/>`;
    }
  if (map.beacons)
    map.jumps.forEach((p, i) => {
      art +=
        '<circle transform="' +
        at(p) +
        '" r="14" fill="#332d1c" stroke="' +
        (s.beacons[i] >= beaconTime ? "#89ef95" : "#ffd977") +
        '" stroke-width="3"/>';
    });
  for (const m of s.marks)
    if (m.kind !== 2) {
      const color = markerColor(s.map, m.kind);
      art += `<circle transform="${at(m)}" r="${scale * m.r}" fill="${color}33" stroke="${color}" stroke-width="2"/>`;
      if (m.kind === FROST)
        art += `<circle transform="${at(m)}" r="${scale * SAFE_EYE}" fill="#25775f" stroke="#8fffd9" stroke-width="2"/>`;
    }
  for (const b of s.builds)
    if (b.hex || s.enemies.some((e) => e.hexTarget === b.id))
      art += `<circle transform="${at(b)}" r="${HEX_RADIUS * scale}" fill="${HEX_COLOR}" fill-opacity=".14" stroke="${HEX_COLOR}" stroke-width="2"/>`;
  for (const b of s.builds)
    art +=
      '<rect transform="' +
      at(b) +
      '" x="-6" y="-6" width="12" height="12" rx="2" fill="' +
      (b.hp <= b.max * 0.3 ? "#f67456" : "#ffdf92") +
      '" stroke="#352312" stroke-width="2"/>';
  for (const e of s.enemies) {
    const glyph =
      e.marked && !s.hunt
        ? '<path d="M0-15L12 0 0 15-12 0Z" fill="#ffdf59" stroke="#58234b"/>'
        : e.plated
          ? '<path d="M-9-8H9V1Q8 7 0 12Q-8 7-9 1Z" fill="#225dbd" stroke="#a7f3ff"/>'
          : e.type === CHARGER
            ? `<path d="M-9-9L0 0-9 9M1-9L10 0 1 9" stroke="${RUSH_COLOR}" stroke-width="5" fill="none"/>`
            : e.type === HEXER
              ? `<path d="M0-12L10 0 0 12-10 0Z" fill="${HEX_COLOR}" stroke="#601d46"/><circle r="4" fill="#601d46"/>`
              : e.type === HERALD
                ? '<path d="M-6 11V-12H10L5-5 10 2H-6" fill="#ffcb56" stroke="#45211e" stroke-width="3"/>'
                : e.type === 3
                  ? '<path d="M-14 9-17-11-7-3 0-16 7-3 17-11 14 9Z" fill="#ff795f" stroke="#ffedaf"/>'
                  : e.type === 7
                    ? '<path d="M-12-6 0-1 12-6 0 9Z" fill="#ffa8e1"/>'
                    : '<circle r="6" fill="#ff7464"/>';
    art +=
      '<g stroke="#461525" stroke-width="2" transform="' +
      at(e) +
      '">' +
      glyph +
      "</g>";
  }
  // Fan out tightly clustered party tokens so stacked teammates remain readable.
  const placed = [];
  for (const p of s.players) {
    if (p.offline) continue;
    const q = { x: p.x, z: p.z };
    while (placed.some((v) => Math.hypot(q.x - v.x, q.z - v.z) * scale < 26))
      q.z += ((p.z > 0 ? -1 : 1) * 27) / scale;
    placed.push(q);
    const tint = p.dead ? "#ff9582" : slots[p.slot];
    art +=
      '<g transform="' +
      at(q) +
      '">' +
      (q.z !== p.z
        ? '<path d="M0 0V' +
          (p.z - q.z) * scale +
          '" stroke="' +
          tint +
          '" stroke-width="1.5"/>'
        : "") +
      (p.id === id
        ? '<circle r="15" fill="#071322" stroke="#fff" stroke-width="2"/>'
        : "") +
      '<circle r="12" stroke="#0d1725" stroke-width="2" fill="' +
      tint +
      '"/><text text-anchor="middle" y="6" fill="#0c1b2b" font-size="17" font-weight="bold">' +
      (p.dead ? "+" : p.slot + 1) +
      "</text></g>";
  }
  for (const m of s.marks)
    if (m.kind === 2) {
      const c = calls[m.call || 0];
      art +=
        '<g transform="' +
        at(m) +
        '" stroke="' +
        c.color +
        '" stroke-width="2"><path d="M0 0v-15" /><circle cy="-23" r="14" fill="#111e31"/><path transform="translate(-12 -35)" d="' +
        c.path +
        '" fill="none"/></g>';
    }
  return art;
}
export function openTactical(
  s,
  id,
  online,
  { panel, modal, close, send, focus },
) {
  const map = maps[s.map];
  const tools = [{ label: "Focus", color: "#fff0bc" }, ...calls.slice(1)];
  modal(
    map.name,
    `<div class="mapStatus"><strong></strong><span></span></div>
 <div class="mapBody">
 <div class="mapTerrain">
   <div id="battleMap" role="button" tabindex="0" aria-label="Choose a point on the tactical map. Arrow keys move the cursor. Enter confirms.">
    ${atlas(map)}
    <svg class="units" viewBox="0 0 672 438" aria-hidden="true"></svg>
    <i class="mapCursor" hidden></i>
    <span class="compass">N</span>
   </div>
   <div class="mapLegend"><span>● Enemy</span><span>⚑ Herald</span><span style="color:${RUSH_COLOR}">» Charger</span><span style="color:${HEX_COLOR}">◇ Hexer</span><span>▼ Flyer</span><span>♛ Boss</span><span>■ Defense</span><span>✚ Down</span></div>
 </div>
 <aside class="mapRoster"><h3>Objectives</h3><div class="objectives"></div><h3>Party</h3><div class="squad"></div></aside>
 </div>
 <div class="mapTools" role="group" aria-label="Map action">${tools.map((c, i) => `<button data-tool="${i}" style="--ink:${c.color}">${i ? callSymbol(i) : sight}<span>${c.label}</span></button>`).join("")}</div>
 <p id="mapHelp" role="status"></p>`,
  );
  panel.className = "tactical";
  const find = (q) => panel.querySelector(q),
    board = find("#battleMap"),
    cursor = find(".mapCursor");
  board.style.setProperty("--terrain", map.tint + "24");
  const buttons = Array.from(panel.querySelectorAll("[data-tool]"));
  let tool = 0,
    current = s,
    last = -Infinity,
    roster = "";
  const me = () => current.players.find((p) => p.id === id);
  let point = { x: me().x, z: me().z };
  function choose(i) {
    tool = i;
    buttons.forEach((b, n) => b.setAttribute("aria-pressed", n === tool));
    find("#mapHelp").textContent = tool
      ? "Choose a spot on the map to signal “" + tools[tool].label + "”."
      : "Select a spot, objective or hero to move your camera.";
    board.style.setProperty("--ink", tools[tool].color);
  }
  buttons.forEach((b, i) => (b.onclick = () => choose(i)));
  choose(0);
  function select(pt) {
    if (tool && me()?.dead) {
      find("#mapHelp").textContent = online
        ? "Wait until you respawn to send a signal."
        : "Resume play to respawn before sending a signal.";
      return;
    }
    if (
      tool &&
      current.marks.some(
        (m) =>
          m.kind === 2 && m.slot === me()?.slot && m.warning > (m.call ? 3 : 1),
      )
    ) {
      find("#mapHelp").textContent = online
        ? "Signal recharging. Try again in a moment."
        : "Resume play to recharge your signal.";
      return;
    }
    close();
    if (tool) send({ op: "pingMap", call: tool, x: pt.x, z: pt.z });
    else focus(pt);
  }
  board.onclick = (e) => {
    const r = board.getBoundingClientRect();
    select(
      e.detail
        ? mapPoint(
            map,
            (e.clientX - r.left) / r.width,
            (e.clientY - r.top) / r.height,
          )
        : point,
    );
  };
  board.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      select(point);
      return;
    }
    const step = e.shiftKey ? 4 : 1;
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    point.x = clamp(
      point.x + step * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")),
      map.halfX,
    );
    point.z = clamp(
      point.z + step * ((e.key === "ArrowDown") - (e.key === "ArrowUp")),
      map.halfZ,
    );
    cursor.hidden = false;
    cursor.style.left = ((112 + point.x * atlasScale(map)) * 100) / 224 + "%";
    cursor.style.top = ((77 + point.z * atlasScale(map)) * 100) / 146 + "%";
  };
  const targets = sites(s).map((site) => {
    const b = document.createElement("button");
    b.style.setProperty("--ink", site.color);
    b.innerHTML =
      "<span>" + site.name + "</span><strong></strong><i></i><small></small>";
    b.onclick = () => select(site);
    find(".objectives").append(b);
    return b;
  });
  const squad = find(".squad");
  squad.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const p = current.players.find((p) => p.id === +b.dataset.id);
    if (p && !p.offline) select(p);
  };
  const units = find(".units");
  function update(state, time) {
    current = state;
    if (time - last < 100) return;
    last = time;
    const foes = state.enemies.length;
    find(".mapStatus strong").textContent =
      (online ? "Live" : "Paused") + " · Wave " + state.wave;
    find(".mapStatus span").textContent =
      state.phase === "Battle"
        ? foes + " on field · " + state.left + " incoming"
        : state.builds.length +
          " defenses · " +
          state.gold +
          (state.personal ? " team gold" : " gold");
    units.innerHTML = drawUnits(state, id);
    sites(state).forEach((site, i) => {
      const b = targets[i];
      b.querySelector("strong").textContent = site.hp + " / " + site.max;
      b.querySelector("i").style.setProperty(
        "--value",
        (site.hp / site.max) * 100 + "%",
      );
      b.classList.toggle("atRisk", !!site.near);
      b.querySelector("small").textContent = site.near
        ? site.near + " nearby"
        : "Area clear";
    });
    const key = state.players.map((p) => p.id + "-" + p.hero).join(",");
    if (key !== roster) {
      roster = key;
      squad.innerHTML = state.players
        .map(
          (p) =>
            `<button data-id="${p.id}" style="--ink:${slots[p.slot]}"><i class="portrait art${p.hero}"></i><b>${p.slot + 1}</b><span></span><small></small></button>`,
        )
        .join("");
    }
    state.players.forEach((p, i) => {
      const b = squad.children[i];
      const mark = state.marks.find((m) => m.kind === 2 && m.slot === p.slot);
      b.disabled = !!p.offline;
      b.classList.toggle("atRisk", !!p.dead);
      b.querySelector("span").textContent =
        p.name + (p.id === id ? " · You" : "");
      b.querySelector("small").textContent = p.offline
        ? "Offline"
        : p.dead
          ? "Revive · " + Math.ceil(p.dead) + "s"
          : mark
            ? signalLabel(p, mark)
            : heroes[p.hero].name + " · " + Math.ceil(p.hp) + " HP";
    });
  }
  update(s, performance.now());
  return update;
}

// Untyped pings steer the Summoner's active group. Explicit calls for
// help, defense and construction always keep their own label.
function signalLabel(p, mark) {
  return p.legion && !mark.call ? "Skeletons" : calls[mark.call || 0].label;
}

// The label layer is transparent to pointer input. Edge arrows point to
// off-camera locations, including when the user is scouting away from home.
export function mountSignals(hud) {
  const layer = document.createElement("div");
  layer.id = "mapSignals";
  layer.setAttribute("role", "status");
  hud.append(layer);
  const markers = new Map(),
    trigger = hud.querySelector("#tactical");
  let last = -Infinity;
  return (s, id, frame, time) => {
    if (time - last < 50) return;
    last = time;
    const entries = [];
    for (const p of s.players) {
      if (p.offline) continue;
      const down = p.dead && p.id !== id;
      const m = down
        ? p
        : s.marks.find((m) => m.kind === 2 && m.slot === p.slot);
      if (!m) continue;
      const call = down ? 3 : m.call || 0;
      const placed = !down && p.field?.x === m.x && p.field.z === m.z;
      const label = down
        ? "Revive · Stand near"
        : placed && !call
          ? fields[p.hero].name
          : signalLabel(p, m);
      entries.push({
        point: m,
        placed,
        name: p.id === id ? "You" : p.name,
        key: p.id,
        call,
        label,
      });
    }
    const risk = s.phase === "Battle" && sites(s).some((site) => site.near);
    trigger.classList.toggle("threat", risk);
    const width = innerWidth,
      height = innerHeight;
    const taken = entries.length
      ? Array.from(hud.children)
          .filter((e) => e !== layer && !e.hidden)
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width && r.height)
      : [];
    for (const { point, name, key, call, label, placed } of entries) {
      let el = markers.get(key);
      if (!el) {
        el = document.createElement("div");
        markers.set(key, el);
        layer.append(el);
      }
      const text = name + " · " + label;
      if (el.dataset.title !== text) {
        el.dataset.title = text;
        el.style.setProperty("--ink", calls[call].color);
        el.innerHTML = callSymbol(call) + "<span></span><i></i>";
        el.querySelector("span").textContent = text;
      }
      const dx = ((point.x - frame.x) * width) / (2 * frame.halfWidth),
        dy = ((point.z - frame.z) * height) / (2 * frame.halfDepth);
      const outside = Math.abs(dx) > width / 2 || Math.abs(dy) > height / 2;
      el.classList.toggle("edge", outside);
      const { x, y } = labelPosition(
        dx + width / 2,
        dy +
          height / 2 -
          (placed && !outside
            ? Math.min(92, (width / frame.halfWidth) * 0.86)
            : 0),
        el.offsetWidth,
        el.offsetHeight,
        width,
        height,
        taken,
      );
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.style.setProperty(
        "--angle",
        Math.atan2(dy + height / 2 - y, dx + width / 2 - x) + "rad",
      );
    }
    for (const [key, el] of markers)
      if (!entries.some((entry) => entry.key === key)) {
        el.remove();
        markers.delete(key);
      }
  };
}

// Prefer the space above a call. If a HUD card or another label covers it,
// try the four sides of that rectangle and use the closest clear location.
export function labelPosition(cx, cy, w, h, width, height, taken) {
  const rx = w / 2 + 3,
    ry = h / 2 + 3;
  const boundX = (x) => Math.max(rx + 4, Math.min(width - rx - 4, x));
  const boundY = (y) => Math.max(ry + 4, Math.min(height - ry - 4, y));
  const px = boundX(cx),
    py = boundY(cy - 43);
  const xs = [px],
    ys = [py];
  for (const r of taken) {
    xs.push(boundX(r.left - rx), boundX(r.right + rx));
    ys.push(boundY(r.top - ry), boundY(r.bottom + ry));
  }
  let best = Infinity,
    point;
  for (const x of xs)
    for (const y of ys) {
      let score = (x - px) ** 2 + (y - py) ** 2;
      if (score >= best) continue;
      for (const r of taken) {
        if (
          x + rx > r.left &&
          x - rx < r.right &&
          y + ry > r.top &&
          y - ry < r.bottom
        )
          score += width * width + height * height;
      }
      if (score < best) {
        best = score;
        point = { x, y };
      }
    }
  const { x, y } = point;
  taken.push({ left: x - rx, right: x + rx, top: y - ry, bottom: y + ry });
  return point;
}
