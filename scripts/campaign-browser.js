// Use production simulation and binary frames, skipping the wait for eight waves.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  page.setDefaultTimeout(35000);
  const enabled = async (id) =>
    page
      .locator("#" + id + " option:enabled")
      .evaluateAll((options) => options.map((o) => Number(o.value)));
  let finish,
    room,
    seq = 0;
  await page.routeWebSocket(/.*/, (socket) => {
    const me = () => room.players.find((p) => p.id === 1);
    const frame = () =>
      socket.send(
        Buffer.from(binaryFrame(++seq, Buffer.from(pack(room)), 0, null)),
      );
    finish = () => {
      room.wave = 8;
      const player = me();
      for (const member of room.players) act(room, member, { op: "ready" });
      room.left = 0;
      tick(room, {}, 0.05);
      frame();
      socket.send(JSON.stringify({ reward: player.reward, hero: player.hero }));
    };
    socket.onMessage((message) => {
      const cmd = JSON.parse(message);
      if (cmd.op === "join") {
        if (cmd.code) {
          room = fresh(3, 0, [1, 1, 1]);
          join(room, 2, "Host", { hero: 2 });
        } else room = fresh(cmd.map, cmd.mode, cmd.campaign);
        join(room, 1, "Sage", cmd.load, cmd.cleared);
        socket.send(JSON.stringify({ id: 1, code: "GUILD", region: "local" }));
        frame();
      } else if (
        ["continue", "harder", "reset", "travel", "loadout"].includes(cmd.op)
      ) {
        act(room, me(), cmd);
        frame();
      }
    });
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#solo");
  assert.deepEqual(await enabled("map"), [0]);
  assert.deepEqual(await enabled("mode"), [0]);
  assert.equal(await page.locator("[data-chapter]:disabled").count(), 7);
  for (const [width, height] of [
    [390, 844],
    [800, 500],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    assert.ok(
      await page
        .locator("#panel")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    await page.screenshot({ path: "/tmp/route" + width + ".jpg", quality: 90 });
  }
  await page.click("#freePlay");
  assert.deepEqual(await enabled("map"), [0, 1, 2, 3, 4, 6, 7, 5]);
  await page.selectOption("#map", "7");
  await page.selectOption("#mode", "2");
  await page.click("#campaignPlay");
  assert.equal(await page.inputValue("#map"), "0");
  assert.equal(await page.inputValue("#mode"), "0");
  await page.click(".close");
  await page.click("#multi");
  await page.click("#create");
  await page.waitForSelector("#camp");
  finish();
  await page.waitForSelector("#continue");
  assert.match(await page.textContent("#continue"), /Hollow Mines/);
  await page.waitForSelector("#prize strong");
  assert.match(await page.textContent("#prize"), /double damage/);
  for (const [width, height] of [
    [390, 844],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    assert.ok(
      await page
        .locator("#panel")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "Outcome overflow at " + width,
    );
    await page.screenshot({
      path: "/tmp/victory-" + width + ".jpg",
      quality: 91,
    });
  }
  await page.click("#harder");
  await page.waitForSelector("#camp:visible");
  assert.equal(room.mode, 1);
  finish();
  await page.click("#continue");
  await page.waitForSelector('#divert:has-text("Minecart")');
  assert.equal(await page.textContent("#gold"), "● 175");
  await page.click("#camp");
  assert.deepEqual(await enabled("map"), [0, 1]);
  assert.deepEqual(await enabled("mode"), [0]);
  await page.click("[data-chapter='0']");
  assert.deepEqual(await enabled("mode"), [0, 1, 2, 3]);
  await page.click("#back");
  finish();
  await page.waitForSelector("#continue");
  assert.match(await page.textContent("#continue"), /Frostspire/);
  await page.reload();
  await page.click("#solo");
  await page.click("[data-h='3']");
  assert.equal(await page.inputValue("#map"), "2");
  await page.click("[data-chapter='0']");
  assert.equal(
    await page.locator("#mode option").filter({ hasText: "✓" }).count(),
    2,
  );
  await page.selectOption("#mode", "2");
  await page.screenshot({ path: "/tmp/replay16.jpg", quality: 92 });
  await page.click(".close");
  await page.click("#settings");
  const waiting = page.waitForEvent("download");
  await page.click("#backup");
  const save = await readFile(await (await waiting).path());
  assert.deepEqual(JSON.parse(save).campaign, [3, 1, 0, 0, 0, 0, 0, 0]);
  await page.evaluate(() => localStorage.removeItem("emberCampaign"));
  await page.reload();
  await page.click("#settings");
  page.on("dialog", (dialog) => dialog.accept());
  await page.setInputFiles("#saveFile", {
    name: "save.json",
    mimeType: "application/json",
    buffer: save,
  });
  await page.waitForFunction(
    () => JSON.parse(localStorage.emberCampaign || "[]")[0] === 3,
  );
  await page.click("#return");
  await page.click("#solo");
  await page.click("#enter");
  await page.click("#camp");
  assert.equal(await page.inputValue("#map"), "2");
  assert.deepEqual(await enabled("map"), [0, 1, 2]);
  // Our next map is Frostspire. Helping in Sunken Citadel should earn
  // personal loot without jumping over Frostspire in our own campaign.
  await page.reload();
  await page.click("#multi");
  await page.fill("#code", "GUILD");
  await page.click("#join");
  await page.waitForSelector("#camp");
  finish();
  await page.waitForSelector(".victoryNote");
  assert.match(await page.textContent(".victoryNote"), /Frostspire/);
  assert.equal(await page.locator("#continue").count(), 0);
  await page.waitForFunction(
    () => JSON.parse(localStorage.emberHero3 || "{}").xp > 0,
  );
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage.emberCampaign)),
    [3, 1, 0, 0, 0, 0, 0, 0],
  );
  assert.deepEqual(errors, []);
  console.log(
    "Campaign selection, victory, replay, continue, hero switch, save export/import, solo camp and guest prerequisites passed.",
  );
} finally {
  await browser.close();
}
