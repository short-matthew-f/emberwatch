// Accelerate two preparation phases with four players and production game packets.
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
      } else if (["rush", "ready"].includes(cmd.op)) {
        act(s, s.players[0], cmd);
        frame();
      }
    });
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#multi");
  await page.click("#create");
  await page.waitForSelector("#forecast:visible");
  await page.click("#forecast");
  await page.waitForSelector("#voteRush");
  assert.match(await page.textContent(".waveRecap"), /Left front −38 HP/);
  assert.match(await page.textContent(".rushChoice"), /3\/4 votes/);
  const snap = (name) =>
    page.screenshot({ path: "/tmp/ew37-" + name + ".jpg", quality: 94 });
  await page.waitForTimeout(700);
  await snap("offer");
  await page.click("#voteRush");
  if (await page.locator("#voteRush:has-text('Confirm Rush')").count())
    await page.click("#voteRush");
  await page.waitForSelector(".agreed");
  assert.equal(s.phase, "Build");
  assert.equal(s.players[0].ready, false);
  assert.match(await page.textContent(".eliteBrief"), /Bastion/);
  for (const [width, height] of [
    [1280, 800],
    [667, 375],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    const bounds = await page
      .locator("#panel")
      .evaluate((el) => [
        el.scrollWidth - el.clientWidth,
        el.scrollHeight - el.clientHeight,
      ]);
    console.log(width, height, bounds);
    assert.ok(bounds[0] <= 1);
    await snap("agreed-" + width);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.click("#voteRush");
  if (await page.locator("#voteRush:has-text('Confirm Rush')").count())
    await page.click("#voteRush");
  await page.waitForSelector(".rushOffer:not(.agreed)");
  await page.click("#voteRush");
  if (await page.locator("#voteRush:has-text('Confirm Rush')").count())
    await page.click("#voteRush");
  await page.waitForSelector(".agreed");
  await page.keyboard.press("n");
  await page.keyboard.press("g");
  await page.waitForFunction(() =>
    document.querySelector("#ready")?.textContent.includes("Unready"),
  );
  assert.equal(s.phase, "Build");
  for (const p of s.players.slice(1)) act(s, p, { op: "ready" });
  assert.equal(s.rush, 1);
  frame();
  await page.waitForFunction(() =>
    document.querySelector("#hunt")?.textContent.includes("at stake"),
  );
  s.left = 0;
  tick(s, {}, 0.05);
  frame();
  await page.click("#forecast");
  await page.waitForSelector(".waveRecap");
  assert.match(await page.textContent(".waveRecap"), /Rush \+55 gold/);
  assert.equal(await page.locator("#voteRush").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Rush voting, readiness, breach report and bonus passed");
} finally {
  await browser.close();
}
