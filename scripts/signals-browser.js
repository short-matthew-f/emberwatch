import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = process.env.URL || "http://localhost:3000/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const errors = [];
  async function client() {
    const p = await browser.newPage({ viewport: { width: 940, height: 610 } });
    p.setDefaultTimeout(60000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    await p.goto(url);
    return p;
  }
  const a = await client();
  await a.click("#solo");
  await a.click("#enter");
  await a.waitForSelector("#ready");
  await a.click("#ready");
  await a.waitForSelector("#hud.fighting");
  await a.keyboard.press("m");
  await a.waitForSelector("#battleMap");
  const status = await a.textContent(".mapStatus");
  assert.match(status, /Paused/);
  await a.waitForTimeout(1500);
  assert.equal(await a.textContent(".mapStatus"), status);
  await a.focus("#battleMap");
  await a.keyboard.press("ArrowLeft");
  await a.waitForSelector(".mapCursor");
  await a.keyboard.press("Enter");
  await a.waitForSelector("#follow");
  await a.keyboard.press("Escape");
  await a.click("#exit");
  await a.click("#multi");
  await a.fill("#name", "Nova");
  await a.click("#create");
  await a.waitForSelector("#team button");
  const code = (await a.textContent("#team button")).split(" ")[1];
  const b = await client();
  await b.click("#multi");
  await b.fill("#name", "Fern");
  await b.fill("#code", code);
  await b.click("#join");
  await b.waitForSelector("#team button");
  await a.click("#tactical");
  await a.waitForSelector(".squad button:nth-child(2)");
  await b.keyboard.press("m");
  await b.click('[data-tool="2"]');
  await b.locator("#battleMap").click({ position: { x: 157, y: 184 } });
  await a.waitForFunction(
    () =>
      document.querySelector(".squad button:nth-child(2) small")
        ?.textContent === "Build",
  );
  await a.keyboard.press("m");
  await a.waitForFunction(() =>
    document.querySelector("#mapSignals")?.textContent.includes("Fern · Build"),
  );
  await a.waitForSelector("#mapSignals div", { state: "detached" });
  await a.click("#ready");
  await b.click("#ready");
  await a.waitForSelector("#hud.fighting");
  await a.keyboard.press("m");
  await a.waitForSelector("#battleMap");
  assert.match(await a.textContent(".mapStatus"), /Live/);
  await b.click("#tactical");
  await b.click('[data-tool="4"]');
  await b.click(".objectives button");
  await a.waitForFunction(
    () =>
      document.querySelector(".squad button:nth-child(2) small")
        ?.textContent === "On my way",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Solo pause, keyboard scouting and live two-browser calls in both phases passed",
  );
} finally {
  await browser.close();
}
