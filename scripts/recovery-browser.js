import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = process.env.URL || "http://localhost:3000/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
async function newClient(options = {}) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    ...options,
  });
  page.setDefaultTimeout(60000);
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  await page.goto(url);
  return page;
}
try {
  const p = await newClient();
  const shot = async (name) =>
    p.screenshot({ path: "/tmp/" + name + "-18.jpg", quality: 93 });
  const step = (name) => p.waitForSelector('[data-step="' + name + '"]');
  await p.click("#solo");
  await p.click("#enter");
  await step("choose");
  await shot("first");
  await p.keyboard.press("1");
  await step("place");
  for (const [w, h] of [
    [390, 844],
    [800, 500],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(300);
    await shot("place" + w);
  }
  const site = await p.locator("#buildHere").boundingBox();
  const build = () =>
    p.mouse.click(site.x + site.width / 2, site.y + site.height / 2);
  await build();
  await step("ready");
  await build();
  await p.click("[data-op=upgrade]");
  await p.click('[data-mode="2"]');
  await p.keyboard.press("Escape");
  assert.ok(await p.isHidden("#speed"));
  await p.keyboard.press("g");
  await step("skill");
  await p.keyboard.press("Space");
  await p.waitForSelector("#dash.cooling");
  assert.ok(await p.isVisible("#autoAim"));
  await p.keyboard.press("Shift");
  await p.keyboard.down("w");
  await p.keyboard.down("Shift");
  await p.keyboard.down("w"); // Held movement key auto-repeats during a tap.
  await p.keyboard.up("Shift");
  await p.keyboard.up("w");
  await p.waitForSelector("#autoAim");
  await step("skill");
  await p.keyboard.press("q");
  await step("hold");
  await p.keyboard.press("Shift");
  assert.ok(await p.isHidden("#autoAim"));
  await p.reload();
  await p.waitForSelector("#resumeSolo");
  await shot("resume");
  await p.click("#resumeSolo");
  await step("ready");
  assert.equal(await p.textContent("#gold"), "● 80");
  await build();
  await p.waitForSelector('[data-mode="2"][aria-pressed="true"]');
  assert.match(await p.textContent("#actions"), /Lv 2/);
  await p.keyboard.press("Escape");
  await p.click("#skipGuide");
  await p.click("#ready");
  await p.waitForSelector("#speed");
  assert.equal(await p.textContent("#speed"), "1×");
  await p.keyboard.press("p");
  assert.equal(await p.textContent("#speed"), "2×");
  await p.click("#speed");
  assert.equal(await p.textContent("#speed"), "1×");
  await p.click("#speed");
  await p.keyboard.press("Shift");
  await p.waitForFunction(
    () => document.querySelector("#phase")?.textContent.includes("Wave 2"),
    null,
    { timeout: 150000 },
  );
  assert.ok(await p.isHidden("#speed"));
  assert.equal(await p.textContent("#speed"), "2×");
  assert.equal(await p.isVisible("#firstWave"), false);
  const saved = await p.evaluate(() => localStorage.emberHero0);
  assert.ok(JSON.parse(saved).xp > 0);
  await p.reload();
  assert.match(await p.textContent("#resumeSolo"), /Wave 2/);
  await p.click("#resumeSolo");
  await p.waitForSelector("#ready");
  assert.equal(await p.evaluate(() => localStorage.emberHero0), saved);
  await p.keyboard.press("Escape");
  await p.click("#exit");
  console.log(
    "Solo guide, tower placement, priority, upgrades, interruption, checkpoint and one reward passed.",
  );
  await p.click("#multi");
  await p.selectOption("#goldMode", "shared");
  await p.click("#create");
  await p.waitForSelector("#partyToggle");
  assert.equal(await p.locator("#firstWave").count(), 0);
  const room = (await p.textContent("#room")).split(" ")[1];
  await p.keyboard.press("1");
  await p.mouse.click(620, 421);
  await p.waitForFunction(() =>
    document.querySelector("#gold").textContent.includes("120"),
  );
  const g = await newClient();
  await g.goto(url + "?room=" + room);
  await g.click('[data-h="3"]');
  await g.click("#join");
  await g.waitForSelector("#partyToggle");
  const check = async (page) => {
    await page.waitForFunction(
      () => document.querySelectorAll("#faces .portrait").length === 1,
    );
    await page.click("#partyToggle");
    assert.equal(await page.locator("#team .member").count(), 1);
    assert.match(
      await page.innerText("#team"),
      page === p ? /Mystic/ : /Ranger/,
    );
    assert.equal(
      await page.textContent("#room"),
      "Room " + room + " · Copy invite",
    );
    await page.keyboard.press("Escape");
    assert.ok(await page.isHidden("#team"));
    assert.ok(await page.isHidden("#shade"));
    assert.equal(await page.textContent("#gold"), "● 120");
  };
  await check(p);
  await p.reload();
  await check(p);
  await p.click("#camp");
  await p.waitForSelector("#invite");
  assert.match(
    await p.locator(".partyCard b").first().textContent(),
    /Ranger Host/,
  );
  await p.click("#back");
  await g.reload();
  await check(g);
  await check(p);
  await g.waitForSelector('#tray[data-hero="3"]');
  assert.equal(
    await g.evaluate(() => new URL(location.href).searchParams.get("room")),
    room,
  );
  assert.ok(
    await g.evaluate(
      () => !localStorage.emberRoomSeat && !!sessionStorage.emberRoomSeat,
    ),
  );
  await g.keyboard.press("Escape");
  await g.click("#exit");
  assert.equal(await g.evaluate(() => sessionStorage.emberRoomSeat), undefined);
  await g.reload();
  await g.waitForSelector("#join");
  await p.waitForFunction(
    () => document.querySelectorAll("#faces .portrait").length === 0,
  );
  await p.keyboard.press("Escape");
  await p.click("#exit");
  assert.match(await p.textContent("#resumeSolo"), /Wave 2/);
  await p.evaluate(() => {
    sessionStorage.emberRoomSeat = JSON.stringify({
      code: "00000",
      token: crypto.randomUUID(),
    });
  });
  await p.reload();
  await p.waitForFunction(
    () => document.querySelector("#toast").textContent === "Session expired",
  );
  assert.equal(await p.evaluate(() => sessionStorage.emberRoomSeat), undefined);
  assert.ok(await p.isVisible("#resumeSolo"));
  await p.close();
  await g.close();
  const phone = await newClient({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  await phone.tap("#solo");
  await phone.tap('[data-h="1"]');
  await phone.tap("#enter");
  await phone.tap("#tray .guided");
  await phone.waitForSelector("#buildHere");
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await phone.setViewportSize({ width, height });
    await phone.waitForTimeout(350);
    await phone.screenshot({
      path: "/tmp/touch" + width + "-18.jpg",
      quality: 90,
    });
    const overlap = await phone.evaluate(() => {
      const ids = [
        "#heroHud",
        "#camp",
        ".wave",
        "#firstWave",
        "#ready",
        "#skills",
        "#buildRail",
        "#stick",
        "#attack",
        "#buildHere",
        ".stats",
      ];
      const rects = ids.map((id) =>
        document.querySelector(id).getBoundingClientRect(),
      );
      const errors = [];
      for (const [i, r] of rects.entries()) {
        for (const [j, t] of rects.entries()) {
          if (
            j > i &&
            r.right > t.left &&
            r.left < t.right &&
            r.bottom > t.top &&
            r.top < t.bottom
          )
            errors.push([ids[i], ids[j]]);
        }
      }
      return errors;
    });
    assert.deepEqual(overlap, []);
  }
  const ring = await phone.locator("#buildHere").boundingBox();
  await phone.touchscreen.tap(
    ring.x + ring.width / 2,
    ring.y + ring.height / 2,
  );
  await phone.waitForSelector('#firstWave[data-step="ready"]');
  await phone.tap("#ready");
  await phone.waitForSelector("#attack.guided");
  await phone.tap("#speed");
  assert.equal(await phone.textContent("#speed"), "2×");
  await phone.tap("#attack");
  assert.ok(await phone.isHidden("#autoAim"));
  console.log(
    "Expired session cleared. Touch placement and compact guide layouts passed.",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Host and invited guest refreshed, original room, hero, host role and defenses preserved. Explicit leave releases the seat.",
  );
} finally {
  await browser.close();
}
