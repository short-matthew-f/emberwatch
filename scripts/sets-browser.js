import { chromium } from "playwright";
import assert from "node:assert/strict";
import { profile, restore, kit } from "../public/campaign.js";
import { recipe } from "../public/forge.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const errors = [];
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(40000);
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  const save = profile();
  Object.assign(save, {
    shards: 18,
    patterns: 7,
    xp: 1575,
    spec: 3,
    art: 1,
    best: 6,
  });
  save.gear = [0, 1, 2, 3, 4].map((i) => ({
    ...recipe(i, i),
    rarity: 3,
    value: 13,
    crafted: false,
    locked: false,
    ...(i ? { pattern: i <= 2 ? 1 : 2 } : { boss: true, origin: 2 }),
    ...(i === 4 ? { rune: 2 } : {}),
  }));
  save.bag = [{ ...recipe(2, 0), pattern: 3 }];
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.evaluate((save) => {
    localStorage.emberHero0 = JSON.stringify(save);
    localStorage.champion = "0";
    localStorage.emberGuide = "off";
  }, save);
  await page.reload();
  const open = async () => {
    await page.click("#solo");
    await page.click("#loadout");
    await page.waitForSelector("#done");
  };
  await open();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.emberHero0));
  assert.match(await page.textContent(".compare"), /Lose Kestrel/);
  await page.selectOption("#filter", "6");
  assert.equal(await page.locator("[data-item]").count(), 0);
  await page.selectOption("#filter", "8");
  assert.equal(await page.locator("[data-item]").count(), 1);
  await page.click(".inspectSet");
  assert.equal(
    await page.getAttribute("[data-pattern='3']", "aria-pressed"),
    "true",
  );
  await page.click("[data-piece='3']");
  await page.click("[data-pattern='1']");
  assert.match(await page.textContent(".setPreview"), /Lose Foundry/);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [844, 390],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator("#panel").evaluate((el) => (el.scrollTop = 0));
    assert.ok(
      await page
        .locator("#panel")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "overflow " + width,
    );
    await page.screenshot({ path: "/tmp/sets-" + width + ".jpg", quality: 94 });
  }
  await page.click("#imprint");
  assert.equal((await saved()).shards, 14);
  await page.click("[data-piece='4']");
  assert.match(await page.textContent(".setPreview"), /Gain Kestrel · 4/);
  await page.click("#imprint");
  const data = await saved();
  assert.equal(data.shards, 10);
  assert.equal(data.gear[4].rune, 2);
  assert.equal(data.gear[4].locked, true);
  assert.equal(
    kit(
      0,
      restore(
        JSON.stringify({
          version: 1,
          heroes: [data, profile(), profile(), profile()],
        }),
      )[0],
    ).setCode,
    85,
  );
  assert.equal(kit(0, data).setCode, 85);
  await page.screenshot({ path: "/tmp/sets-full.jpg", quality: 94 });
  await page.click("[data-pattern='2']");
  await page.click("#imprint");
  assert.equal((await saved()).shards, 10);
  await page.click("[data-pattern='1']");
  await page.click("#imprint");
  await page.click("#done");
  await page.reload();
  await open();
  await page.click("[data-tab='6']");
  assert.equal(await page.locator(".setTier.enabled").count(), 2);
  await page.click("#done");
  await page.click("#enter");
  await page.waitForSelector("#ready");
  await page.click("#ready");
  await page.waitForSelector("#hud.fighting");
  await page.keyboard.press("Shift");
  await page.waitForFunction(() =>
    document.querySelector("#heroHud").innerText.includes("Kestrel"),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Set previews, imprints, responsive layouts, persistence and combat HUD passed.",
  );
} finally {
  await browser.close();
}
