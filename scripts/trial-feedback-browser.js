import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.stack?.slice(0, 450));
  });
  // Only the test harness can step the game or seed a breach.
  await page.route("**/ferry-play.js", async (route) => {
    const response = await route.fetch(),
      src = await response.text();
    await route.fulfill({
      response,
      body:
        src.slice(0, src.lastIndexOf("requestAnimationFrame(frame);")) +
        `
 window.check={s,player,step,ready,focus,build,action,map:()=>maps[s.map],
 draw(){view.draw(s,1,choice,point,selected,false,heading,moving?.id);hud();},
 select(b){selected=b;}};
 check.draw();`,
    });
  });
  const snap = async (name) => {
    if (process.env.SHOTS)
      await page.screenshot({
        path: process.env.SHOTS + "/" + name + ".jpg",
        quality: 91,
      });
  };
  const open = async (id, wave) => {
    await page.goto(
      (process.env.URL || "http://localhost:3000/") +
        "ferry.html?map=" +
        id +
        "&wave=" +
        wave +
        "&hero=1",
    );
    await page.waitForFunction(
      () => window.check && document.querySelector("#wave").textContent,
      null,
      { timeout: 12000 },
    );
    assert.deepEqual(errors, []);
  };
  for (const id of [
    "ferry",
    "kiln",
    "pond",
    "market",
    "hearths",
    "dye",
    "hill",
  ]) {
    await open(id, id === "dye" ? 5 : 4);
    assert.ok(await page.locator("#routes polyline").count(), id);
    if (["hill", "pond"].includes(id)) {
      assert.match(await page.textContent("#signal"), /Invoker/);
      await snap(id + "-routes");
    }
    if (id === "pond") {
      await page.evaluate(() => {
        const c = check;
        c.ready();
        for (let i = 0; i < 1400 && !c.s.enemies.some((e) => e.channel); i++) {
          c.step();
          c.s.hp = 1000;
        }
        c.draw();
      });
      assert.match(await page.textContent("#signal"), /Interrupt now/);
      assert.equal(await page.locator("#routes polyline").count(), 0);
      await snap("pond-cast");
      await page.evaluate(() => {
        const c = check;
        const caster = c.s.enemies.find((e) => e.channel);
        Object.assign(c.player, {
          x: caster.x,
          z: caster.z,
          cd: 0,
          dead: 0,
          hp: 100,
        });
        c.step();
        c.draw();
      });
      assert.match(await page.textContent("#alarms"), /Cast broken/);
      await snap("pond-interrupt");
    }
    console.log("Preview", id);
  }
  await open("bridge", 1);
  await page.click("#sound");
  await page.evaluate(() => {
    const c = check;
    c.s.wave = 8;
    c.draw();
  });
  assert.match(await page.textContent("#warning"), /Boss/);
  await page.evaluate(() => {
    const c = check;
    c.s.wave = 1;
    c.ready();
    for (let i = 0; i < 40 && !c.s.enemies.length; i++) c.step();
    const map = c.map(),
      site = map.sites[1],
      route = map.goals.indexOf(site.point);
    Object.assign(c.s.enemies[0], site.point, {
      route,
      lane: route,
      type: 2,
      cd: 0,
      index: map.paths[route].length - 1,
    });
    c.step();
    c.draw();
  });
  assert.match(await page.textContent("#alarms"), /Crystal 2 · Brute/);
  assert.equal(await page.locator("#game.breached #threats circle").count(), 1);
  await snap("bridge-warning");
  await page.evaluate(() => {
    check.focus(2.2);
    check.draw();
  });
  const box = await page.locator(".dangerTag").boundingBox();
  assert.ok(box.x > 0 && box.x + box.width < 1280);
  await page.evaluate(() => {
    const c = check;
    c.s[c.map().sites[1].key] = 1;
    c.s.enemies[0].cd = 0;
    c.step();
    c.draw();
  });
  assert.match(
    await page.textContent("#result"),
    /Crystal 2 fell to Brute on wave 1/,
  );
  await snap("bridge-defeat");
  await open("ferry", 1);
  await page.evaluate(() => {
    const c = check;
    c.s.gold = 999;
    for (let x = -8; x < 8; x++)
      if (c.action("place", { type: 4, x, z: 4, heading: 0 })) break;
    const b = c.s.builds[0];
    c.select(b);
    c.action("upgrade", { id: b.id });
    c.draw();
  });
  assert.equal(await page.locator("#inspect [data-branch] small").count(), 3);
  await snap("branches");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => check.draw());
  await snap("branches-small");
  const sell = page.locator("#inspect [data-op=sell]");
  const sale = await sell.boundingBox();
  await page.click("#inspect [data-branch='1']");
  await page.evaluate(() => check.draw());
  assert.equal(await page.evaluate(() => check.s.builds[0].level), 3);
  assert.deepEqual(await sell.boundingBox(), sale);
  await page.evaluate(() => {
    check.s.builds[0].hp = 0;
    check.ready();
    check.step();
    check.draw();
  });
  assert.match(await page.textContent("#signal"), /Ballista destroyed/);
  for (const wave of [1, 2]) {
    await page.evaluate(() => {
      const c = check;
      c.ready();
      c.s.left = 0;
      c.s.enemies = [];
      c.step();
      c.draw();
    });
    assert.match(
      await page.textContent("#toast"),
      wave === 1 ? /No breaches/ : /2 waves without a breach/,
    );
  }
  await page.click("#menu");
  assert.match(await page.textContent("#record"), /Best streak 2/);
  assert.deepEqual(errors, []);
  console.log("Muted breach, zoom, named defeat, boss and upgrades OK");
} finally {
  await browser.close();
}
