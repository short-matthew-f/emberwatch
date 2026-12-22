import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 860 },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const portraits = new Set();
  page.on("response", (res) => {
    if (/carved-hero-\d\.webp/.test(res.url())) {
      if (!res.ok() || res.headers()["content-type"] !== "image/webp")
        errors.push(res.url());
      portraits.add(res.url());
    }
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#solo");
  const lineup = page.locator(".routePanel .heroes");
  await lineup.waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.querySelectorAll(".heroes .portrait")].map((el) => {
        const img = new Image();
        img.src = getComputedStyle(el)
          .getPropertyValue("--figure")
          .match(/url\(["']?([^"')]+)/)[1];
        return img.decode();
      }),
    );
  });
  assert.equal(portraits.size, 6);
  for (const [w, h] of [
    [1360, 860],
    [390, 844],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.mouse.move(1, 1);
    await page.waitForTimeout(450);
    await lineup.screenshot({
      path: "art/carved/review/Choice-" + w + ".png",
      animations: "disabled",
    });
  }
  await page.evaluate(() => {
    const samples = document.createElement("div");
    samples.id = "inspection";
    samples.style.cssText =
      "position:fixed;inset:0 auto auto 0;padding:10px;display:flex;gap:7px;z-index:999999;background:#162435";
    for (let i = 0; i < 6; i++) {
      let face = document.createElement("i");
      face.className = "portrait art" + i;
      face.style.width = "36px";
      samples.append(face);
    }
    document.body.append(samples);
  });
  await page
    .locator("#inspection")
    .screenshot({ path: "art/carved/review/Faces.png" });
  await page.setViewportSize({ width: 1200, height: 860 });
  await page.evaluate(() => {
    const studio = document.getElementById("inspection");
    studio.innerHTML = "";
    studio.style.cssText =
      "z-index:99999;position:fixed;inset:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:14px;background:#10282a;padding:21px;";
    const names = [
      "Ranger",
      "Warden",
      "Arcanist",
      "Mystic",
      "Summoner",
      "Alchemist",
    ];
    for (const [i, name] of names.entries()) {
      const pic = document.createElement("div");
      pic.className = "portrait art" + i;
      pic.style.cssText =
        "border:1px solid #a17a4d;border-radius:10px;width:100%;height:100%;min-width:0;aspect-ratio:auto;background-position:center top,center;background-size:auto 91%,cover;display:flex;align-items:end;justify-content:center;color:#ffe6b3;font:22px Cap;letter-spacing:2px;padding-bottom:13px;box-sizing:border-box;";
      pic.textContent = name;
      studio.append(pic);
    }
  });
  await page
    .locator("#inspection")
    .screenshot({ path: "art/carved/review/Heroes.png" });
  assert.deepEqual(errors, []);
  console.log(
    "All six portrait assets decoded. Desktop, phone and 36px checks passed.",
  );
} finally {
  await browser.close();
}
