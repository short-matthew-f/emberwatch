// Exercise real solo controls and then use accelerated room frames for the draft UI.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { profile } from "../public/campaign.js";
import { nightRun, join, act, tick } from "../public/game.js";
import { pack, binaryFrame } from "../public/net.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 830 } });
  p.setDefaultTimeout(24000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.stack);
    errors.push(e.message);
  });
  const url = process.env.URL || "http://localhost:3000/";
  await p.addInitScript(
    (save) => {
      localStorage.emberHero0 ??= JSON.stringify(save);
      localStorage.emberGuide = "off";
    },
    { ...profile(), xp: 3530, spec: 4 },
  );
  await p.goto(url);
  await p.click("#solo");
  await p.click("#loadout");
  await p.click('[data-tab="3"]');
  assert.match(await p.textContent("#armory"), /Renown 2/);
  await p.click('[data-technique="2"]');
  await p.click("#done");
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.emberHero0).technique),
    2,
  );
  await p.click("#enter");
  await p.waitForSelector("#camp:visible");
  const getSave = () =>
    p.evaluate(() => [
      localStorage.emberSoloRun,
      localStorage.emberHero0,
      localStorage.emberCampaign,
    ]);
  const before = await getSave();
  assert.ok(before[0]);
  await p.reload();
  await p.click("#solo");
  await p.click("#nightPlay");
  assert.equal(await p.locator(".nightRoad>div").count(), 5);
  for (const width of [390, 1280]) {
    await p.setViewportSize({ width, height: 830 });
    assert.ok(
      await p
        .locator("#panel")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "overflow at " + width,
    );
    await p.screenshot({
      path: "/tmp/ew-night-" + width + ".jpg",
      quality: 92,
    });
  }
  await p.click("#enter");
  await p.waitForSelector("#camp:visible");
  await p.waitForFunction(() =>
    document.querySelector("#heroHud")?.textContent.includes("Lv 1"),
  );
  await p.click("#heroHud");
  await p.click("#nightBack");
  await p.click("#ready");
  await p.waitForSelector("#ready", { state: "hidden" });
  assert.deepEqual(await getSave(), before);
  await p.reload();
  let seq = 0;
  const room = nightRun(1867);
  await p.routeWebSocket(/.*/, (socket) => {
    function sendFrame() {
      socket.send(
        Buffer.from(binaryFrame(++seq, Buffer.from(pack(room)), 0, null)),
      );
    }
    socket.onMessage((raw) => {
      const a = JSON.parse(raw);
      if (a.op === "join") {
        assert.ok(a.night);
        join(room, 1, "Ranger", a.load);
        socket.send(JSON.stringify({ id: 1, code: "NIGHT", region: "local" }));
      } else if (["draft", "ready", "continue"].includes(a.op)) {
        const error = act(room, room.players[0], a);
        assert.equal(error, undefined);
        if (room.phase === "Battle") {
          room.left = 0;
          tick(room, {}, 0.05);
        }
      } else return;
      sendFrame();
    });
  });
  await p.click("#multi");
  await p.click("#nightPlay");
  await p.click("#create");
  await p.waitForSelector("#camp:visible");
  await p.click("#ready");
  for (let i = 0; i < 5; i++) {
    await p.waitForFunction(() =>
      document.querySelector("#ready")?.textContent.includes("Choose reward"),
    );
    await p.click("#ready");
    await p.waitForSelector("[data-pick]");
    if (i === 0)
      await p.screenshot({ path: "/tmp/ew-night-choice.jpg", quality: 92 });
    await p.click(i === 0 ? '[data-pick="2"]' : '[data-pick="0"]');
    await p.waitForFunction(() =>
      document.querySelector("#ready")?.textContent.startsWith("Ready"),
    );
    if (i === 4) break;
    await p.click("#ready");
    if (i === 2) {
      await p.waitForFunction(() =>
        document.querySelector("#phase")?.textContent.includes("Wave 5"),
      );
      await p.click("#ready");
    }
    if (i === 3) {
      await p.waitForSelector(".nightPrize");
      assert.match(await p.textContent(".nightPrize"), /Game Night · 1 of 5/);
      assert.equal(await p.locator("#swapPrize").count(), 0);
      await p.click("#continue");
      await p.waitForSelector("#camp:visible");
    }
  }
  assert.equal(room.night.stage, 1);
  assert.ok(room.players[0].relic);
  assert.equal(room.players[0].spec, 9);
  assert.deepEqual(await getSave(), before);
  assert.deepEqual(errors, []);
  console.log(
    "Solo checkpoint, Renown, combat dash, Game Night, mobile width and online draft passed.",
  );
} finally {
  await browser.close();
}
