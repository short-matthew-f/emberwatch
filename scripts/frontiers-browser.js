import { chromium } from "playwright";
import assert from "node:assert/strict";
import { maps } from "../public/campaign.js";
import { cameraFrame } from "../public/camera.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(65000);
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err);
    console.error(err);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(msg.text().slice(0, 200));
  });
  const shot = async (name) => {
    await page.waitForTimeout(380);
    await page.screenshot({ path: "/tmp/front-" + name + ".jpg", quality: 92 });
  };
  const checkHud = async () => {
    const overlap = await page.evaluate(() => {
      const tags = [
        ".stats",
        ".wave",
        "#jumps",
        ".tools",
        "#tray",
        "#skills",
        "#heroHud",
      ];
      const boxes = tags.map((selector) =>
        document.querySelector(selector).getBoundingClientRect(),
      );
      return tags.flatMap((a, i) =>
        tags
          .filter(
            (_, j) =>
              j > i &&
              Math.min(boxes[i].right, boxes[j].right) >
                Math.max(boxes[i].left, boxes[j].left) &&
              Math.min(boxes[i].bottom, boxes[j].bottom) >
                Math.max(boxes[i].top, boxes[j].top),
          )
          .map((b) => a + " with " + b),
      );
    });
    assert.deepEqual(
      overlap,
      [],
      JSON.stringify(page.viewportSize()) + " overlaps " + overlap,
    );
  };
  const press = (key) => page.keyboard.press(key);
  for (const id of [6, 7]) {
    const biome = maps[id];
    await page.goto(process.env.URL || "http://localhost:3000/");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.click("#solo");
    await page.click("#freePlay");
    await page.selectOption("#map", String(id));
    await page.click("#enter");
    await page.waitForSelector("#jumps button");
    assert.equal(await page.locator("#remaining").textContent(), biome.name);
    await shot(id);
    await checkHud();
    await press("n");
    await page.waitForSelector("#plan");
    assert.equal(
      await page.locator("#plan .route").count(),
      biome.paths.length,
    );
    await shot(id + "-forecast");
    await press("Escape");
    const frame = cameraFrame(1280, 800, 1, biome);
    const x = 640 - (640 * (id === 7 ? 20 : 24)) / frame.halfWidth,
      y = 400 + (400 * 2) / frame.halfDepth;
    await press("1");
    await page.mouse.move(x, y);
    await page.mouse.click(x, y);
    await page.waitForFunction(() =>
      document.querySelector("#gold").textContent.endsWith("135"),
    );
    await page.mouse.click(x, y);
    await page.waitForSelector("#towerHP");
    await press("Escape");
    console.log(biome.name, "wide placement & scouting OK");
    if (id === 7) {
      assert.equal(await page.locator(".site").count(), 3);
      await press("j");
      await page.waitForSelector(".site.spire");
    }
    await press("z");
    await press("g");
    await page.waitForSelector("#scout canvas");
    if (id === 6)
      await page.waitForFunction(() =>
        document.querySelector("#gold").textContent.endsWith("155"),
      );
    await shot(id + "-west");
    await page.click("[data-jump='1']");
    await page.waitForSelector("#jumps button:disabled");
    if (id === 6)
      await page.waitForFunction(() =>
        document.querySelector("#gold").textContent.endsWith("175"),
      );
    await shot(id + "-east");
    await page.locator("#scout canvas").click({ position: { x: 20, y: 22 } });
    await page.waitForSelector("#follow");
    await press("x");
    await page.waitForSelector("#follow", { state: "hidden" });
    await press("v");
    await page.waitForSelector("#scout", { state: "hidden" });
    for (const [width, height] of [
      [800, 500],
      [667, 375],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await shot(id + "-" + width);
      await checkHud();
    }
    console.log(biome.name, "jumps, movement camera & overview OK");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
