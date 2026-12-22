// Exercise the public game loop with real input and no clock or simulation overrides.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 260));
  });
  p.on("response", (r) => {
    if (r.status() >= 400)
      errors.push(r.status() + " " + r.url().split("?")[0]);
  });
  await p.goto(
    (process.env.URL || "http://localhost:3000/") +
      "ferry.html?map=roundhouse&hero=0&wave=4",
  );
  await p.waitForSelector("#operate:visible");
  const label = (id) => p.textContent("#" + id);
  console.log("Opening", await label("stage"), await label("signal"));
  assert.match(await label("signal"), /Freight tax/);
  await p.keyboard.press("e");
  await p.waitForSelector("#operate", { state: "hidden" });
  let placed = 0;
  for (const [x, y] of [
    [435, 323],
    [435, 407],
    [470, 444],
    [823, 417],
    [842, 460],
    [840, 367],
    [785, 390],
    [881, 281],
  ]) {
    await p.keyboard.press("Escape");
    await p.keyboard.press("1");
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x - 36, y);
    await p.mouse.up();
    await p.waitForTimeout(170);
    placed = Number((await label("economy")).match(/Gold(\d+) \//)[1]);
    if (placed >= 4) break;
  }
  console.log(placed, "towers built", await label("economy"));
  assert.equal(placed, 4);
  await p.keyboard.press("Escape");
  await p.keyboard.press("g");
  await p.waitForFunction(() =>
    document.querySelector("#wave").textContent.includes("Battle"),
  );
  const initial = await label("go");
  await p.keyboard.down("a");
  await p.waitForTimeout(700);
  await p.keyboard.press("Space");
  await p.keyboard.up("a");
  const samples = await p.evaluate(async () => {
    const gaps = [],
      rewards = new Set(),
      stages = new Set();
    const start = performance.now();
    let last = start;
    while (performance.now() - start < 17500) {
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      gaps.push(now - last);
      last = now;
      stages.add(document.querySelector("#stage").textContent);
      const r = document.querySelector("#alarms").innerText;
      if (r) rewards.add(r);
    }
    return {
      fps: +((gaps.length * 1000) / (last - start)).toFixed(1),
      maxFrame: Math.round(Math.max(...gaps)),
      rewards: [...rewards],
      stages: [...stages],
    };
  });
  console.log(initial, await label("go"), samples);
  if (process.env.SHOTS)
    await p.screenshot({
      path: process.env.SHOTS + "/roundhouse.jpg",
      quality: 92,
    });
  await p.click("#zoom");
  await p.waitForTimeout(500);
  await p.click("#zoom");
  await p.waitForTimeout(500);
  await p.click("#menu");
  await p.waitForSelector("dialog[open]");
  await p.click("#resume");
  await p.waitForSelector("dialog[open]", { state: "hidden" });
  console.log("pause/resume", await label("wave"), "errors", errors);
  assert.deepEqual(errors, []);
  assert.equal(samples.stages.length, 2);
  assert.ok(samples.rewards.some((r) => r.includes("Siding salvage")));
  assert.ok(parseInt(await label("go")) < parseInt(initial));
} finally {
  await b.close();
}
