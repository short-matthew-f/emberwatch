import {
  card,
  catalog,
  offersFor,
  weather,
  treasures,
  modeName,
  patrons,
  waveNumber,
  relics,
} from "./realm-data.js";
import { victory, equipReward, emblem } from "./finale.js";
import { pendingDraft, choices } from "./quest.js";
import { slotInfo } from "./economy.js";
import { limit, towers } from "./game.js";
import { battlefields, heroes } from "./campaign.js";
import { works } from "./works.js";
import { arts } from "./arts.js";
import { entranceForecast } from "./entrance-preview.js";
import { enemies } from "./tactics.js";
import { rememberNight } from "./road-client.js";
import { recapLine, voice } from "./watch-voices.js";
import { load, save } from "./road-save.js";
import { guardOrder } from "./road-guard.js";
import { label } from "./bindings.js";
import { dilemmas } from "./briefing.js";
const $ = (id) => document.getElementById(id);
const desc = ([name, text]) => `<strong>${name}</strong><small>${text}</small>`;
export function roadHud(road, action, html, id) {
  const map = () => road?.s.board ?? battlefields[road?.s.map];
  const panel = $("roadPanel");
  const online = road?.online;
  let shownReceipt;
  let key,
    recorded = false;
  if (road) {
    $("speed").hidden = !!online;
    $("menu").textContent = online ? "Party" : "Pause";
    $("trialForm").hidden = true;
    const lobby = $("assembly");
    lobby.oncancel = (e) => e.preventDefault();
    $("copyLobby").onclick = async () => {
      const url = new URL("realm.html?party=" + road.code, location.href).href;
      try {
        await navigator.clipboard.writeText(url);
        $("copyLobby").textContent = "Copied!";
      } catch {
        prompt("Party link", url);
      }
    };
    $("beginBuild").onclick = () => action("begin");
    $("leaveLobby").onclick = () => road.leave();
    $("draft").onclick = (e) => {
      const btn = e.target.closest("[data-pick]");
      if (btn) action("pick", { index: +btn.dataset.pick });
    };
    panel.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "equipDrop") {
        equipReward(road);
        showPanel();
        if (!road.receipt?.equipped) b.textContent = "Check Armory";
      }
      if (b.dataset.vote) road.vote(+b.dataset.vote);
      if (b.dataset.send)
        action("giveGold", { to: +b.dataset.send, amount: 25 });
      if (b.dataset.slot)
        action(b.dataset.slot, { from: road.player.offered || 0 });
      if (b.id === "retryRoad") action("retry");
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
      if (r.kind === "story" && r.id === "shore" && s.saved?.length)
        save("shoreHomes", Math.max(load("shoreHomes", 0), s.saved.length));
      recorded = true;
    }
    panel.dataset.ending = s.phase;
    if (s.phase === "Victory") {
      // A teammate's vote must not restart the loot reveal or steal focus.
      const votes = panel.querySelectorAll("[data-vote]");
      if (
        online &&
        votes.length &&
        shownReceipt === road.receipt &&
        panel.dataset.equipped === String(!!road.receipt?.equipped)
      ) {
        votes.forEach((button, i) => {
          const selected = p.vote === i;
          button.classList.toggle("active", selected);
          button.setAttribute("aria-pressed", String(selected));
          button.querySelector(".voteCount").textContent =
            (selected ? "Your vote · " : "") +
            s.players.filter((u) => u.vote === i).length +
            " / " +
            s.players.length +
            " votes";
        });
        return;
      }
      shownReceipt = road.receipt;
      panel.dataset.equipped = String(!!road.receipt?.equipped);
      html("roadPanel", victory(road, options));
      return;
    }
    const slot = slotInfo(s, p, limit(s));
    const summary = long
      ? `Night ${r.seed} · Act ${r.stage + 1}/5 · ${r.used ? "Retry spent" : "One retry"}${r.salvage ? " · Repeat relic +45 gold" : ""}<p>${desc(weather[r.hazard])} ${desc(treasures[r.gift])}</p>${p.cards.map((k) => card(p.hero, k)[0]).join(" · ")}<p>Party relics · ${r.relics.map((k) => desc(relics[k])).join(" ") || "None yet"}</p>`
      : modeName(r.kind);
    const checkpoint =
      !online && ["Build", "Battle"].includes(s.phase)
        ? road.saved
          ? "Solo saved · Resume at wave " + waveNumber(s) + " setup"
          : "Autosave unavailable · Check browser storage or other tabs"
        : "";
    html(
      "roadPanel",
      `${recapLine(s, p)}<p>${summary}</p><small>${checkpoint}</small>${road.loot ? "<b>" + road.loot + "</b>" : ""}
  ${r.retry && s.phase === "Defeat" ? (s.players[0] === p ? '<button id="retryRoad">Retry this wave</button>' : "Party leader can retry") : ""}
  ${
    online
      ? `<p>Room ${road.code} · Battle continues while this menu is open</p>${s.players.map((u) => `<div>${u.name} · ${heroes[u.hero].name} · ${u.offline ? "Away" : u.gold + " gold"} ${u !== p && s.phase === "Build" ? `<button data-send="${u.id}">Give 25</button>` : ""}</div>`).join("")}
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
    if (art) $("art").title = art.text + " · 25 mana · 14s cooldown";
    $("art").disabled = p.artTime > 0 || s.phase !== "Battle";
    if (!r) return;

    if (online) {
      const lobby = $("assembly");
      if (r.lobby) {
        const host = s.players[0];
        $("partyMap").textContent =
          modeName(r.kind) + " · " + catalog.get(r.id);
        $("lobbyCode").textContent = road.code;
        html(
          "seats",
          Array.from({ length: 4 }, (_, i) => {
            const u = s.players[i];
            return u
              ? `<div><img src="carved-hero-${u.hero}.webp" alt=""><b>${u.name}</b><small>${heroes[u.hero].name} · ${u.offline ? "Rejoining" : u === host ? "Host" : "Joined"}</small></div>`
              : "<div>Open seat</div>";
          }).join(""),
        );
        $("beginBuild").hidden = host !== p;
        $("beginBuild").disabled = s.players.some((u) => u.offline);
        $("lobbyStatus").textContent = $("beginBuild").disabled
          ? "Waiting for a hero to reconnect…"
          : (host === p
              ? "Beginning construction closes new seats."
              : "Waiting for " + host.name + " to start construction.") +
            " · " +
            voice(s, p, 0);
        if (!lobby.open) lobby.showModal();
      } else if (lobby.open) lobby.close();
    }
    const draft = !r.lobby && pendingDraft(s, p);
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
          ? `<b>${!p.cards.length ? "Choose one calling for the night" : "Choose a power"} · Act ${r.stage + 1}</b><div>${offersFor(
              r.seed,
              p,
            )
              .map(
                (k, i) =>
                  `<button data-pick="${i}">${emblem(k)}${k >= 15 && k < 18 ? "Evolve " + card(p.hero, k - 3)[0] : ""}${desc(card(p.hero, k))}</button>`,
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
  function scout(s, p, selectedGate) {
    const m = s.board ?? battlefields[s.map],
      r = s.realm;
    const { gates, total } = entranceForecast(s, id);
    const title = heroes[p.hero],
      patron = patrons[r?.patron];
    const boss = patron?.[0] ?? m.boss;
    const gateLabel = ({ name, start: origin }) => {
      const direction = [
        origin[1] < -10 ? "north" : origin[1] > 10 ? "south" : "",
        origin[0] < -10 ? "west" : origin[0] > 10 ? "east" : "",
      ].join("");
      return direction && direction !== String(name).toLowerCase()
        ? `${name} (${direction})`
        : name;
    };
    const busiest = gates.reduce(
      (a, g, i) => (g.count > gates[a].count ? i : a),
      0,
    );
    const gate = (g, i) => {
      if (!g.count) return "";
      return `<p class="${i === selectedGate ? "pickedGate" : ""}"><b>${gateLabel(g)} · ${g.count}</b><br>${g.types
        .map((n, j) =>
          n ? `${n} × ${j === 3 ? boss : enemies[j]?.[0] || "Troop"}` : "",
        )
        .filter(Boolean)
        .join(" · ")}</p>`;
    };
    const types = enemies.filter((_, i) => gates.some((g) => g.types[i]));
    $("intel").innerHTML = `<h2>Wave ${waveNumber(s)} · ${total} arrivals</h2>
   ${p.art ? desc([arts[p.hero][p.art - 1].name + " [" + label("b") + "]", arts[p.hero][p.art - 1].text + " · 25 mana · 14s cooldown"]) : ""}
   <p>${dilemmas[r?.id] ?? ""}</p>
   ${r && r.id !== "shore" ? "<p>Every crystal must survive. The first time one falls to 15% health, it shields itself for three seconds. Rush to the blue ring.</p>" : ""}
   ${guardOrder(s) ? `<p><b>Gold shields · ${guardOrder(s)}</b><br>Strike with a hero at any range. Two different defense types can break the shield before it reaches the last 10 units around a crystal. A broken shield exposes the target for 1.5 seconds.</p>` : ""}
   ${r?.kind === "long" ? `<p>${desc(weather[r.hazard])}${desc(treasures[r.gift])}</p>Planned waves · ${r.waves.join(" → ")}` : ""}
   ${s.phase === "Build" && r?.turn === 0 && gates[busiest]?.count ? `<p><b>Start with ${towers[title.kit[0]].short} [1] covering the approach from ${gateLabel(gates[busiest])}.</b> ${m.sites.length > 1 ? "Cover each crystal before doubling up." : "Add a second defense type where their ranges overlap."}</p>` : ""}
   ${
     r?.kind === "story"
       ? `<p>From wave ${waveNumber(
           s,
           r.waves.find((w) => w >= 4),
         )}, alternate hits from two of your tower types within two seconds for 25% extra damage on the second hit.</p>`
       : ""
   }
   ${gates.map(gate).join("")}
   <p>${types.map((t) => t[0] + " · " + t[1]).join("<br>")}</p>
   ${patron ? desc(patron) : ""}
   <p>${works[s.map]?.tip ?? ""}</p><p>${title.style} ${title.skill} [${label("q")}] · ${title.ability}</p>
`;
    $("scouting").showModal();
    $("intel")
      .querySelector(".pickedGate")
      ?.scrollIntoView({ block: "nearest" });
  }
  return { update, showPanel, scout };
}
