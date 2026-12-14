// Resume a seeded Nightmare hunt, then check the plan and live battle HUD.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join, act } from "../public/game.js";
import { checkpoint } from "../public/recovery.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  const s = fresh(0, 2, Array(8).fill(7), 4);
  join(s, 1, "Ranger", { hero: 0 });
  s.wave = 3;
  s.gold = 325;
  for (const [x, z, type] of [
    [-3, 0, 0],
    [3, 0, 0],
    [-2, 4, 1],
    [2, 4, 1],
    [0, 2, 2],
  ]) {
    assert.equal(act(s, s.players[0], { op: "place", x, z, type }), undefined);
  }
  await page.addInitScript((save) => {
    localStorage.emberCampaign = JSON.stringify(Array(8).fill(7));
    localStorage.emberSoloRun = save;
    localStorage.emberGuide = "off";
  }, checkpoint(s));
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#solo");
  await page.selectOption("#map", "7");
  await page.selectOption("#mode", "2");
  assert.match(await page.textContent("#mapTitle"), /230 gold · 11 defenses/);
  assert.match(await page.textContent("#status"), /explode/);
  await page.click(".close");
  await page.click("#resumeSolo");
  await page.waitForSelector("#ready:visible");
  await page.click("#forecast");
  const report = await page.textContent(".eliteBrief");
  assert.match(report, /Optional hunt/);
  assert.match(report, /6 shards/);
  assert.match(report, /Aftershock/);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    assert.ok(
      await page
        .locator("#panel")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "overflow " + width,
    );
    await page.screenshot({
      path: "/tmp/ew-hunt-" + width + ".jpg",
      quality: 94,
    });
  }
  await page.click(".close");
  await page.click("#ready");
  await page.waitForFunction(() =>
    document.querySelector("#remaining").textContent.includes("enemies"),
  );
  // The marked enemy spawns fourth. Wait for simulation frames even on slow software renderers.
  await page.evaluate(async () => {
    let elapsed = 0,
      previous = performance.now();
    while (elapsed < 3650) {
      const now = await new Promise(requestAnimationFrame);
      elapsed += Math.min(200, now - previous);
      previous = now;
    }
  });
  assert.match(await page.textContent("#hunt"), /Hunt/);
  await page.screenshot({ path: "/tmp/ew-hunt-live.jpg", quality: 95 });
  assert.deepEqual(errors, []);
  console.log("Campaign budget, hunt briefing and Nightmare battle passed");
} finally {
  await browser.close();
}
