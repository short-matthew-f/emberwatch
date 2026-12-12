import { maps } from "../public/campaign.js";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const folder = process.argv[2] || "/tmp/ember-ui";
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.setDefaultTimeout(55000);
p.on("pageerror", (e) => {
  errors.push(e);
  console.error(e);
});
const click = (sel) => p.click(sel);
const shot = async (name) => {
  await p.mouse.move(4, 4);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot({ path: folder + "/" + name + ".jpg", quality: 90 });
  console.log(name);
};
try {
  await p.goto(process.env.URL || "http://localhost:3000/");
  await p.waitForSelector("nav svg");
  const fits = async (name) => {
    const result = await p
      .locator("#panel")
      .evaluate((el) => [
        el.scrollWidth - el.clientWidth,
        el.scrollHeight - el.clientHeight,
      ]);
    assert.ok(result[0] <= 1, name + " overflow " + result);
  };
  await shot("title");
  await click("#settings");
  await shot("settings");
  await p.fill("#ambience", "0.17");
  await p.fill("#volume", "0.25");
  for (const next of [
    "Warden",
    "Arcanist",
    "Mystic",
    "Summoner",
    "Alchemist",
    "Boss",
    "Legendary loot",
    "Ranger",
  ]) {
    await click("#previewSound");
    await p.waitForFunction(
      (name) =>
        document.querySelector("#previewSound")?.textContent === "Hear " + name,
      next,
    );
  }
  await click("#return");
  await click("#sound");
  assert.equal(await p.getAttribute("#sound", "aria-label"), "Unmute sound");
  await click("#sound");
  await click("#settings");
  assert.equal(await p.inputValue("#volume"), "0.25");
  assert.equal(await p.inputValue("#ambience"), "0.17");
  assert.equal(await p.inputValue("#gain"), "0.23");
  await p.selectOption("#motionMode", "reduced");
  assert.ok(await p.isDisabled("#shake"));
  assert.ok(!(await p.isChecked("#shake")));
  await p.selectOption("#motionMode", "full");
  assert.ok(await p.isChecked("#shake"));
  await p.uncheck("#shake");
  await p.selectOption("#motionMode", "reduced");
  await p.selectOption("#motionMode", "full");
  assert.ok(!(await p.isChecked("#shake")));
  await p.check("#shake");
  await p.selectOption("#motionMode", "auto");
  await click("#guide");
  await click('[data-page="4"]');
  assert.match(await p.locator("#fieldGuide section").textContent(), /Herald/);
  await click('[data-page="1"]');
  await shot("controls");
  await click("#ok");
  assert.ok(await p.isVisible("#return"));
  await click("#return");
  assert.ok(await p.evaluate(() => document.activeElement.id === "settings"));
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("phoneTitle");
  await click("#multi");
  await fits("phone party");
  await shot("phoneParty");
  await click(".close");
  await p.setViewportSize({ width: 1440, height: 900 });
  await click("#solo");
  await shot("heroes");
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [667, 375],
    [800, 500],
    [1024, 768],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height });
    await fits("hero selection " + width);
    if (width === 390) await shot("phoneHeroes");
  }
  await click(".kitItem:last-child");
  assert.match(await p.textContent("#kitTip"), /Falcon/);
  await click(".kitItem:last-child");
  await click("#freePlay");
  for (const [id, map] of maps.entries()) {
    await p.selectOption("#map", String(id));
    assert.equal(await p.textContent("#mapTitle strong"), map.name);
    assert.match(
      await p.getAttribute(".atlas", "aria-label"),
      new RegExp(map.paths.length + " lanes"),
    );
  }
  await click('[data-h="2"]');
  await shot("moonrift");
  await click("#campaignPlay");
  await click('[data-h="0"]');
  await click("#choosePath");
  await click('[data-spec="1"]');
  await shot("paths");
  await click("#done");
  await click("#enter");
  await p.waitForSelector("#ready");
  await shot("build");
  if (await p.isVisible("#skipGuide")) await click("#skipGuide");
  await click("#camp");
  await shot("camp");
  await click("#back");
  await click("#ready");
  await p.waitForTimeout(2200);
  await shot("battle");
  await p.keyboard.press("q");
  await p.waitForSelector("#burst.cooling");
  assert.equal(await p.locator(".waveTrack .now").count(), 1);
  assert.equal(await p.locator("#tray svg.emblem").count(), 6);
  assert.deepEqual(errors, []);
  console.log(
    "Menu, accessible settings, guide, eight previews, touch widths, defense tips, HUD and cooldowns passed.",
  );
} finally {
  await browser.close();
}
