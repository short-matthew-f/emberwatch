import test from "node:test";
import assert from "node:assert/strict";
import { advances } from "../public/advancement.js";
import { profile, restore } from "../public/campaign.js";
import { openArmory } from "../public/armory.js";
test("Outstanding paths, perks, points, dashes and runes prompt until picked", () => {
  const save = profile();
  assert.equal(advances(save).tab, 4);
  save.spec = 1;
  assert.equal(advances(save).summary, "");
  save.xp = 200;
  assert.match(advances(save).summary, /perk.*2 talent points/);
  save.spec = 3;
  assert.equal(advances(save).tab, 3);
  save.tree[0] = 2;
  assert.equal(advances(save).summary, "");
  save.xp = 1100;
  save.gear[4] = { slot: 4, rarity: 2, value: 10, stat: 0 };
  assert.match(
    advances(save).summary,
    /Bind rune.*New B skill.*Pick dash.*9 talent points/,
  );
  save.technique = 1;
  save.gear[4].rune = 1;
  const root = { querySelector: () => null };
  for (const tab of [3, 5])
    openArmory(
      root,
      0,
      save,
      () => {},
      () => {},
      tab,
    );
  assert.equal(advances(save).summary, "9 talent points");
  const [back] = restore(
    JSON.stringify({ version: 1, heroes: Array(6).fill(save) }),
  );
  assert.equal(advances(back).summary, "9 talent points");
  back.xp = 1400;
  assert.match(advances(back).summary, /New B skill.*New dash/);
});
