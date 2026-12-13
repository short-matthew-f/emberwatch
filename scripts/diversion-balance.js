// Paired campaign runs use the same kit, layout, and input policy.
// Automatic mode is switched on once before wave one. No extra travel.
import assert from "node:assert/strict";
import { simulate } from "./party.js";
import { heroes, maps } from "../public/campaign.js";
import { fresh, act } from "../public/game.js";
const seeds = Number(process.argv[2] || 4);
for (const map of [2, 3])
  for (const [hero, h] of heroes.entries()) {
    const pairs = [false, true].map((auto) => {
      const runs = Array.from({ length: seeds }, (_, seed) =>
        simulate([hero], map, 0, seed, {
          initial: fresh(
            map,
            0,
            maps.map(() => 7),
            seed % 9,
          ),
          onBuild(s) {
            if (auto && s.wave === 1)
              assert.equal(
                act(s, s.players[0], {
                  op: "divert",
                  map,
                  wave: 1,
                  phase: "Build",
                  auto: true,
                }),
                undefined,
              );
            if (auto) assert.ok(s.diversion?.auto);
          },
        }),
      );
      return {
        wins: runs.filter((r) => r.win).length,
        seconds: Math.round(runs.reduce((t, r) => t + r.time, 0) / seeds),
      };
    });
    console.log(
      JSON.stringify({
        map: maps[map].name,
        hero: h.name,
        seeds,
        manualOff: pairs[0],
        auto: pairs[1],
      }),
    );
  }
