// Desktop walkthrough with real inputs and a reload during combat.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = process.env.URL || "http://localhost:3000/";
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e);
  console.error(e);
});
p.setDefaultTimeout(30000);
const shot = async (n) => {
  if (process.env.SHOTS)
    await p.screenshot({
      path: process.env.SHOTS + "/" + n + ".jpg",
      quality: 90,
    });
};
try {
  await p.goto(url);
  await p.evaluate(() => {
    localStorage.emberCampaign = "[7,7,7,7,7,7,7,7]";
    localStorage.emberRoads = '{"keep":7}';
    localStorage.emberRoster = "friends";
    localStorage.emberSoloRun = '{"wave":4}';
    for (const prefix of ["", "friends."])
      for (let i = 0; i < 6; i++)
        localStorage[prefix + "emberHero" + i] = '{"xp":2900,"gear":[]}';
  });
  await p.reload();
  await p.waitForSelector("#warTable");
  await shot("title");
  await p.click("#friends");
  await p.fill("#code", "R23456");
  assert.equal(await p.inputValue("#code"), "R23456");
  await shot("join");
  await p.goto(url);
  await p.click("#warTable");
  await p.waitForSelector("[data-id=keep]");
  assert.match(await p.innerText("#roster"), /Main.*0 \/ 26/);
  assert.deepEqual(
    await p.locator("#heroes small").allInnerTexts(),
    Array(6).fill("Level 1"),
  );
  await shot("campaign");
  await p.click("#keysMenu");
  await p.click('[data-bind="g"]');
  await p.keyboard.press("h");
  await p.click("#keysDone");
  await p.click("#start");
  await p.waitForSelector("#wave:not(:empty)");
  assert.match(await p.innerText("#go"), /\[H\]/);
  await p.hover("[data-type='1']");
  await p.waitForSelector("#fieldTip");
  await shot("info");
  await p.keyboard.press("2");
  await p.mouse.move(725, 455);
  await p.mouse.down();
  await p.mouse.move(928, 238, { steps: 4 });
  await shot("place");
  await p.mouse.up();
  await p.waitForFunction(() =>
    document.querySelector("#economy").textContent.includes("160"),
  );
  await p.keyboard.press("g");
  await p.keyboard.press("h");
  await p.waitForFunction(() =>
    document.querySelector("#wave").textContent.includes("Battle"),
  );
  await p.keyboard.press("p");
  await p.waitForFunction(
    () => document.querySelector("#speed").textContent === "2×",
  );
  await p.waitForTimeout(1300);
  await shot("battle");
  await p.reload();
  await p.waitForSelector("#wave:not(:empty)");
  assert.match(await p.innerText("#wave"), /Build/i);
  assert.match(await p.innerText("#economy"), /160/);
  await p.mouse.click(725, 455);
  await p.waitForSelector(".towerStats");
  await shot("upgrade");
  await p.keyboard.press("Escape");
  await p.keyboard.press("Escape");
  await p.waitForSelector("dialog[open]");
  await p.click("#roadPanel a");
  await p.waitForSelector("#continueRoad a");
  await p.click("#continueRoad a");
  await p.waitForSelector("#wave:not(:empty)");
  assert.match(await p.innerText("#economy"), /160/);
  await p.goto(url + "realm.html?kind=long&seed=305&hero=1");
  await p.click("#start");
  await p.waitForSelector("[data-pick]");
  await shot("pick");
  await p.click("[data-pick]");
  await p.waitForSelector("#draft", { state: "hidden" });
  await p.reload();
  await p.waitForSelector("#wave:not(:empty)");
  assert.equal(await p.isVisible("#draft"), false);
  await p.goto(url + "realm.html?kind=free&host=1");
  await p.click("#start");
  await p.waitForSelector("#assembly[open]");
  await shot("lobby");
  await p.click("#leaveLobby");
  await p.waitForSelector("#start");
  await p.goto(url);
  assert.equal(await p.locator("#solo, #multi, #resumeSolo").count(), 0);
  await p.click("#settings");
  await p.click("#guide");
  await p.click("#ok");
  await p.click("#return");
  await p.click("#gearMenu");
  await p.waitForSelector("#armory #done");
  await p.click("#armory #done");
  await p.click("#roster");
  await p.click("#switchRoster");
  await p.waitForFunction(() =>
    document.getElementById("roster")?.textContent.includes("Friends"),
  );
  assert.equal(await p.isVisible("#continueRoad"), false);
  await p.click("#roster");
  await p.click("#switchRoster");
  await p.waitForSelector("#continueRoad a");
  await p.click("#continueRoad a");
  await p.waitForSelector("#wave:not(:empty)");
  assert.match(await p.innerText("#go"), /\[H\]/);
  assert.deepEqual(errors, []);
  console.log(
    "Passed · menu, settings, bindings, placement, saves, drafts, lobby, armory and roster switching",
  );
} finally {
  await b.close();
}
