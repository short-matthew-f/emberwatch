import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 820 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(60000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const url = process.env.URL || "http://localhost:3000/";
  const wait = (selector, label) =>
    p.waitForFunction(
      ([s, k]) => document.querySelector(s)?.textContent.includes(k),
      [selector, label],
    );
  await p.goto(url);
  await p.click("#solo");
  await p.click("#freePlay");
  await p.click('[data-h="1"]');
  const atlas = await p.getAttribute("#mapAtlas", "href");
  for (const key of ["hearths", "dye"])
    assert.ok(
      (await p.getAttribute("#" + key + "Trial", "href")).includes("hero=1"),
    );
  await p.click("#hearthsTrial");
  await wait("#portrait", "Warden");
  await wait("h1", "Twin Hearths");
  const ride = p.locator("#places button").first();
  await ride.waitFor();
  assert.ok((await ride.boundingBox()).x < 640);
  await p.keyboard.press("e");
  await p.waitForFunction(
    () =>
      document.querySelector("#places button")?.getBoundingClientRect().x > 640,
  );
  await ride.tap();
  await p.waitForFunction(
    () =>
      document.querySelector("#places button")?.getBoundingClientRect().x < 640,
  );
  await p.keyboard.press("1");
  await p.mouse.click(385, 330);
  await wait("#economy", "1 / 10");
  await p.click("#menu");
  await p.selectOption("[name=wave]", "4");
  await p.click("form button");
  await wait("#wave", "4 / 8");
  await p.keyboard.press("g");
  await wait("#warning", "free moves");
  await wait("#warning", "North → East");
  await p.keyboard.press("e");
  await wait("#warning", "North → West");
  await p.click("#menu");
  await p.selectOption("[name=map]", "dye");
  assert.deepEqual(
    await p
      .locator("[name=wave] option")
      .evaluateAll((opts) => opts.map((o) => o.value)),
    ["1", "5", "6"],
  );
  await p.selectOption("[name=wave]", "5");
  await p.click("form button");
  await wait("#wave", "5 / 8");
  await p.setViewportSize({ width: 844, height: 390 });
  await wait("#places", "Cut");
  await p.tap("#places button");
  await p.waitForSelector("#places button", { state: "hidden" });
  await p.keyboard.press("e");
  await wait("#toast", "One cloth");
  await p.click("#go");
  await wait("#warning", "cloth burns");
  await wait("#stage", "Open sightlines");
  await wait("#warning", "free moves");
  await p.goto(new URL(atlas, url).href);
  for (const [n, name] of [
    [5, "Twin Hearths"],
    [6, "The Dyeworks"],
    [7, null],
  ]) {
    await p.selectOption("#maps", String(n));
    if (name) await wait("#playMarket", name);
    else assert.ok(await p.isHidden("#playMarket"));
  }
  await p.selectOption("#maps", "6");
  await p.click("#playMarket");
  await wait("#portrait", "Warden");
  await wait("h1", "The Dyeworks");
  assert.deepEqual(errors, []);
  console.log(
    "Passed hero selection, both rope controls, construction, live fork redirection, alternate start waves, touch cutting, burning and atlas navigation.",
  );
} finally {
  await browser.close();
}
