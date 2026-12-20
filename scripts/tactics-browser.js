import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join, act, tick, forecast } from "../public/game.js";
import { pack, binaryFrame } from "../public/net.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err);
    console.error(err);
  });
  const shot = (name) =>
    page.screenshot({ path: "/tmp/plan-" + name + ".jpg", quality: 93 });
  const press = (key) => page.keyboard.press(key);
  const url = process.env.URL || "http://localhost:3000/";
  await page.goto(url);
  await page.click("#solo");
  await page.click('[data-h="0"]');
  await page.click("#enter");
  await page.click("#forecast");
  await page.waitForSelector("#plan");
  const opening = fresh(0, 0, []);
  join(opening, 1, "Ranger", { hero: 0 });
  assert.equal(
    await page.locator('#plan [data-kind="2"] td').nth(1).textContent(),
    "1",
  );
  assert.equal(
    await page.locator('#plan [data-kind="0"] td').nth(1).textContent(),
    String(forecast(opening).gates[1].types[0]),
  );
  assert.match(await page.textContent(".planTip"), /blue armor/);
  assert.equal(await page.locator("[data-gate]:enabled").count(), 1);
  await shot("solo");
  await page.click('[data-gate="1"]');
  await page.waitForSelector("#plan", { state: "detached" });
  await press("1");
  await page.mouse.click(673, 260);
  await page.waitForFunction(() =>
    document.querySelector("#gold").textContent.includes("135"),
  );
  await page.mouse.click(673, 260);
  await page.click('[data-mode="2"]');
  await page.waitForSelector('[data-mode="2"][aria-pressed=true]');
  await press("t");
  await page.waitForSelector('[data-mode="3"][aria-pressed=true]');
  await press("t");
  await page.waitForSelector('[data-mode="4"][aria-pressed=true]');
  assert.match(await page.textContent(".orders small"), /Hexers/);
  await page.click('[data-op="upgrade"]');
  await page.click('[data-op="paths"]');
  await page.waitForSelector('[data-branch="1"]');
  await page.click(".close");
  await shot("orders");
  await press("g");
  await page.waitForSelector("#ready", { state: "hidden" });
  await page.mouse.click(673, 260);
  await page.waitForSelector('[data-mode="4"][aria-pressed=true]');
  await page.waitForFunction(
    () => parseInt(document.querySelector("#towerRecord")?.textContent) > 0,
  );
  await shot("combat");
  await press("Escape");
  await press("Escape");
  await page.click("#exit");
  console.log(
    "Solo preview, priority controls, upgrade persistence and live damage passed",
  );
  const s = fresh(5);
  for (let i = 0; i < 4; i++)
    join(s, i + 1, ["Nova", "Bran", "Lux", "Mist"][i], { hero: i });
  s.wave = 8;
  s.gold = 630;
  for (const [type, x, z] of [
    [0, -8, 1],
    [14, 3, 0],
    [13, 0, -4],
    [0, 4, 4],
    [3, -6, 4],
  ])
    act(s, s.players[0], { op: "place", type, x, z });
  let frame,
    seq = 0;
  await page.routeWebSocket(/.*/, (socket) => {
    frame = () =>
      socket.send(
        Buffer.from(binaryFrame(++seq, Buffer.from(pack(s)), 0, null)),
      );
    socket.onMessage((raw) => {
      const cmd = JSON.parse(raw);
      if (cmd.op === "join") {
        socket.send(JSON.stringify({ id: 1, code: "CROWN", region: "local" }));
        frame();
      }
      if (cmd.op === "pingMap") {
        act(s, s.players[0], cmd);
        frame();
      }
    });
  });
  await page.click("#multi");
  await page.click("#create");
  await page.waitForSelector("#forecast");
  await press("n");
  await page.waitForSelector("[data-kind='3']");
  assert.deepEqual(await page.locator("[data-kind='3'] td").allTextContents(), [
    "1",
    "1",
    "–",
  ]);
  for (const [width, height] of [
    [1280, 800],
    [800, 500],
    [667, 375],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    const bounds = await page
      .locator("#panel")
      .evaluate((el) => [
        el.scrollWidth - el.clientWidth,
        el.scrollHeight - el.clientHeight,
      ]);
    console.log(width, height, "overflow", bounds);
    assert.ok(bounds[0] <= 1 && bounds[1] <= 1);
    await shot(width);
  }
  act(s, s.players[2], { op: "pingMap", x: 19, z: -6 });
  frame();
  await page.waitForSelector(".mapPing");
  await page.click("[data-gate='0']");
  await page.waitForSelector("#plan", { state: "detached" });
  assert.ok(s.marks.some((m) => m.x === -37 && m.z === 7));
  await page.setViewportSize({ width: 1280, height: 800 });
  Object.assign(s, fresh(0));
  for (let i = 0; i < 4; i++)
    join(s, i + 1, ["Nova", "Bran", "Lux", "Mist"][i], { hero: i });
  s.wave = 3;
  frame();
  await page.waitForFunction(
    () =>
      document.querySelector("#remaining")?.textContent ===
      "Towers break armor",
  );
  await page.click("#forecast");
  await page.waitForSelector("[data-kind='2']");
  assert.match(await page.locator(".planTip").textContent(), /blue armor/);
  await shot("brutes");
  await press("Escape");
  await page.waitForSelector("#plan", { state: "detached" });
  for (const p of s.players) act(s, p, { op: "ready" });
  s.left = 6;
  s.next = 0;
  tick(s, {}, 0.05);
  Object.assign(s.enemies[0], { x: 0, z: -1 });
  frame();
  await page.waitForFunction(
    () =>
      document.querySelector("#hint")?.textContent.includes("blue armor") &&
      document.querySelector("#remaining")?.textContent.includes("enemies"),
  );
  await shot("armor");
  s.enemies[0].plated = false;
  frame();
  await page.waitForFunction(
    () => !document.querySelector("#hint")?.textContent.includes("blue armor"),
  );
  Object.assign(s, fresh());
  join(s, 1, "Nova", { hero: 0 });
  s.wave = 5;
  s.gold = 460;
  const keeper = s.players[0];
  for (const [type, x, z] of [
    [0, -4, 0],
    [3, 0, 1],
    [1, 4, 2],
    [13, 8, 1],
  ])
    assert.equal(act(s, keeper, { op: "place", type, x, z }), undefined);
  frame();
  await page.waitForSelector("#forecast:visible");
  await page.click("#forecast");
  await page.waitForSelector('[data-kind="11"]');
  assert.match(await page.textContent('[data-kind="10"]'), /Charger/);
  await shot("threats");
  await press("Escape");
  await page.waitForSelector("#plan", { state: "detached" });
  act(s, keeper, { op: "ready" });
  for (const [slot, x, z] of [
    [23, -10, -2],
    [15, 0, -3],
    [1, 10, -2],
    [12, 0, -7],
  ]) {
    s.left = slot;
    s.next = 0;
    tick(s, {}, 0.05);
    Object.assign(s.enemies.at(-1), { x, z, index: 2, angle: 0 });
  }
  const caster = s.enemies[0];
  assert.ok(caster.hexTarget);
  for (let i = 0; i < 10; i++) tick(s, {}, 0.05);
  frame();
  await page.waitForFunction(() =>
    document.querySelector("#hint")?.textContent.includes("pink ring"),
  );
  await shot("hex");
  Object.assign(keeper, { x: -3, z: 1 });
  frame();
  await page.waitForFunction(() =>
    document.querySelector("#hint")?.textContent.includes("Hold the ring"),
  );
  await shot("protected");
  Object.assign(keeper, { x: 2, z: 7 });
  for (let i = 0; i < 36; i++) tick(s, {}, 0.05);
  assert.ok(s.builds[0].hex);
  frame();
  await page.waitForFunction(() =>
    document.querySelector("#hint")?.textContent.includes("restore"),
  );
  await shot("silence");
  console.log(
    "Disrupt targeting, forecast, active Hexer, guarding and silence passed",
  );
  assert.deepEqual(errors, []);
  console.log("Wave three forecast and multiplayer armor cues passed");
  console.log("Two-boss lane forecast, compact layouts and lane ping passed");
} finally {
  await browser.close();
}
