// Run against a local server with URL and CHROME overrides, like the campaign checks.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { trials } from "../public/trial-list.js";
import { atlas } from "../public/atlas-maps.js";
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
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#solo");
  await page.click("#freePlay");
  await page.click("#mapAtlas");
  await page.waitForSelector("#steps button");
  const seek = (value) =>
    page.evaluate(
      async (t) => (await import("./atlas-player.js")).seek(t),
      value,
    );
  for (const m of atlas) {
    await page.selectOption("#maps", String(m.id));
    assert.ok(await page.isVisible("#playMarket"));
    assert.ok(
      (await page.getAttribute("#playMarket", "href")).startsWith(
        "ferry.html?map=" + trials[m.id - 1][0],
      ),
    );
    assert.equal(await page.locator("#steps button").count(), m.stages.length);
    for (const [i, s] of m.stages.entries()) {
      if (i) await seek((m.stages[i - 1].time + s.time) / 2);
      await page.locator("#steps button").nth(i).click();
      const names = await page
        .locator("#labels .core:visible")
        .allTextContents();
      assert.deepEqual(
        names,
        s.crystals.flatMap((c, i) => (c ? [String(i + 1)] : [])),
      );
      const gates = await page
        .locator("#labels .gate:visible")
        .allTextContents();
      assert.deepEqual(
        gates.sort(),
        [...new Set(s.paths.map((r) => r.gate).filter(Boolean))].sort(),
      );
      assert.equal(await page.textContent("#caption"), s.caption);
    }
  }
  // Check projected positions against the actual build overlay. A route
  // should have at least one off-road firing position within a short walk.
  await page.click("#build");
  const misses = await page.evaluate(async () => {
    const { atlas } = await import("./atlas-maps.js");
    const { loadMap } = await import("./atlas-player.js");
    const misses = [];
    for (const map of atlas) {
      for (const [step, s] of map.stages.entries()) {
        loadMap(map.id, step);
        const canvas = document.querySelector("#buildMap");
        if (canvas.hidden) throw Error("Build space closed on board change");
        const { width: w, height: h } = canvas;
        const { data } = canvas.getContext("2d").getImageData(0, 0, w, h);
        const projected = ([x, z, y = 0]) => [x, z - 0.75 * y];
        function nearby([x, z], min, max) {
          for (let i = -max; i <= max; i++)
            for (let j = -max; j <= max; j++) {
              const r = Math.hypot(i, j);
              if (r < min || r > max) continue;
              const col = Math.floor(((x + i + 60) * w) / 120),
                row = Math.floor(((z + j + 40) * h) / 80);
              if (col < 0 || col >= w || row < 0 || row >= h) continue;
              if (data[(row * w + col) * 4 + 1] === 255) return true;
            }
          return false;
        }
        const name = map.name + " / " + s.name;
        for (const c of s.crystals)
          if (c && !nearby(projected(c), 3, 12))
            misses.push(name + " crystal " + c);
        for (const { kind, gate, points, target } of s.lanes) {
          if (kind === "air") continue;
          const path = [...points, s.crystals[target - 1]].map(projected);
          const covered = path.slice(1).some(([x, z], i) => {
            const [u, v] = path[i];
            const n = Math.ceil(Math.hypot(x - u, z - v) / 2);
            for (let j = 0; j < n; j++)
              if (nearby([u + ((x - u) * j) / n, v + ((z - v) * j) / n], 3, 8))
                return true;
            return false;
          });
          if (!covered) misses.push(name + " gate " + gate);
        }
      }
    }
    return misses;
  });
  assert.deepEqual(misses, []);
  await page.selectOption("#maps", "9");
  await page.locator("#steps button").nth(1).click();
  const mask = await page.locator("#buildMap").boundingBox();
  const spot = (x, z) => [
    mask.x + ((x + 60) * mask.width) / 120,
    mask.y + ((z + 40) * mask.height) / 80,
  ];
  const heap = spot(39, 22.5 - 0.75 * 3.23);
  const hint = () => page.getAttribute("#footprint", "data-hint");
  await page.mouse.move(...spot(2, 35));
  assert.equal(await hint(), "Water");
  await page.mouse.move(...heap);
  assert.match(await hint(), /raised/);
  await page.mouse.click(...heap);
  await page.mouse.move(...heap);
  assert.match(await hint(), /Remove/);
  await page.mouse.click(...heap);
  await page.mouse.move(...heap);
  assert.match(await hint(), /raised/);
  await page.mouse.click(...heap);
  await page.keyboard.press("Escape");
  assert.equal(await page.isVisible("#buildMap"), false);
  await page.keyboard.press("b");
  await page.mouse.move(...heap);
  assert.match(await hint(), /raised/);
  await seek(4);
  assert.equal(await page.isVisible("#buildMap"), false);
  // Seek across the rupture, then scrub back to an earlier moving frame.
  // Inspect the canvas in the same call as render, before WebGL clears it.
  for (const m of atlas) {
    const [same, changed] = await page.evaluate(async (id) => {
      const { loadMap, seek } = await import("./atlas-player.js");
      loadMap(id);
      const small = document.createElement("canvas");
      small.width = 96;
      small.height = 54;
      const ctx = small.getContext("2d");
      const sample = (t) => {
        seek(t);
        ctx.drawImage(document.querySelector("canvas"), 0, 0, 96, 54);
        return small.toDataURL();
      };
      const first = sample(3.9);
      const last = sample(15.9);
      return [first === sample(3.9), first !== last];
    }, m.id);
    assert.ok(same, m.name + " must rewind to the same geometry");
    assert.ok(changed, m.name + " must change the rendered board");
  }
  for (const t of [1.79, 1.8, 6.79, 6.8]) {
    await seek(t);
    assert.equal(await page.isVisible("#dark"), t >= 1.8 && t < 6.8);
  }
  await seek(16);
  await page.click("#play");
  await page.waitForFunction(
    () => Number(document.querySelector("#time").value) > 0.5,
  );
  await page.click("#play");
  const paused = await page.inputValue("#time");
  await page.waitForTimeout(250);
  assert.equal(await page.inputValue("#time"), paused);
  await page.click("#audio");
  await page.click("#routes");
  assert.equal(await page.isVisible("#labels"), false);
  await page.click("#routes");
  await page.click("#next");
  assert.equal(await page.inputValue("#maps"), "4");
  await page.click("#prev");
  assert.equal(await page.inputValue("#maps"), "18");
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await page.click("#in");
    await page.click("#fit");
    assert.ok(
      await page.evaluate(
        () =>
          document.body.scrollWidth <= innerWidth &&
          document.body.scrollHeight <= innerHeight,
      ),
    );
  }
  // Exercise the whole set of impact cues without waiting through each scene.
  const peaks = await page.evaluate(
    async (beats) => {
      const { boardAudio } = await import("./board-audio.js");
      const context = new OfflineAudioContext(1, 44100 * beats.length, 44100);
      const cue = boardAudio(context, context.destination);
      beats.forEach((kind, i) => cue(kind, i));
      const data = (await context.startRendering()).getChannelData(0);
      return beats.map((_, i) =>
        data
          .subarray(i * 44100, (i + 1) * 44100)
          .some((x) => Math.abs(x) > 0.001),
      );
    },
    [...new Set(atlas.flatMap((m) => m.beats.map(([, kind]) => kind)))],
  );
  assert.ok(peaks.every(Boolean));
  assert.deepEqual(errors, []);
  console.log(
    "Passed Free Play entry, 44 layouts with placement checks, test towers, 29 midpoints, blackout, playback, screen sizes and sound.",
  );
} finally {
  await browser.close();
}
