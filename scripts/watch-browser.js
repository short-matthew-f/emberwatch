// Use production snapshots and UI with a controllable, local room clock.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join, act, tick } from "../public/game.js";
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
  page.on("pageerror", (e) => errors.push(e));
  const s = fresh(0, 0, [], 0);
  join(s, 1, "Flint", { hero: 2 });
  const p = s.players[0];
  s.wave = 3;
  act(s, p, { op: "place", type: 7, x: -4, z: 5 });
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
        socket.send(JSON.stringify({ id: 1, code: "WATCH", region: "local" }));
        frame();
      } else if (["ready", "retryWave", "burst"].includes(cmd.op)) {
        act(s, s.players[0], cmd);
        frame();
      }
    });
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#multi");
  await page.click("#create");
  await page.waitForSelector("#ready:visible");
  await page.waitForSelector('#hint:has-text("south")');
  await page.click("#ready");
  await page.waitForSelector("#ready:visible", { state: "hidden" });
  await page.waitForSelector("#autoAim:visible");
  await page.mouse.move(640, 400);
  await page.keyboard.press("q");
  await page.waitForSelector('#hint:has-text("Meteor")');
  assert.equal(s.marks[0].kind, 10);
  s.builds[0].hp = 0;
  tick(s, {}, 0.05);
  frame();
  await page.waitForSelector('#battleAlert:has-text("Arc destroyed")');
  assert.ok(await page.isVisible("#battleArrow"));
  s.hp = 0;
  tick(s, {}, 0.05);
  frame();
  await page.click("#retryWave");
  await page.waitForSelector("#ready:visible");
  assert.equal(s.phase, "Build");
  assert.equal(s.wave, 3);
  assert.equal(s.hp, 1000);
  assert.equal(s.builds.length, 1);
  assert.ok(await page.isHidden("#battleAlert"));
  assert.deepEqual(errors, []);
  console.log(
    "South gate warning, auto-attack, aimed meteor, destruction alarm and retry passed.",
  );
} finally {
  await browser.close();
}
