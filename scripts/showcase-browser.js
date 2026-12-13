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
  for (const id of [0, 6, 7]) {
    const result = await page.evaluate(async (id) => {
      const { createView } = await import("./view.js");
      const { fresh, join, act } = await import("./game.js");
      const { maps, heroes } = await import("./campaign.js");
      const s = fresh(id);
      const center = id === 0 ? [0, 0.5] : id === 6 ? [0, 1.8] : [-18, 3];
      const classes =
        id === 0 ? [0, 1, 2, 3] : id === 6 ? [3, 4, 5, 0] : [4, 2, 1, 5];
      let now = 200;
      performance.now = () => now;
      localStorage.graphics = "2";
      const v = createView(document.getElementById("game"), id);
      for (const [j, hero] of classes.entries()) {
        join(s, j + 1, heroes[hero].name, { hero });
        const p = s.players.at(-1);
        p.x = center[0] + (j - 1.5) * (id === 0 ? 2.45 : 2.85);
        p.z =
          center[1] +
          (id === 6 ? 0 : id === 7 ? 4 : 3.25) +
          (id === 0 ? Math.abs(1.5 - j) * 0.55 : 0);
        p.angle = (1.5 - j) * 0.21;
      }
      s.gold = 5000;
      const sites =
        id === 0
          ? [
              [-4, 0, 0, 5],
              [-1.4, -1.2, 1, 3],
              [1.4, -1.2, 7, 4],
              [4, 0, 10, 5],
            ]
          : id === 7
            ? [
                [-18, 3, 7, 5],
                [-21, 2, 0, 3],
                [-15, 2, 4, 4],
              ]
            : [];
      for (const [x, z, type, level] of sites) {
        const p = s.players.find((p) => heroes[p.hero].kit.includes(type));
        if (!p) continue;
        const reason = act(s, p, { op: "place", x, z, type, heading: Math.PI });
        if (reason) throw Error(reason);
        const b = s.builds.at(-1);
        for (let i = 2; i <= level; i++) {
          p.mana = 100;
          const code = act(s, p, {
            op: "upgrade",
            id: b.id,
            branch: (type % 3) + 1,
          });
          if (code) throw Error(code);
        }
      }
      const draw = () => v.draw(s, 1, -1, { x: 0, z: 1 }, null, false, 0, null);
      draw();
      v.zoom(id === 0 ? 3.15 : id === 6 ? 5.25 : 5.8);
      v.pan(...center);
      for (let i = 0; i < 4; i++) {
        now += 200;
        draw();
      }
      const data = v.canvas.toDataURL("image/jpeg", 0.92).split(",")[1];
      const frame = v.frame();
      v.dispose();
      return { data, frame };
    }, id);
    console.log(id, result.frame);
    await writeFile(
      "/tmp/emberwatch-" + id + ".jpg",
      Buffer.from(result.data, "base64"),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
