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
  assert.equal(await host.innerText("#slotOpen"), "3 open");
  assert.equal(await host.innerText("#slotTeam"), "Team 0/9");
  assert.match(await host.innerText("#slotMenu"), /Lend/);
  await host.screenshot({ path: "/tmp/gold-team.jpg" });
  const slots = async (page, label) =>
    page.waitForFunction(
      (n) => document.querySelector("#slotOpen")?.textContent === n,
      label,
    );
  await guest.click("#slots");
  assert.equal(await guest.innerText("#protectedCount"), "2/2");
  assert.equal(await guest.innerText("#sharedCount"), "1");
  assert.equal(await guest.innerText("#offeredCount"), "0");
  await guest.screenshot({ path: "/tmp/gold-slots.jpg" });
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
  assert.equal(await host.innerText("#slotOpen"), "2 open");
  assert.equal(await guest.innerText("#slotOpen"), "3 open");
  assert.equal(await guest.innerText("#slotTeam"), "Team 1/9");
  await guest.mouse.click(480, 300);
  await guest.waitForSelector('#actions:has-text("Built by Fern")');
  const guestControls = () =>
    guest
      .locator("#actions button:enabled")
      .evaluateAll((buttons) => buttons.map((b) => b.dataset.op));
  assert.deepEqual(await guestControls(), ["upgrade"]);
  assert.ok(await guest.isDisabled('#actions [data-op="repair"]'));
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
  // Send both clicks at the same position within the confirmation window,
  // even on software-rendered clients under load.
  await host.dblclick('#actions [data-op="sell"]');
  await all((p, i) => balance(p, [38, 77, 61, 70][i]));
  // Spend both protected slots and the common one, then build two
  // Briar Snares on a single borrowed slot. Only the last sale returns it.
  await give(host, "Ash");
  await host.click('[data-give="25"]');
  await balance(guest, 102);
  await give(helper, "Ash");
  await helper.click('[data-give="50"]');
  await balance(guest, 152);
  await host.click("#slots");
  await host.click("#lendSlot");
  await slots(guest, "4 open");
  for (const [i, x] of [390, 435, 480, 525, 570].entries()) {
    await guest.keyboard.press(i < 3 ? "1" : "4");
    await guest.mouse.click(x, 300);
    await balance(
      guest,
      152 - Math.min(3, i + 1) * 35 - Math.max(i - 2, 0) * 20,
    );
    await slots(guest, ["3 open", "2 open", "1 open", "0 open", "0 open"][i]);
    if (i === 3) {
      await guest.waitForSelector("#wallet.pairOpen");
      await guest.screenshot({ path: "/tmp/gold-pair.jpg" });
      await guest.click("#slots");
      assert.match(
        await guest.innerText("#lightHelp"),
        /Briar Snare · No extra slot/,
      );
      await guest.keyboard.press("Escape");
    }
  }
  await host.click("#slots");
  await host.waitForSelector('#loanCounts:has-text("1 lent out")');
  assert.ok(await host.isDisabled("#reclaimSlot"));
  await host.keyboard.press("Escape");
  for (const [i, x] of [525, 570].entries()) {
    await guest.mouse.click(x, 300);
    await guest.waitForSelector('#actions:has-text("Slot lent by Fern")');
    await guest.dblclick('#actions [data-op="sell"]');
    await balance(guest, 7 + (i + 1) * 16);
    await slots(host, i === 0 ? "1 open" : "2 open");
  }
  await all((p) => p.keyboard.press("g"));
  await all((p) => p.waitForSelector("#hud.fighting"));
  await all((p, i) => balance(p, [13, 39, 11, 70][i]));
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
