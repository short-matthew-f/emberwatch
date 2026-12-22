// Exercise the real frame loop and input handlers at a controlled cadence.
// No changes to the game's simulation, camera or event dispatch.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/ferry-play.js", async (route) => {
    const response = await route.fetch(),
      source = await response.text();
    const start = source.lastIndexOf("requestAnimationFrame(frame);");
    assert.ok(start > 0);
    await route.fulfill({
      response,
      body:
        source.slice(0, start) +
        `
     function requestAnimationFrame() {}
     let clock=last;
     performance.now=()=>clock;
     window.scout=()=>{focus(2.1);view.pan(9,-6)};
     window.advance=(ms=16)=>{
       frame(clock+=ms);
       const f=view.frame(), aim=view.pick(860,340);
       return { ...f, aim, point, choice, fire, heroZ:player.z,
         error:Math.hypot(point.x-aim.x,point.z-aim.z),
         towers:s.builds.map(({x,z})=>[x,z]) };
     };
   `,
    });
  });
  const step = (ms) => page.evaluate((n) => window.advance(n), ms);
  const load = async (id) => {
    await page.goto(
      new URL(
        "ferry.html?kind=free&seed=1867&hero=0&map=" + id,
        process.env.URL || "http://127.0.0.1:3000/",
      ).href,
    );
    await step(50);
  };
  const key = (k) => page.keyboard.press(k);
  for (const id of ["keep", "pond", "fair"]) {
    await load(id);
    await key("v");
    const mid = await step(140),
      close = await step(180);
    assert.ok(mid.zoom > 1 && mid.zoom < close.zoom);
    assert.ok(mid.slope > 0.75 && close.slope > mid.slope);
    assert.ok(close.halfWidth > 15 && close.halfWidth < 22);
    await page.mouse.move(860, 340);
    await key("1");
    const start = await step(50);
    await page.keyboard.down("w");
    const moving = await step(155);
    assert.ok(moving.z < start.z && moving.error < 0.001);
    const between = await step(16);
    assert.ok(between.z < moving.z && between.error < 0.001);
    await page.keyboard.up("w");
    await key("Escape");
    await page.mouse.move(710, 415);
    await page.mouse.down({ button: "middle" });
    await page.mouse.move(900, 240);
    await page.mouse.up({ button: "middle" });
    assert.equal((await step()).following, false);
    await key("x");
    assert.ok((await step()).following);
    await key("v");
    await step(160);
    assert.equal((await step(160)).zoom, 1);
    console.log(id, "camera, cursor, pan and return OK");
  }
  await load("keep");
  await page.evaluate(() => window.scout());
  await step(140);
  const scout = await step(170);
  assert.ok(!scout.following && scout.x === 9 && Math.abs(scout.z + 6) < 0.001);
  await key("x");
  await step(170);
  await step(160);
  await key("1");
  await page.mouse.move(480, 470);
  await page.mouse.down();
  const anchor = (await step()).point;
  await page.keyboard.down("w");
  await page.mouse.move(340, 320);
  await step(150);
  await page.keyboard.up("w");
  await page.mouse.up();
  assert.deepEqual((await step()).towers, [[anchor.x, anchor.z]]);
  await key("g");
  await page.mouse.move(860, 340);
  await page.mouse.down();
  await page.keyboard.down("w");
  for (let j = 0; j < 6; j++) {
    const m = await step(100);
    assert.ok(m.fire && m.error < 0.001);
  }
  await page.keyboard.up("w");
  await page.mouse.up();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await load("keep");
  await key("v");
  assert.ok((await step(1)).zoom > 2);
  await key("v");
  assert.equal((await step(1)).zoom, 1);
  assert.deepEqual(errors, []);
  console.log("Fixed anchor, manual fire and reduced motion OK");
} finally {
  await browser.close();
}
