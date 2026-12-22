import { waveCount } from "./waves.js";
import { slotInfo } from "./economy.js";
import { sets } from "./sets.js";
import { artCooldown } from "./arts.js";
import { heroes } from "./campaign.js";
import { limit, dashLength, skillLength, towers } from "./game.js";
import { pathLabel, specialty } from "./paths.js";

// Only the portrait strip is live when the party menu is closed. Keep the
// gift buttons mounted while health, cooldowns and wallets change.
export function mountParty(hud, code) {
  const find = (q) => hud.querySelector(q);
  const team = find("#team"),
    faces = find("#faces"),
    rows = find("#partyRows");
  const ping = find(".ping"),
    toggle = find("#partyToggle");
  toggle.hidden = false;
  find("#room").textContent = "Room " + code + " · Copy invite";
  let members = [];
  return (s, player, region, latency) => {
    const others = s.players.filter((u) => u.id !== player.id);
    if (
      others.length !== members.length ||
      others.some((u, i) => members[i].id !== u.id)
    ) {
      faces.replaceChildren();
      rows.replaceChildren();
      members = others.map((u) => {
        const face = document.createElement("i");
        const row = document.createElement(s.personal ? "button" : "div");
        row.className = "member";
        if (s.personal) {
          row.dataset.gift = u.id;
          row.title = "Give gold or request assistance";
        }
        row.innerHTML =
          '<i class="portrait"></i><div></div><b class="coins"></b>';
        faces.append(face);
        rows.append(row);
        return {
          id: u.id,
          face,
          row,
          name: row.children[1],
          coins: row.lastElementChild,
        };
      });
    }
    for (const [i, u] of others.entries()) {
      const { face, row, name, coins } = members[i];
      const status = u.offline
        ? "Offline"
        : u.dead
          ? "Down"
          : u.ready
            ? "Ready"
            : "";
      const hp = Math.ceil(u.hp);
      const title =
        u.name + " · " + heroes[u.hero].name + " · " + (status || hp + " HP");
      const health = (u.offline ? 0 : Math.ceil((100 * u.hp) / u.max)) + "%";
      if (face.style.getPropertyValue("--hp") !== health)
        face.style.setProperty("--hp", health);
      if (face.title !== title) {
        face.title = title;
        face.className =
          "portrait art" +
          u.hero +
          (u.dead || u.offline ? " down" : u.ready ? " ready" : "");
        face.setAttribute("aria-label", title);
      }
      if (team.hidden) continue;
      if (row.firstElementChild.className !== face.className)
        row.firstElementChild.className = face.className;
      if (row.style.getPropertyValue("--hp") !== health)
        row.style.setProperty("--hp", health);
      row.classList.toggle("down", !!(u.dead || u.offline));
      if (s.personal && row.disabled !== !!u.offline)
        row.disabled = !!u.offline;
      const text =
        title +
        (status === "Ready" ? " · " + hp + " HP" : "") +
        (u.offline || u.dead
          ? ""
          : u.skill > 0
            ? " · Q " + Math.ceil(u.skill) + "s"
            : " · Q ✓");
      if (name.textContent !== text) name.textContent = text;
      const wallet = s.personal ? "● " + u.gold + (u.offline ? "" : " ⇄") : "";
      if (coins.textContent !== wallet) coins.textContent = wallet;
    }
    if (team.hidden) return;
    const connection =
      region.toUpperCase() +
      " · " +
      (latency === null ? "…" : Math.round(latency) + " ms") +
      (s.personal ? " · Personal Gold" : " · Shared Gold");
    if (ping.textContent !== connection) ping.textContent = connection;
  };
}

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
    slots = find("#slots"),
    slotOpen = find("#slotOpen"),
    slotTeam = find("#slotTeam"),
    slotMenu = find("#slotMenu"),
    note = button.querySelector("small"),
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
    const cap = limit(s);
    const { open, used, pairOpen, canLend, offered, pairBlocked, paired } =
      slotInfo(s, p, cap);
    const light = towers[heroes[p.hero].kit[3]].name;
    const build = s.phase === "Build";
    if (s.personal) {
      value(slotOpen, open + " open");
      value(slotTeam, "Team " + used + "/" + cap);
      value(
        slotMenu,
        build && canLend ? "Lend ›" : build && offered ? "Recall ›" : "Slots ›",
      );
      slots.parentElement.classList.toggle(
        "pairReady",
        !pairBlocked && !paired,
      );
    } else value(slots, used + " / " + cap);
    slots.parentElement.classList.toggle("pairOpen", !!pairOpen);
    const capacity =
      (s.personal
        ? open +
          " open for you · " +
          (pairOpen ? light + " fits without another slot · " : "") +
          (build && canLend ? "View or lend slots · " : "View slots · ")
        : "") +
      used +
      " of " +
      cap +
      " team slots used";
    if (slots.title !== capacity) {
      slots.title = capacity;
      slots.setAttribute("aria-label", capacity);
    }
    value(
      note,
      upgrades?.label
        ? "✦ " + upgrades.label + "  →"
        : s.phase === "Battle" && p.hero === 4
          ? (p.essence || 0) +
            "/3 souls" +
            (p.field ? " · At lantern" : p.legion ? " · Ping to direct" : "")
          : s.phase === "Battle" && p.hero === 5
            ? "Next flask · " + ["Acid", "Oil", "Fire"][p.shots % 3]
            : s.phase === "Build"
              ? (s.night ? "Picks" : "Gear") + (touch ? "" : " [I]")
              : "",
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
