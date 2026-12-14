import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const url = process.env.URL || "http://localhost:3000/";
const errors = [];
const players = [];
const all = (fn) => Promise.all(players.map(fn));
async function balance(page, amount) {
  await page.waitForFunction(
    (n) => document.querySelector("#gold")?.textContent === "● " + n,
    amount,
  );
}
try {
  for (const name of ["Fern", "Ash", "Rowan", "Ivy"]) {
    const p = await browser.newPage({ viewport: { width: 960, height: 600 } });
    players.push(p);
    p.setDefaultTimeout(45000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(url);
    await p.click("#multi");
    assert.equal(await p.inputValue("#goldMode"), "personal");
    await p.fill("#name", name);
    if (players.length === 1) {
      await p.screenshot({ path: "/tmp/gold-lobby.jpg" });
      await p.click("#create");
    } else {
      const code = (await players[0].textContent("#team button")).split(" ")[1];
      // The guest's lobby setting must never change the host's room.
      await p.selectOption("#goldMode", "shared");
      await p.fill("#code", code);
      await p.click("#join");
    }
    const expected = [170, 100, 80, 70][players.length - 1];
    await all((page) => balance(page, expected));
  }
  const [host, guest] = players;
  await host.screenshot({ path: "/tmp/gold-team.jpg" });
  const member = (p, name) =>
    p.locator("#team [data-gift]").filter({ hasText: name });
  await member(guest, "Fern").click();
  await guest.click("#askGold");
  await host.waitForSelector('#toast:has-text("Ash asks for gold")');
  await member(host, "Ash").click();
  await host.screenshot({ path: "/tmp/gold-transfer.jpg" });
  await host.click('[data-give="10"]');
  await all((p, i) => balance(p, [60, 80, 70, 70][i]));
  await host.keyboard.press("1");
  await host.mouse.click(480, 300);
  await balance(host, 10);
  await balance(guest, 80);
  await guest.mouse.click(480, 300);
  await guest.waitForSelector('#actions:has-text("Built by Fern")');
  assert.equal(await guest.locator("#actions button").count(), 0);
  await guest.screenshot({ path: "/tmp/gold-locked.jpg" });
  await member(host, "Ash").click();
  assert.ok(await host.isDisabled('[data-give="25"]'));
  await host.keyboard.press("Escape");
  await guest.reload();
  await balance(guest, 80);
  await host.mouse.click(480, 300);
  await host.click('[data-op="sell"]');
  await balance(host, 50);
  await all((p) => p.keyboard.press("g"));
  await all((p) => p.waitForSelector("#hud.fighting"));
  await all((p, i) => balance(p, [50, 80, 70, 70][i]));
  assert.deepEqual(errors, []);
  console.log(
    "Four wallets, personal spending, gift, assistance, ownership, reconnect and battle passed",
  );
} catch (e) {
  for (const p of players)
    console.log((await p.locator("body").innerText()).slice(-480));
  console.log(errors);
  throw e;
} finally {
  await browser.close();
}
