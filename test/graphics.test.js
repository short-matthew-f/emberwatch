import assert from "node:assert/strict";
import { test } from "node:test";
import { graphicsBudget } from "../public/graphics.js";

function run(budget, ms, frames) {
  let changes = 0;
  for (let i = 0; i < frames; i++) if (budget.sample(ms)) changes++;
  return changes;
}

test("adaptive resolution steps down, holds at 30 FPS and recovers gradually", () => {
  const b = graphicsBudget(0, 4000000);
  assert.equal(b.pixels, 3200000);
  assert.equal(run(b, 40, 49), 0);
  assert.ok(b.sample(40));
  assert.equal(b.pixels, 2240000);
  run(b, 50, 300);
  assert.equal(b.pixels, 720000);
  assert.equal(run(b, 33, 310), 0);
  assert.equal(run(b, 16, 315), 1);
  assert.equal(b.pixels, 900000);
  run(b, 16, 2500);
  assert.equal(b.pixels, 3200000);
});

test("interruptions and isolated stalls do not trigger quality changes", () => {
  const b = graphicsBudget(0, 1200000);
  assert.equal(run(b, 50, 20), 0);
  assert.equal(b.sample(30000), false);
  assert.equal(run(b, 50, 20), 0);
  assert.equal(run(b, 16, 63), 0);
  assert.equal(b.pixels, 1200000);
});

test("fixed quality settings and small screens keep their pixel budgets", () => {
  for (const [mode, native, expected] of [
    [1, 8000000, 720000],
    [2, 8000000, 5800000],
    [2, 1200000, 1200000],
    [0, 500000, 500000],
  ]) {
    const b = graphicsBudget(mode, native);
    assert.equal(run(b, 40, 250), 0);
    assert.equal(run(b, 16, 630), 0);
    assert.equal(b.pixels, expected);
  }
});
