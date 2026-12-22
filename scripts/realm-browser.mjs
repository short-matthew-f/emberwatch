import { chromium } from "playwright";
import { catalog } from "../public/realm-data.js";
import assert from "node:assert/strict";
const base = process.env.URL || "http://127.0.0.1:3000/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
async function open(path, w = 1280, h = 800) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.setDefaultTimeout(45000);
  page.on("pageerror", (e) => {
    console.log(path, e.stack);
    errors.push(e.message);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  await page.goto(base + path);
  return page;
}
async function shot(p, name) {
  if (process.env.SHOTS)
    await p.screenshot({ path: "scratch/regions/" + name + ".png" });
}
try {
  if (!process.env.PARTY) {
    const p = await open("");
    await p.click("#warTable");
    await p.waitForSelector("[data-id=keep]");
    await shot(p, "table");
    await p.setViewportSize({ width: 390, height: 844 });
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await shot(p, "phone");
    await p.click("#camp");
    await p.waitForSelector("#armory #done");
    await p.click("#armory #done");
    assert(p.url().includes("realm.html"));
    await p.waitForSelector("#heroes");
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.click("[data-kind=long]");
    await shot(p, "night");
    await p.click("#start");
    await p.waitForSelector("[data-pick]");
    await shot(p, "draft");
    await p.click("[data-pick]");
    await p.waitForSelector("#draft", { state: "hidden" });
    await p.close();
    for (const id of process.env.MAPS?.split(",") ?? catalog.keys()) {
      const page = await open("ferry.html?kind=free&map=" + id + "&seed=1867");
      await page.waitForSelector("#wave:not(:empty)");
      await shot(page, id);
      const markers = page.locator("#approaches button:visible");
      await markers.first().waitFor();
      assert(
        await markers.evaluateAll((buttons) =>
          buttons.every(
            (b) =>
              b.title.includes("×") &&
              b.scrollWidth <= b.clientWidth &&
              b.scrollHeight <= b.clientHeight,
          ),
        ),
        id + " gate text",
      );
      await markers.first().click();
      await page.waitForSelector("#intel .pickedGate");
      await page.keyboard.press("n");
      await page.waitForSelector("#scouting", { state: "hidden" });
      await page.keyboard.press("n");
      await page.waitForSelector("#scouting[open]");
      const advice = await page.innerText("#intel");
      assert.match(advice, /Start with .+ covering the approach from/);
      assert.doesNotMatch(advice, /NaN|undefined|object Object/);
      await page.keyboard.press("n");
      await page.waitForSelector("#scouting", { state: "hidden" });
      await page.keyboard.press("1");
      await page.waitForSelector("#inspect");
      await page.keyboard.press("Escape");
      await page.keyboard.press("g");
      await page.waitForFunction(() =>
        document.querySelector("#wave").textContent.includes("Battle"),
      );
      await page.waitForSelector("#approaches", { state: "hidden" });
      await page.close();
      console.log(id, "OK");
    }
  }
  if (!process.env.MAPS) {
    const p = await open(
      "ferry.html?kind=long&map=" +
        (await import("../public/realm-data.js")).forks(1867, 0)[0].id +
        "&seed=1867&host=1",
    );
    await p.waitForSelector("#partyLine:not(:empty)");
    const party = new URL(p.url()).searchParams.get("party");
    const pages = [p];
    for (let i = 1; i < 4; i++)
      pages.push(
        await open("ferry.html?party=" + party + "&hero=" + i, 900, 600),
      );
    await pages[2].reload();
    await pages[2].waitForSelector("#assembly[open]");
    await p.waitForSelector("#beginBuild:enabled");
    await p.click("#beginBuild");
    for (const [i, page] of pages.entries()) {
      await page.waitForFunction(() =>
        document.querySelector("#partyLine").textContent.includes("/4"),
      );
      await page.click("[data-pick]");
      await page.waitForSelector("#draft", { state: "hidden" });
      await page.keyboard.press("g");
    }
    for (const page of pages)
      await page.waitForFunction(() =>
        document.querySelector("#go").textContent.includes("remaining"),
      );
    await p.waitForTimeout(2300);
    await shot(p, "party");
    console.log("Four players and reconnect OK");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
