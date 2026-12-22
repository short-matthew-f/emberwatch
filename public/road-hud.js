import {
  card,
  catalog,
  offersFor,
  weather,
  treasures,
  modeName,
  patrons,
  relics,
} from "./realm-data.js";
import { pendingDraft, choices } from "./quest.js";
import { slotInfo } from "./economy.js";
import { forecast, limit, towers } from "./game.js";
import { battlefields, heroes } from "./campaign.js";
import { works } from "./works.js";
import { arts } from "./arts.js";
import { gateForecast, enemies } from "./tactics.js";
import { rememberNight } from "./road-client.js";
const $ = (id) => document.getElementById(id);
const desc = ([name, text]) => `<strong>${name}</strong><small>${text}</small>`;
export function roadHud(road, action, html) {
  const map = () => road?.s.board ?? battlefields[road?.s.map];
  const panel = $("roadPanel");
  const online = road?.online;
  let key,
    recorded = false;
  if (road) {
    $("speed").hidden = !!online;
    $("menu").textContent = online ? "Party" : "Pause";
    $("trialForm").hidden = true;
    $("draft").onclick = (e) => {
      const btn = e.target.closest("[data-pick]");
      if (btn) action("pick", { index: +btn.dataset.pick });
    };
    panel.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.vote) road.vote(+b.dataset.vote);
      if (b.dataset.send)
        action("giveGold", { to: +b.dataset.send, amount: 25 });
      if (b.dataset.slot)
        action(b.dataset.slot, { from: road.player.offered || 0 });
      if (b.id === "retryRoad") action("retry");
      if (b.id === "invite") {
        const link = new URL("realm.html?party=" + road.code, location.href)
          .href;
        navigator.clipboard
          ?.writeText(link)
          .then(() => (b.textContent = "Copied!"))
          .catch(() => prompt("Party link", link)) ??
          prompt("Party link", link);
      }
    };
    document.querySelector("dialog").addEventListener("click", (e) => {
      if (e.target.closest("a")) road.leave?.();
    });
  }
  function showPanel() {
    if (!road) return;
    const { s, player: p } = road,
      r = s.realm;
    const long = r.kind === "long",
      options = s.phase === "Victory" ? choices(r) : [];
    if (!recorded && s.phase === "Victory") {
      rememberNight(s, p);
      recorded = true;
    }
    const slot = slotInfo(s, p, limit(s));
    const summary = long
      ? `Night ${r.seed} · Act ${r.stage + 1}/5 · ${r.used ? "Retry spent" : "One retry"}<p>${desc(weather[r.hazard])} ${desc(treasures[r.gift])}</p>${p.cards.map((k) => card(p.hero, k)[0]).join(" · ")}<p>Party relics · ${r.relics.map((k) => desc(relics[k])).join(" ") || "None yet"}</p>`
      : modeName(r.kind);
    html(
      "roadPanel",
      `<p>${summary}</p>${road.loot ? "<b>" + road.loot + "</b>" : ""}
  ${r.retry && s.phase === "Defeat" ? (s.players[0] === p ? '<button id="retryRoad">Retry this wave</button>' : "Party leader can retry") : ""}
  ${options.length ? `<h3>${online ? "Vote for" : "Choose"} the next road</h3>${options.map(({ id, hazard, gift }, i) => `<button data-vote="${i}" class="${p.vote === i ? "active" : ""}">${catalog.get(id)} ${online ? "· " + s.players.filter((u) => u.vote === i).length + " votes" : ""}${long ? "<small>" + weather[hazard].join(" · ") + "</small>" + desc(treasures[gift]) + "Relic · " + desc(relics[gift]) : ""}</button>`).join("")}${online ? "<p>Everyone votes. The first seated voter among tied choices breaks a tie.</p>" : ""}` : long && s.phase === "Victory" ? "<h3>Dawn breaks · Five acts survived</h3>" : ""}
  ${
    online
      ? `<p>Room ${road.code} ${s.phase === "Build" && s.wave === 1 && !s.builds.length && s.players.length < 4 && (!long || !r.stage) ? '<button id="invite">Copy invite</button><small>Invite friends before placing a tower.</small>' : ""}</p>${s.players.map((u) => `<div>${u.name} · ${heroes[u.hero].name} · ${u.offline ? "Away" : u.gold + " gold"} ${u !== p && s.phase === "Build" ? `<button data-send="${u.id}">Give 25</button>` : ""}</div>`).join("")}
  ${s.phase === "Build" ? `<p>${slot.held} protected · ${slot.shared} shared · ${slot.offered} offered</p><button data-slot="lendSlot" ${slot.canLend ? "" : "disabled"}>Lend a slot</button><button data-slot="reclaimSlot" ${slot.offered ? "" : "disabled"}>Take back</button>` : ""}`
      : ""
  }
  <p><a href="realm.html?kind=${r.kind}&amp;hero=${p.hero}">Return to war table</a></p>`,
    );
  }
  function update(s, p) {
    const r = s.realm;
    const art = p.art && arts[p.hero][p.art - 1];
    html(
      "art",
      art
        ? art.name + (p.artTime > 0 ? " " + Math.ceil(p.artTime) + "s" : " [B]")
        : "",
    );
    $("art").disabled = p.artTime > 0 || s.phase !== "Battle";
    if (!r) return;

    const draft = pendingDraft(s, p);
    const state = [
      r.draft,
      draft,
      s.wave,
      s.phase,
      s.players.length,
      p.cards?.length,
    ].join();
    if (key !== state) {
      key = state;
      html(
        "draft",
        draft
          ? `<b>Choose a power · Act ${r.stage + 1}</b><div>${offersFor(
              r.seed,
              p,
            )
              .map(
                (k, i) =>
                  `<button data-pick="${i}">${desc(card(p.hero, k))}</button>`,
              )
              .join("")}</div>`
          : "",
      );
    }
    if (online)
      html(
        "partyLine",
        `${road.code} · ${s.phase === "Build" ? s.players.filter((p) => p.ready).length + "/" + s.players.length + " ready" : s.players.length + " heroes"}${s.players.some((p) => p.offline) ? " · Rejoining…" : ""}`,
      );
    if (!r.core) return;
    const m = map(),
      w = works[s.map];
    html(
      "operate",
      m.diversion
        ? "Drawbridge [E]"
        : w && s.phase === "Build"
          ? w.name + " · " + (w.options[s.works - 1] || "Off") + " [E]"
          : m.jumps
            ? "Warp [E]"
            : "",
    );
  }
  function scout(s, p) {
    const m = s.board ?? battlefields[s.map],
      r = s.realm;
    const { gates, total } = r?.core ? gateForecast(s) : forecast(s);
    const title = heroes[p.hero],
      patron = patrons[r?.patron];
    const boss = patron?.[0] ?? m.boss;
    const gate = (g, i) => {
      if (!g.count) return "";
      const route = g.queue[0].route;
      const label =
        m.gateNames?.[i] ??
        m.entrances?.[i]?.name ??
        m.gates?.[i]?.name ??
        String.fromCharCode(65 + i);
      const origin = m.paths[route]?.[0];
      return `<p><b>${label} · ${g.count}${origin ? " · " + (origin[1] < -10 ? "North" : origin[1] > 10 ? "South" : "") + (origin[0] < -10 ? " west" : origin[0] > 10 ? " east" : "") : ""}</b><br>${g.types
        .map((n, j) =>
          n ? `${n} × ${j === 3 ? boss : enemies[j]?.[0] || "Troop"}` : "",
        )
        .filter(Boolean)
        .join(" · ")}</p>`;
    };
    const types = enemies.filter((_, i) => gates.some((g) => g.types[i]));
    $("intel").innerHTML = `<h2>Wave ${s.wave} · ${total} arrivals</h2>
   ${r?.kind === "long" ? `<p>${desc(weather[r.hazard])}${desc(treasures[r.gift])}</p>Planned waves · ${r.waves.join(" → ")}` : ""}
   ${gates.map(gate).join("")}
   <p>${types.map((t) => t[0] + " · " + t[1]).join("<br>")}</p>
   ${patron ? desc(patron) : ""}
   <p>${works[s.map]?.tip ?? ""}</p><p>${title.style} ${title.skill} [Q] · ${title.ability}</p>
   <b>Open with ${towers[title.kit[0]].short} near each threatened crystal. Add support after you have damage.</b>`;
    $("scouting").showModal();
  }
  return { update, showPanel, scout };
}
