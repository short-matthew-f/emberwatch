import {
  heroes,
  affixes,
  comparison,
  itemName,
  qualities,
  slots,
} from "./campaign.js";
import { equip, relicText } from "./forge.js";
import { art } from "./armory.js";
import { heroSave, save } from "./road-save.js";
import { catalog, relics, treasures, weather, modeName } from "./realm-data.js";
import { preview, dilemmas } from "./briefing.js";
import { recapLine } from "./watch-voices.js";

// Engraved emblems for the three calling families and shared powers.
const signs = [
  "M7 38L34 11M23 11H35V23M12 12Q43 32 32 39L5 12Z",
  "M22 5L37 11V23Q36 34 22 40Q8 34 7 23V11ZM22 6V39M8 18H36",
  "M4 29L22 10L17 22H39L21 38L26 27ZM6 36H14M31 10H38",
  "M22 6A16 16 0 1 1 21.9 6M22 12V22L30 26",
  "M22 4Q24 16 33 19L34 13Q46 38 22 40Q2 38 9 18L15 24Z",
  "M8 38V13L16 7V13H28V7L36 13V38ZM18 38V26Q22 20 26 26V38",
  "M22 38L7 22Q0 6 16 9L22 15L28 9Q44 6 37 22Z",
  "M8 29L30 6L38 5L37 14L15 35M7 24L22 39M5 39L13 31",
  "M22 3L27 16L40 22L27 27L22 41L17 27L4 22L17 16Z",
  "M13 5H28L25 22L39 30V36H7L12 23ZM5 12H14M4 18H12",
  "M8 24A14 14 0 1 0 36 24A14 14 0 1 0 8 24M22 16V32M16 24H28",
  "M5 7L17 17L11 23L22 38L34 24L28 18L40 7M22 6V25",
];
export function emblem(i) {
  const k = i < 12 ? i : i < 18 ? i % 3 : ((i - 18) % 9) + 3;
  return `<svg class="crestSign" aria-hidden="true" viewBox="0 0 44 44"><path d="${signs[k]}" fill="#efac4044" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function equipReward(road) {
  const receipt = road.receipt;
  if (
    !receipt?.stored ||
    receipt.auto ||
    receipt.equipped ||
    receipt.road !== road.s.realm.id ||
    road.s.phase !== "Victory" ||
    receipt.hero !== road.player.hero ||
    receipt.drop.wave !== road.s.wave
  )
    return;
  const value = heroSave(receipt.hero),
    item = value.bag.find((o) => same(o, receipt.item));
  if (!item || !equip(value, item)) return;
  save("emberHero" + receipt.hero, value);
  receipt.equipped = true;
}
const colors = ["#fff1dc", "#95e5bd", "#7bdbff", "#d7adff", "#ffcd63"];
function prize(road) {
  const a = road.receipt;
  if (!a || a.road !== road.s.realm.id || a.drop.wave !== road.s.wave)
    return "<p>Check the Armory for your equipment.</p>";
  const { item, hero, drop } = a,
    current = heroSave(hero),
    previous = current.gear[item.slot];
  const equipped = a.auto || a.equipped;
  const change = comparison(current, item)
    .map((v, i) => (v ? (v > 0 ? "+" : "") + v + "% " + affixes[i] : ""))
    .filter(Boolean)
    .join(" · ");
  return `<div class="prize" style="--shine:${colors[item.rarity]}">
 ${art(item, hero)}
 <div><small>${qualities[item.rarity]} ${item.slot ? slots[item.slot] : ["Bow", "Hammer", "Staff", "Wand", "Scepter", "Flask"][hero]} · +${drop.xp} XP · Lv ${a.level}</small>
 <strong>${itemName(item, hero)}</strong>
 +${item.value}% ${affixes[item.stat]}${item.boss ? " · " + relicText(item) : ""}
 ${!equipped && previous && a.stored ? `<small>vs ${itemName(previous, hero)} · ${change || "Same total stats"}</small>` : ""}</div>
 ${!a.stored ? `Salvaged · +${a.shards} shards` : equipped ? "<b>✓ Equipped</b>" : '<button id="equipDrop">Equip</button>'}
 </div>`;
}
export function relicReward(r) {
  const [name, description] = relics[r.gift],
    repeat = r.relics.includes(r.gift);
  const dawn = r.stage === 4;
  return `<div class="prize" style="--shine:#86ead6">${emblem([4, 0, 8, 2, 10][r.gift])}
 <div><small>${dawn ? "Five acts survived" : repeat ? "Repeat relic · +45 gold next battle" : "Party relic earned"}</small>
 <strong>${dawn ? "The night is over" : name}</strong>
 ${dawn ? "Your watch ends at dawn." : description}
 <small>Party relics · ${[...new Set(dawn ? r.relics : [...r.relics, r.gift])].map((k) => relics[k][0]).join(" · ") || "—"}</small></div></div>`;
}
const laurel = `<svg aria-hidden="true" class="laurel" viewBox="0 0 110 42">
 <path d="M2 14Q48 47 108 23" stroke="#efc475" stroke-width="2" fill="none"/>
 ${Array.from(
   { length: 6 },
   (
     _,
     n,
   ) => `<g transform="translate(${18 + n * 14} ${31 - (n - 3) ** 2 * 1.1}) rotate(${24 - 7 * n})">
 <path d="M1 0Q-11 -1 -14 -11Q-4 -11 1 0" fill="#ffdf8d"/>
 <path d="M1 0Q-9 0 -15 8Q-4 10 1 0" fill="#c58740"/></g>`,
 ).join("")}
 </svg>`;
export function victory(road, options) {
  const { s, player: p, online } = road,
    r = s.realm,
    long = r.kind === "long";
  const stat = (value, name) => `<div><b>${value}</b> ${name}</div>`;
  const route = (o, i) => {
    const { id, hazard, gift } = o;
    const reward = !long
      ? ""
      : r.stage === 3
        ? "Reach dawn"
        : r.relics.includes(gift) || r.gift === gift
          ? "Repeat · +45 gold next road"
          : "Win " + relics[gift][0];
    return `<button data-vote="${i}" class="${p.vote === i ? "active" : ""}" aria-pressed="${p.vote === i}">
   ${preview(id)}<strong>${catalog.get(id)}</strong><small>${dilemmas[id]}</small>
   ${long ? `<small class="risk">${weather[hazard].join(" · ")}</small><small class="boon">${treasures[gift].join(" · ")}</small><b title="${relics[gift][1]}">${reward}</b>` : ""}
   ${online ? `<small class="voteCount">${p.vote === i ? "Your vote · " : ""}${s.players.filter((u) => u.vote === i).length} / ${s.players.length} votes</small>` : ""}</button>`;
  };
  return `<div class="triumph"><div class="wreath">✦ &nbsp; ${modeName(r.kind)} · ${catalog.get(r.id)} &nbsp; ✦</div>
 <h2>${laurel}${long && r.stage === 4 ? "Dawn breaks" : "Victory"}${laurel}</h2>
 <div class="laurels">${stat(s.kills, "foes defeated")}${stat(r.clean || 0, r.clean === 1 ? "flawless wave" : "flawless waves")}${r.saves ? stat(r.saves, r.saves === 1 ? "last stand won" : "last stands won") : ""}${stat(Math.round((100 * s.heroDamage) / Math.max(1, s.heroDamage + s.defenseDamage)) + "%", "hero damage")}${stat(Math.round(p.damage).toLocaleString(), "your damage")}${online ? stat(p.kills, "your kills") : ""}</div>
 ${long ? relicReward(r) : prize(road)}
 ${recapLine(s, p)}
 ${options.length ? `<h3>${online ? "Vote for" : "Choose"} the next road</h3><div class="routes">${options.map(route).join("")}</div>${online ? "<small>Everyone votes. The first seated voter in a tie decides.</small>" : ""}` : ""}
 <a href="realm.html?kind=${r.kind}&amp;hero=${p.hero}">Return to war table</a></div>`;
}
export function fanfare(ctx, bus) {
  if (!ctx || !bus) return;
  for (const [i, note] of [55, 62, 67, 71, 74, 79].entries()) {
    const t = ctx.currentTime + [0, 0.12, 0.24, 0.36, 0.54, 0.81][i];
    const tone = ctx.createOscillator(),
      amp = ctx.createGain();
    tone.type = "triangle";
    tone.frequency.value = 440 * 2 ** ((note - 69) / 12);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(0.18, t + 0.018);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
    tone.connect(amp).connect(bus);
    tone.start(t);
    tone.stop(t + 1.36);
  }
}
