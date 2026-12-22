// Exercise real pointer and keyboard handlers. Step the game's 20 Hz clock
// between interactions, without sleeping through the start of every wave.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { coastIds, books } from "../public/coast.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const url = process.env.URL || "http://localhost:3000/";
try {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 820 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.stack?.slice(0, 500));
  });
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 240));
  });
  // Keep test-only access to the simulation out of production scripts.
  await p.route("**/ferry-play.js", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body:
        (await response.text())
          .replace("acc += Math.min", "acc += 0 * Math.min")
          .replace(
            "view.draw(s, 1, choice",
            "if (!window.check?.drawn) view.draw(s, 1, choice",
          )
          .replace(
            "    hud();",
            "    hud(); if(window.check) window.check.drawn=true;",
          ) +
        `
    window.check={
      s, player,view,step,
      draw(){ view.draw(s,1,choice,point,selected,false,heading,moving?.id);hud() },
      map(){return maps[s.map]},
      spot(){
        const map=maps[s.map],f=view.frame();
        for(let x=-20;x<31;x+=2)for(let z=-10;z<=16;z+=2){
          if(placementBlock(s,{x,z}))continue;
          const screen=[(1+(x-f.x)/f.halfWidth)*innerWidth/2,(1+(z-.75*map.surface(x,z)-f.z)/f.halfDepth)*innerHeight/2];
          const pick=view.pick(...screen);
          if(Math.hypot(pick.x-x,pick.z-z)<.25&&!placementBlock(s,pick))return screen;
        }
      }
    };`,
    });
  });
  const snap = async (name) => {
    if (process.env.SHOTS)
      await p.screenshot({
        path: process.env.SHOTS + "/" + name + ".jpg",
        quality: 90,
      });
  };
  const wait = async () => {
    await p.waitForFunction(
      () => window.check && document.getElementById("wave").textContent,
    );
    assert.deepEqual(errors, []);
  };
  const step = async (time) =>
    p.evaluate((t) => {
      const c = window.check;
      for (let i = 0; i < t * 20; i++) c.step();
      c.draw();
      return [c.map().stage, c.s.phase, c.s.enemies.length, c.s.time];
    }, time);
  await p.goto(url);
  await p.click("#solo");
  await p.click("#freePlay");
  await p.click('[data-h="1"]');
  const links = [];
  for (const key of coastIds) {
    const link = await p.getAttribute("#" + key + "Trial", "href");
    assert.ok(link.includes("hero=1"));
    links.push(link);
  }
  for (const [i, key] of coastIds.entries()) {
    if (process.env.BOARD && !process.env.BOARD.split(",").includes(key))
      continue;
    await p.goto(url + links[i]);
    await wait();
    assert.equal(await p.textContent("h1"), books[i].name);
    assert.match(await p.textContent("#portrait"), /Warden/);
    await snap(key + "-1");
    if (key === "pans") {
      await p.locator("#places .closed").first().tap();
      assert.equal(await p.locator("#places .closed").count(), 3);
      await p.locator("#places .open").first().tap();
      assert.equal(await p.locator("#places .closed").count(), 4);
    }
    if (key === "glass") {
      await p.keyboard.press("e");
      await p.waitForFunction(() => window.check.s.pruned);
    }
    if (key === "shore") {
      const walk = async (i) =>
        p.evaluate((n) => {
          const c = window.check,
            goal = c.map().sites[n].point;
          Object.assign(c.player, goal);
          c.step();
          c.draw();
        }, i);
      await walk(0);
      await p.locator("#operate").tap();
      await walk(1);
      assert.deepEqual(await p.evaluate(() => window.check.s.saved), [1]);
    }
    const xy = await p.evaluate(() => window.check.spot());
    await p.keyboard.press("1");
    assert.ok(xy, key + " needs a pickable site");
    await p.mouse.move(...xy);
    await p.mouse.down();
    await p.mouse.move(xy[0] + 55, xy[1]);
    await p.mouse.up();
    assert.equal(
      await p.evaluate(() => window.check.s.builds.length),
      1,
      key + " placement",
    );
    if (["roundhouse", "hill", "thaw"].includes(key)) {
      await p.locator("#operate").tap();
      assert.ok(
        await p.evaluate(() => {
          const { s } = window.check;
          return !!(s.points || s.lullaby || s.poles?.[1]);
        }),
      );
    }
    if (key === "harvest") {
      await p.keyboard.press("g");
      await step(1);
      await p.keyboard.press("e");
      await step(0.5);
      assert.ok(await p.evaluate(() => !!window.check.s.bale));
    }
    for (const [stage, wave] of [
      [1, 4],
      [2, 6],
    ]) {
      await p.click("#menu");
      await p.selectOption("[name=wave]", String(wave));
      await p.click("form button");
      await wait();
      assert.equal(await p.evaluate(() => window.check.s.wave), wave);
      await p.locator("#go").tap();
      if (key === "yard" && wave === 4) {
        await step(5);
        await p.locator("#operate").tap();
        assert.ok(await p.evaluate(() => window.check.s.launched > 4));
      }
      await step(4);
      if (key === "fair" && wave === 4) {
        await p.locator("#places .lantern").first().tap();
        await p.waitForFunction(
          () => document.querySelectorAll("#nightfall polyline").length === 2,
        );
      }
      await snap(key + "-" + wave + "-impact");
      const [actual, phase, n] = await step(5);
      assert.equal(actual, stage);
      assert.equal(phase, "Battle");
      assert.ok(n > 0 || key === "yard");
      assert.match(await p.textContent("#warning"), /Free moves/);
      if (key === "fair") assert.ok(await p.locator("#nightfall").isHidden());
      if (key === "bridge") {
        await p.keyboard.press("e");
        assert.ok(await p.evaluate(() => !!window.check.player.ride));
      }
      if (key === "palace") {
        await p.locator("#places .door").first().tap();
        assert.equal(await p.evaluate(() => window.check.s.sealed), 2);
      }
      await step(3);
      await snap(key + "-" + wave);
      assert.deepEqual(errors, []);
    }
    if (key === "light") {
      await p.mouse.move(270, 410);
      await p.keyboard.press("e");
      assert.ok(await p.evaluate(() => window.check.s.beam < 0));
    }
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForTimeout(240);
    await step(0);
    await snap(key + "-phone");
    await p.setViewportSize({ width: 1280, height: 820 });
    console.log("Passed", key);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
