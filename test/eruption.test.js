import assert from "node:assert/strict";
import { test, after } from "node:test";
import { battlefields as maps } from "../public/campaign.js";
import { act, forecast, tick } from "../public/game.js";
import { coastIds, startCoast, useCoast } from "../public/coast.js";
import { eruptionSound } from "../public/eruption.js";

const original = maps.length;
after(() => maps.splice(original));
const step = (s) => tick(s, {}, 0.05);

test("Only the two ambush waves in the Glasshouse and Palace open the ground", () => {
  for (const id of coastIds)
    for (let w = 1; w <= 8; w++) {
      const s = startCoast(id, 0, w);
      const plan = maps[s.map].plan(w, s);
      const expected = ["glass", "palace"].includes(id) && [5, 7].includes(w);
      assert.equal(!!plan.eruption, expected, id + " " + w);
      assert.equal(
        plan.queue.filter((e) => e.mouth).length,
        expected ? (id === "palace" && w === 5 ? 4 : 6) : 0,
      );
    }
});

for (const [id, wave, option] of [
  ["glass", 5],
  ["glass", 5, "prune"],
  ["glass", 7],
  ["palace", 5],
  ["palace", 7],
  ["palace", 7, "left"],
  ["palace", 7, "right"],
]) {
  test(
    [
      id,
      wave,
      option,
      "announces the actual exit and preserves the next column",
    ]
      .filter(Boolean)
      .join(" "),
    () => {
      const s = startCoast(id, 0, option === "prune" ? 4 : wave);
      if (option === "prune") {
        assert.equal(useCoast(s), undefined);
        s.wave = 5;
      } else if (option) {
        assert.equal(
          useCoast(s, { x: option === "left" ? -3 : 3, z: 0 }),
          undefined,
        );
      }
      // Isolate route timing from defeat and hero aggro.
      s.hp = s.spire = 100000;
      Object.assign(s.players[0], { x: 2, z: -36 });
      const preview = maps[s.map].plan(wave, s);
      const count = forecast(s).total;
      assert.equal(act(s, s.players[0], { op: "ready" }), undefined);
      const { queue, eruption: exit, total } = s.round.plan;
      assert.deepEqual(exit, preview.eruption);
      assert.equal(count, total);
      const slot = queue.findIndex((e) => e.mouth);
      const ordinary = queue.filter((e) => !e.mouth);
      assert.equal(ordinary.length, wave === 5 ? 54 : 66);
      const at = forecast(s)
        .gates.flatMap((g) => g.queue)
        .sort((a, b) => a.at - b.at);
      const gap = option === "prune" ? 48 : 55;
      // The gap before any other pack has the same planned duration.
      const tickLength = (seconds) => {
        let n = 0;
        do {
          seconds -= 0.05;
          n++;
        } while (seconds > 0);
        return n;
      };
      const uninterrupted = tickLength((gap / ordinary.length) * 3.6);
      assert.equal(
        Math.round(20 * (at[slot + exit.count].at - at[slot - 1].at)),
        uninterrupted,
      );
      assert.equal(at[slot].at, exit.at);
      const events = [];
      let arrivals = 0;
      for (let n = 1; n <= Math.round(exit.at * 20) + 35; n++) {
        step(s);
        const sound = eruptionSound(exit, s.time);
        if (sound) events.push([n - Math.round(exit.at * 20), sound]);
        for (const e of s.enemies) {
          if (e.emerged !== s.time) continue;
          assert.equal(n, Math.round(exit.at * 20) + arrivals * 5);
          assert.ok(Math.hypot(e.x - exit.x, e.z - exit.z) < 0.6);
          assert.equal(e.index, exit.index);
          assert.ok(e.route !== s.sealed);
          const m = maps[s.map],
            goal = m.goals[e.route];
          assert.equal(goal, m.sites[0].point);
          if (id === "palace")
            assert.ok(Math.hypot(goal.x - exit.x, goal.z - exit.z) >= 14.9);
          arrivals++;
        }
      }
      assert.equal(arrivals, exit.count);
      assert.deepEqual(events[0], [-160, "burrow"]);
      assert.deepEqual(
        events.filter(([n]) => n === 0),
        [[0, id === "glass" ? "uproot" : "sandburst"]],
      );
      assert.equal(events.length, 9);
      assert.ok(
        s.enemies
          .filter((e) => e.emerged)
          .every((e) => (id === "palace" ? e.x > exit.x : e.x < exit.x)),
      );
    },
  );
}
