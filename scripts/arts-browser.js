// Use an existing checkpoint to give this UI test enough gold for level 3.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join } from "../public/game.js";
import { profile, heroes } from "../public/campaign.js";
import { recipe } from "../public/forge.js";
import { checkpoint } from "../public/recovery.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  const s = fresh(0, 0, []);
  join(s, 1, "Warden", { hero: 1 });
  s.gold = 500;
  const save = profile();
  save.xp = 1300;
  save.gear[4] = recipe(4, 1);
  save.spec = 6;
  save.tree = [4, 5, 4];
  await page.addInitScript(
    ({ save, checkpoint }) => {
      localStorage.emberHero1 = JSON.stringify(save);
      localStorage.champion = "1";
      localStorage.emberSoloRun = checkpoint;
      localStorage.emberGuide = "off";
    },
    { save, checkpoint: checkpoint(s) },
  );
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#solo");
  await page.click('[data-h="1"]');
  await page.click("#loadout");
  await page.click('[data-tab="5"]');
  assert.equal(await page.locator("#previewTower option").count(), 6);
  await page.selectOption("#previewTower", "16");
  assert.match(await page.textContent(".formNote strong"), /Catapult → Quake/);
  await page.click('[data-art="2"]');
  await page.click('[data-rune="2"]');
  const state = () => page.evaluate(() => JSON.parse(localStorage.emberHero1));
  assert.equal((await state()).art, 2);
  assert.equal((await state()).gear[4].rune, 2);
  await page.click('[data-art="1"]');
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    assert.ok(
      (await page.locator("#previewTower").boundingBox()).width >= 110,
      "truncated tower selector at " + width,
    );
    assert.ok(
      await page
        .locator("#panel")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "overflow " + width,
    );
    await page.locator("#panel").evaluate((el) => (el.scrollTop = 0));
    await page.screenshot({
      path: "/tmp/skills-" + width + ".jpg",
      quality: 95,
    });
  }
  await page.click("#done");
  await page.click(".close");
  await page.click("#resumeSolo");
  await page.waitForSelector("#ready:visible");
  await page.keyboard.press("1");
  await page.mouse.click(700, 406);
  await page.waitForFunction(() =>
    document.querySelector("#gold").textContent.endsWith("445"),
  );
  await page.mouse.click(700, 406);
  await page.click('[data-op="upgrade"]');
  await page.click('[data-op="paths"]');
  await page.waitForSelector('[data-branch="3"]');
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(220);
    assert.ok(
      await page
        .locator("#panel")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "Path overflow " + width,
    );
    await page.screenshot({
      path: `/tmp/ew38-paths-${width}.jpg`,
      quality: 94,
    });
  }
  assert.ok(
    await page
      .locator("#actions")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    "upgrade overflow",
  );
  await page.click('[data-branch="3"]');
  await page.waitForFunction(() =>
    document.querySelector(".towerReport")?.textContent.includes("Harpoon"),
  );
  await page.click('[data-op="paths"]');
  await page.click('[data-branch="2"]');
  await page.waitForFunction(() =>
    document.querySelector(".towerReport")?.textContent.includes("Reach"),
  );
  await page.click('[data-op="paths"]');
  await page.click('[data-branch="3"]');
  await page.waitForFunction(() =>
    document.querySelector(".towerReport")?.textContent.includes("Harpoon"),
  );
  const after = await page.evaluate(() =>
    JSON.parse(localStorage.emberSoloRun),
  );
  assert.equal(after.builds[0].branch, 3);
  assert.equal(after.gold, 500 - 55 - 44 - 88 - 28 - 28);
  await page.mouse.click(810, 410);
  await page.click("#ready");
  await page.waitForSelector("#art:visible");
  assert.match(await page.textContent("#art"), /Rally/);
  await page.keyboard.press("b");
  await page.waitForFunction(() =>
    document.querySelector("#art").classList.contains("cooling"),
  );
  await page.screenshot({ path: "/tmp/skills-combat.jpg", quality: 92 });
  for (const [width, height] of [
    [1280, 800],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    const overlap = await page.evaluate(() => {
      const controls = ["#burst", "#art", "#dash"].map((q) =>
        document.querySelector(q).getBoundingClientRect(),
      );
      const fixed = ["#hint", "#tray", "#attack"].map((q) =>
        document.querySelector(q).getBoundingClientRect(),
      );
      return controls.some(
        (a) =>
          a.bottom > innerHeight ||
          a.x < 0 ||
          fixed.some(
            (b) =>
              Math.min(a.right, b.right) > Math.max(a.x, b.x) &&
              Math.min(a.bottom, b.bottom) > Math.max(a.y, b.y),
          ),
      );
    });
    if (overlap)
      await page.screenshot({ path: "/tmp/overlap-" + width + ".jpg" });
    assert.ok(!overlap, "controls overlap at " + width);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Skill and rune selection, three viewports, checkpoint, third tower form, B control and cooldown passed.",
  );
} finally {
  await browser.close();
}
