// Two real room clients, then scripted wave endings via the production decoder.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join, act, tick } from "../public/game.js";
import { pack, binaryFrame } from "../public/net.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
const url = process.env.URL || "http://localhost:3000/";
// The opening wave shows an armor tip in #remaining. Verify travel using
// the Mines' unique mechanic and the shared chapter budget instead.
async function reachedMines(page) {
  await page.waitForSelector('#divert:has-text("Minecart")');
  assert.equal(await page.textContent("#gold"), "● 175");
}
async function client(name, record) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(60000);
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  await page.goto(url);
  await page.evaluate(
    ([hero, save]) => {
      localStorage.ranger = hero;
      localStorage.emberCampaign = JSON.stringify(save);
    },
    [name, record],
  );
  await page.click("#multi");
  return page;
}
async function checkSize(page, width, height, screen) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(250);
  assert.ok(
    await page
      .locator("#panel")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  await page.screenshot({
    path: "/tmp/" + screen + width + ".jpg",
    quality: 92,
  });
}
try {
  const record = [7, 3, 1, 1, 1, 0, 0, 0];
  const host = await client("Rowan", record);
  await host.fill("#code", "EMBER");
  await host.click("#journal");
  assert.equal(await host.locator(".journalGrid .earned").count(), 8);
  assert.equal(await host.locator(".journalGrid button:disabled").count(), 8);
  assert.equal(await host.locator(".nextEntry [data-map='6']").count(), 3);
  for (const [w, h] of [
    [390, 844],
    [800, 500],
    [1280, 800],
  ])
    await checkSize(host, w, h, "journal");
  await host.click(".journalGrid [data-map='1'][data-mode='2']");
  assert.equal(await host.inputValue("#map"), "1");
  assert.equal(await host.inputValue("#mode"), "2");
  assert.equal(await host.inputValue("#code"), "EMBER");
  await host.click("#journal");
  await host.click(".nextEntry [data-mode='0']");
  assert.equal(await host.inputValue("#map"), "6");
  assert.equal(await host.inputValue("#mode"), "0");
  await host.selectOption("#goldMode", "shared");
  await host.click("#create");
  await host.waitForSelector("#team button");
  const code = (await host.textContent("#team button")).split(" ")[1];
  await host.click("#camp");
  await host.selectOption("#map", "3");
  const guest = await client("Ash", [1]);
  await guest.click("[data-h='1']");
  await guest.fill("#code", code);
  await guest.click("#join");
  await guest.waitForSelector("#ready");
  await host.waitForSelector("#suggestion");
  assert.equal(await host.inputValue("#map"), "3");
  assert.equal(await host.locator(".chapterTrack .complete").count(), 6);
  assert.equal(await host.locator("#suggestion").getAttribute("data-map"), "1");
  assert.match(
    await host.textContent("#destination"),
    /Preview · Sunken Citadel/,
  );
  await checkSize(host, 1280, 800, "party");
  await guest.click("#camp");
  await guest.waitForSelector(".partyAdvice");
  assert.equal(await guest.locator("#suggestion").count(), 0);
  await guest.click("#back");
  await host.click("#suggestion");
  assert.equal(await host.inputValue("#map"), "1");
  assert.equal(await host.inputValue("#mode"), "0");
  assert.equal(await host.locator(".behind").count(), 0);
  await host.selectOption("#mode", "1");
  assert.equal(await host.locator(".behind").count(), 1);
  await host.click("#suggestion");
  await host.click("#travel");
  for (const page of [host, guest]) await reachedMines(page);
  await guest.click("#divert");
  await host.waitForSelector('#divert:has-text("West")');
  await guest.click("#camp");
  await guest.waitForSelector(".partyCard .eligible");
  assert.match(await guest.textContent("#partyBoard"), /Can advance/);
  await guest.close();
  await host.close();
  console.log(
    "Journal, invite preservation, joining an open camp and shared two-browser travel passed.",
  );

  const page = await client("Rowan", record);
  let room,
    finish,
    seq = 0;
  await page.routeWebSocket(/.*/, (socket) => {
    const frame = () =>
      socket.send(
        Buffer.from(binaryFrame(++seq, Buffer.from(pack(room)), 0, null)),
      );
    socket.onMessage((message) => {
      const cmd = JSON.parse(message);
      if (cmd.op === "join") {
        room = fresh(0, 0, cmd.campaign);
        join(room, 1, "Rowan", cmd.load);
        join(room, 2, "Ash", { hero: 1 }, 0);
        join(room, 3, "Vale", { hero: 2 }, 4);
        join(room, 4, "Nyx", { hero: 3 }, 2);
        socket.send(JSON.stringify({ id: 1, code: "OAKEN", region: "local" }));
        frame();
      } else if (["together", "loadout"].includes(cmd.op)) {
        act(room, room.players[0], cmd);
        frame();
      }
    });
    finish = () => {
      room.wave = 6;
      for (const p of room.players) act(room, p, { op: "ready" });
      room.left = 0;
      tick(room, {}, 0.05);
      frame();
      socket.send(JSON.stringify({ reward: room.players[0].reward, hero: 0 }));
    };
  });
  await page.click("#create");
  await page.click("#camp");
  await page.selectOption("#map", "6");
  await checkSize(page, 390, 844, "squad");
  await checkSize(page, 1280, 800, "squad");
  await page.click("#back");
  finish();
  await page.waitForSelector("#together");
  assert.match(await page.textContent("#together"), /Hollow Mines/);
  assert.match(await page.textContent("#continue"), /Sunfall Vale/);
  await checkSize(page, 1280, 800, "party-win");
  await page.click("#together");
  await reachedMines(page);
  await page.click("#camp");
  assert.equal(await page.locator(".chapterTrack .complete").count(), 12);
  assert.equal(room.mode, 0);
  assert.equal(room.map, 1);
  assert.deepEqual(errors, []);
  console.log(
    "Four-hero catch-up, server-approved continuation and updated personal counts passed.",
  );
} finally {
  await browser.close();
}
