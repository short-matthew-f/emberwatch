// Matched campaign playthroughs with the same loadouts, placement order and AI.
import { simulate } from "./party.js";
import { fresh } from "../public/game.js";
import { resetWallets } from "../public/economy.js";
import { maps } from "../public/campaign.js";
import assert from "node:assert/strict";

const results = [];
for (const party of [
  [0, 1],
  [2, 3, 5],
  [0, 1, 2, 3],
  [4, 5, 4, 5],
]) {
  for (const personal of [false, true]) {
    let wins = 0,
      hp = 0;
    for (let map = 0; map < maps.length; map++) {
      const initial = fresh(map, 0, Array(8).fill(1), 0);
      if (personal) resetWallets(initial);
      const r = simulate(party, map, 0, 43, {
        initial,
        waveStats(s) {
          if (!personal) return;
          assert.equal(
            s.gold,
            s.players.reduce((sum, p) => sum + p.gold, 0),
          );
          assert.ok(
            s.players.every((p) => Number.isSafeInteger(p.gold) && p.gold >= 0),
          );
        },
      });
      wins += r.win;
      hp += r.hp;
    }
    results.push({
      party: party.join(""),
      personal,
      wins,
      maps: maps.length,
      meanHP: Math.round(hp / maps.length),
    });
  }
}
console.table(results);
