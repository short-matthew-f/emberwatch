// Capture staged portraits from the game renderer and replay a live HUD frame.
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { fresh, join, act } from "../public/game.js";
import { pack, binaryFrame } from "../public/net.js";
import { FROST, HERALD } from "../public/encounters.js";
const url = process.env.URL || "http://localhost:3000/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 420, height: 350 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await p.route("**/arena.html", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="interface.css"><div id="game"></div>',
    }),
  );
  await p.goto(new URL("arena.html", url).href);
  if (!process.env.HUD_ONLY) {
    const sheet = await p.evaluate(async () => {
      const { createView } = await import("./view.js");
      const { maps } = await import("./campaign.js");
      const { fresh, join, act } = await import("./game.js");
      const { encounters, castDuration, isBoon } =
        await import("./encounters.js");
      const sheet = document.createElement("canvas");
      const ctx = sheet.getContext("2d");
      sheet.width = 1760;
      sheet.height = 894;
      await Promise.all(
        ["Title", "Body", "Cap"].map((f) => document.fonts.load("20px " + f)),
      );
      ctx.fillStyle = "#0e1222";
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      ctx.fillStyle = "#ffdc94";
      ctx.font = "38px Title";
      ctx.fillText("Emberwatch", 28, 61);
      ctx.textAlign = "right";
      ctx.font = "18px Body";
      ctx.fillStyle = "#d8deed";
      ctx.fillText(
        "FIELD GUIDE    /    CAMPAIGN BOSSES       ◆       2.5",
        1732,
        55,
      );
      let now = 1000;
      performance.now = () => now;
      localStorage.graphics = "2";
      localStorage.emberShake = "off";
      for (const [i, map] of maps.entries()) {
        const cues = [];
        const v = createView(document.querySelector("#game"), i, (k) =>
          cues.push(k),
        );
        const s = fresh(i);
        join(s, 1, "Keeper", { hero: 0 });
        s.wave = 8;
        act(s, s.players[0], { op: "ready" });
        Object.assign(s.players[0], { x: 11, z: 10 });
        const enemy = {
          type: 3,
          hp: 1200,
          max: 1200,
          id: 120,
          x: 0,
          z: 0,
          lane: 1,
          angle: -0.18,
          stage: 1,
        };
        s.enemies = [enemy];
        if (i === 7) {
          enemy.x = 2.12;
          enemy.z = -5;
          s.enemies.push({ ...enemy, lane: 0, id: 121, x: -2.12, angle: 0.18 });
        }
        const draw = () =>
          v.draw(s, 1, -1, { x: 0, z: 0 }, null, true, 0, null);
        v.zoom(
          v.frame().halfWidth / [4.3, 4.55, 4.23, 4.1, 5.55, 5.5, 4.56, 6.4][i],
        );
        v.pan(0, enemy.z - 1.3);
        draw();
        now = 2900 + i * 1450;
        draw();
        const x = 22 + (i % 4) * 432,
          y = 90 + Math.floor(i / 4) * 394;
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.roundRect(0, 0, 420, 378, 14);
        ctx.clip();
        ctx.fillStyle = "#1a2033";
        ctx.fillRect(0, 0, 420, 378);
        ctx.drawImage(v.canvas, 0, -8, 420, 350);
        const gradient = ctx.createLinearGradient(0, 218, 0, 323);
        gradient.addColorStop(0, "#1a203300");
        gradient.addColorStop(1, "#1a2033");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 218, 420, 125);
        ctx.textAlign = "left";
        ctx.fillStyle = "#fff4d5";
        ctx.font = "24px Title";
        ctx.fillText(map.boss, 20, 316);
        const { name, color, kind } = encounters[i];
        ctx.font = "16px Body";
        ctx.fillStyle = "#e0e4fd";
        ctx.fillText(map.name, 21, 349);
        ctx.fillStyle = color;
        ctx.textAlign = "right";
        ctx.fillText(name, 399, 349);
        ctx.strokeStyle = color + "99";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
        s.marks = [{ kind, x: 0, z: 0, r: 5, warning: castDuration(kind) }];
        draw();
        if (!cues.includes(isBoon(kind) ? "boon" : "warning"))
          throw Error("Missing sound on " + map.name);
        v.dispose();
      }
      return sheet.toDataURL("image/jpeg", 0.95).split(",")[1];
    });
    if (process.argv[2])
      await writeFile(process.argv[2], Buffer.from(sheet, "base64"));
    console.log("All eight bosses rendered with the expected audio cues");
  }
  await p.setViewportSize({ width: 1280, height: 800 });
  const s = fresh(2);
  join(s, 1, "Nova", { hero: 1 });
  s.wave = 8;
  act(s, s.players[0], { op: "ready" });
  Object.assign(s.players[0], { x: 1, z: 1 });
  s.enemies = [
    {
      type: 3,
      id: 50,
      hp: 1218,
      max: 2000,
      angle: 0.44,
      x: -4,
      z: -3,
      lane: 1,
      stage: 2,
    },
    {
      type: HERALD,
      id: 51,
      hp: 155,
      max: 155,
      angle: 0.5,
      x: -8,
      z: -4,
      lane: 1,
    },
  ];
  s.marks = [{ x: 1, z: 1, kind: FROST, r: 5, warning: 1.1 }];
  let frame,
    seq = 0;
  await p.routeWebSocket(/.*/, (ws) => {
    frame = () =>
      ws.send(Buffer.from(binaryFrame(++seq, Buffer.from(pack(s)), 0, null)));
    ws.onMessage((message) => {
      if (JSON.parse(message).op === "join") {
        ws.send(JSON.stringify({ id: 1, code: "FROST", region: "local" }));
        frame();
      }
    });
  });
  await p.goto(url);
  await p.click("#multi");
  await p.click("#create");
  await p.waitForSelector("#boss.encounter small:not(:empty)");
  assert.match(await p.locator("#boss").textContent(), /mint center.*1\.1s/);
  await p.waitForSelector(".arrival", { state: "hidden" });
  if (process.argv[3]) await p.screenshot({ path: process.argv[3] });
  const sizes = [
    [1280, 800],
    [667, 375],
    [390, 844],
  ];
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    if (process.argv[3] && width !== 1280)
      await p.screenshot({
        path: process.argv[3].replace(".jpg", "-" + width + ".jpg"),
      });
    const fits = await p.locator("#boss").evaluate((e) => {
      const bar = e.querySelector("i").getBoundingClientRect();
      const panel = e.getBoundingClientRect();
      return (
        e.scrollWidth <= e.clientWidth + 1 &&
        panel.left >= 0 &&
        bar.width >= panel.width * 0.8 &&
        bar.height >= 4 &&
        panel.top >=
          document.querySelector(".wave").getBoundingClientRect().bottom
      );
    });
    assert.ok(fits, "Encounter HUD fits " + width + "px");
  }
  // Replay the same simultaneous breach at all three sizes. The HUD
  // receives a single snapshot and preserves it until the next frame.
  s.hp -= 10;
  frame();
  await p.waitForSelector("#battleAlert:visible");
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    const readable = await p.evaluate(() => {
      const cue = document.querySelector("#boss").getBoundingClientRect();
      const alert = document
        .querySelector("#battleAlert")
        .getBoundingClientRect();
      return (
        alert.top > cue.bottom &&
        alert.bottom <= innerHeight &&
        alert.left >= 0 &&
        alert.right <= innerWidth
      );
    });
    assert.ok(
      readable,
      "Breach leaves the boss cue visible at " + width + "px",
    );
    if (process.argv[3])
      await p.screenshot({
        path: process.argv[3].replace(".jpg", "-alert-" + width + ".jpg"),
      });
  }
  s.marks = [];
  s.enemies[0].exposed = 2;
  frame();
  await p.waitForSelector("#boss.opening");
  assert.match(await p.locator("#boss").textContent(), /Exposed/);
  assert.deepEqual(errors, []);
  console.log(
    "Winter's eye and exposure survived the room snapshot round trip",
  );
} finally {
  await browser.close();
}
