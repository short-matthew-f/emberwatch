import { giftAmounts, startingGold, slotInfo } from "./economy.js";
import { budgets } from "./difficulty.js";
import { heroes } from "./campaign.js";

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
      <strong id="slotSummary"></strong>
      <p id="slotCounts"></p>
      <p id="lightHelp"></p>
      <div class="giveRow">
        <button id="lendSlot">Lend 1 slot</button>
        <button id="reclaimSlot">Take back 1</button>
      </div>
      <p id="loanCounts"></p>
      <small>During Build, lend a slot to the team or take back an unused offer. A used slot returns when its last defense is gone. Party size changes reset loans.</small>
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
  const key = JSON.stringify([build, info]);
  if (root.dataset.key === key) return;
  root.dataset.key = key;
  root.dataset.offered = info.offered;
  const find = (id) => root.querySelector("#" + id);
  find("slotSummary").textContent =
    info.open +
    " open for you · " +
    info.used +
    " / " +
    cap +
    " team slots used";
  find("slotCounts").textContent =
    info.held +
    " of " +
    info.quota +
    " protected free · " +
    info.shared +
    " shared · " +
    info.available +
    " from teammates";
  find("lightHelp").textContent = info.pairOpen
    ? "Your next light fits in the same slot. You still pay gold and mana."
    : "Your first two light defenses (key 5) share one slot. Each additional light uses a full slot.";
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
