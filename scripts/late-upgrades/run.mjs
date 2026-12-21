import assert from "node:assert/strict";
import {
  g,
  profile,
  resetWallets,
  random,
  runWave,
  plan,
  style,
  shard,
  total,
} from "./lab.mjs";
import { prepare } from "./prepare.mjs";

import { build, probe } from "./build.mjs";
function trial(map, seed, team) {
  const s = g.fresh(map, 0, Array(8).fill(7), seed % 9);
  const order = [...team].map(Number),
    rnd = random(seed);
  if (order.length > 1) resetWallets(s);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.forEach((hero, i) => g.join(s, i + 1, "Test", { hero }));
  const saves = order.map(() => profile()),
    records = [];
  while (s.phase === "Build") {
    const sites = prepare(s, saves, seed),
      wave = s.wave;
    const data = build(s, sites, seed, style);
    if (style === "probe" && wave >= 6)
      data.probe = probe(s, seed * 8191 + wave * 173);
    const result = runWave(
      s,
      seed * 8191 + wave * 173,
      style === "idle" ? "idle" : "active",
    );
    if (data.probe)
      for (const k of ["clear", "hurt", "loss", "def", "hero"])
        assert.equal(data.probe[0][k], result[k]);
    records.push({ wave, ...data, ...result, timeout: s.phase === "Battle" });
  }
  console.log(
    JSON.stringify({
      map,
      seed,
      team,
      plan,
      style,
      win: s.phase === "Victory",
      records,
    }),
  );
}
let seq = 0;
const teams = [
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "01",
  "24",
  "35",
  "012",
  "345",
  "0123",
  "2345",
  "0145",
];
assert(
  ["idle", "paths", "four", "focus", "stack", "anchor", "probe"].includes(
    style,
  ),
);
for (const seed of [12923, 41621])
  for (const map of [0, 1, 2, 3, 4, 6, 7, 5])
    for (const team of teams) {
      if (seq++ % Number(total) === Number(shard)) trial(map, seed, team);
    }
