import {
  towers,
  rangeOf,
  defenseInterval,
  defenseHit,
  defenseLife,
  defensePower,
  placementBlock,
  heightBonus,
  upgrade,
  towerRole,
} from "./game.js";
import { directional } from "./emplacements.js";
import { towerPaths } from "./defense-paths.js";
import { enemies } from "./tactics.js";
import { roadHeight } from "./elevation.js";
import { guardOrder } from "./road-guard.js";
import { label } from "./bindings.js";
import { patrons } from "./realm-data.js";
const num = (x) => +x.toFixed(1);
const instructions = (b) =>
  directional(b.type) ? "Drag to aim · Select Move to relocate" : "";
export function statsLine(s, map, b) {
  const t = towers[b.type],
    stats = [];
  if (t.damage)
    stats.push(
      Math.round(defensePower(s.players.length) * defenseHit(b, s)) +
        " base hit",
    );
  if (t.rate) stats.push(+defenseInterval(b).toFixed(2) + "s interval");
  if (t.range)
    stats.push(num(rangeOf(b, Number.isFinite(b.x) ? map : null)) + " reach");
  stats.push(defenseLife(b) + " HP");
  return stats.join(" · ");
}
function tower(s, map, b, owned) {
  const t = towers[b.type],
    lines = [
      `<b>${t.name} · L${b.level}</b>${towerRole(b.type)} · ${t.price} gold<p>${t.desc}</p>${statsLine(s, map, b)}`,
    ];
  if (b.level < 5) {
    const next = { ...b, level: b.level + 1 };
    lines.push(
      `<b>Level ${next.level} · ${upgrade(b)} gold</b>${statsLine(s, map, next)}`,
    );
    if (next.level === 3) lines.push("Before your path bonus");
    if (next.level === 4) lines.push("Free Cinder or Rime infusion");
    if (next.level === 5)
      lines.push("Infusion pulses every 2s against up to 5 foes");
  }
  if (b.level <= 2)
    lines.push(
      "Paths · " +
        towerPaths(b.type)
          .map((p) => p.name)
          .join(" / "),
    );
  if (owned)
    lines.push(`${Math.round(b.damage || 0)} damage · ${b.kills || 0} kills`);
  if (directional(b.type)) lines.push(instructions(b));
  return lines.join("<br>");
}
export function fieldInspect(canvas) {
  const tip = document.createElement("aside");
  tip.id = "fieldTip";
  tip.hidden = true;
  tip.setAttribute("role", "tooltip");
  document.body.append(tip);
  let cursor,
    last = 0;
  function clear() {
    cursor = null;
    tip.hidden = true;
  }
  for (const el of [
    canvas,
    document.getElementById("rack"),
    document.getElementById("inspect"),
  ]) {
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch" || e.buttons) return clear();
      const btn = e.target.closest("button");
      const k = btn?.dataset.type;
      const op = btn?.dataset.op;
      if (el !== canvas && k === undefined && op !== "upgrade") return clear();
      const now = performance.now();
      cursor = {
        x: k === undefined ? e.clientX : btn.getBoundingClientRect().right,
        y: e.clientY,
        k,
        op,
        branch: +btn?.dataset.branch,
        at: now,
      };
      tip.hidden = true;
    });
    el.addEventListener("pointerleave", clear);
  }
  window.addEventListener("pointerdown", clear, true);
  window.addEventListener("keydown", clear, true);
  return function inspect(s, map, view, choice, selected, now) {
    if (!cursor || now - cursor.at < 190 || now - last < 130) return;
    last = now;
    const { x, y, k, op, branch } = cursor;
    let text = "";
    if (k !== undefined) text = tower(s, map, { type: +k, level: 1 }, false);
    else if (op && selected) {
      text = tower(s, map, selected, true);
      if (branch)
        text += `<b>${towerPaths(selected.type)[branch - 1].name}</b>${statsLine(s, map, { ...selected, level: 3, branch })}`;
    } else if (choice < 0) {
      const pt = view.pick(x, y);
      const radius = Math.max(1.5, (32 * view.frame().halfWidth) / innerWidth);
      const near = (v, h = 0) =>
        Math.hypot(v.x - pt.x, v.z - view.frame().slope * h - pt.z) < radius;
      const e = s.enemies.find(
        (v) => near(v, roadHeight(map, v) + (v.type === 7 ? 2 : 1)) || near(v),
      );
      const b = s.builds.find((v) => near(v) || near(v, 1.5));
      if (e) {
        const name =
          e.type === 3
            ? (patrons[s.realm?.patron]?.[0] ?? map.boss)
            : enemies[e.type]?.[0];
        text = `<b>${e.elite ? "Elite " : ""}${name}</b>${Math.ceil(e.hp)} / ${e.max} HP<p>${enemies[e.type]?.[1] || ""}</p>`;
        if (e.roadGuard)
          text +=
            guardOrder(s) +
            " · Hit with a hero or crossfire from two tower types before the final 10 units.";
        if (e.escortGuard && !e.pierced)
          text += "Strike with your hero to open the escort.";
      } else if (b) text = tower(s, map, b, true);
      else if (s.phase === "Build") {
        const why = placementBlock(s, pt),
          high = heightBonus(map, { ...pt, type: 0 });
        if (why || high)
          text = `<b>${why ? "Cannot build" : "High ground"}</b>${why || "+" + high + " reach for ranged defenses"}`;
      }
    }
    tip.hidden = !text;
    if (!text) return;
    if (tip.innerHTML !== text) tip.innerHTML = text;
    tip.style.left =
      Math.max(
        6,
        x + tip.offsetWidth + 24 < innerWidth
          ? x + 18
          : x - tip.offsetWidth - 18,
      ) + "px";
    tip.style.top =
      Math.max(6, Math.min(y - 15, innerHeight - tip.offsetHeight - 10)) + "px";
  };
}
