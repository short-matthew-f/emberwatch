import { giftAmounts, startingGold, slotInfo } from "./economy.js";
import { budgets } from "./difficulty.js";
import { heroes } from "./campaign.js";
import { towers } from "./game.js";

export function setupGold(panel, mode, change, campaign) {
  panel.querySelector(".routeHead").insertAdjacentHTML(
    "afterend",
    `
    <div class="goldSetup">
      <label>New room <select id="goldMode" aria-describedby="goldHelp">
        <option value="personal">Personal Gold</option>
        <option value="shared">Shared Gold</option>
      </select></label>
      <span id="goldHelp"></span>
    </div>`,
  );
  const select = panel.querySelector("#goldMode");
  const help = panel.querySelector("#goldHelp");
  select.value = mode;
  function refresh() {
    const map = panel.querySelector("#map");
    const base = campaign && map ? budgets[+map.value].gold : 170;
    if (select.value === "shared") {
      help.textContent =
        "One purse. Everyone can spend gold and manage any defense.";
      return;
    }
    const opening = [2, 3, 4].map((n) => {
      const per = startingGold(base, n) / n;
      return (
        n +
        "P " +
        Math.floor(per) +
        (Number.isInteger(per) ? "" : "–" + Math.ceil(per))
      );
    });
    help.textContent =
      "Starting gold each · " +
      opening.join(" / ") +
      ". Invite everyone before spending. Income is split evenly.";
  }
  select.onchange = () => {
    change(select.value);
    refresh();
  };
  refresh();
  return refresh;
}

export function openGift(target, { modal, close, send }) {
  modal(
    "Share gold",
    `<section id="giftPanel" data-player="${target.id}">
    <header><i class="portrait art${target.hero}"></i><div><strong>${target.name}</strong> · ${heroes[target.hero].name}
    <p id="balances"></p></div></header>
    <p>Choose an amount to send immediately.</p>
    <div class="giveRow">${giftAmounts.map((n) => `<button data-give="${n}">Give ● ${n}</button>`).join("")}</div>
    <button id="askGold">Request assistance</button>
    <small>Your teammate decides whether to send gold.</small>
  </section>`,
  );
  const root = document.querySelector("#giftPanel");
  root.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button || button.disabled) return;
    const amount = Number(button.dataset.give);
    if (amount) send({ op: "giveGold", to: target.id, amount });
    else send({ op: "requestGold", to: target.id });
    close();
  };
}

export function refreshGift(root, s, player, close) {
  const target = s.players.find((p) => p.id === +root.dataset.player);
  if (!target || target.offline || !s.personal) return close();
  const key = player.gold + "/" + target.gold;
  if (root.dataset.balances === key) return;
  root.dataset.balances = key;
  root.querySelector("#balances").textContent =
    "You ● " + player.gold + "   ·   " + target.name + " ● " + target.gold;
  for (const button of root.querySelectorAll("[data-give]"))
    button.disabled = player.gold < +button.dataset.give;
}

export function openSlots({ modal, close, send }) {
  modal(
    "Defense slots",
    `
    <section id="slotPanel">
      <strong id="slotSummary" aria-live="polite"></strong>
      <div id="slotCounts">
        <span><b id="protectedCount"></b>Yours free</span>
        <span><b id="sharedCount"></b>Shared free</span>
        <span><b id="offeredCount"></b>From others</span>
      </div>
      <p id="slotRule"></p>
      <p id="lightHelp"></p>
      <div class="giveRow">
        <button id="lendSlot">Lend 1 slot</button>
        <button id="reclaimSlot">Take back 1</button>
      </div>
      <p id="loanCounts"></p>
      <small>During Build, lend a slot or take back an unused offer. A used slot returns when its last defense is gone. Party changes reset loans.</small>
    </section>`,
  );
  const root = document.querySelector("#slotPanel");
  root.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button || button.disabled) return;
    send({ op: button.id, from: Number(root.dataset.offered) });
    close();
  };
}

export function refreshSlots(root, s, player, cap) {
  const info = slotInfo(s, player, cap);
  const build = s.phase === "Build";
  const key = JSON.stringify([build, player.hero, cap, info]);
  if (root.dataset.key === key) return;
  root.dataset.key = key;
  root.dataset.offered = info.offered;
  const find = (id) => root.querySelector("#" + id);
  find("slotSummary").textContent =
    `${info.open} open for you · Team ${info.used}/${cap} used`;
  find("protectedCount").textContent = info.held + "/" + info.quota;
  find("sharedCount").textContent = info.shared;
  find("offeredCount").textContent = info.available;
  find("slotRule").textContent =
    `Your defenses use ${info.mine} ${info.mine === 1 ? "slot" : "slots"}. ` +
    (info.open
      ? "You use your own slots first, then shared slots, then offers."
      : info.used >= cap
        ? "The field is full. Move for free or sell during Build."
        : info.offered
          ? "Take back an unused offer to build."
          : "The remaining slots belong to teammates. Ask them to lend one.");
  const light = towers[heroes[player.hero].kit[4]].name;
  find("lightHelp").classList.toggle("ready", info.pairOpen);
  find("lightHelp").textContent = info.pairBlocked
    ? "Your seat’s pair is still on the field. When either half is gone, your first two lights can share a slot."
    : info.pairOpen
      ? `${light} · No extra slot needed. Pay the usual gold and mana.`
      : info.paired
        ? `Your first two lights share one slot. Each extra ${light} needs its own.`
        : `${light} (5) · Your first two light defenses share one slot. Pay for each separately.`;
  find("loanCounts").textContent =
    info.offered +
    " offered · " +
    info.lent +
    " lent out · " +
    info.borrowed +
    " borrowed";
  find("lendSlot").disabled = !build || !info.canLend;
  find("reclaimSlot").disabled = !build || !info.offered;
}
