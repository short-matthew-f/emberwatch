// Replay the same room while a teammate heals the selected defense.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join, act } from "../public/game.js";
import { binaryFrame, pack } from "../public/net.js";
import { resetWallets } from "../public/economy.js";
import { CHALLENGE } from "../public/encounters.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const s = fresh(0, 0, [], 0);
  resetWallets(s);
  for (let id = 1; id <= 4; id++) join(s, id, "Tester" + id, { hero: 0 });
  const [me, friend] = s.players;
  assert.equal(act(s, friend, { op: "place", type: 0, x: 0, z: 0 }), undefined);
  assert.equal(act(s, me, { op: "place", type: 13, x: 4, z: 0 }), undefined);
  const tower = s.builds[0];
  tower.hp = 1;
  let frame,
    seq = 0;
  const clicks = [];
  await page.routeWebSocket(/.*/, (socket) => {
    frame = () =>
      socket.send(
        Buffer.from(binaryFrame(++seq, Buffer.from(pack(s)), 0, null)),
      );
    socket.onMessage((raw) => {
      const cmd = JSON.parse(raw);
      if (cmd.op === "join") {
        socket.send(JSON.stringify({ id: 1, code: "SLOTS", region: "local" }));
        frame();
      } else if (cmd.op === "upgrade" || cmd.op === "repair")
        clicks.push(cmd.op);
    });
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#multi");
  await page.click("#create");
  await page.waitForSelector("#wallet.pairOpen");
  await page.mouse.click(480, 300);
  const repair = page.locator('[data-op="repair"]'),
    upgrade = page.locator('[data-op="upgrade"]');
  await repair.waitFor({ state: "visible" });
  await page.evaluate(() => document.fonts.ready);
  assert.match(await repair.getAttribute("aria-label"), /gold/);
  const box = await repair.boundingBox(),
    other = await upgrade.boundingBox();
  const button = await repair.elementHandle();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  tower.hp = tower.max;
  frame();
  await page.waitForSelector('[data-op="repair"]:disabled');
  assert.ok(await button.evaluate((el) => el.isConnected));
  assert.deepEqual(await repair.boundingBox(), box);
  assert.deepEqual(await upgrade.boundingBox(), other);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.screenshot({ path: "/tmp/slot-repair.jpg" });
  assert.deepEqual(clicks, []);
  await page.keyboard.press("Escape");
  for (const [width, height] of [
    [1280, 800],
    [960, 600],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(350);
    const sizes = await page.evaluate(() => {
      const box = (q) => document.querySelector(q).getBoundingClientRect();
      const rail = box("#buildRail"),
        crystal = box("#hud .stats"),
        slot = box("#slots");
      return {
        top: rail.y,
        bottom: rail.bottom,
        crystal: crystal.bottom,
        slot: slot.width,
        rail: rail.width,
      };
    });
    console.log(width, height, sizes);
    assert.ok(sizes.top >= 0 && sizes.bottom <= height);
    assert.ok(sizes.slot >= sizes.rail - 2);
    await page.screenshot({ path: "/tmp/slots-" + width + ".jpg" });
    await page.click("#slots");
    await page.waitForSelector("#slotPanel");
    assert.match(await page.innerText("#lightHelp"), /No extra slot/);
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector("#panel").scrollWidth <=
          document.querySelector("#panel").clientWidth + 1,
      ),
    );
    await page.screenshot({ path: "/tmp/slot-dialog-" + width + ".jpg" });
    await page.keyboard.press("Escape");
  }
  await page.setViewportSize({ width: 960, height: 600 });
  s.wave = 8;
  for (const p of s.players) act(s, p, { op: "ready" });
  s.left = 0;
  s.enemies = [
    {
      id: 99,
      type: 3,
      x: -4,
      z: -3,
      lane: 1,
      hp: 700,
      max: 1000,
      angle: 0,
      stage: 2,
      towerGuard: true,
    },
  ];
  s.marks = [{ kind: CHALLENGE, x: 1, z: 1, warning: 1.4, r: 3.8, source: 99 }];
  frame();
  await page.waitForSelector('#boss small:has-text("break his shield")');
  assert.equal(await page.innerText("#remaining"), "1 enemy");
  await page.screenshot({ path: "/tmp/slots-boss.jpg" });
  assert.deepEqual(errors, []);
  console.log("Stable repair, slot readouts, paired light and boss cue passed");
} finally {
  await browser.close();
}
