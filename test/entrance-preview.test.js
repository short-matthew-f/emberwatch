import { bossCue } from "../public/trial-display.js";
import { CHALLENGE } from "../public/encounters.js";
import test from "node:test";
import assert from "node:assert/strict";
import { catalog, waveNumber, waveText } from "../public/realm-data.js";
import { createQuest, recruit, command, advance } from "../public/quest.js";
import {
  entranceForecast,
  previewContent,
  previewLabel,
} from "../public/entrance-preview.js";
import { battlefields } from "../public/campaign.js";
import { dashLength, dashing, forecast, fresh } from "../public/game.js";
import { waveCount } from "../public/waves.js";

function encounter(id, options = {}) {
  const s = createQuest({ id, seed: 305, ...options });
  recruit(s, 1, "Ember", { hero: 0 });
  return s;
}

// Exercise the real board swaps, then clear remaining enemies so every
// authored layout can be inspected without a particular tower strategy.
function clear(s) {
  const p = s.players[0];
  assert(!command(s, p, { op: "ready" }));
  for (let i = 0; i < 425 && s.phase === "Battle"; i++) {
    s.enemies = [];
    advance(s, {});
  }
  s.left = 0;
  s.enemies = [];
  advance(s, {});
  return p.reward;
}

test("All Adventure roads forecast six waves and retain map changes, boss and XP", () => {
  for (const id of catalog.keys()) {
    const s = encounter(id);
    let xp = 0;
    for (let w = 1; w <= 6; w++) {
      const label = id + " wave " + w;
      assert.equal(s.phase, "Build", label);
      assert.equal(waveNumber(s), w, label);
      const { gates, total } = entranceForecast(s);
      assert.equal(total, forecast(s).total, label);
      assert.equal(
        gates.reduce((n, g) => n + g.count, 0),
        total,
        label,
      );
      assert(gates.some((g) => g.types[3]) === (w === 6), label);
      for (const g of gates) {
        assert(g.count > 0 && g.name && g.start.every(Number.isFinite), label);
        assert.equal(
          g.types.reduce((n, k) => n + k, 0),
          g.count,
          label,
        );
        assert.doesNotMatch(
          previewLabel(g) + previewContent(g),
          /NaN|undefined/,
          label,
        );
      }
      const reward = clear(s);
      assert.equal(reward.boss, w === 6, label);
      xp += reward.xp;
    }
    assert.equal(s.phase, "Victory", id);
    assert.equal(xp, 195, id);
    if (!s.realm.core)
      assert.equal(battlefields[s.map].stage, id === "dye" ? 1 : 2, id);
  }
});
test("Scout counts actual gates, shared roads, launch traffic and tunnels independently", () => {
  const ferry = encounter("ferry");
  assert.equal(entranceForecast(ferry).gates.length, 1);
  const keep = encounter("keep");
  assert.deepEqual(
    entranceForecast(keep).gates.map((g) => g.name),
    ["Center"],
  );
  clear(keep);
  assert.deepEqual(
    entranceForecast(keep).gates.map((g) => g.name),
    ["Left", "Right"],
  );
  const yard = encounter("yard");
  while (yard.wave < 4) clear(yard);
  assert.equal(
    entranceForecast(yard).gates.find((g) => g.name === "C").count,
    12,
  );
  for (const id of ["glass", "palace"]) {
    const s = encounter(id);
    for (let i = 0; i < 6; i++) {
      const tunnels = entranceForecast(s).gates.filter((g) => g.tunnel);
      assert.equal(tunnels.length, Number([5, 7].includes(s.wave)));
      clear(s);
    }
  }
});
test("Difficulty and event text stay consistent", () => {
  for (const options of [{ tier: 1 }, { tier: 2 }, { kind: "free" }])
    assert.equal(encounter("keep", options).realm.waves.length, 8);
  assert.equal(waveCount(fresh()), 8);
  assert.equal(
    waveText(encounter("glass"), "Wave 4. On waves 5 and 7"),
    "Wave 2. On waves 3 and 5",
  );
  assert.equal(waveText(encounter("market"), "Waves 4 and 6"), "Waves 4 and 5");
});
test("Dash window is 200 ms with either cooldown and the Long Night dash card", () => {
  for (const spec of [0, 4])
    for (const cards of [[], [9]]) {
      const p = { hero: 0, spec, cards };
      p.dash = dashLength(p) - 0.19;
      assert(dashing(p));
      p.dash = dashLength(p) - 0.2;
      assert(!dashing(p));
    }
});

test("The King teaches the shield break and only counts down his own mark", () => {
  const s = encounter("keep");
  const boss = { id: 9, towerGuard: true };
  s.marks = [{ kind: CHALLENGE, source: 7, warning: 0.1 }];
  assert.equal(bossCue(s, boss), "Dodge the circle to break his shield");
  s.marks.push({ kind: CHALLENGE, source: 9, warning: 1.04 });
  assert.match(bossCue(s, boss), /Leave the circle.*1.1s/);
  s.marks = [];
  boss.towerGuard = false;
  boss.exposed = 1;
  assert.match(bossCue(s, boss), /Exposed/);
  boss.exposed = 0;
  assert.equal(bossCue(s, boss), "");
});
