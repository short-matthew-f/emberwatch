// node scripts/late-upgrades/journey.mjs current|mixed <suite> [worker] [workers]
import assert from "node:assert/strict";
import {
  g,
  plan,
  style as suite,
  shard,
  total,
  random,
  runWave,
  resetWallets,
  kit,
  chapters,
} from "./lab.mjs";
import { position } from "./tactics.mjs";
import { adapt, intercept } from "./adapt.mjs";
import { build, probe } from "./build.mjs";
import { prepare } from "./prepare.mjs";
import {
  builds,
  check,
  describe,
  journey,
  receive,
  record,
  route,
} from "./profiles.mjs";

const comparisons = ["standard", "starters", "tactical", "aimed"].includes(
  suite,
);
const aiming = suite === "tactical" || suite === "aimed";
const seeds = suite === "moonrift" ? [1867, 3734, 5601, 7468] : [12923, 41621];
const lineups = [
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
const cache = new Map();
function checkpoint(seed, role, step) {
  const key = seed + "/" + role;
  if (!cache.has(key)) cache.set(key, journey(seed, role));
  return structuredClone(cache.get(key)[step]);
}
function shuffled(team, seed) {
  const order = [...team].map(Number),
    rnd = random(seed);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
let seq = 0;
function test(
  step,
  team,
  seed,
  roles,
  style = "anchor",
  steps = roles.map(() => step),
  seat = -1,
  activity = "active",
) {
  if (seq++ % Number(total) !== Number(shard)) return;
  const { map, mode } = route[step];
  // Host chapter history and individual hero progression are independent.
  const s = g.fresh(
    map,
    mode,
    record(suite === "moonrift" ? steps[0] : step),
    seed % 9,
  );
  assert.deepEqual([s.map, s.mode], [map, mode]);
  const order = shuffled(team, seed);
  if (order.length > 1) resetWallets(s);
  const saves = roles.map((role, i) =>
    checkpoint(seed + 1031 * i, role, steps[i]),
  );
  const start = saves.map(describe);
  const join = (hero, i) =>
    g.join(
      s,
      i + 1,
      "Test",
      kit(hero, saves[i]),
      Math.min(steps[i], chapters.length),
    );
  const late = suite === "arrival";
  order.slice(0, late ? 3 : order.length).forEach(join);
  const records = [];
  let beforeJoin;
  while (s.phase === "Build") {
    if (late && s.wave === 3) {
      beforeJoin = s.players.map((p) => p.damage);
      join(order[3], 3);
      assert.equal(s.players[3].gold, 40);
      assert.equal(s.players[3].level, steps[3] ? 30 : 1);
    }
    const sites = prepare(s, saves, seed, receive);
    for (const p of s.players) check(saves[p.slot], p);
    const wave = s.wave,
      battleSeed = seed * 8191 + wave * 173;
    const { maxed, fours, gold, lateCost } = build(s, sites, seed, style);
    if (style !== "probe") {
      let element = 0;
      for (const b of s.builds)
        if (b.level >= 4) {
          const choice = 1 + (element++ % 2);
          if (b.element !== choice)
            assert(
              !g.act(
                s,
                s.players.find((p) => p.id === b.owner),
                {
                  op: "infuse",
                  id: b.id,
                  element: choice,
                  from: b.element || 0,
                },
              ),
            );
        }
    }
    const samples =
      style === "probe" && wave >= 6 ? probe(s, battleSeed, true) : undefined;
    const adaptive = aiming || suite === "adaptive" || suite === "screen";
    if (adaptive) adapt(s);
    if (aiming) position(s);
    const defenses = comparisons
      ? s.builds.map((b) => [b.type, b.level, b.id])
      : undefined;
    const result = runWave(
      s,
      battleSeed,
      activity,
      true,
      adaptive || suite === "intercept" ? intercept : undefined,
    );
    if (samples)
      for (const k of Object.keys(result))
        assert.equal(samples[0][k], result[k]);
    assert.notEqual(s.phase, "Battle", "Wave timed out");
    records.push({
      wave,
      fours,
      maxed,
      gold,
      lateCost,
      defenses,
      ...result,
      samples,
    });
  }
  if (late) assert(beforeJoin, "Party failed before the guest joined");
  const damage = s.players.map((p, i) => p.damage - (beforeJoin?.[i] ?? 0));
  console.log(
    JSON.stringify({
      suite,
      step,
      team,
      seed,
      roles,
      style,
      steps,
      seat,
      activity,
      order,
      start,
      plan,
      win: +(s.phase === "Victory"),
      records,
      damage,
    }),
  );
}
if (suite === "friends") seeds.push(1867, 3734);
for (const seed of seeds) {
  for (const [step, { mode, map }] of route.entries()) {
    for (const [i, team] of lineups.entries()) {
      const roles = Array.from(
        team,
        (_, n) => builds[(n + i + seeds.indexOf(seed) * 2) % 4],
      );
      // Repeat the six solo heroes and all three quartets across the
      // campaign. Alternate solo seeds and run both seeds for co-op.
      if (
        (comparisons ||
          ["formations", "intercept", "adaptive", "screen"].includes(suite)) &&
        (team.length === 4 ||
          (team.length === 1 && seed === seeds[(map + i + mode) % 2]))
      )
        test(step, team, seed, roles);
      if (
        (comparisons || suite === "middle") &&
        (team.length === 2 || team.length === 3) &&
        seed === seeds[(map + i + mode) % 2]
      )
        test(step, team, seed, roles);
      // Matched 224 Adventure cases per strategy, plus the two harder tiers.
      if (suite === "campaign") {
        test(step, team, seed, roles);
        if (mode === 0) test(step, team, seed, roles, "focus");
      }
      if (suite === "probe" && mode === 0)
        test(step, team, seed, roles, "probe");
      if (suite === "solo" && team.length === 1)
        for (const role of builds)
          if (role !== roles[0]) test(step, team, seed, [role]);
      // Nightmare Moonrift is available at 30 both immediately after its
      // Adventure victory and after every earlier chapter of Nightmare.
      if (suite === "moonrift" && team.length === 1 && mode === 2 && map === 7)
        for (const role of builds)
          for (const previous of [7, step])
            test(step, team, seed, [role], "anchor", [previous]);
      if (suite === "replay" && team.length === 1 && map === 0)
        for (const role of builds)
          for (const previous of [0, 1, 4, 8, 16]) {
            // The Keep may be replayed immediately after Adventure. A
            // level-one hero on a harder tier is a deliberate alt stress case.
            if (previous !== step)
              test(step, team, seed, [role], "anchor", [previous]);
          }
    }
  }
  if (suite === "arrival") {
    // Open three personal wallets first. The fourth player gets only the
    // actual fourth-seat gold increment on joining at the wave-three build.
    for (const team of lineups.slice(-3))
      for (let shift = 0; shift < 4; shift++) {
        const roles = builds.map((_, i) => builds[(i + shift) % 4]);
        for (const prior of [0, 16])
          test(
            0,
            team,
            seed,
            roles,
            "anchor",
            [0, 0, 0, prior],
            prior ? 3 : -1,
          );
      }
  }
  if (suite === "friends") {
    // Give the SAME seat a fresh or veteran save. Rotate the guest, kit
    // and construction order. Compare four active and four casual players.
    for (const step of [0, 1, 3])
      for (const team of lineups.slice(-3))
        for (const activity of ["active", "casual"])
          for (let seat = 0; seat < 4; seat++) {
            const roles = builds.map(
              (_, i) =>
                builds[(i + lineups.indexOf(team) + seeds.indexOf(seed)) % 4],
            );
            if (seat === 0)
              test(
                step,
                team,
                seed,
                roles,
                "anchor",
                roles.map(() => step),
                -1,
                activity,
              );
            test(
              step,
              team,
              seed,
              roles,
              "anchor",
              roles.map((_, i) => (i === seat ? 16 : step)),
              seat,
              activity,
            );
          }
  }
}
assert(seq > 0, "Unknown suite");
