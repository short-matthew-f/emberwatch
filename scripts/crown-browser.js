// Replay a late wave through the production WebSocket decoder and renderer.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join, act } from "../public/game.js";
import { pack, binaryFrame } from "../public/net.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  const moon = process.argv.includes("--moon");
  const s = fresh(moon ? 7 : 5);
  for (let i = 0; i < 4; i++)
    join(s, i + 1, ["Nova", "Bran", "Lux", "Mist"][i], { hero: i });
  s.wave = 6;
  s.gold = 124;
  s.ward = 207;
  s.hp = 845;
  for (const p of s.players) act(s, p, { op: "ready" });
  const boss = { type: 3, max: 2000, angle: 0, stun: 0 };
  s.enemies = [
    { ...boss, id: 101, x: -7, z: 0, lane: 0, stage: 2, hp: 850 },
    {
      ...boss,
      id: 102,
      x: 0,
      z: -5,
      lane: 1,
      stage: 1,
      hp: 1780,
      exposed: 1.5,
    },
  ];
  if (moon) {
    Object.assign(s.enemies[0], { x: -16, z: 1, shielded: true });
    Object.assign(s.enemies[1], { x: 16, z: 3 });
  }
  s.marks = [
    { x: 2, z: 1, r: 2.5, warning: 1.1, kind: 3 },
    { x: -10, z: 3, r: 2.1, warning: 0.8, kind: 0 },
  ];
  let frame,
    seq = 0;
  await page.routeWebSocket(/.*/, (socket) => {
    frame = () =>
      socket.send(
        Buffer.from(binaryFrame(++seq, Buffer.from(pack(s)), 0, null)),
      );
    socket.onMessage((message) => {
      const cmd = JSON.parse(message);
      if (cmd.op === "join") {
        socket.send(JSON.stringify({ id: 1, code: "CROWN", region: "local" }));
        frame();
      }
      if (cmd.op === "pingMap") {
        act(s, s.players[0], cmd);
        frame();
      }
    });
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#multi");
  await page.click("#create");
  await page.waitForSelector(".sovereign.exposed");
  assert.equal(await page.locator(".sovereign:visible").count(), 2);
  await page.waitForFunction(
    () =>
      document.querySelector(".arrival span")?.textContent ===
      "Both bosses incoming",
  );
  assert.match(
    await page.textContent(".sovereign.ward"),
    moon ? /Shielded · 43%/ : /Phase 2 · 43%/,
  );
  assert.match(await page.textContent(".sovereign.hp"), /Exposed · 89%/);
  if (moon) {
    await page.waitForSelector("#scout canvas");
    await page.keyboard.press("v");
    await page.waitForSelector("#scout", { state: "hidden" });
  }
  await page.click(".site.ward.critical");
  await page.waitForSelector(".site.ward.called");
  for (const [width, height] of [
    [1280, 800],
    [800, 500],
    [667, 375],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    await page.screenshot({
      path: (moon ? "/tmp/moon-boss-" : "/tmp/crown-") + width + ".jpg",
    });
  }
  if (moon) {
    s.enemies[0].shielded = false;
    frame();
    await page.waitForFunction(() =>
      document.querySelector(".sovereign.ward").textContent.includes("Phase 2"),
    );
  }
  s.enemies.shift();
  s.enemies[0].exposed = 0;
  frame();
  await page.waitForSelector(".sovereign.ward", { state: "hidden" });
  assert.equal(await page.locator(".sovereign:visible").count(), 1);
  assert.equal(await page.locator(".sovereign.exposed").count(), 0);
  s.enemies = [];
  s.ward = 0;
  s.phase = "Defeat";
  frame();
  await page.waitForSelector("#exit");
  assert.match(await page.textContent("#panel"), /Ward 0 \/ 850/);
  assert.deepEqual(errors, []);
  console.log("Dual boss display, pings and final objective totals OK");
} finally {
  await browser.close();
}
