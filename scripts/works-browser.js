import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join, act } from "../public/game.js";
import { checkpoint } from "../public/recovery.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const id of [1, 5, 6, 7]) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    page.setDefaultTimeout(50000);
    const s = fresh(id, 0, Array(8).fill(7), 0);
    join(s, 1, "Ranger", { hero: 0 });
    if (id === 1) {
      s.gold = 1000;
      const p = s.players[0];
      act(s, p, { op: "place", type: 0, x: 0, z: 0 });
      for (let n = 0; n < 3; n++)
        act(s, p, { op: "upgrade", branch: 3, id: s.builds[0].id });
    }
    await page.addInitScript((save) => {
      localStorage.emberCampaign = JSON.stringify(Array(8).fill(7));
      localStorage.emberSoloRun = save;
      localStorage.emberGuide = "off";
      localStorage.graphics = "1";
    }, checkpoint(s));
    await page.goto(process.env.URL || "http://localhost:3000/");
    await page.click("#resumeSolo");
    await page.waitForSelector("#divert:visible");
    if (id === 1) {
      await page.mouse.click(640, 400);
      await page.click('[data-op="infuse"]');
      await page.click('#elements [data-element="2"]');
      await page.waitForFunction(
        () => JSON.parse(localStorage.emberSoloRun).builds[0].element === 2,
      );
      await page.mouse.click(740, 400);
    }
    // Sunfall starts with the Ward shrine on. Verify the saved choice
    // and cycle through Crystal and Off before testing the shared sequence.
    if (id === 6) {
      assert.equal(s.works, 1);
      for (const expected of [2, 0]) {
        await page.keyboard.press("y");
        await page.waitForFunction(
          (value) =>
            (JSON.parse(localStorage.emberSoloRun).works || 0) === value,
          expected,
        );
      }
    }
    await page.keyboard.press("y");
    await page.waitForFunction(
      () => JSON.parse(localStorage.emberSoloRun).works === 1,
    );
    await page.click("#divert");
    await page.waitForFunction(
      () => JSON.parse(localStorage.emberSoloRun).works === 2,
    );
    await page.click("#forecast");
    await page.waitForSelector("#plan .planTip");
    assert.match(await page.innerText(".planTip"), /Press Y/);
    await page.click(".close");
    for (const [width, height] of [
      [667, 375],
      [390, 844],
      [1280, 800],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => {
        const a = document.querySelector("#divert").getBoundingClientRect();
        return !!document
          .elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)
          ?.closest("#divert");
      });
    }
    await page.screenshot({ path: "/tmp/ew47-" + id + ".jpg" });
    await page.keyboard.press("g");
    await page.waitForSelector("#divert:disabled");
    assert.deepEqual(errors, []);
    console.log("Map", id, "build, preview, mobile sizes and combat passed");
    await page.close();
  }
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.URL || "http://localhost:3000/");
  await p.click("#settings");
  await p.evaluate(async () => {
    const { musicDeck } = await import("./music.js");
    const original = window.Audio,
      tracks = [];
    window.Audio = class extends original {
      constructor() {
        super();
        tracks.push(this);
      }
    };
    const deck = musicDeck(console.error);
    const file = await (await fetch("./sounds.mp3")).blob();
    deck.add(0, file);
    deck.add(3, file);
    await new Promise((r) => setTimeout(r, 780));
    if (tracks[0].paused || !tracks[1].paused) throw Error("all phases");
    deck.switchTo(3);
    await new Promise((r) => setTimeout(r, 780));
    if (!tracks[0].paused || tracks[1].paused) throw Error("boss crossfade");
    deck.remove(3);
    deck.remove(0);
    window.Audio = original;
  });
  await p.selectOption("#trackMood", "3");
  await p.setInputFiles("#song", "public/sounds.mp3");
  assert.match(await p.innerText("#trackName"), /sounds/);
  await p.click("#original");
  await p.click("#return");
  await p.evaluate(async () => {
    const { profile, loot } = await import("./campaign.js");
    const save = profile();
    save.gear[0] = loot(8, 0, 1);
    save.bag.push(loot(8, 2, 1), loot(1, 0, 1));
    localStorage.emberHero0 = JSON.stringify(save);
  });
  await p.reload();
  await p.click("#solo");
  await p.click("#loadout");
  await p.selectOption("#filter", { label: "Awakened" });
  assert.equal(await p.locator(".packGrid [data-item]").count(), 1);
  assert.match(await p.innerText(".weaponPair"), /Awakened/);
  await p.screenshot({ path: "/tmp/ew47-gear.jpg" });
  assert.deepEqual(errors, []);
  console.log("Music and awakened relics passed");
} finally {
  await browser.close();
}
