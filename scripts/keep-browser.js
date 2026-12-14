import { chromium } from "playwright";
import assert from "node:assert/strict";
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
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#solo");
  await page.click("#enter");
  await page.waitForSelector("#ready");
  await page.waitForTimeout(600);
  const shot = async (name) =>
    page.screenshot({ path: "/tmp/keep-" + name + ".jpg", quality: 92 });
  await shot("overview");
  await page.keyboard.press("v");
  await page.waitForSelector("#scout canvas");
  await shot("follow");
  const map = page.locator("#scout canvas");
  await map.click({ position: { x: 30, y: 28 } });
  await page.waitForSelector("#follow");
  await shot("look");
  await page.keyboard.press("1");
  await page.mouse.move(615, 400);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(335, 380, { steps: 3 });
  await page.mouse.up({ button: "middle" });
  assert.equal(await page.textContent("#gold"), "● 170");
  // The northwest shelf is rock. An invalid click should keep placement active.
  await page.mouse.click(470, 365);
  await page.waitForSelector('#toast:has-text("Choose open ground")');
  assert.equal(await page.textContent("#gold"), "● 170");
  await page.mouse.click(835, 400);
  await page.waitForFunction(() =>
    document.querySelector("#gold").textContent.includes("120"),
  );
  await page.mouse.click(835, 400);
  await page.waitForSelector('[data-op="upgrade"]');
  await page.keyboard.press("Escape");
  await page.keyboard.press("x");
  await page.waitForSelector("#follow", { state: "hidden" });
  await page.click("#camera");
  await page.waitForSelector("#scout", { state: "hidden" });
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, -100);
  await page.waitForSelector("#scout canvas");
  await page.keyboard.press("v");
  await page.setViewportSize({ width: 800, height: 500 });
  await page.waitForTimeout(500);
  await shot("compact");
  await page.keyboard.press("v");
  await page.waitForSelector("#scout canvas");
  await shot("compactzoom");
  await page.keyboard.press("Escape");
  await page.click("#exit");
  assert.ok(await page.isHidden("#camera"));
  assert.deepEqual(errors, []);
  console.log(
    "Emberfall overview, minimap, free pan, tower placement, follow, resize and zoom controls passed",
  );
} finally {
  await browser.close();
}
