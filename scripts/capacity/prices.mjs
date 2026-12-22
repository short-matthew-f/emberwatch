import assert from "node:assert/strict";
import { g, tier } from "./lab.mjs";
const five = (x) => 5 * Math.round(x / 5);
export const priceNames = [
  "current",
  "cheap",
  "steps",
  "premium",
  "half",
  "core",
  "early",
];
export function ladder(price, category, name) {
  const live = [price, ...[1, 2, 3, 4].map((i) => Math.ceil(price * i * 0.8))];
  if (name === "current" || (name === "core" && category !== 1)) return live;
  const place = five(price * (["half", "early"].includes(name) ? 0.5 : 0.7));
  if (name === "cheap") return [place, ...live.slice(1)];
  if (name === "premium" || name === "half")
    return [
      place,
      ...[1, 2, 3, 4].map((i) => five(price * i * (name === "half" ? 1.2 : 1))),
    ];
  assert(["steps", "core", "early"].includes(name));
  const second = five(price * (name === "early" ? 1 : 0.9));
  const third = live[0] + live[1] + live[2] - place - second;
  return [place, second, third, five(3.2 * price), five(4.8 * price)];
}
export const prices = Object.fromEntries(
  priceNames.map((name) => [
    name,
    g.towers.map((t, i) => ladder(t.price, tier[i], name)),
  ]),
);
