// Verify fresh heroes, the actual room loadout and independent solo slots.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { profile } from "../public/campaign.js";
import { fresh, join } from "../public/game.js";
import { checkpoint } from "../public/recovery.js";
import { pack, binaryFrame } from "../public/net.js";
import { gateForecast } from "../public/tactics.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", (e) => {
    console.log(e);
    errors.push(e);
  });
  const main = fresh(0, 0, [1], 1);
  join(main, 1, "Veteran", { hero: 0, level: 15 });
  main.wave = 3;
  const starter = {
    emberHero0: JSON.stringify({ ...profile(), xp: 1400, shards: 81 }),
    emberSoloRun: checkpoint(main),
    emberCampaign: "[1]",
    emberGuide: "off",
  };
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.evaluate((data) => Object.assign(localStorage, data), starter);
  await page.reload();
  const click = (s) => page.click(s);
  const rank = () => page.innerText('[data-h="0"] .rank');
  await click("#multi");
  assert.equal(await rank(), "Lv 15");
  await page.fill("#code", "ABCDE");
  await click("#rosters");
  await click("#switchRoster");
  assert.equal(await rank(), "Lv 1");
  assert.equal(await page.inputValue("#code"), "ABCDE");
  assert.equal(await page.isVisible("#resumeSolo"), false);
  await click(".close");
  await click("#solo");
  await click("#enter");
  await page.waitForSelector("#ready");
  await page.reload();
  await page.waitForSelector("#resumeSolo");
  assert.match(await page.textContent("#resumeSolo"), /Friends.*Wave 1/);
  await page.evaluate(
    (data) => localStorage.setItem("friends.emberHero0", data),
    JSON.stringify({ ...profile(), xp: 200 }),
  );
  await page.reload();
  await click("#multi");
  assert.equal(await rank(), "Lv 3");
  await click("#rosters");
  page.once("dialog", (d) => d.dismiss());
  await click("#resetHero");
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage["friends.emberHero0"]).xp,
    ),
    200,
  );
  page.once("dialog", (d) => d.accept());
  await click("#resetHero");
  assert.equal(await rank(), "Lv 1");
  await click("#rosters");
  await click("#switchRoster");
  assert.equal(await rank(), "Lv 15");
  assert.match(await page.textContent("#resumeSolo"), /Wave 3/);
  for (const key of Object.keys(starter))
    assert.equal(
      await page.evaluate((k) => localStorage.getItem(k), key),
      starter[key],
    );
  await click("#rosters");
  await click("#switchRoster");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "/tmp/ew-friends.jpg" });
  const s = fresh(0, 0, [], 0);
  for (let id = 1; id <= 4; id++) join(s, id, "Hero " + id, { hero: id - 1 });
  s.wave = 8;
  let request;
  await page.routeWebSocket(/.*/, (socket) =>
    socket.onMessage((raw) => {
      const m = JSON.parse(raw);
      if (m.op !== "join") return;
      request = m;
      socket.send(JSON.stringify({ id: 1, code: "ABCDE", region: "local" }));
      socket.send(Buffer.from(binaryFrame(1, Buffer.from(pack(s)), 0, null)));
    }),
  );
  await click("#create");
  await page.waitForSelector('[data-portal="4"]:visible');
  assert.equal(request.load.level, 1);
  assert.deepEqual(request.campaign, Array(8).fill(0));
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(580);
    await page.screenshot({
      path: "/tmp/ew-six-" + width + ".jpg",
      quality: 95,
    });
    const obscured = await page
      .locator("[data-portal]:visible")
      .evaluateAll((buttons) =>
        buttons.map((el) => {
          const r = el.getBoundingClientRect();
          return el.contains(
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
          )
            ? null
            : el.dataset.portal;
        }),
      );
    console.log(width, obscured);
    assert.deepEqual(obscured, Array(6).fill(null));
    await click('[data-portal="4"]');
    assert.equal(
      await page.locator(".gateQueue li").count(),
      gateForecast(s).gates[4].count,
    );
    await click('[data-inspect="-1"]');
    await page.screenshot({
      path: "/tmp/ew-six-plan-" + width + ".jpg",
      quality: 95,
    });
    assert.equal(await page.locator("#plan [data-gate]:enabled").count(), 6);
    assert.ok(
      await page
        .locator("#panel")
        .evaluate((p) => p.scrollWidth <= p.clientWidth + 1),
    );
    await click(".close");
  }
  assert.deepEqual(errors, []);
  console.log(
    "Saves, reset, checkpoints, level-one room join and all six entrances passed.",
  );
} finally {
  await browser.close();
}
