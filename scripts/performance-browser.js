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
      const s = fresh(map);
      for (let j = 1; j <= 4; j++) join(s, j, "Test" + j, { hero: j - 1 });
      localStorage.graphics = "1";
      const view = createView(document.querySelector("#game"), map);
      const draw = () => {
        view.draw(s, 1, -1, { x: 0, z: 0 }, null, false, 0, null);
        return view.renderStats();
      };
      const overview = draw();
      view.zoom(2);
      const samples = [];
      for (const fraction of [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]) {
        view.pan(fraction * (map ? 21 : 11), fraction * (map ? 10 : 5));
        samples.push(draw());
      }
      draw();
      const cached = draw();
      view.dispose();
      const mean = (k) =>
        Math.round(samples.reduce((sum, x) => sum + x[k], 0) / samples.length);
      return {
        map,
        calls: mean("calls"),
        triangles: mean("triangles"),
        overview,
        cached,
      };
    }, map);
    console.log(result);
    assert.ok(result.calls > result.cached.calls && result.cached.calls > 0);
    assert.ok(
      // Compare with the full island and the hero-only pass. A fixed
      // triangle minimum penalizes replacing tiled meshes with a texture.
      result.triangles < 75000 &&
        result.triangles > result.cached.triangles &&
        result.triangles < result.overview.triangles,
      "Camera route must draw terrain and cull offscreen tiles",
    );
    assert.ok(result.calls < (map ? 125 : 155), "Scenery draw budget exceeded");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
