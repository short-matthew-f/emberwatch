import test from "node:test";
import assert from "node:assert/strict";
import { maps } from "../public/campaign.js";
import {
  fresh,
  join,
  forecast,
  nightRun,
  objectiveFor,
} from "../public/game.js";
import { gateDetail } from "../public/gates.js";
import {
  routesFor,
  trailPoints,
  cycleRoute,
  ALL,
  OFF,
} from "../public/routes.js";
import { pack, unpack } from "../public/net.js";
import { eligible } from "../public/diversions.js";
import { itinerary } from "../public/night.js";

test("All gates lead to the scheduled sites, with direct flights and optional turns distinct", () => {
  const runs = [
    ...maps.map((_, i) => fresh(i, 0, Array(8).fill(7), 5)),
    ...itinerary.map((_, stage) => nightRun(1867, stage)),
  ];
  for (const s of runs) {
    const map = maps[s.map];
    for (let n = 1; n <= 4; n++) {
      join(s, n, "P" + n, { hero: n });
      for (let w = 1; w <= 6; w++) {
        s.wave = w;
        const { gates } = forecast(s);
        const tracks = routesFor(map, gates);
        const online = unpack(JSON.parse(pack(s)));
        assert.deepEqual(routesFor(map, forecast(online).gates), tracks);
        const points = trailPoints(map, tracks, ALL);
        for (const air of [true, false])
          assert.ok(points.filter((p) => p.air === air).length <= 256);
        assert.ok(points.every((p) => Number.isFinite(p.x + p.z + p.yaw)));
        const b = map.bridge;
        if (b) {
          assert.ok(
            points.every(
              (p) => Math.hypot(Math.abs(p.x) - b.pad, p.z - b.z) > 1.7,
            ),
          );
          for (const lane of [0, 2]) {
            if (gates[lane].queue.some((e) => e.type !== 7))
              assert.ok(
                points.some(
                  (p) =>
                    p.lane === lane &&
                    !p.air &&
                    Math.abs(p.x) < 2 &&
                    Math.abs(p.z - b.z) < b.half,
                ),
              );
          }
        }
        assert.deepEqual(routesFor(map, gates, OFF), []);
        const choices = gates.flatMap((g, i) => (g.count ? [i] : []));
        let focus = ALL;
        for (const lane of [...choices, OFF, ALL]) {
          focus = cycleRoute(gates, focus);
          assert.equal(focus, lane);
        }
        for (const [lane, g] of gates.entries()) {
          const list = routesFor(map, gates, lane);
          assert.equal(
            list.some((t) => t.turn),
            !!map.diversion && lane === 1 && g.queue.some(eligible),
          );
          assert.equal(
            list.reduce((sum, t) => sum + (t.count ?? 0), 0),
            g.count,
          );
          const marks = trailPoints(map, list, lane);
          assert.ok(marks.every((p) => p.lane === lane));
          assert.equal(marks.length > 0, g.count > 0);
          for (const e of g.queue) {
            const track = list.find(
              (t) => t.route === e.route && t.air === (e.type === 7),
            );
            const goal = objectiveFor(s, { lane, ...e });
            assert.deepEqual(track.path[0], map.paths[lane][0]);
            assert.deepEqual(track.path.at(-1), [goal.x, goal.z]);
            if (e.type === 7) assert.equal(track.path.length, 2);
            else assert.equal(track.path, map.roads[e.route]);
          }
        }
      }
    }
  }
});
test("The gate report shows both destinations, the detour, and the action to isolate a gate", () => {
  for (const id of [2, 3, 6, 7]) {
    const s = fresh(id);
    join(s, 1, "A");
    s.wave = 5;
    const html = gateDetail(s, 1);
    assert.match(html, /data-trace="1"/);
    if (id < 4) assert.match(html, /Optional detour/);
    else {
      assert.match(html, /→ Ward/);
      assert.match(html, /→ Crystal/);
    }
  }
});
test("Gold terrace footprints leave space for travel pads", () => {
  for (const m of maps)
    for (const [x, z] of m.perches)
      for (const p of m.jumps ?? [])
        assert.ok(Math.hypot(x - p.x, z - p.z) >= 4.5, m.name);
});
