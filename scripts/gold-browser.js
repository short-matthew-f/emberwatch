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
      const code = (await players[0].textContent("#room")).split(" ")[1];
      // The guest's lobby setting must never change the host's room.
      await p.selectOption("#goldMode", "shared");
      await p.fill("#code", code);
      await p.click("#join");
    }
    const expected = [170, 100, 80, 70][players.length - 1];
    await all((page) => balance(page, expected));
  }
  const [host, guest, helper] = players;
  assert.equal(await host.innerText("#slots"), "3 open");
  await host.screenshot({ path: "/tmp/gold-team.jpg" });
  const give = async (p, name) => {
    assert.ok(await p.isHidden("#team"));
    await p.click("#partyToggle");
    assert.equal(await p.locator("#team [data-gift]").count(), 3);
    await p.locator("#team [data-gift]").filter({ hasText: name }).click();
    assert.ok(await p.isHidden("#team"));
  };
  await give(guest, "Fern");
  await guest.click("#askGold");
  await host.waitForSelector('#toast:has-text("Ash asks for gold")');
  await give(host, "Ash");
  await host.screenshot({ path: "/tmp/gold-transfer.jpg" });
  await host.click('[data-give="10"]');
  await all((p, i) => balance(p, [60, 80, 70, 70][i]));
  await host.keyboard.press("1");
  await host.mouse.click(480, 300);
  await balance(host, 10);
  await balance(guest, 80);
  assert.equal(await host.innerText("#slots"), "2 open");
  assert.equal(await guest.innerText("#slots"), "3 open");
  await guest.mouse.click(480, 300);
  await guest.waitForSelector('#actions:has-text("Built by Fern")');
  const guestControls = () =>
    guest
      .locator("#actions button")
      .evaluateAll((buttons) => buttons.map((b) => b.dataset.op));
  assert.deepEqual(await guestControls(), ["upgrade"]);
  await helper.mouse.click(480, 300);
  await helper.click('#actions [data-op="upgrade"]');
  await balance(helper, 30);
  await guest.click('#actions [data-op="fundPath"]');
  await balance(guest, 0);
  await guest.waitForSelector('#actions [data-op="cancelFunding"]');
  assert.deepEqual(await guestControls(), ["cancelFunding"]);
  await guest.screenshot({ path: "/tmp/gold-sponsor.jpg" });
  await give(host, "Ash");
  assert.ok(await host.isDisabled('[data-give="25"]'));
  await host.keyboard.press("Escape");
  await guest.reload();
  await balance(guest, 0);
  await host.mouse.click(480, 300);
  await host.click('#actions [data-op="paths"]');
  await host.waitForSelector('#towerPaths:has-text("Ash funded")');
  await guest.mouse.click(480, 300);
  await guest.click('#actions [data-op="cancelFunding"]');
  await balance(guest, 80);
  await host.waitForSelector("#towerPaths", { state: "hidden" });
  await balance(host, 10);
  await guest.click('#actions [data-op="fundPath"]');
  await balance(guest, 0);
  await host.click('#actions [data-op="paths"]');
  await host.waitForSelector('#towerPaths:has-text("Ash funded")');
  await host.click('#towerPaths [data-branch="2"]');
  await host.waitForSelector('#actions:has-text("Lv 3")');
  await balance(host, 10);
  await host.waitForSelector(
    '#actions:has-text("On sale · You +40 · Ash +64 · Rowan +32")',
  );
  await host.screenshot({ path: "/tmp/gold-funded.jpg" });
  await host.click('#actions [data-op="sell"]');
  await host.click('#actions [data-op="sell"]:has-text("Confirm")');
  await all((p, i) => balance(p, [50, 64, 62, 70][i]));
  await all((p) => p.keyboard.press("g"));
  await all((p) => p.waitForSelector("#hud.fighting"));
  await all((p, i) => balance(p, [50, 64, 62, 70][i]));
  assert.deepEqual(errors, []);
  console.log(
    "Four wallets, gifts, teammate upgrade, funded path, reconnect, split sale and battle passed",
  );
} catch (e) {
  for (const p of players)
    console.log((await p.locator("body").innerText()).slice(-480));
  console.log(errors);
  throw e;
} finally {
  await browser.close();
}
