import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1120, height: 700 },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.route("**/field.html", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="stylesheet" href="style.css"><div id="game"></div>',
    }),
  );
  await page.goto(
    new URL("field.html", process.env.URL || "http://localhost:3000/").href,
  );
  for (const id of [1, 4, 0, 2, 3, 6, 7, 5]) {
    const result = await page.evaluate(async (id) => {
      const { createView } = await import("./view.js");
      const { maps } = await import("./campaign.js");
      const { fresh, join } = await import("./game.js");
      const map = maps[id],
        s = fresh(id);
      join(s, 1, "Scout", { hero: 0 });
      let now = 100;
      performance.now = () => now;
      s.wave = 4;
      localStorage.graphics = "2";
      const v = createView(document.getElementById("game"), id);
      function draw() {
        now += 150;
        v.draw(s, 1, -1, { x: 0, z: 0 }, null, false, 0, null);
      }
      const snap = () => v.canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
      draw();
      draw();
      draw();
      const overview = snap();
      v.trace(1);
      draw();
      const focus = snap();
      v.trace(-2);
      draw();
      const hidden = snap();
      if (overview === focus || overview === hidden || focus === hidden)
        throw Error("Route modes look identical on " + map.name);
      v.trace(-1);
      const out = { overview };
      if (id === 7) out.focus = focus;
      if ([1, 4, 6].includes(id)) {
        v.zoom(2.3);
        v.pan(0, 0);
        draw();
        draw();
        out.close = snap();
      }
      v.dispose();
      return out;
    }, id);
    for (const key in result)
      await writeFile(
        "/tmp/ew49-" + id + "-" + key + ".jpg",
        Buffer.from(result[key], "base64"),
      );
    console.log(id);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
