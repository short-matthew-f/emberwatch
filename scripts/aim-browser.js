// Exercise real pointer capture and inspect the saved heading, not just the HUD.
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
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(16000);
  await page.addInitScript(() => {
    localStorage.emberGuide = "off";
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#solo");
  await page.click('[data-h="1"]');
  await page.click("#enter");
  await page.waitForSelector("#ready");
  await page.waitForSelector(".waveTrack i.now");
  assert.equal(await page.locator(".waveTrack i").count(), 8);
  const builds = () =>
    page.evaluate(() => JSON.parse(localStorage.emberSoloRun).builds);
  const mouse = page.mouse;
  async function start(x, z) {
    await mouse.move(640, 400);
    await mouse.down();
    await mouse.move(x, z, { steps: 4 });
  }
  async function cancel() {
    await mouse.down({ button: "right" });
    await mouse.up({ button: "right" });
    await mouse.up();
  }
  await page.keyboard.press("1");
  await start(840, 400);
  assert.equal((await builds()).length, 0);
  await cancel();
  assert.equal((await builds()).length, 0);
  await page.keyboard.press("1");
  await start(840, 400);
  await page.waitForTimeout(180);
  await page.screenshot({ path: "/tmp/ew-aim.jpg" });
  await mouse.up();
  const [placed] = await builds();
  assert.ok(Math.hypot(placed.x, placed.z) < 0.02);
  assert.ok(Math.abs(placed.heading - Math.PI / 2) < 0.02);
  await mouse.click(640, 400);
  await page.waitForSelector('#actions:has-text("Drag the tower")');
  assert.equal(await page.locator('[data-op="rotate"]').count(), 0);
  assert.deepEqual(await builds(), [placed]);
  await start(640, 200);
  await cancel();
  assert.deepEqual(await builds(), [placed]);
  await start(640, 200);
  assert.deepEqual(await builds(), [placed]);
  await mouse.up();
  const [turned] = await builds();
  assert.ok(Math.abs(Math.abs(turned.heading) - Math.PI) < 0.02);
  assert.deepEqual(turned, { ...placed, heading: turned.heading });
  await page.keyboard.press("r");
  assert.equal((await builds())[0].heading, turned.heading + Math.PI / 4);
  await page.click('[data-op="move"]');
  await mouse.move(735, 400);
  await mouse.down();
  await mouse.move(735, 500);
  await mouse.up();
  const [moved] = await builds();
  assert.ok(moved.x > 2 && Math.abs(moved.heading) < 0.02);
  await mouse.move(640, 350);
  await mouse.wheel(0, -100);
  await page.waitForSelector("#scout canvas");
  await page.keyboard.press("v");
  await page.keyboard.press("1");
  await start(465, 265);
  await page.keyboard.press("Escape");
  await mouse.up();
  assert.deepEqual(await builds(), [moved]);
  assert.equal(await page.innerText("#gold"), "● 130");
  await page.keyboard.press("4");
  await page.keyboard.down("Shift");
  await mouse.click(640, 400);
  await page.keyboard.up("Shift");
  assert.equal((await builds()).length, 2);
  assert.ok(await page.isVisible('#tray [data-type="3"].active'));
  assert.ok(await page.isVisible("#autoAim"));
  assert.ok(
    !(await page
      .locator("#dash")
      .evaluate((el) => el.classList.contains("cooling"))),
  );
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.click("#exit");
  await page.click("#solo");
  await page.click('[data-h="4"]');
  await page.click("#enter");
  await page.waitForSelector("#ready");
  await page.keyboard.press("4");
  await mouse.click(640, 400);
  const [garrison] = await builds();
  assert.equal(garrison.type, 24);
  await start(720, 400);
  await cancel();
  assert.deepEqual(await builds(), [garrison]);
  await start(840, 400);
  await mouse.up();
  const [post] = await builds();
  assert.ok(post.rally.x > post.x + 1);
  assert.ok(Math.hypot(post.rally.x - post.x, post.rally.z - post.z) <= 5.001);
  assert.deepEqual(errors, []);
  console.log(
    "Preview, release, turning, movement, right-click, Escape, R, wheel zoom and saved rally points passed.",
  );
} finally {
  await browser.close();
}
