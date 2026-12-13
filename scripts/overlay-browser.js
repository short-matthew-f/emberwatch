import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1096, height: 680 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.setDefaultTimeout(60000);
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#multi");
  await page.click("#create");
  await page.waitForSelector("#camp");
  assert.ok(await page.isHidden("#performance"));
  await page.keyboard.press("F2");
  await page.waitForFunction(() =>
    document.querySelector("#performance").innerText.includes("Correction"),
  );
  await page.keyboard.press("v");
  await page.keyboard.down("d");
  await page.waitForFunction(() =>
    /Server peak [^\n]*\d/.test(
      document.querySelector("#performance").innerText,
    ),
  );
  await page.keyboard.up("d");
  console.log(await page.innerText("#performance"));
  await page.screenshot({ path: "/tmp/ew41hud.jpg" });
  await page.click("#settings");
  assert.ok(await page.isChecked("#showPerf"));
  await page.uncheck("#showPerf");
  assert.ok(await page.isHidden("#performance"));
  await page.check("#showPerf");
  await page.click(".close");
  await page.setViewportSize({ width: 667, height: 375 });
  await page.waitForFunction(() =>
    document.querySelector("#performance").innerText.includes("Correction"),
  );
  const rect = await page.locator("#performance").boundingBox();
  assert.ok(
    rect.x >= 0 &&
      rect.y >= 0 &&
      rect.x + rect.width <= 667 &&
      rect.y + rect.height <= 375,
  );
  await page.screenshot({ path: "/tmp/ew41small.jpg" });
  assert.deepEqual(errors, []);
  console.log("Online settings, F2, network stats and compact screen passed");
} finally {
  await browser.close();
}
