import { test } from "node:test";
import assert from "node:assert/strict";
import { atlas } from "../public/atlas-maps.js";

test("map book follows the 15 remaining boards and all eight waves", () => {
  assert.deepEqual(
    atlas.map((m) => m.id),
    Array.from({ length: 15 }, (_, i) => i + 4),
  );
  assert.equal(atlas.flatMap((m) => m.stages).length, 44);
  for (const { id, stages, beats, duration } of atlas) {
    assert.deepEqual(
      stages.map((s) => s.waves),
      id === 6 ? ["1–4", "5–8"] : ["1–3", "4–5", "6–8"],
    );
    assert.deepEqual(
      stages.map((s) => s.time),
      id === 6 ? [0, 20] : [0, 8, 16],
    );
    assert.equal(stages.at(-1).time, duration);
    assert.ok(
      beats.every(
        ([time], i) =>
          time > 0 && time < duration && (!i || time > beats[i - 1][0]),
      ),
    );
  }
});

test("all approaches fit their actual battlefield and terminate at an active crystal", () => {
  for (const { name, width, depth, stages } of atlas) {
    for (const { paths, crystals, lanes } of stages) {
      assert.equal(paths.length, lanes.length);
      assert.ok(paths.length >= 2);
      for (const { path, target } of paths) {
        const [x, z, y = 0] = crystals[target - 1];
        assert.deepEqual(
          path.at(-1),
          [(x * width) / 120, (z * depth) / 80, (y * width) / 120],
          name,
        );
        const length = path
          .slice(1)
          .reduce(
            (length, [x, z], i) =>
              length + Math.hypot(x - path[i][0], z - path[i][1]),
            0,
          );
        assert.ok(length > 30, name + " must leave room to respond");
        for (const [i, p] of path.entries()) {
          assert.ok(
            p.every(Number.isFinite) &&
              Math.abs(p[0]) <= width / 2 &&
              Math.abs(p[1]) <= depth / 2,
            name,
          );
          if (i) assert.notDeepEqual(p, path[i - 1], name);
        }
      }
    }
  }
});
test("entrances match the before and after diagrams", () => {
  const gates = atlas.map((m) =>
    m.stages.map(({ paths }) =>
      [...new Set(paths.map((r) => r.gate))].sort().join(""),
    ),
  );
  assert.deepEqual(gates, [
    ["ENSW", "ENSWX", "ENSWXY"],
    ["ENW", "ENW", "ENW"],
    ["ABC", "ABC"],
    ["A", "A", ""],
    ["ABC", "ABC", "ABCD"],
    ["AB", "AB", "AB"],
    ["ABCD", "ABDE", "ABDEF"],
    ["ABCDE", "ABCDES", "ABCDE"],
    ["AB", "AB", "AB"],
    ["ABC", "ABC", "ABD"],
    ["AB", "ABC", "CDE"],
    ["ABC", "ABC", "BDE"],
    ["ABC", "ABC", "ABCD"],
    ["ABC", "ABC", "ABD"],
    ["ABCD", "ABCD", "ABDE"],
  ]);
});
test("landmarks can change coverage without removing a road or moving every goal", () => {
  const board = (id) => atlas.find((m) => m.id === id).stages;
  assert.deepEqual(board(6)[0].paths, board(6)[1].paths);
  assert.ok(board(7)[2].paths.every((p) => p.kind === "front"));
  assert.ok(board(8)[1].paths.every((p) => p.target === 1));
  assert.deepEqual(board(11)[2].crystals.map(Boolean), [
    false,
    true,
    true,
    true,
    false,
  ]);
  assert.deepEqual(
    board(12).map((s) => s.crystals.filter(Boolean).length),
    [3, 2, 1],
  );
  assert.notDeepEqual(board(15)[0].crystals, board(15)[2].crystals);
  assert.deepEqual(board(16)[1].paths[0].kind, "water");
});
