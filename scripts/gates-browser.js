// Accelerate two preparation phases with four players and production game packets.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join, act, forecast } from "../public/game.js";
import { maps } from "../public/campaign.js";
import { pack, binaryFrame } from "../public/net.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(35000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  const s = fresh(0, 0, [], 0);
  for (const [i, name] of ["Ember", "Ash", "Flint", "Gale"].entries())
    join(s, i + 1, name, { hero: i });
  s.gold = 600;
  for (const [x, z, type] of [
    [-2, 1, 0],
    [2, 1, 0],
    [0, 3, 2],
    [-4, 6, 0],
    [4, 6, 0],
  ])
    act(s, s.players[0], { op: "place", type, x, z });
  s.wave = 4;
  s.hp = 962;
  s.defenseDamage = 82336;
  s.heroDamage = 17664;
  s.lastWave = {
    wave: 3,
    rush: 0,
    lost: 1,
    breaches: [38, 0, 0],
    defense: 32000,
    hero: 8000,
  };
  for (const p of s.players.slice(1))
    act(s, p, { op: "rush", map: 0, wave: 4, yes: true });
  let frame,
    seq = 0;
  await page.routeWebSocket(/.*/, (socket) => {
    frame = () =>
      socket.send(
        Buffer.from(binaryFrame(++seq, Buffer.from(pack(s)), 0, null)),
      );
    socket.onMessage((raw) => {
      const cmd = JSON.parse(raw);
      if (cmd.op === "join") {
        socket.send(JSON.stringify({ id: 1, code: "EMBER", region: "local" }));
        frame();
      } else if (["rush", "ready", "pingMap"].includes(cmd.op)) {
        act(s, s.players[0], cmd);
        frame();
      }
    });
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#multi");
  await page.click("#create");
  await page.waitForSelector("#forecast:visible");

  const shot = (name) =>
    page.screenshot({ path: "/tmp/ew39-" + name + ".jpg", quality: 94 });
  const portal = (n) => page.locator(`[data-portal="${n}"]`);
  await portal(0).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(850);
  const lane = forecast(s).gates.findIndex((g) =>
    g.queue.some((e) => e.formation === "convoy"),
  );
  for (const [width, height] of [
    [1280, 800],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(350);
    await shot("field-" + width);
    for (let n = 0; n < 3; n++) {
      assert.ok(
        await portal(n).evaluate((el) => {
          const b = el.getBoundingClientRect();
          return el.contains(
            document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2),
          );
        }),
        `Gate ${n} obscured at ${width}`,
      );
    }
    await portal(lane).click({ timeout: 5000 });
    await page.waitForSelector(".gateQueue");
    assert.equal(
      await page.locator(".gateQueue li").count(),
      forecast(s).gates[lane].count,
    );
    assert.match(await page.textContent(".formationNote"), /Brute/);
    assert.ok(
      await page
        .locator("#panel")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await shot("detail-" + width);
    await page.click(".close");
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.keyboard.press("n");
  await page.click("#voteRush");
  await page.waitForSelector(".agreed");
  await page.click(".gateLink");
  await page.waitForSelector(".gatePanel");
  assert.match(await page.textContent(".gateHeading"), /Rush/);
  await page.click('.gateTabs [data-inspect="2"]');
  assert.match(await page.textContent(".gateHeading"), /Right/);
  await page.click(".gateActions [data-inspect]");
  await page.waitForSelector(".agreed");
  await page.keyboard.press("n");
  // Check the actual clickable centers, including both mine shafts
  // next to the right gate and the bridge map's southern entrance.
  s.wave = 8;
  for (const map of [1, 2, 3, 4, 5, 6, 7]) {
    s.map = map;
    frame();
    await page.waitForFunction(
      (name) => document.querySelector("#remaining").textContent.includes(name),
      maps[map].name,
    );
    for (const [width, height] of [
      [1280, 800],
      [844, 390],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(500);
      const visible = await page
        .locator("[data-portal]:visible")
        .evaluateAll((buttons) =>
          buttons.map((el) => {
            const r = el.getBoundingClientRect();
            return el.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            );
          }),
        );
      assert.deepEqual(
        visible,
        maps[map].gateNames.map(() => true),
        maps[map].name + " at " + width,
      );
    }
    await portal(3).click({ timeout: 5000 });
    await page.waitForSelector(".gateQueue");
    assert.equal(
      await page.locator(".gateQueue li").count(),
      forecast(s).routes[maps[map].entrances[3].routes[0]],
    );
    await page.click(".close");
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  s.map = 0;
  s.wave = 1;
  frame();
  await portal(0).waitFor({ state: "hidden" });
  assert.equal(await page.locator("[data-portal]:visible").count(), 1);
  await shot("first");
  await page.locator("[data-portal]:visible").click();
  await page.click("[data-scout]");
  await page.waitForSelector("#follow");
  await page.keyboard.press("x");
  await page.waitForSelector("#follow", { state: "hidden" });
  await page.keyboard.press("v");
  await page.keyboard.press("1");
  await page.waitForSelector("#gateMarkers", { state: "hidden" });
  await page.keyboard.press("Escape");
  s.phase = "Battle";
  frame();
  await page.waitForSelector("#ready", { state: "hidden" });
  assert.equal(await page.locator("[data-portal]:visible").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Field markers, inspection, Rush, gate switching and combat passed.",
  );
} finally {
  await browser.close();
}
