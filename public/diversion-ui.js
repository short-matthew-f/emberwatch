import {
  approachingFork,
  eligible,
  windowSeconds,
  diversionOpen,
} from "./diversions.js";
import { forecast } from "./game.js";

const icons = {
  west: "M2 19h20M4 16V5h3v11M17 16V5h3v11M7 8q5 8 10 0M7 15l4-3m2 0 4 3",
  east: "M4 13V4h16v9M8 4v8m4-8v8m4-8v8M2 16q2-2 5 0t5 0 5 0 5 0M2 20q2-2 5 0t5 0 5 0 5 0",
};
export function mountDiversion(hud, map, send) {
  const d = map.diversion;
  if (!d) return null;
  const button = document.createElement("button");
  button.id = "divert";
  button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="${icons[d.direction]}"/></svg><span>${d.name}<small></small></span><kbd>E</kbd>`;
  const label = button.querySelector("small");
  hud.append(button);
  let key = "",
    queue,
    command;
  button.onclick = () => {
    if (command && !button.disabled) send(command);
  };
  return (s, p) => {
    const build = s.phase === "Build",
      sw = s.diversion;
    const stamp = [s.map, s.wave, s.roll, s.night?.seed, s.players.length].join(
      "/",
    );
    if (key !== stamp) {
      queue = forecast(s).gates[1].queue.filter(eligible);
      key = stamp;
    }
    const remaining = Math.max(0, Math.ceil((sw?.until || 0) - s.time));
    const pending =
      build ||
      queue.some((e) => e.slot <= s.left) ||
      s.enemies.some((e) => approachingFork(map, e));
    button.hidden = !build && (s.phase !== "Battle" || !queue.length);
    button.disabled = !!p.dead || (!build && (!!sw || !pending));
    command = {
      op: "divert",
      phase: s.phase,
      wave: s.wave,
      map: s.map,
      ...(build ? { auto: !sw?.auto } : {}),
    };
    const lit = diversionOpen(s) && (build || remaining || pending);
    const status = build
      ? sw?.auto
        ? "Auto on"
        : "Auto off"
      : !pending && !sw?.count
        ? "Fork clear"
        : !sw
          ? "Arm " + d.direction
          : sw.armed
            ? "Armed"
            : remaining
              ? remaining + "s · " + sw.count + " sent"
              : sw.count + " diverted";
    if (label.textContent !== status) {
      label.textContent = status;
      button.classList.toggle("lit", lit);
      if (build) button.setAttribute("aria-pressed", String(!!sw?.auto));
      else button.removeAttribute("aria-pressed");
      button.title = `${build ? "Toggle automatic use each wave" : "Arm once this wave"} [E] · ${windowSeconds}s from the next center arrival. ${d.detail}`;
    }
  };
}
