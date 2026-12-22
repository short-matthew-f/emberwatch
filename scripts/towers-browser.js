import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join, act, tick } from "../public/game.js";
import { heroes } from "../public/campaign.js";
import { pack, binaryFrame } from "../public/net.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err);
    console.error(err);
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  // A normal wave may never produce a kill within range of the Crypt.
  // Trigger the real raise-on-kill path, then render it on a fresh view
  // for each mode so cached soldier models can't mask a construction error.
  for (const mode of ["solo", "peer", "harvest"]) {
    const troops = await page.evaluate(async (mode) => {
      const { fresh, join, act, tick } = await import("/game.js");
      const { heroes } = await import("/campaign.js");
      const { createView } = await import("/view.js");
      const { snapshot, unpack } = await import("/net.js");
      const trial =
        mode === "harvest" && (await import("/coast-hud.js")).trials.harvest;
      const s = trial ? trial.start(4, 1) : fresh();
      if (!trial) join(s, 1, "Ember", { hero: 4 });
      s.gold = 1000;
      const send = (action) => {
        const error = act(s, s.players[0], action);
        if (error) throw new Error(error);
      };
      for (const [i, type] of heroes[4].kit.entries())
        send({ op: "place", type, x: 3 * i, z: 0 });
      send({ op: "ready" });
      const step = () => tick(s, {}, 0.05);
      while (!s.enemies.length && s.time < 5) step();
      const crypt = s.builds.find((b) => b.type === 25);
      const root = document.body.appendChild(document.createElement("div"));
      const view = createView(root, s.map, undefined, trial?.scene);
      const draw = () => {
        const state = mode === "peer" ? unpack(snapshot(s)) : s;
        view.draw(state, 1, -1, { x: 0, z: 0 }, null, mode === "peer");
        return state.builds.map(
          (b) => b.troops?.filter((u) => u?.hp > 0).length ?? 0,
        );
      };
      try {
        const before = draw();
        Object.assign(s.enemies[0], { x: crypt.x, z: crypt.z + 1, hp: 0 });
        step();
        const raised = draw();
        step();
        return [before, raised, draw()];
      } finally {
        view.dispose();
        root.remove();
      }
    }, mode);
    assert.deepEqual(
      troops,
      [
        [2, 1, 2, 3, 0],
        [2, 1, 2, 3, 1],
        [2, 1, 2, 3, 1],
      ],
      mode,
    );
    console.log(
      mode,
      "rendered all five Summoner squads through the first ghost",
    );
  }
  await page.click("#solo");
  for (const [i, h] of heroes.entries()) {
    await page.click('[data-h="' + i + '"]');
    assert.equal(await page.locator(".kitItem").count(), 5);
    assert.match(await page.locator(".kitItem").last().textContent(), /95|100/);
  }
  await page.click('[data-h="1"]');
  await page.click("#enter");
  await page.waitForSelector("#ready");
  assert.equal(await page.locator("#tray button").count(), 5);
  await page.keyboard.press("5");
  await page.mouse.move(700, 406);
  await page.waitForSelector('#tray button.active[data-type="4"]');
  await page.screenshot({ path: "/tmp/tower-range.jpg" });
  await page.mouse.click(700, 406);
  await page.waitForFunction(() =>
    document.querySelector("#gold").textContent.endsWith(" 70"),
  );
  await page.click('#tray button[data-type="3"]');
  await page.mouse.click(640, 347);
  await page.waitForFunction(() =>
    document.querySelector("#gold").textContent.endsWith(" 50"),
  );
  assert.equal(await page.locator("#tray .short").count(), 2);
  await page.keyboard.press("Escape");
  await page.click("#exit");
  console.log(
    "Five defenses, keyboard and click placement, shared prices and affordability OK",
  );

  // Check the actual renderer against a four-hero room with all new towers.
  const s = fresh();
  s.gold = 920;
  for (const [i, h] of heroes.slice(0, 4).entries()) {
    join(s, i + 1, h.name, { hero: i });
    for (const slot of [3, 4]) {
      const x = (i - 1.5) * 4.5,
        z = slot === 3 ? 3 : 0;
      assert.equal(
        act(s, s.players[i], { op: "place", type: h.kit[slot], x, z }),
        undefined,
      );
    }
  }
  assert.equal(s.builds.length, 8);
  s.fx = [];
  let frame,
    seq = 0;
  await page.routeWebSocket(/.*/, (socket) => {
    frame = () =>
      socket.send(
        Buffer.from(binaryFrame(++seq, Buffer.from(pack(s)), 0, null)),
      );
    socket.onMessage((msg) => {
      if (JSON.parse(msg).op === "join") {
        socket.send(JSON.stringify({ id: 1, code: "SPIRE", region: "local" }));
        frame();
      }
    });
  });
  await page.click("#multi");
  await page.click("#create");
  await page.waitForSelector("#ready");
  await page.waitForTimeout(400);
  await page.screenshot({ path: "/tmp/tower-group.jpg", quality: 93 });
  for (const p of s.players) act(s, p, { op: "ready" });
  for (let n = 0; n < 180; n++) {
    tick(s, {}, 0.05);
    if (n % 10 === 0) frame();
  }
  frame();
  await page.waitForSelector("#ready", { state: "hidden" });
  for (const [width, height] of [
    [800, 500],
    [667, 375],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    const rect = await page.locator("#tray").boundingBox();
    assert.ok(rect.x >= 0 && rect.x + rect.width <= width + 0.5);
    await page.screenshot({ path: "/tmp/tower-" + width + ".jpg" });
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  Object.assign(s, fresh());
  s.gold = 1200;
  for (const [index, hero] of [4, 5].entries()) {
    join(s, index + 1, heroes[hero].name, { hero });
    const p = s.players[index];
    p.x = index ? 2 : -2;
    p.z = 3.6;
    for (const [column, slot] of [3, 0, 1, 2, 4].entries()) {
      const x = (index ? 1 : -1) * (2.1 + column * 2.55);
      const z = [1.6, 0, 1.6, -1.3, 1.6][column];
      assert.equal(
        act(s, p, { op: "place", type: heroes[hero].kit[slot], x, z }),
        undefined,
      );
    }
  }
  const post = s.builds.find((b) => b.type === 24);
  assert.equal(
    act(s, s.players[0], { op: "rally", id: post.id, x: -2, z: -3 }),
    undefined,
  );
  frame();
  await page.waitForSelector("#ready");
  await page.waitForSelector("#heroHud .art4");
  await page.waitForTimeout(450);
  await page.screenshot({ path: "/tmp/roster-build.jpg", quality: 93 });
  for (const p of s.players) act(s, p, { op: "ready" });
  act(s, s.players[0], { op: "burst" });
  frame();
  await page.waitForSelector("#ready", { state: "hidden" });
  await page.waitForTimeout(450);
  await page.screenshot({ path: "/tmp/roster-legion.jpg", quality: 93 });
  for (let n = 0; n < 240; n++) {
    tick(
      s,
      { 1: { fire: true, auto: true }, 2: { fire: true, auto: true } },
      0.05,
    );
    if (n % 10 === 0) frame();
  }
  frame();
  await page.waitForTimeout(400);
  assert.ok(post.troops.some((u) => u.hp > 0));
  await page.screenshot({ path: "/tmp/roster-combat.jpg", quality: 93 });
  assert.deepEqual(errors, []);
  console.log("Specialist models, rally, combat and compact layouts OK");
} finally {
  await browser.close();
}
