import { chromium } from "playwright";
import assert from "node:assert/strict";
import { profile } from "../public/campaign.js";

const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  p.setDefaultTimeout(35000);
  await p.addInitScript(
    (save) => {
      localStorage.emberGuide = "off";
      localStorage.emberHero0 = JSON.stringify(save);
    },
    { ...profile(), xp: 200, spec: 1 },
  );
  await p.goto(process.env.URL || "http://localhost:3000/");
  await p.click("#solo");
  assert.match(
    await p.innerText(".campUpgrades"),
    /Choose perk.*2 talent points/s,
  );
  await p.click('[data-advance="4"]');
  await p.click('[data-spec="3"]');
  await p.click("#done");
  assert.doesNotMatch(await p.innerText(".campUpgrades"), /Choose perk/);
  await p.click("#enter");
  await p.waitForSelector("#heroHud .hasChoices");
  assert.match(await p.innerText("#heroHud"), /2 talent points/);
  await p.screenshot({ path: "/tmp/ew35-points.jpg", quality: 94 });
  await p.click("#heroHud");
  await p.click('[data-t="0"]');
  await p.click('[data-t="1"]');
  await p.click("#done");
  await p.waitForSelector("#heroHud .hasChoices", { state: "detached" });
  await p.keyboard.press("i");
  await p.waitForSelector(".forgeMid");
  await p.click("#done");
  await p.keyboard.press("g");
  await p.waitForSelector("#hud.fighting");
  assert.deepEqual(errors, []);
  console.log(
    "Camp prompts, perk and point spending, Armory shortcut and G passed.",
  );
} finally {
  await browser.close();
}
