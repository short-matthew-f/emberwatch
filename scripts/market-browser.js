// Start the server first. Exercise the real animation loop and UI without
// exposing the simulation or accelerating its clock.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 820 },
    reducedMotion: "reduce",
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  const url = process.env.URL || "http://localhost:3000/";
  await p.goto(url);
  await p.click("#solo");
  await p.click("#freePlay");
  await p.click('[data-h="1"]');
  const atlas = await p.getAttribute("#mapAtlas", "href");
  await p.click("#marketTrial");
  await p.waitForSelector("#portrait img");
  assert.match(await p.innerText("h1"), /Market Cross/);
  assert.match(await p.innerText("#portrait"), /Warden/);
  await p.click("#menu");
  await p.selectOption("[name=wave]", "4");
  await p.click("form button");
  await p.waitForSelector("#rack button");
  assert.match(await p.innerText("#wave"), /4 \/ 8/);
  const waitFor = (id, fragment) =>
    p.waitForFunction(
      ([id, fragment]) =>
        document.getElementById(id).textContent.includes(fragment),
      [id, fragment],
    );
  // A flat roof on the first block east of the north road.
  await p.keyboard.press("1");
  await p.mouse.move(758, 241);
  await waitFor("inspect", "+4 reach");
  await p.mouse.click(758, 241);
  await waitFor("economy", "1 / 9");
  await p.mouse.click(758, 241);
  await p.click('[data-op="move"]');
  await p.mouse.click(670, 435);
  await waitFor("warning", "Ballista");
  await p.keyboard.press("g");
  await waitFor("warning", "to lock");
  await waitFor("warning", "Charge locked");
  await waitFor("warning", "Chase him");
  await p.keyboard.press("e");
  await waitFor("reserve", "Ballista");
  await p.click("#reserve button");
  await p.mouse.click(594, 398);
  await p.waitForSelector("#reserve", { state: "hidden" });
  await waitFor("economy", "1 / 9");
  await p.click("#menu");
  await p.selectOption("[name=wave]", "6");
  await p.click("form button");
  await waitFor("wave", "6 / 8");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.click("#rack button");
  await waitFor("inspect", "Ballista");
  // The second charge goes the other way. Put the Ballista just
  // by the player and recover via the touch control.
  await p.touchscreen.tap(437, 208);
  await waitFor("economy", "1 / 9");
  await p.tap("#go");
  await waitFor("go", "Knock loose");
  await p.tap("#go");
  await waitFor("reserve", "Ballista");
  await p.goto(new URL(atlas, url).href);
  await p.click("#playMarket");
  await p.waitForSelector("#rack button");
  assert.match(await p.innerText("h1"), /Market Cross/);
  assert.match(await p.innerText("#portrait"), /Warden/);
  assert.deepEqual(errors, []);
  console.log(
    "Market Cross passed menu, hero selection, roof picking, free move, charge, rescue, redeployment, second breach, touch recovery and atlas entry.",
  );
} finally {
  await browser.close();
}
