import { maps } from "./campaign.js";
import { towers } from "./game.js";

// Compare what the client actually saw. No persistent event queue or new packets.
export function watchBattle(hud, view, play) {
  const line = document.createElement("div"),
    arrow = document.createElement("div");
  line.id = "battleAlert";
  line.setAttribute("role", "status");
  arrow.id = "battleArrow";
  arrow.textContent = "➤";
  hud.querySelector("#battleMessages").append(line);
  hud.append(arrow);
  line.hidden = arrow.hidden = true;
  let previous = new Map(),
    next = new Map(),
    point,
    until = 0,
    lastAlarm = -10;
  const health = {};
  function alert(message, location, kind, now) {
    line.textContent = message;
    point = location;
    until = now + 2700;
    line.hidden = false;
    if (now - lastAlarm > 1250 || kind === "lost") {
      play(kind);
      lastAlarm = now;
    }
  }
  return (s) => {
    const now = performance.now(),
      m = maps[s.map];
    if (s.phase !== "Battle") {
      previous.clear();
      point = null;
      lastAlarm = -5000;
      for (const site of m.sites) health[site.key] = s[site.key];
      line.hidden = arrow.hidden = true;
      return;
    }
    const warnings = [];
    for (const site of m.sites) {
      if (s[site.key] < health[site.key]) warnings.push(site);
      health[site.key] = s[site.key];
    }
    for (const b of s.builds) {
      previous.delete(b.id);
      next.set(b.id, b);
    }
    if (previous.size) {
      const b = previous.values().next().value;
      const front =
        b.x < -5
          ? "West"
          : b.x > 5
            ? "East"
            : b.z > m.core.z
              ? "South"
              : "Center";
      alert(
        `${front} · ${towers[b.type].name} destroyed${previous.size > 1 ? " +" + (previous.size - 1) : ""}${warnings.length ? " · " + warnings[0].name + " hit" : ""}`,
        b,
        "lost",
        now,
      );
    } else if (warnings.length && (!point || now >= until - 600)) {
      alert(
        warnings
          .map((v) => v.name + " under attack · " + s[v.key] + " HP")
          .join(" / "),
        warnings[0].point,
        "breach",
        now,
      );
    }
    previous.clear();
    [previous, next] = [next, previous];
    if (!point || now > until) {
      line.hidden = arrow.hidden = true;
      return;
    }
    const frame = view.frame(),
      x = (point.x - frame.x) / frame.halfWidth,
      y = (point.z - frame.z) / frame.halfDepth;
    const scale = Math.max(1, Math.abs(x) / 0.91, Math.abs(y) / 0.81);
    arrow.hidden = false;
    arrow.style.left = 50 + (x / scale) * 50 + "%";
    arrow.style.top = 50 + (y / scale) * 50 + "%";
    arrow.style.transform =
      scale > 1
        ? `translate(-50%,-50%) rotate(${Math.atan2(y * innerHeight, x * innerWidth)}rad)`
        : "translate(-50%,-115%) rotate(90deg)";
  };
}
