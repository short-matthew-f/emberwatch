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
  const slots = async (page, label) =>
    page.waitForFunction(
      (n) => document.querySelector("#slots")?.textContent === n,
      label,
    );
  await guest.click("#slots");
  assert.ok(await guest.isDisabled("#reclaimSlot"));
  await guest.click("#lendSlot");
  await slots(host, "4 open");
  await slots(guest, "2 open");
  await guest.reload();
  await slots(guest, "2 open");
  await guest.click("#slots");
  await guest.click("#reclaimSlot");
  await all((p) => slots(p, "3 open"));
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
  await host.click('[data-give="25"]');
  await all((p, i) => balance(p, [45, 95, 70, 70][i]));
  await host.keyboard.press("1");
  await host.mouse.click(480, 300);
  await balance(host, 10);
  await balance(guest, 95);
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
  await balance(helper, 25);
  await guest.click('#actions [data-op="fundPath"]');
  await balance(guest, 5);
  await guest.waitForSelector('#actions [data-op="cancelFunding"]');
  assert.deepEqual(await guestControls(), ["cancelFunding"]);
  await guest.screenshot({ path: "/tmp/gold-sponsor.jpg" });
  await give(host, "Ash");
  assert.ok(await host.isDisabled('[data-give="25"]'));
  await host.keyboard.press("Escape");
  await guest.reload();
  await balance(guest, 5);
  await host.mouse.click(480, 300);
  await host.click('#actions [data-op="paths"]');
  await host.waitForSelector('#towerPaths:has-text("Ash funded")');
  await guest.mouse.click(480, 300);
  await guest.click('#actions [data-op="cancelFunding"]');
  await balance(guest, 95);
  await host.waitForSelector("#towerPaths", { state: "hidden" });
  await balance(host, 10);
  await guest.click('#actions [data-op="fundPath"]');
  await balance(guest, 5);
  await host.click('#actions [data-op="paths"]');
  await host.waitForSelector('#towerPaths:has-text("Ash funded")');
  await host.click('#towerPaths [data-branch="2"]');
  await host.waitForSelector('#actions:has-text("Lv 3")');
  await balance(host, 10);
  await host.waitForSelector(
    '#actions:has-text("On sale · You +28 · Ash +72 · Rowan +36")',
  );
  await host.screenshot({ path: "/tmp/gold-funded.jpg" });
  await host.click('#actions [data-op="sell"]');
  await host.click('#actions [data-op="sell"]:has-text("Confirm")');
  await all((p, i) => balance(p, [38, 77, 61, 70][i]));
  // Spend both protected slots and the common one, then build two
  // paid Spikes on a single borrowed slot. Only the last sale returns it.
  await give(host, "Ash");
  await host.click('[data-give="25"]');
  await balance(guest, 102);
  await host.click("#slots");
  await host.click("#lendSlot");
  await slots(guest, "4 open");
  for (const [i, x] of [390, 435, 480, 525, 570].entries()) {
    await guest.keyboard.press(i < 3 ? "4" : "5");
    await guest.mouse.click(x, 300);
    await balance(guest, 102 - (i + 1) * 20);
    await slots(guest, ["3 open", "2 open", "1 open", "+1 light", "0 open"][i]);
  }
  await host.click("#slots");
  await host.waitForSelector('#loanCounts:has-text("1 lent out")');
  assert.ok(await host.isDisabled("#reclaimSlot"));
  await host.keyboard.press("Escape");
  for (const [i, x] of [525, 570].entries()) {
    await guest.mouse.click(x, 300);
    await guest.waitForSelector('#actions:has-text("Slot lent by Fern")');
    await guest.click('#actions [data-op="sell"]');
    await guest.click('#actions [data-op="sell"]:has-text("Confirm")');
    await balance(guest, 2 + (i + 1) * 16);
    await slots(host, i === 0 ? "1 open" : "2 open");
  }
  await all((p) => p.keyboard.press("g"));
  await all((p) => p.waitForSelector("#hud.fighting"));
  await all((p, i) => balance(p, [13, 34, 61, 70][i]));
  assert.deepEqual(errors, []);
  console.log(
    "Four wallets, light pairs, automatic slot returns, gifts, teammate upgrade, funded path, reconnect, split sale and battle passed",
  );
} catch (e) {
  for (const p of players)
    console.log((await p.locator("body").innerText()).slice(-480));
  console.log(errors);
  throw e;
} finally {
  await browser.close();
}
