import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { profile, restore } from "../public/campaign.js";
import { paths } from "../public/paths.js";

const url = process.env.URL || "http://localhost:3000/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
async function client(xp) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  page.setDefaultTimeout(50000);
  await page.goto(url);
  const data = paths.map(() => ({
    ...profile(),
    xp,
    tree: xp ? [1, 0, 0] : [0, 0, 0],
  }));
  await page.evaluate(
    (saves) =>
      saves.forEach((save, h) =>
        localStorage.setItem("emberHero" + h, JSON.stringify(save)),
      ),
    data,
  );
  await page.reload();
  return page;
}
const pick = (p, n) => p.click('[data-spec="' + n + '"]');
const spec = (p, h = 0) =>
  p.evaluate((hero) => JSON.parse(localStorage["emberHero" + hero]).spec, h);
const shot = (p, name) =>
  p.screenshot({ path: "/tmp/" + name + "-20.jpg", quality: 93 });
try {
  const beginner = await client(0);
  await beginner.click("#solo");
  await beginner.click("#choosePath");
  await pick(beginner, 1);
  assert.equal(await spec(beginner), 1);
  assert.ok(await beginner.isDisabled('[data-spec="4"]'));
  assert.equal(await beginner.locator(".earned").count(), 0);
  await beginner.click("#done");
  await beginner.close();
  const a = await client(500);
  await a.click("#solo");
  for (const [id, options] of paths.entries()) {
    await a.click('[data-h="' + id + '"]');
    await a.click("#choosePath");
    for (const code of [3, 4, 5, 6, 9, 10]) {
      await pick(a, code);
      assert.equal(await spec(a, id), code);
      assert.equal(
        await a.textContent(".earned strong"),
        options[code >= 9 ? 2 : code > 4 ? 1 : 0].mastery[0],
      );
    }
    await pick(a, 0);
    assert.equal(await spec(a, id), 0);
    await pick(a, 10);
    await a.evaluate(() => document.fonts.ready);
    await shot(a, "paths" + id);
    if (id === 0) {
      for (const [width, height] of [
        [390, 844],
        [320, 640],
        [844, 390],
        [768, 900],
        [1280, 800],
      ]) {
        await a.setViewportSize({ width, height });
        assert.ok(
          await a
            .locator("#panel")
            .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
          "overflow " + width,
        );
        if (width === 390) await shot(a, "pathsPhone");
      }
    }
    await pick(a, 3);
    await a.click("#done");
  }
  await a.click('[data-h="0"]');
  await a.click(".close");
  await a.click("#settings");
  const transfer = a.waitForEvent("download");
  await a.click("#backup");
  const heroes = restore(await readFile(await (await transfer).path(), "utf8"));
  assert.ok(heroes.every((h) => h.spec === 3 && h.tree[0] === 1));
  console.log(
    "All 36 builds, locks, reset, five viewports, talents and export passed",
  );
  await a.reload();
  await a.click("#multi");
  await a.fill("#name", "Rowan");
  await a.click("#create");
  await a.waitForSelector("#team button");
  const code = (await a.textContent("#team button")).split(" ")[1];
  const b = await client(500);
  await b.goto(url + "?room=" + code);
  await b.fill("#name", "Ash");
  await b.click("#loadout");
  await b.click('[data-tab="4"]');
  await pick(b, 9);
  await b.click("#done");
  await b.click("#join");
  await b.waitForSelector("#team button");
  await a.click("#camp");
  await a.waitForSelector(".partyCard:nth-child(2) .partyPath");
  const roles = async () => a.locator(".partyPath").allTextContents();
  assert.deepEqual(await roles(), ["Hawkeye · Finisher", "Falconer · Rake"]);
  await shot(a, "pathParty");
  await b.keyboard.press("i");
  await b.click('[data-tab="4"]');
  await pick(b, 10);
  await b.click("#done");
  await a.waitForFunction(() =>
    document.querySelector("#partyBoard")?.textContent.includes("Pinion"),
  );
  assert.deepEqual(await roles(), ["Hawkeye · Finisher", "Falconer · Pinion"]);
  await a.click("#back");
  await b.reload();
  await b.waitForSelector("#team button");
  assert.match(await b.textContent("#burst"), /Hunting Cry/);
  assert.match(await a.textContent("#burst"), /Skyfall/);
  await a.click("#ready");
  await b.click("#ready");
  for (const page of [a, b])
    await page.waitForFunction(() =>
      document.querySelector("#remaining")?.textContent.includes("enemies"),
    );
  await a.keyboard.press("q");
  await b.mouse.move(640, 354);
  await b.keyboard.press("f");
  const hint = (page, word) =>
    page.waitForFunction(
      (word) => document.querySelector("#hint")?.textContent.includes(word),
      word,
      { timeout: 8000 },
    );
  await hint(b, "at your ping");
  await b.keyboard.press("q");
  await Promise.all([
    hint(b, "s remaining"),
    a.waitForFunction(
      () => document.body.textContent.includes("Ash · Falconer"),
      null,
      { timeout: 6000 },
    ),
  ]);
  await shot(b, "field");
  await b.waitForFunction(
    () => !document.querySelector("#hint")?.textContent.includes("s remaining"),
  );
  for (const page of [a, b])
    await page.waitForFunction(() =>
      document.querySelector("#burst")?.textContent.startsWith("Q ·"),
    );
  assert.deepEqual(errors, []);
  console.log(
    "Two Rangers with different paths, live changes, reconnect and both skill activations passed.",
  );
} finally {
  await browser.close();
}
