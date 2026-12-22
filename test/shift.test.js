import { test } from "node:test";
import assert from "node:assert/strict";
import { stages as ferry } from "../public/ferry.js";
import { stages as kiln } from "../public/kiln.js";
import { stages as pond } from "../public/pond.js";
import { stages as market } from "../public/market.js";
import { formations } from "../public/formations.js";

test("The four solo trials preserve whole formations and a single final boss", () => {
  for (const [board] of [ferry, kiln, pond, market]) {
    for (let w = 1; w <= 8; w++) {
      const { queue, total } = board.plan(w);
      assert.equal(total, queue.length);
      assert.equal(queue.filter((e) => e.type === 3).length, Number(w === 8));
      for (const e of queue) {
        assert.ok(e.health > 0 && e.gap > 0);
        if (e.type === 3) assert.equal(e.health, 1);
      }
      const seen = new Set();
      for (let i = 0; i < queue.length; i += 6) {
        const pack = queue.slice(i, i + 6);
        const { formation, route } = pack[0];
        if (!formation) continue;
        seen.add(formation);
        assert.deepEqual(
          pack.map((e) => e.type),
          formations[formation].troops,
        );
        assert.ok(
          pack.every(
            (e, j) =>
              e.rank === j && e.route === route && e.formation === formation,
          ),
        );
      }
      if (w >= 7) {
        assert.ok(seen.has("column"), board.name);
        assert.ok(seen.has("demolition"), board.name);
      }
    }
  }
});
