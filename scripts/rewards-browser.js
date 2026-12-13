// Replay four-player wave clears with production packets, including redelivery.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join, act, tick } from "../public/game.js";
import { profile } from "../public/campaign.js";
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
  const initial = profile();
  initial.xp = 200;
  initial.gear[0] = { slot: 0, stat: 0, rarity: 2, value: 9, boss: false };
  await page.addInitScript((save) => {
    localStorage.emberHero0 = JSON.stringify(save);
    localStorage.emberGuide = "off";
  }, initial);
  let finish,
    seq = 0;
  const s = fresh(0, 0, [], 0);
  await page.routeWebSocket(/.*/, (socket) => {
    const frame = () =>
      socket.send(
        Buffer.from(binaryFrame(++seq, Buffer.from(pack(s)), 0, null)),
      );
    finish = (wave) => {
      s.wave = wave;
      for (const member of s.players) act(s, member, { op: "ready" });
      assert.equal(s.phase, "Battle");
      frame();
      s.left = 0;
      tick(s, {}, 0.05);
      for (const [i, p] of s.players.entries()) {
        const item =
          wave === 6
            ? { value: 18 + (i % 2) }
            : {
                slot: i + 1,
                rarity: [3, 2, 3, 4][i],
                stat: i,
                pattern: (i % 3) + 1,
                value: [13, 10, 14, 17][i],
              };
        Object.assign(p.reward, item);
        p.find = {
          slot: p.reward.slot,
          stat: p.reward.stat,
          rarity: p.reward.rarity,
          boss: p.reward.boss,
          origin: p.reward.origin,
          value: p.reward.value,
          pattern: p.reward.pattern,
        };
        p.damage = [18392, 22467, 15672, 16492][i] * wave;
        p.kills = [14, 19, 11, 12][i] * wave;
      }
      s.kills = 56 * wave;
      const total = s.players.reduce((sum, p) => sum + p.damage, 0);
      s.defenseDamage = Math.round(total * 0.76);
      s.heroDamage = total - s.defenseDamage;
      frame();
      const claim = JSON.stringify({
        reward: s.players[0].reward,
        hero: 0,
        claim: "test-" + wave,
      });
      socket.send(claim);
      socket.send(claim);
    };
    socket.onMessage((raw) => {
      const cmd = JSON.parse(raw);
      if (cmd.op === "join") {
        join(s, 1, "Sage", cmd.load, cmd.cleared);
        join(s, 2, "Lark", { hero: 1 });
        join(s, 3, "Pip", { hero: 4 });
        join(s, 4, "Ash", { hero: 5 });
        socket.send(JSON.stringify({ id: 1, code: "CHEST", region: "local" }));
        frame();
      } else if (["continue", "loadout"].includes(cmd.op)) {
        act(s, s.players[0], cmd);
        frame();
      }
    });
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#multi");
  await page.click("#create");
  await page.waitForSelector("#camp:visible");
  const save = () => page.evaluate(() => JSON.parse(localStorage.emberHero0));
  const snap = async (name) =>
    page.screenshot({ path: "/tmp/ew34-" + name + ".jpg", quality: 93 });
  finish(1);
  await page.waitForSelector("#lootBanner");
  assert.equal(await page.locator(".partyDrops .findLine").count(), 3);
  assert.match(
    await page.textContent(".partyDrops .findLine:first-child"),
    /Ash · Legendary/,
  );
  await page.waitForTimeout(480);
  await snap("wave");
  await page.mouse.click(500, 400);
  assert.equal(await page.locator("#lootBanner").count(), 0);
  await page.click("#camp");
  await page.click(".campFinds summary");
  assert.equal(await page.locator(".campFinds .findLine").count(), 4);
  assert.equal((await save()).xp, 235);
  assert.match(await page.textContent(".damageReport"), /Defenses 76%/);
  await snap("camp");
  await page.click("#back");
  finish(6);
  await page.waitForSelector("#swapPrize");
  assert.match(await page.textContent(".damageReport"), /Heroes 24%/);
  assert.equal(await page.locator("#prize .weaponCard").count(), 2);
  assert.equal(await page.locator(".victoryFind").count(), 4);
  assert.match(
    await page.textContent("#prize"),
    /Replace Storm Bow.*\+9% Hero damage/,
  );
  assert.equal((await save()).xp, 295);
  assert.equal((await save()).bag.length, 1);
  await page.waitForTimeout(1100);
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
    [667, 375],
  ]) {
    await page.setViewportSize({ width, height });
    await snap("victory-" + width);
    assert.ok(
      await page
        .locator("#panel")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "overflow at " + width,
    );
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.click("#swapPrize");
  assert.equal((await save()).gear[0].value, 18);
  assert.match(await page.textContent("#swapPrize"), /Restore previous/);
  await page.click("#swapPrize");
  assert.deepEqual((await save()).gear[0], initial.gear[0]);
  assert.equal((await save()).bag.length, 1);
  await page.click("#swapPrize");
  await page.click("#continue");
  await page.waitForSelector("#camp:visible");
  assert.equal(await page.locator("#lootBanner").count(), 0);
  assert.equal(s.map, 1);
  assert.ok(s.players[0].relic);
  assert.deepEqual(errors, []);
  console.log(
    "Four-player wave finds, camp, victory, duplicate claims and relic swaps passed.",
  );
} finally {
  await browser.close();
}
