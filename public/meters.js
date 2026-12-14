import { waveCount } from "./waves.js";
import { owned, slotsLeft } from "./economy.js";
import { sets } from "./sets.js";
import { artCooldown } from "./arts.js";
import { heroes } from "./campaign.js";
import { limit, dashLength, skillLength } from "./game.js";
import { pathLabel, specialty } from "./paths.js";

// Mount once per match. Health and mana can change on every tick without
// replacing the focused button, its portrait, or its accessible name.
export function mountMeters(hud, touch) {
  const find = (q) => hud.querySelector(q);
  const hero = find("#heroHud");
  hero.innerHTML = `<button><i class="portrait"><span id="autoAim" hidden title="Auto-attack on · Tap Shift to stop">AUTO</span></i><div><b></b><div class="vitals"><span class="life"></span><span class="mana"></span></div><small></small><span class="setCue"></span></div></button>`;
  const button = hero.firstElementChild,
    face = button.firstElementChild,
    title = button.querySelector("b"),
    life = find(".life"),
    mana = find(".mana"),
    slots = button.querySelector("small"),
    setCue = button.querySelector(".setCue");
  const steps = find(".waveTrack");
  const burst = find("#burst"),
    art = find("#art"),
    dash = find("#dash");
  dash.setAttribute("aria-keyshortcuts", "Space");
  function value(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }
  function progress(node, n) {
    const amount = Math.max(0, Math.min(100, Math.ceil(n * 100)));
    if (node.dataset.amount !== String(amount)) {
      node.dataset.amount = amount;
      node.style.setProperty("--amount", amount + "%");
    }
  }
  function cooldown(node, remaining, total) {
    node.classList.toggle("cooling", remaining > 0);
    progress(node, 1 - remaining / total);
  }
  let identity = "",
    round = "";
  return (s, p, level, upgrades) => {
    const key = [p.hero, p.spec, level, p.setCode, upgrades?.summary].join("/");
    if (identity !== key) {
      identity = key;
      const hero = heroes[p.hero],
        path = specialty(p.hero, p.spec);
      title.textContent = (path?.name ?? hero.name) + " · Lv " + level;
      button.classList.toggle("hasChoices", !!upgrades?.label);
      button.title =
        (upgrades?.summary ? upgrades.summary + " · " : "") +
        (s.night ? "Run choices [I] · " : "Armory [I] · ") +
        (path ? pathLabel(p.hero, p.spec) : hero.name) +
        (p.sets
          ?.map((tier, i) => (tier ? " · " + sets[i].name + " ×" + tier : ""))
          .join("") ?? "");
      face.className = "portrait art" + p.hero;
      burst.style.setProperty("--class", "#" + hero.color.toString(16));
    }
    value(life, Math.ceil(p.hp) + "/" + p.max + " HP");
    value(mana, Math.floor(p.mana) + " mana");
    const count = s.personal
      ? owned(s, p) + " built · " + slotsLeft(s, p, limit(s)) + " open"
      : s.builds.length + "/" + limit(s);
    value(
      slots,
      upgrades?.label
        ? count + "  ·  ✦ " + upgrades.label + "  →"
        : s.phase === "Battle" && p.hero === 4
          ? (p.essence || 0) +
            "/3 souls" +
            (p.field ? " · At lantern" : p.legion ? " · Ping to direct" : "")
          : s.phase === "Battle" && p.hero === 5
            ? "Next flask · " + ["Acid", "Oil", "Fire"][p.shots % 3]
            : count +
              (s.personal ? "" : " defenses") +
              (s.night ? " · Picks" : " · Gear") +
              (touch ? "" : " [I]"),
    );
    const cue =
      s.phase !== "Battle" || !p.setCode || p.dead
        ? ""
        : p.volley > 0
          ? "Kestrel · Strike " + Math.ceil(p.volley) + "s"
          : p.overdrive > 0
            ? "Foundry · Haste " + Math.ceil(p.overdrive) + "s"
            : p.sets[3]
              ? "Moonwell · " + p.cycle + "/6"
              : "";
    value(setCue, cue);
    progress(life, p.hp / p.max);
    progress(mana, p.mana / 100);
    button.classList.toggle("wounded", p.hp <= p.max * 0.3);
    cooldown(burst, p.skill, skillLength(p));
    if (p.art) cooldown(art, p.artTime, artCooldown);
    cooldown(dash, p.dash, dashLength(p));
    const stamp = s.phase + s.wave + "/" + s.mode;
    if (round !== stamp) {
      round = stamp;
      hud.classList.toggle("fighting", s.phase === "Battle");
      steps.innerHTML = Array.from({ length: waveCount(s) }, (_, i) => {
        const current = (s.wave - 1) % waveCount(s);
        return `<i class="${i === current ? "now" : i < current ? "cleared" : ""}"></i>`;
      }).join("");
    }
  };
}
