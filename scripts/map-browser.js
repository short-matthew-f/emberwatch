// Exercise the map UI through the production frame decoder with a repeatable late wave.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, join, act } from "../public/game.js";
import { pack, binaryFrame } from "../public/net.js";
const url = process.env.URL || "http://localhost:3000/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(60000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  const s = fresh(7);
  for (let i = 0; i < 4; i++)
    join(s, i + 1, ["Nova", "Bran", "Lux", "Mist"][i], { hero: i });
  s.gold = 2000;
  s.wave = 6;
  s.hp = 864;
  s.ward = 329;
  for (const [x, z] of [
    [-20, 6],
    [-12, 7],
    [12, 5],
    [20, 8],
    [-23, -6],
    [22, -5],
  ])
    act(s, s.players[0], { op: "place", type: 0, x, z });
  for (const [i, [x, z]] of [
    [16, 10],
    [-18, 6],
    [23, 0],
    [-22, -4],
  ].entries()) {
    Object.assign(s.players[i], { x, z });
    act(s, s.players[i], { op: "ready" });
  }
  s.players[3].dead = 4;
  s.players[3].hp = 0;
  for (const [x, z, type] of [
    [-16, 0, 3],
    [16, -8, 3],
    [-15, 9, 2],
    [-16, 11, 1],
    [19, 0, 0],
    [6, -16, 4],
    [9, -13, 1],
    [-8, -12, 0],
    [-26, -9, 7],
    [28, -5, 7],
    [32, -6, 4],
    [-32, -6, 10],
    [-29, -6, 11],
  ])
    s.enemies.push({
      x,
      z,
      type,
      id: s.uid++,
      hp: 870,
      max: 1100,
      angle: 0,
      stage: 1,
      lane: x < 0 ? 0 : 1,
      stun: 0,
    });
  Object.assign(s.enemies.at(-1), { hexTarget: s.builds[4].id, windup: 1.6 });
  act(s, s.players[1], { op: "pingMap", call: 1, x: -16, z: 14 });
  let frame,
    seq = 0;
  await p.routeWebSocket(/.*/, (socket) => {
    frame = () =>
      socket.send(
        Buffer.from(binaryFrame(++seq, Buffer.from(pack(s)), 0, null)),
      );
    socket.onMessage((raw) => {
      const cmd = JSON.parse(raw);
      if (cmd.op === "join") {
        socket.send(JSON.stringify({ id: 1, code: "MOON", region: "local" }));
        frame();
      }
      if (cmd.op === "pingMap") {
        act(s, s.players[0], cmd);
        frame();
      }
    });
  });
  await p.goto(url);
  await p.click("#multi");
  await p.click("#create");
  await p.waitForSelector("#tactical.threat");
  await p.waitForSelector("#mapSignals .edge");
  assert.match(await p.textContent("#mapSignals"), /Bran · Defend/);
  assert.match(await p.textContent("#mapSignals"), /Mist · Revive/);
  await p.keyboard.press("m");
  await p.waitForSelector("#battleMap");
  assert.match(await p.textContent(".mapLegend"), /Charger.*Hexer/);
  await p.waitForSelector('#battleMap circle[stroke="#ff86d6"]');
  assert.match(await p.textContent(".objectives"), /2 nearby/);
  assert.match(await p.textContent(".squad"), /Revive/);
  s.ward = 248;
  frame();
  await p.waitForFunction(() =>
    document.querySelector(".objectives").textContent.includes("248"),
  );
  await p.click('[data-tool="3"]');
  for (const [width, height] of [
    [1280, 800],
    [800, 500],
    [667, 375],
    [390, 844],
    [320, 568],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(300);
    const bounds = await p
      .locator("#panel")
      .evaluate((el) => [
        el.scrollWidth - el.clientWidth,
        el.scrollHeight - el.clientHeight,
      ]);
    console.log(width, bounds);
    await p.screenshot({ path: "/tmp/map24-" + width + ".jpg", quality: 93 });
    assert.ok(
      bounds.every((n) => n <= 1),
      width + " overflow " + bounds,
    );
  }
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.click(".objectives button:first-child");
  await p.waitForFunction(() =>
    document.querySelector("#mapSignals").textContent.includes("You · Help"),
  );
  assert.ok(
    s.marks.some(
      (m) => m.x === -16 && m.z === 14 && m.call === 3 && m.slot === 0,
    ),
  );
  await p.click("#tactical");
  await p.click(".squad button:nth-child(2)");
  await p.waitForSelector("#follow");
  await p.keyboard.press("x");
  await p.waitForSelector("#follow", { state: "hidden" });
  await p.waitForTimeout(350);
  await p.screenshot({ path: "/tmp/map24-hud.jpg", quality: 93 });
  const collisions = await p.evaluate(() => {
    const cards = [
      ...document.querySelectorAll(
        "#mapSignals div, #team, #heroHud, #scout, #tray, #skills, #jumps, #boss",
      ),
    ];
    return cards
      .filter((e) => e.parentElement.id === "mapSignals")
      .some((el) =>
        cards.some((other) => {
          if (other === el) return false;
          const a = el.getBoundingClientRect(),
            b = other.getBoundingClientRect();
          return (
            a.right > b.left &&
            a.left < b.right &&
            a.top < b.bottom &&
            a.bottom > b.top
          );
        }),
      );
  });
  assert.equal(collisions, false);
  assert.deepEqual(errors, []);
  console.log("Map, live counters, calls, downed heroes and camera passed.");
} finally {
  await browser.close();
}
