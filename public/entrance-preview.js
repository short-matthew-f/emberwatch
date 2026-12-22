import { battlefields } from "./campaign.js";
import { books, coastIds } from "./coast.js";
import { gates as streets } from "./market-layout.js";
import { changing } from "./shift.js";
import { enemies, gateForecast } from "./tactics.js";

const names = {
  ferry: ["A · West pier", "Marsh", "B · South pier", "C · Ferry"],
  kiln: ["A · Clay", "B · Fuel", "C · Bricks"],
  pond: ["A · West", "B · Forest", "Church", "Air"],
  hearths: ["West", "East", "North"],
  market: streets,
  pans: ["A", "B"],
};

function gateName(id, m, route, i) {
  if (id === "harvest" && m.stage === 2)
    return route < 6 ? "North field" : "South field";
  if (id === "palace" && m.stage === 2 && route >= 2)
    return route === 2 ? "West door" : "East door";
  const road = books[coastIds.indexOf(id)]?.stages[m.stage].paths[route];
  return (
    names[id]?.[i] ??
    (road?.gate || (road?.kind === "air" ? "Air" : String.fromCharCode(65 + i)))
  );
}

// The wave can start on one board and spawn on another. Group by physical
// entrances on the board used at spawn, not the simulation's lane numbers.
export function entranceForecast(s, id = s.realm?.id, preview) {
  const map = s.board ?? battlefields[s.map];
  if (!map.plan) {
    const plan = gateForecast(s);
    return {
      total: plan.total,
      gates: plan.gates.flatMap((g, i) =>
        g.count
          ? [
              {
                ...g,
                start: map.entrances[i].start,
                name: map.gateNames[i],
              },
            ]
          : [],
      ),
    };
  }
  const plan = preview ?? map.plan(s.wave, s);
  const next = changing(s) ? battlefields[s.map + 1] : map;
  const groups = new Map();
  for (const [n, entry] of plan.queue.entries()) {
    const { route, type, mouth } = entry;
    // The Shipyard's first column boards the slip before the launch.
    const m = id === "yard" && s.wave === 4 && n < 12 ? map : next;
    const i = m.gateForRoute[route];
    const field = id === "harvest" && m.stage === 2;
    const key = mouth
      ? "tunnel"
      : field
        ? Math.floor(route / 6)
        : m.stage + "/" + i;
    if (!groups.has(key)) {
      const start = mouth ? [mouth.x, mouth.z] : m.entrances[i].start;
      const name = mouth ? "Tunnel" : gateName(id, m, route, i);
      groups.set(key, {
        name,
        start: [...start],
        types: Array(enemies.length).fill(0),
        count: 0,
        tunnel: !!mouth,
      });
    }
    const g = groups.get(key);
    if (field)
      g.start[1] += (m.entrances[i].start[1] - g.start[1]) / (g.count + 1);
    g.types[type]++;
    g.count++;
  }
  return { total: plan.total, gates: [...groups.values()] };
}

const priority = [3, 7, 8, 11, 10, 9, 5, 2, 4, 6, 1, 0];
export function previewContent(g) {
  const kinds = priority.filter((k) => g.types[k]);
  const first = kinds[0];
  const [label, , color, path] = enemies[first];
  const extra = g.count - g.types[first];

  const threat = label + (g.types[first] === 1 ? "" : first === 3 ? "es" : "s");
  return `<strong>${g.name} <b>${g.count}</b></strong><small><svg viewBox="0 0 24 24" stroke="${color}" fill="none" stroke-width="2"><path d="${path}"/></svg>${extra ? g.types[first] + " " : ""}${threat}${extra ? " +" + extra : ""}</small>`;
}

export function previewLabel(g) {
  return (
    g.name +
    " · " +
    priority
      .filter((k) => g.types[k])
      .map((k) => g.types[k] + " × " + enemies[k][0])
      .join(", ")
  );
}

// Keep the gate visible. A leader joins each card to the actual spawn
// point, even when the HUD or another entrance pushes the card aside.
function locate(x, y, w, h, blocked) {
  const width = 134,
    height = 46;
  const clamp = (n, max) => Math.max(6, Math.min(max - 6, n));
  let best,
    score = Infinity;
  for (const dy of [0, -54, 54, -108, 108]) {
    for (const dx of [0, -72, 72, -144, 144]) {
      const left = clamp(x - width / 2 + dx, w - width);
      const top = clamp(y + (y < h / 2 ? 14 : -height - 14) + dy, h - height);
      const right = left + width,
        bottom = top + height;
      let cost = Math.hypot(left + width / 2 - x, top + height / 2 - y);
      if (x >= left - 5 && x <= right + 5 && y >= top - 5 && y <= bottom + 5)
        cost += 180;
      for (const b of blocked)
        if (
          left < b.right + 4 &&
          right > b.left - 4 &&
          top < b.bottom + 4 &&
          bottom > b.top - 4
        )
          cost += 1000;
      if (cost < score) {
        score = cost;
        best = { top, left, right, bottom };
      }
    }
  }
  return best;
}
export function mountApproaches() {
  const root = document.getElementById("approaches");
  let cards = [],
    last = "";
  return function update(plan, project, frameKey, inspecting) {
    if (plan !== undefined) {
      last = "";
      cards = (plan?.gates ?? []).flatMap((g, index) => {
        if (g.tunnel) return [];
        const button = document.createElement("button");
        button.dataset.gate = index;
        button.className = g.types[3] ? "boss" : "";
        button.title = previewLabel(g);
        button.setAttribute("aria-label", "Scout " + button.title);
        button.innerHTML = previewContent(g);
        const line = document.createElement("i");
        return [{ button, line, point: { x: g.start[0], z: g.start[1] } }];
      });
      root.replaceChildren(...cards.flatMap((c) => [c.line, c.button]));
      root.hidden = !cards.length;
    }
    if (!cards.length) return;
    const key = frameKey + "/" + inspecting;
    if (last === key) return;
    last = key;
    root.classList.toggle("placing", inspecting);
    const blocked = Array.from(
      document.querySelectorAll(
        "#hud header > *, #warning, #rack, #operate, #hud footer > *, #signal, #places > *, #inspect, #reserve, #artInfo",
      ),
      (el) => el.getBoundingClientRect(),
    ).filter((b) => b.width && b.height);
    for (const { button, line, point } of cards) {
      const [x, y] = project(point);
      line.hidden = button.hidden =
        x < 0 || x > innerWidth || y < 0 || y > innerHeight;
      if (button.hidden) continue;
      const rect = locate(x, y, innerWidth, innerHeight, blocked);
      blocked.push(rect);
      const dx = (rect.left + rect.right) / 2 - x,
        dy = (rect.top + rect.bottom) / 2 - y;
      button.style.transform =
        "translate(" + rect.left + "px," + rect.top + "px)";
      line.style.width = Math.hypot(dx, dy) + "px";
      line.style.transform =
        "translate(" +
        x +
        "px," +
        y +
        "px) rotate(" +
        Math.atan2(dy, dx) +
        "rad)";
    }
  };
}
