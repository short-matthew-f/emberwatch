import { night } from "./first-night.js";
import { parties, simulate } from "./party.js";
import { act, nightRun } from "../public/game.js";
import { chapters } from "../public/progression.js";
import { pending, itinerary } from "../public/night.js";
import { maps } from "../public/campaign.js";
import { pathToFileURL } from "node:url";

export const profiles = {
  assault: ["Heroes on patrol", true, {}],
  sparse: ["Four, intermittent fire", false, {}],
  learning: ["Six, intermittent fire", false, { drift: true, learn: true }],
  bare: ["Six, intermittent fire", true, { bare: true }],
  regular: ["Six, intermittent fire", true, {}],
  veteran: [
    "Nine, intermittent fire",
    true,
    { intermittent: false, useDash: true, guardRadius: 18 },
  ],
};
export function trial(team, map, seed, profile, mode = 0) {
  const [style, skills, options] = profiles[profile];
  const built = [];
  const g = night(team, map, seed, style, skills, mode, skills, null, null, 0, {
    ...options,
    afterBuild(s) {
      built.push(s.builds.length);
    },
  });
  return { ...g, built };
}
export function expedition(team, seed, sites = 6, rush = false, rift = 0) {
  const initial = nightRun(seed);
  const stages = [];
  let waves = 0;
  for (const [stage, { map }] of itinerary.entries()) {
    if (stage) act(initial, initial.players[0], { op: "continue" });
    if (initial.map !== map || initial.night.stage !== stage)
      throw Error("Bad itinerary");
    const g = simulate(team, map, 0, seed + stage, {
      initial,
      sites,
      rush,
      intermittent: true,
      useArts: true,
      transform: true,
      onBuild(s) {
        waves++;
        if (rift && s.map === 7 && s.wave === 1) {
          const error = act(s, s.players[0], {
            op: "works",
            choice: rift,
            from: 0,
            map: s.map,
            wave: 1,
          });
          if (error) throw Error(error);
        }
        for (const p of s.players)
          while (pending(s, p)) {
            const step = p.picks.length;
            const err = act(s, p, {
              op: "draft",
              step,
              pick: step === 2 ? 1 : step === 5 ? p.hero % 3 : 0,
            });
            if (err) throw Error(err);
          }
      },
    });
    stages.push(g);
    if (!g.win) break;
  }
  const combat = stages.reduce((n, g) => n + g.time, 0);
  return {
    team: team.join(""),
    seed,
    waves,
    win: stages.length === itinerary.length && !!stages.at(-1).win,
    combat,
    minutes: [15, 30, 45].map(
      (build) =>
        +((combat + build * waves + 30 * (stages.length - 1)) / 60).toFixed(1),
    ),
    hp: stages.map((g) => Math.round(g.hp)),
    lastBases: [initial.hp, initial.ward, initial.spire],
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [
    scope = "sample",
    which = "all",
    styles = Object.keys(profiles).join(","),
    seed = "1867",
    mode = "0",
  ] = process.argv.slice(2);
  if (
    !/^([0-5]{1,4})(,[0-5]{1,4})*$/.test(scope) &&
    !["all", "solo", "sample"].includes(scope)
  )
    throw Error(
      "Choose sample, solo, all or comma-separated teams of one to four hero IDs.",
    );
  if (!Number.isInteger(+seed) || +seed < 1 || +seed > 0xffffffff)
    throw Error("Provide a positive 32-bit seed.");
  if (
    which !== "night" &&
    (![0, 1, 2].includes(+mode) ||
      !styles.split(",").every((name) => Object.hasOwn(profiles, name)))
  )
    throw Error("Choose campaign mode 0–2 and known profiles.");
  const teams =
    scope === "all"
      ? [1, 2, 3, 4].flatMap((n) => [...parties(n)])
      : scope === "sample"
        ? [[0], [0, 1, 2, 3]]
        : scope === "solo"
          ? [...parties(1)]
          : scope.split(",").map((id) => Array.from(id, Number));
  if (which === "night") {
    for (const team of teams)
      console.log(
        JSON.stringify(
          expedition(team, +seed, Number(styles) || 6, false, Number(mode)),
        ),
      );
  } else
    for (const map of which === "all"
      ? chapters
      : which.split(",").map(Number)) {
      for (const profile of styles.split(",")) {
        for (const team of teams) {
          const g = trial(team, map, +seed, profile, +mode);
          console.log(
            [
              maps[map].name,
              profile,
              team.join(""),
              seed,
              mode,
              g.win,
              g.wave,
              Math.round(g.hp),
              g.built.at(-1),
              g.lost,
              g.downs,
              Math.round(
                (100 * g.defenseDamage) / (g.heroDamage + g.defenseDamage) || 0,
              ),
            ].join(","),
          );
        }
      }
    }
}
