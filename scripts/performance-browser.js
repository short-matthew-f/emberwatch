// Fixed camera path. Compare submitted geometry, independent of GPU frame rate.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/bench.html", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="stylesheet" href="style.css"><div id="game"></div>',
    }),
  );
  await page.goto(
    new URL("bench.html", process.env.URL || "http://localhost:3000/").href,
  );
  for (const map of [0, 7]) {
    const result = await page.evaluate(async (map) => {
      const { createView } = await import("./view.js");
      const { fresh, join } = await import("./game.js");
      let now = 1000;
      performance.now = () => now;
      const s = fresh(map);
      for (let j = 1; j <= 4; j++) join(s, j, "Test" + j, { hero: j - 1 });
      localStorage.graphics = "1";
      const view = createView(document.querySelector("#game"), map);
      const draw = (step = 16) => {
        now += step;
        view.draw(s, 1, -1, { x: 0, z: 0 }, null, false, 0, null);
        return view.renderStats();
      };
      draw();
      view.zoom(2);
      const samples = [];
      for (const fraction of [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]) {
        view.pan(fraction * (map ? 21 : 11), fraction * (map ? 10 : 5));
        samples.push(draw());
      }
      draw();
      const cached = draw();
      // Move diagonally by four pixels horizontally and two vertically per frame.
      view.pan(0, 0);
      draw();
      draw();
      const moving = [];
      const { halfWidth, halfDepth } = view.frame();
      for (let i = 1; i <= 24; i++) {
        view.pan(
          (8 * i * halfWidth) / innerWidth,
          (4 * i * halfDepth) / innerHeight,
        );
        moving.push(draw());
      }
      // Compare a translated cache hit to a fresh render at the same camera
      // position. A flipped UV axis or stale projection moves the whole map.
      const gl = view.canvas.getContext("webgl2");
      function pixels() {
        const { width, height } = view.canvas;
        const data = new Uint8Array(width * height * 4);
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);
        return data;
      }
      const shifted = pixels();
      view.quality();
      const refreshed = draw(0);
      const freshPixels = pixels();
      let error = 0;
      for (let i = 0; i < shifted.length; i++)
        error += Math.abs(shifted[i] - freshPixels[i]);
      const pixelError = error / shifted.length;
      view.dispose();
      const mean = (k, list = samples) =>
        Math.round(list.reduce((sum, x) => sum + x[k], 0) / list.length);
      return {
        map,
        calls: mean("calls"),
        triangles: mean("triangles"),
        cached,
        pixelError,
        refresh: refreshed.triangles,
        translated: moving.at(-1).triangles,
        pan: {
          calls: mean("calls", moving),
          triangles: mean("triangles", moving),
        },
      };
    }, map);
    console.log(result);
    assert.ok(result.calls > result.cached.calls && result.cached.calls > 0);
    assert.ok(
      result.triangles < 75000 && result.triangles > 20000,
      "Camera route must draw terrain and cull offscreen tiles",
    );
    assert.ok(result.calls < 75, "Scenery draw budget exceeded");
    assert.ok(
      result.pan.calls < 45 && result.pan.triangles < 15000,
      "Smooth pans should reuse the terrain",
    );
    assert.ok(
      result.refresh > result.translated + 20000,
      "Changing quality must refresh the terrain",
    );
    assert.ok(
      result.pixelError < 1,
      "Translated terrain must align with the live camera",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
