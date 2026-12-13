import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spatialMix } from "../public/combat-audio.js";
import { clips } from "../public/sound-bank.js";
import { maps } from "../public/campaign.js";

test("Lane sounds pan from the listening hero and fade with distance", () => {
  const listener = { x: 8, z: -3 };
  const at = (x, z = listener.z) => spatialMix({ x, z }, listener);
  assert.deepEqual(at(8), { pan: 0, gain: 1 });
  assert.ok(at(0).pan < 0);
  assert.equal(at(0).pan, -at(16).pan);
  assert.equal(at(8, 5).pan, 0);
  assert.equal(at(8, 5).gain, at(0).gain);
  assert.ok(at(0).gain > at(-32).gain && at(-32).gain > 0);
  assert.deepEqual(spatialMix({}, listener), { pan: 0, gain: 1 });
});
test("Every map and hero has indexed audio and both banks stay below 800 KiB together", () => {
  for (const index of maps.keys()) assert.ok(clips["map" + index]);
  for (const family of [
    "bow",
    "bolt",
    "volley",
    "pierce",
    "blade",
    "soul",
    "arc",
  ])
    for (let i = 0; i < (family === "bow" ? 5 : 3); i++)
      assert.ok(clips[family + i]);
  let total = 0;
  for (const [file, ambient] of [
    ["sounds", false],
    ["landscapes", true],
  ]) {
    const bytes = readFileSync(
      new URL("../public/" + file + ".mp3", import.meta.url),
    );
    total += bytes.length;
    assert.ok(bytes.length > 0);
    let end = 0;
    for (const [key, [start, duration]] of Object.entries(clips)) {
      if (key.startsWith("map") !== ambient) continue;
      assert.ok(start >= end && duration > 0, key);
      end = start + duration;
    }
  }
  assert.ok(total < 800 * 1024);
});
