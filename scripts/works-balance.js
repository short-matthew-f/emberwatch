import { simulate } from "./party.js";
import { maps, heroes } from "../public/campaign.js";
import { fresh, act } from "../public/game.js";
import { works } from "../public/works.js";
import assert from "node:assert/strict";
const bare = process.argv.includes("--no-towers");
for (const map of [1, 6, 7, 5])
  for (const [hero, h] of heroes.entries()) {
    const runs = [];
    for (let seed = bare ? 1 : 0; seed < (bare ? 2 : 3); seed++) {
      for (const enabled of bare ? [true] : [false, true]) {
        const choice = enabled ? 1 + (seed % works[map].options.length) : 0;
        const r = simulate([hero], map, 0, seed, {
          sites: bare ? 0 : Infinity,
          initial: fresh(
            map,
            0,
            maps.map(() => 7),
            seed,
          ),
          onBuild(s) {
            if (enabled && s.wave === 1)
              assert.equal(
                act(s, s.players[0], {
                  op: "works",
                  wave: 1,
                  map,
                  from: 0,
                  choice,
                }),
                undefined,
              );
            assert.equal(s.works, choice);
          },
        });
        runs.push({ choice, win: r.win, seconds: Math.round(r.time) });
      }
    }
    console.log(JSON.stringify({ map: maps[map].name, hero: h.name, runs }));
  }
