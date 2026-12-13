import { chromium } from "playwright";
import assert from "node:assert/strict";
import { profile, restore } from "../public/campaign.js";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  p.on("pageerror", (e) => errors.push(e));
  p.setDefaultTimeout(18000);
  const shot = async (name) =>
    p.screenshot({ path: "/tmp/" + name + "-19.jpg", quality: 94 });
  await p.goto(process.env.URL || "http://localhost:3000/");
  const item = (slot, stat, rarity, value, extra = {}) => ({
    slot,
    stat,
    rarity,
    value,
    boss: false,
    ...extra,
  });
  const sample = {
    ...profile(),
    xp: 890,
    best: 6,
    shards: 20,
    tree: [1, 3, 2],
    gear: [
      item(0, 0, 4, 18, { boss: true }),
      item(1, 4, 1, 7),
      item(2, 2, 3, 14),
      item(3, 3, 2, 10),
      item(4, 1, 2, 11),
    ],
    bag: [
      item(0, 0, 4, 20, { boss: true, origin: 2, locked: true }),
      item(1, 0, 2, 11),
      item(3, 2, 1, 6),
      item(4, 1, 3, 16),
      item(0, 1, 2, 10),
      item(2, 4, 3, 14),
      item(1, 2, 0, 5),
      item(0, 0, 4, 17, { boss: true, origin: 1 }),
      item(4, 2, 1, 8),
      item(2, 1, 2, 10),
    ],
  };
  await p.evaluate(
    (h) => localStorage.setItem("emberHero0", JSON.stringify(h)),
    sample,
  );
  await p.reload();
  const open = async () => {
    await p.click("#solo");
    await p.click("#loadout");
    await p.waitForSelector("#done");
  };
  const saved = () => p.evaluate(() => JSON.parse(localStorage.emberHero0));
  const tab = (n) => p.click('[data-tab="' + n + '"]');
  await open();
  await p.evaluate(() => document.fonts.ready);
  await shot("armory");
  assert.equal(await p.locator(".weaponPair .weaponCard").count(), 2);
  assert.match(await p.innerText(".weaponCard:first-child"), /Sunfang/i);
  assert.match(await p.innerText(".weaponCard:last-child"), /Rimeheart/i);
  assert.match(await p.textContent(".compare"), /Lose Sunfang/);
  assert.ok(await p.isDisabled("#salvage"));
  await p.click("#wear");
  assert.equal((await saved()).gear[0].origin, 2);
  assert.match(
    await p.textContent(".weaponCard:last-child"),
    /After temper.*22%/s,
  );
  await p.click("#temper");
  assert.equal((await saved()).gear[0].value, 22);
  await p.click('[data-item="1"]');
  assert.match(await p.textContent(".compare"), /-7% Critical chance/);
  await p.click("#salvage");
  await p.click("#cancelSalvage");
  assert.equal((await saved()).bag.length, 10);
  await p.click("#salvage");
  await p.click("#confirmSalvage");
  assert.equal((await saved()).shards, 20);
  assert.equal((await saved()).bag.length, 9);
  await tab(1);
  await p.click('[data-slot="3"]');
  await p.selectOption("#affix", "3");
  await shot("forge");
  await p.click("#craft");
  assert.equal((await saved()).shards, 8);
  assert.ok((await saved()).bag[0].locked);
  await p.click("#wear");
  assert.equal((await saved()).gear[3].stat, 3);
  assert.ok((await saved()).gear[3].crafted);
  await tab(2);
  await shot("relics");
  await p.click('[data-origin="1"]');
  assert.match(await p.textContent(".inspector"), /Ironroot/);
  await tab(3);
  await p.click('[data-t="1"]');
  assert.equal((await saved()).tree[1], 4);
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [320, 640],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height });
    for (const i of [0, 1, 2, 3]) {
      await tab(i);
      assert.ok(
        await p
          .locator("#panel")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        width + " tab " + i,
      );
      if (width === 390 && i === 0) await shot("compactArmory");
    }
  }
  await p.click("#done");
  await p.click(".close");
  await p.click("#settings");
  const download = p.waitForEvent("download");
  await p.click("#backup");
  const data = restore(
    await readFile(await (await download).path(), "utf8"),
  )[0];
  assert.deepEqual(data.gear, (await saved()).gear);
  assert.equal(data.shards, 8);
  await p.reload();
  await open();
  assert.equal(await p.locator(".gear b").count(), 5);
  assert.match(await p.textContent(".purse"), /8/);
  assert.deepEqual(errors, []);
  console.log(
    "Forge, equip, capped comparisons, lock, salvage, talents, four viewport sizes and portable save passed.",
  );
} finally {
  await browser.close();
}
