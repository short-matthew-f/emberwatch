import { eligible, windowSeconds } from "./diversions.js";
import { objectiveFor, siegeDamage, roadTime } from "./game.js";
import { maps } from "./campaign.js";
import { gateForecast, gateNames, enemies } from "./tactics.js";
import { variants, rushAgreed } from "./difficulty.js";

const priority = [3, 11, 10, 9, 7, 5, 6, 4, 8, 2, 1, 0];
const kinds = (gate) => priority.filter((k) => gate.types[k]);
function symbol(k) {
  const [, , color, d] = enemies[k];
  return `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${d}"/></svg>`;
}
const stamp = (seconds) =>
  `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(2).padStart(5, "0")}`;
const goal = (s, lane, entry) =>
  maps[s.map].sites.find(
    (site) => site.point === objectiveFor(s, { lane, route: entry.route }),
  ).name;
function formationNote(g) {
  if (g.queue.some((e) => e.formation === "convoy"))
    return "<b>Armored convoy</b> A Healer follows a Brute. Set a tower to Disrupt to pick off the Healer.";
  if (g.queue.some((e) => e.formation === "vanguard"))
    return "<b>Ghost vanguard</b> A Herald speeds up a Wraith that can cross walls. Use Disrupt or slow the pair.";
  return "";
}
function arrivals(s, i, g) {
  return g.queue
    .map((e) => {
      const elite = variants[e.elite];
      const name = enemies[e.type][0];
      const flag = e.siege
        ? "Siege"
        : e.marked
          ? "◆ Hunt"
          : e.formation === "convoy"
            ? "Convoy"
            : e.formation
              ? "Vanguard"
              : "";
      return `<li><time>${stamp(e.at)}</time>${symbol(e.type)}<span>${elite ? `<b style="color:${elite.color}">${elite.name} </b>` : ""}${name}${flag ? ` <small>${flag}</small>` : ""}</span><em>${goal(s, i, e)}</em></li>`;
    })
    .join("");
}
export function gateDetail(s, i) {
  const gates = gateNames(s),
    { gates: lanes } = gateForecast(s),
    g = lanes[i];
  const tabs = lanes
    .map(
      (gate, j) =>
        `<button data-inspect="${j}" aria-pressed="${j === i}" ${gate.count ? "" : "disabled"}>${gates[j]} <b>${gate.count || "–"}</b></button>`,
    )
    .join("");
  const roster = kinds(g)
    .map(
      (k) =>
        `<li>${symbol(k)}<span><strong style="color:${enemies[k][2]}">${enemies[k][0]}</strong><small>${enemies[k][1]}</small></span><b>×${g.types[k]}</b></li>`,
    )
    .join("");
  const elites = g.elites
    .map((n, k) =>
      n
        ? `<span style="color:${variants[k].color}">${n} × ${variants[k].name}</span>`
        : "",
    )
    .join("");
  const map = maps[s.map];
  const routes = [
    ...new Set(g.queue.filter((e) => e.type !== 7).map((e) => e.route)),
  ].sort((a, b) => a - b);
  const travel =
    map.marchPace && routes.length
      ? `<div class="formationNote"><b>Grunt travel</b> ${routes.map((r) => `${routes.length > 1 ? (r === 3 ? "West fork " : "East fork ") : ""}~${Math.round(roadTime(s, r))}s`).join(" · ")} to the objective. The first defense hit ends the faster march and deals 50% extra damage to regular ground troops.</div>`
      : "";
  const d = map.diversion;
  const diverted = d && i === 1 && g.queue.filter(eligible).length;
  const terrain = diverted
    ? `<b>${d.name} · ${s.diversion?.auto ? "Auto on" : "Manual"}</b> ${diverted} troops can turn ${d.direction} during the ${windowSeconds}s window. A Grunt takes about ${Math.round(roadTime(s, d.route) - roadTime(s, 1))}s longer. ${d.detail} Bosses, flyers and siege Invokers stay on course.`
    : map.bridge && i < 3
      ? i === 1
        ? "<b>Underpass</b> Traps beneath the bridge only catch the north column."
        : "<b>High bridge</b> Walk up either ramp. Build on the teal + marks to meet both side columns."
      : i === 2 && s.map === 1
        ? "<b>Mine cut</b> Enter the rail trench at either end."
        : i === 2 && s.map === 5
          ? "<b>Keep gate</b> The column marches north from inside the walls before turning back."
          : "";
  const summon = g.types[3] && [1, 4].includes(s.map);
  const note =
    (g.queue.some((e) => e.siege)
      ? `<b>Siege</b> Land a defense hit on the Invoker before it finishes its 3s cast at the orange rune. A hit saves ${siegeDamage(s)} base HP. `
      : "") + formationNote(g);
  return `<div class="gateTabs" role="group" aria-label="Choose a gate">${tabs}</div>
   <div class="gateHeading"><span>${maps[s.map].name} &nbsp; ◆ &nbsp; ${gates[i]} gate</span><b>${rushAgreed(s) ? "Rush · " : ""}${g.count} incoming</b></div>
   ${terrain ? `<div class="formationNote">${terrain}</div>` : ""}${travel}${note ? `<div class="formationNote">${note}</div>` : ""}
   <div class="gateColumns">
   <section><h3>Enemy mix</h3><ul class="gateRoster">${roster}</ul>${elites ? `<div class="gateElites">${elites}</div>` : ""}</section>
   <section><h3>Spawn order <small>From wave start</small></h3>
   <ol tabindex="0" aria-label="Spawn order by minutes and seconds" class="gateQueue">${arrivals(s, i, g)}</ol></section></div>
   ${summon ? `<div class="gateFoot">The boss can also summon ${s.map === 1 ? "Saboteurs" : "Wyverns"} during combat.</div>` : ""}
   <div class="gateActions"><button data-inspect="-1">All gates</button><button data-scout="${i}">View gate</button><button class="primary" data-gate="${i}" ${g.count ? "" : "disabled"}>Ping ${gates[i].toLowerCase()} gate</button></div>`;
}

function marker(g, i, gates) {
  const types = kinds(g);
  const mix = types
    .slice(0, 3)
    .map((k) => `<span>${symbol(k)}${g.types[k]}</span>`)
    .join("");
  const siege = g.queue.some((e) => e.siege);
  return `<strong>${siege ? '<span style="color:#ffac68">!</span> ' : ""}${gates[i]} <b>${g.count}</b> <i>›</i></strong><span class="gateMix">${mix}${types.length > 3 ? `<small>+${types.length - 3}</small>` : ""}${types.length > 1 ? `<small class="compactMix">+${types.length - 1}</small>` : ""}</span>`;
}

// Only recalculate the schedule when the party or wave changes. Position the
// markers from the camera's ground-plane bounds, independent of resolution.
export function mountGates(hud, inspect) {
  const group = document.createElement("div");
  group.id = "gateMarkers";
  group.hidden = true;
  const buttons = [];
  function addGate(i) {
    const button = document.createElement("button");
    button.onclick = () => inspect(i);
    button.dataset.portal = i;
    group.append(button);
    buttons.push(button);
  }
  hud.prepend(group);
  let key = "",
    lastFrame = "",
    size = "",
    roster,
    hint,
    heroLeft,
    waveBottom,
    trayRight,
    skillsTop;
  const team = hud.querySelector("#team");
  return (s, frame, busy) => {
    if (busy || s.phase !== "Build") {
      if (!group.hidden) group.hidden = true;
      return;
    }
    if (group.hidden) group.hidden = false;
    const next = [
      s.map,
      s.wave,
      s.roll,
      s.mode,
      !!s.campaign,
      s.night?.stage,
      s.night?.seed,
      s.players.length,
      rushAgreed(s),
    ].join("/");
    if (key !== next) {
      key = next;
      lastFrame = "";
      size = "";
      const gates = gateNames(s);
      while (buttons.length < gates.length) addGate(buttons.length);
      while (buttons.length > gates.length) buttons.pop().remove();
      gateForecast(s).gates.forEach((g, i) => {
        const button = buttons[i];
        button.dataset.rear = i >= 3 ? gates[i] : "";
        const south = maps[s.map].entrances[i].start[1] > 0;
        button.classList.toggle("lowerLeft", i === 0 && south);
        button.classList.toggle("lowerRight", i === 2 && south);
        button.disabled = !g.count;
        if (!g.count) return;
        const info = kinds(g)
          .map((k) => `${g.types[k]} × ${enemies[k][0]}`)
          .join(", ");
        button.title = `${gates[i]} gate · ${info}`;
        button.setAttribute("aria-label", `Inspect ${button.title}`);
        button.innerHTML = marker(g, i, gates);
        button.classList.toggle("danger", !!g.types[3]);
        button.classList.toggle(
          "marked",
          g.queue.some((e) => e.marked),
        );
      });
    }
    const view = [
      frame.x,
      frame.z,
      frame.halfWidth,
      frame.halfDepth,
      innerWidth,
      innerHeight,
    ].join("/");
    if (view === lastFrame) return;
    lastFrame = view;
    // Avoid the room roster on the west side. Measure on roster or
    // viewport changes only, never in the continuous camera pan.
    const sizeKey = innerWidth + "/" + innerHeight;
    if (sizeKey !== size) {
      size = sizeKey;
      roster = team.getBoundingClientRect();
      hint = hud.querySelector("#hint").getBoundingClientRect();
      heroLeft = hud.querySelector("#heroHud").getBoundingClientRect().left;
      waveBottom = hud.querySelector(".wave").getBoundingClientRect().bottom;
      trayRight = hud.querySelector("#tray").getBoundingClientRect().right;
      skillsTop = hud.querySelector("#skills").getBoundingClientRect().top;
    }
    buttons.forEach((button, i) => {
      const [x, z] = maps[s.map].entrances[i].start;
      const u = (1 + (x - frame.x) / frame.halfWidth) / 2;
      const v = (1 + (z - frame.z) / frame.halfDepth) / 2;
      button.hidden = button.disabled || u < 0 || u > 1 || v < 0 || v > 1;
      if (button.hidden) return;
      const above = z > 0 && i !== 1;
      let xPos = u * innerWidth,
        yPos = v * innerHeight + (above ? -9 : 9);
      // The north-east gate sits beside the hero card in short landscapes.
      if (button.dataset.rear === "NE" && innerHeight < 560 && heroLeft)
        xPos = Math.min(xPos, heroLeft - 6);
      const blocked =
        i === 0 &&
        xPos < roster.right &&
        yPos < roster.bottom + (above ? 58 : 6);
      // In short landscape layouts the roster can fill the entire left
      // edge. Move beside it if there is room before the center marker.
      const beside =
        blocked &&
        (above || roster.bottom - yPos > 64) &&
        roster.right + 180 < innerWidth / 2;
      const west = i === 0 || button.dataset.rear === "SW";
      if (west) xPos = Math.max(xPos, trayRight + 10);
      button.style.left = `${beside ? roster.right + 6 : xPos}px`;
      let top = blocked && !beside ? roster.bottom + (above ? 58 : 6) : yPos;
      if (button.dataset.rear === "SW" && xPos < hint.right && hint.top > 0)
        top = Math.min(top, hint.top - 6);
      if (i === 1) top = Math.max(top, waveBottom + 5);
      if (above && skillsTop > 0) top = Math.min(top, skillsTop - 6);
      button.style.top = `${top}px`;
    });
  };
}
