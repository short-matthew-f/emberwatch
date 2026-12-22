// Standalone build-space rules for simulations. A pair always pays full gold.
import assert from "node:assert/strict";
import { g, tier, slotsLeft } from "./lab.mjs";
export const regular = [
  "live",
  "pair",
  "pocket",
  "strict",
  "strictPair",
  "strictLight",
  "ceil",
  "grow",
  "latePair",
  "flex",
  "sharedPair",
];
export const specialist = [...regular, "giveOne", "giveAll"];
export function policy(rule, capacity, n, wave, builders = n) {
  const q = Math.floor(capacity / n),
    extra = capacity % n;
  let quota = q,
    common = extra,
    discount = 0,
    donated = 0;
  switch (rule) {
    case "live":
      break;
    case "strict":
      common = 0;
      break;
    case "ceil":
      quota = Math.ceil(capacity / n);
      common = 0;
      break;
    case "grow":
      quota += Number(wave >= 5);
      common = 0;
      break;
    case "strictLight":
      common = 0;
      discount = 1;
      break;
    case "pocket":
      discount = 1;
      break;
    case "pair":
      discount = 2;
      break;
    case "latePair":
      discount = wave >= 5 ? 2 : 0;
      break;
    case "strictPair":
      common = 0;
      discount = 2;
      break;
    case "flex":
      discount = 2;
      quota--;
      common += n;
      break;
    case "sharedPair":
      discount = 2;
      quota = 0;
      common = capacity;
      break;
    case "giveOne":
    case "giveAll":
      donated = rule === "giveOne" ? 1 : q;
      common += donated * (n - builders);
      discount = 2;
      break;
    default:
      throw Error(rule);
  }
  const reserved = Array.from(
    { length: n },
    (_, i) => quota - (i >= builders ? donated : 0),
  );
  return {
    reserved,
    common,
    discount,
    max: reserved.reduce((a, b) => a + b, common),
  };
}
export function accounting(s) {
  const cfg = policy(
    s.lab,
    g.limit(s),
    s.players.length,
    s.wave,
    s.labBuilders,
  );
  const seats = s.players.map((p) => ({
    count: 0,
    lights: 0,
    heavy: 0,
    charged: 0,
    hold: cfg.reserved[p.slot],
  }));
  for (const b of s.builds) {
    const seat = seats[s.players.find((p) => p.id === b.owner).slot];
    seat.count++;
    if (tier[b.type] === 0) seat.lights++;
    if (tier[b.type] === 2) seat.heavy++;
  }
  let open = cfg.common,
    free = cfg.max;
  for (const seat of seats) {
    seat.charged =
      seat.count - Number(!!cfg.discount && seat.lights >= cfg.discount);
    free -= seat.charged;
    open -= Math.max(0, seat.charged - seat.hold);
  }
  assert(open >= 0 && free >= 0);
  for (const [i, seat] of seats.entries()) {
    seat.left = open + Math.max(0, seat.hold - seat.charged);
    seat.bonus = seat.lights + 1 === cfg.discount;
    if (s.lab === "live")
      assert.equal(seat.left, slotsLeft(s, s.players[i], cfg.max));
  }
  return { seats, free, open, max: cfg.max };
}
export function fits(seat, type) {
  return seat.left > 0 || (seat.bonus && tier[type] === 0);
}
globalThis.labFits = (s, p, type) => fits(accounting(s).seats[p.slot], type);
