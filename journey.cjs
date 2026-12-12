const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  const errors = [];
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    page.setDefaultTimeout(60000);
    page.on("pageerror", (err) => {
      console.log(err);
      errors.push(err);
    });
    await page.goto(process.env.URL || "http://localhost:3000/");
    await page.click("#solo");
    await page.click("#freePlay");
    await page.click('[data-h="2"]');
    await page.screenshot({ path: "/tmp/choose.jpg" });
    await page.selectOption("#map", "2");
    await page.click("#enter");
    await page.waitForSelector("#ready");
    await page.keyboard.press("1");
    await page.mouse.click(582, 430);
    await page.waitForFunction(() =>
      document.querySelector("#gold").textContent.includes("115"),
    );
    await page.keyboard.press("2");
    await page.mouse.click(697, 430);
    await page.waitForFunction(() =>
      document.querySelector("#gold").textContent.includes("40"),
    );
    await page.screenshot({ path: "/tmp/frost.jpg" });
    await page.keyboard.press("g");
    await page.keyboard.down("Space");
    await page.waitForFunction(
      () => document.querySelector("#phase").textContent.includes("Wave 2"),
      null,
      { timeout: 120000 },
    );
    await page.keyboard.up("Space");
    await page.click("#heroHud button");
    await page.waitForSelector("#done");
    await page.screenshot({ path: "/tmp/equip.jpg" });
    assert.equal(await page.locator(".gear b").count(), 1);
    await page.reload();
    await page.click("#solo");
    await page.click("#freePlay");
    await page.click("#loadout");
    assert.equal(await page.locator(".gear b").count(), 1);
    await page.click("#done");
    await page.click("#enter");
    await page.click("#camp");
    await page.click('[data-class="1"]');
    await page.waitForFunction(() =>
      document.querySelector("#tray").textContent.includes("Ballista"),
    );
    await page.click("#camp");
    await page.selectOption("#map", "5");
    await page.click("#travel");
    await page.waitForFunction(() =>
      document.querySelector("#remaining")?.textContent.includes("Ashen"),
    );
    await page.waitForTimeout(500);
    await page.screenshot({ path: "/tmp/ashen.jpg" });
    assert.equal(errors.length, 0);
    console.log(
      "Map travel, hero switch, wave reward, reload and equipment OK",
    );
  } finally {
    await browser.close();
  }
})();
