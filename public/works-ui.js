import { works, lavaHot } from "./works.js";
import { infusions, infusionHint } from "./infusion.js";
export function mountWorks(hud, id, send) {
  const w = works[id];
  if (!w) return null;
  const el = document.createElement("button");
  el.id = "divert";
  el.title = w.tip + " [Y] Cycle during building.";
  el.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="' +
    w.color +
    '" stroke-width="1.6"><path d="M12 1 22 12 12 23 2 12Z M12 7 16 12 12 17 8 12Z M2 12H8 M16 12H22"/></svg><span>' +
    w.name +
    "<small></small></span><kbd>Y</kbd>";
  const label = el.querySelector("small");
  hud.append(el);
  let command;
  el.onclick = () => send(command);
  return (s, p) => {
    const build = s.phase === "Build";
    el.hidden = !build && (!s.works || s.phase !== "Battle");
    el.disabled = !build || !!p.dead;
    el.classList.toggle("lit", !!s.works);
    command = {
      op: "works",
      map: id,
      wave: s.wave,
      from: s.works,
      choice: (s.works + 1) % (w.options.length + 1),
    };
    const t = s.time % 12;
    const status = build
      ? " ›"
      : id === 7 && s.engine?.until
        ? s.engine.until > s.time
          ? " · " + Math.ceil(s.engine.until - s.time) + "s"
          : " · Spent"
        : id === 5
          ? lavaHot(s)
            ? " · Hot"
            : " · " + Math.ceil(t < 6 ? 6 - t : 18 - t) + "s"
          : id === 1
            ? " · " + Math.ceil(16 - (s.time % 16)) + "s"
            : id === 6
              ? " · Active"
              : "";
    const text = (w.options[s.works - 1] || "Off") + status;
    if (label.textContent !== text) label.textContent = text;
  };
}
export function infusionMenu(b, modal, close, send) {
  const from = b.element || 0;
  modal(
    "Infuse defense",
    '<div id="elements"><p>' +
      infusionHint +
      "</p>" +
      [1, 2, 0]
        .map(
          (i) =>
            '<button data-element="' +
            i +
            '" aria-pressed="' +
            (i === from) +
            '"><b>' +
            ["◇ Clear", "✦ Cinder", "❄ Rime"][i] +
            "</b> " +
            ["Remove the infusion", "Prime for damage", "Slow the column"][i] +
            (i === from ? " ✓" : "") +
            "</button>",
        )
        .join("") +
      "<p>Steam deals " +
      (b.level === 5 ? 36 : 24) +
      " base damage. Place two different infusions together to trigger it.</p></div>",
  );
  document.querySelector("#elements").onclick = (e) => {
    const button = e.target.closest("[data-element]");
    if (!button) return;
    close();
    send({ op: "infuse", id: b.id, from, element: +button.dataset.element });
  };
}
export const elementButton = (b, battle) =>
  b.level < 4
    ? ""
    : battle
      ? "<span>" + infusions[b.element || 0] + "</span>"
      : '<button data-op="infuse" data-attuned="' +
        (b.element || 0) +
        '">' +
        (infusions[b.element] || "✦ Infuse") +
        "</button>";
