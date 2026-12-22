import { directional } from "./emplacements.js";
import { heroes } from "./campaign.js";
import { towers } from "./game.js";

export function firstWaveStep(s, choice, fired, burst) {
  if (!s.campaign || s.map !== 0 || s.mode !== 0) return null;
  if (s.wave > 1) return s.wave === 2 && s.phase === "Build" ? "loot" : null;
  if (s.phase === "Battle") return !fired ? "fight" : !burst ? "skill" : "hold";
  if (s.phase !== "Build") return null;
  if (s.builds.length) return choice < 0 ? "ready" : null;
  if (s.gold < towers[heroes[s.players[0].hero].kit[0]].price) return "ready";
  if (choice < 0) return "choose";
  return towers[choice].price > s.gold ? "cost" : "place";
}

export function firstWaveGuide(hud, view, enabled, finish) {
  const tip = document.createElement("aside"),
    marker = document.createElement("div");
  tip.id = "firstWave";
  tip.setAttribute("aria-live", "polite");
  marker.id = "buildHere";
  marker.setAttribute("aria-hidden", "true");
  marker.innerHTML = "<i></i><i></i><i></i><i></i>";
  tip.hidden = marker.hidden = true;
  hud.append(tip, marker);
  const touch = matchMedia("(pointer:coarse)").matches;
  let active = enabled,
    fired = false,
    burst = false,
    previous,
    focus,
    position;
  function stop() {
    active = false;
    tip.hidden = marker.hidden = true;
    focus?.classList.remove("guided");
    hud.classList.remove("coaching");
    finish();
  }
  function update(s, choice, input) {
    if (!active) return;
    const p = s.players[0];
    if (s.phase === "Battle") {
      fired ||= input.fire;
      burst ||= p.skill > 0;
    }
    const step = firstWaveStep(s, choice, fired, burst);
    if (!step) {
      if (s.map === 0 && s.wave >= 2) stop();
      else if (previous) {
        tip.hidden = marker.hidden = true;
        focus?.classList.remove("guided");
        hud.classList.remove("coaching");
        previous = null;
      }
      return;
    }
    let offscreen = false;
    if (step === "place") {
      const f = view.frame();
      const x = 50 - (50 * f.x) / f.halfWidth,
        y = 50 + (50 * (2.4 - f.z)) / f.halfDepth,
        width = Math.max(34, (innerWidth * 1.35) / f.halfWidth);
      offscreen = x < 5 || x > 95 || y < 6 || y > 90;
      if (
        !offscreen &&
        (position?.x !== x || position.y !== y || position.width !== width)
      ) {
        position = { x, y, width };
        marker.style.left = x + "%";
        marker.style.top = y + "%";
        marker.style.width = width + "px";
      }
    }
    const stamp = [step, choice, p.hero, offscreen].join("/");
    if (previous !== stamp) {
      previous = stamp;
      const hero = heroes[p.hero],
        starter = towers[hero.kit[0]],
        tower = towers[choice];
      const select = touch ? "Tap" : "Select";
      const actions = {
        choose: [
          1,
          "Protect the crystal",
          `${select} <b>${starter.name}</b> ${touch ? "on the left" : "with <kbd>1</kbd>"} to cover the center road. It costs ${starter.price} gold.`,
          "#tray [data-type='0']",
        ],
        cost: [
          1,
          "Spend your gold",
          `Try <b>${starter.name}</b> for ${starter.price} gold. You can upgrade it later.`,
          "#tray [data-type='0']",
        ],
        place: [
          2,
          "Cover the crossroads",
          offscreen
            ? touch
              ? "Tap the map button for an overview."
              : "Press V for an overview of the crossing."
            : `${touch ? "Tap" : "Click"} the glowing circle to build <b>${tower?.name}</b>. ${directional(choice) ? "Drag up the center road to aim, then release." : "All three roads meet here."}`,
        ],
        ready: [
          3,
          "Send the first wave",
          `Follow the gold arrows to see where enemies enter. ${touch ? "Tap <b>Start Wave</b>" : "Press <kbd>G</kbd> when ready"}.`,
          "#ready",
        ],
        fight: [
          4,
          "Fight beside your towers",
          touch
            ? "Move with the stick. Hold <b>Fire</b> to attack nearby foes."
            : "Tap <kbd>Shift</kbd> to toggle auto-attack. Move with <kbd>WASD</kbd> and dash with <kbd>Space</kbd>.",
          touch ? "#attack" : null,
        ],
        skill: [
          4,
          hero.skill,
          `${touch ? "Tap your skill" : "Press <kbd>Q</kbd>"} when foes close in. ${hero.ability}.`,
          "#burst",
        ],
        hold: [
          4,
          "Hold the line",
          "Blue armor resists hero attacks. Let a tower hit the Brute or stop it with a Barricade or Titan.",
        ],
        loot: [
          5,
          "First wave cleared",
          `Your first drop in each slot equips automatically. ${touch ? "Open Party camp → Armory" : "Press <kbd>I</kbd>"} to check your gear.`,
          "#heroHud",
        ],
      };
      const [n, title, body, target] = actions[step];
      focus?.classList.remove("guided");
      focus = target && hud.querySelector(target);
      focus?.classList.add("guided");
      tip.hidden = false;
      hud.classList.add("coaching");
      tip.dataset.step = step;
      tip.innerHTML = `<header>First watch · ${n} / 5<button type="button" id="skipGuide">${step === "loot" ? "Done" : "Skip"}</button></header><strong>${title}</strong><p>${body}</p><div>${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div>`;
      tip.querySelector("button").onclick = stop;
      marker.hidden = step !== "place" || offscreen;
    }
  }
  return {
    update,
    stop,
    gear() {
      if (active && tip.dataset.step === "loot") stop();
    },
  };
}
