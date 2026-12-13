import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join } from "../public/game.js";
import { checkpoint } from "../public/recovery.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const id of [2, 3]) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    page.setDefaultTimeout(50000);
    const s = fresh(id, 0, Array(8).fill(7), 0);
    join(s, 1, "Ranger", { hero: 0 });
    await page.addInitScript((save) => {
      localStorage.emberCampaign = JSON.stringify(Array(8).fill(7));
      localStorage.emberSoloRun = save;
      localStorage.emberGuide = "off";
      localStorage.graphics = "1";
    }, checkpoint(s));
    await page.goto(process.env.URL || "http://localhost:3000/");
    await page.click("#resumeSolo");
    await page.waitForSelector("#divert:visible");
    const shot = (tag) =>
      page.screenshot({
        path: "/tmp/ew46-" + id + "-" + tag + ".jpg",
        quality: 90,
      });
    await shot("build");
    await page.click("#divert");
    await page.waitForSelector('#divert[aria-pressed="true"]');
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage.emberSoloRun).autoDivert,
      ),
      true,
    );
    await page.click("#forecast");
    await page.waitForSelector("#plan .planTip");
    assert.match(await page.innerText(".planTip"), /Auto on/);
    await page.click('[data-inspect="1"]');
    await page.waitForSelector(".gateHeading");
    assert.match(await page.innerText("#plan"), /longer/);
    await page.click(".close");
    for (const [width, height] of [
      [667, 375],
      [390, 844],
      [1280, 800],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => {
        const a = document.querySelector("#divert").getBoundingClientRect();
        return (
          document
            .elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)
            ?.closest("#divert") != null
        );
      });
      await shot(width);
    }
    if (id === 2) {
      await page.keyboard.press("e");
      await page.waitForSelector('#divert[aria-pressed="false"]');
    }
    await page.keyboard.press("g");
    await page.waitForSelector("#ready", { state: "hidden" });
    if (id === 2) await page.keyboard.press("e");
    await page.waitForFunction(() =>
      document.querySelector("#divert small")?.textContent.includes("sent"),
    );
    await shot("battle");
    assert.deepEqual(errors, []);
    console.log(
      id,
      "auto, manual, forecast, placement and combat indicator passed",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
