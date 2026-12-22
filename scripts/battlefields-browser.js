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
  for (const id of process.env.DIVERSIONS ? [2, 3] : [1, 4, 0, 2, 3, 5, 6, 7]) {
    const out = await page.evaluate(async (id) => {
      const { createView } = await import("./view.js");
      const { fresh, join, act, tick } = await import("./game.js");
      const { maps } = await import("./campaign.js");
      const state = fresh(id);
      join(state, 1, "Ranger", { hero: 0 });
      state.wave = 4;
      let now = 0;
      performance.now = () => now;
      localStorage.graphics = "2";
      const v = createView(document.getElementById("game"), id);
      const draw = (choice = -1) =>
        v.draw(state, 1, choice, { x: -8, z: 4.4 }, null, false, 0, null);
      const image = () => v.canvas.toDataURL("image/jpeg", 0.91).split(",")[1];
      for (let i = 0; i < 3; i++) {
        now += 120;
        draw();
      }
      const overview = image();
      let cover, crossing, bridge, diversion;
      const map = maps[id];
      const { floorHeight } = await import("./elevation.js");
      function verifyPick(x, z, y = floorHeight(map, x, z)) {
        const f = v.frame();
        const p = v.pick(
          (innerWidth / 2) * (1 + (x - f.x) / f.halfWidth),
          (innerHeight / 2) * (1 + (z - 0.75 * y - f.z) / f.halfDepth),
        );
        if (Math.hypot(p.x - x, p.z - z) > 0.01)
          throw Error("Missed elevated pick in " + map.name);
      }
      for (const [x, z] of map.perches) verifyPick(x, z);
      if (map.diversion) {
        const d = map.diversion;
        const p = state.players[0];
        state.wave = 1;
        // Keep the Longbow downstream so it cannot kill the column before
        // four troops reach the switch we are trying to observe.
        const [x, z] = id === 2 ? [-7, -1.55] : [11, -7];
        const place = act(state, p, { op: "place", type: 0, x, z });
        if (place) throw Error(place);
        act(state, p, {
          op: "divert",
          phase: "Build",
          wave: 1,
          map: id,
          auto: true,
        });
        act(state, p, { op: "ready" });
        v.zoom(1.95);
        v.pan(id === 2 ? -6 : 4, -7);
        for (let j = 0; j < 500; j++) {
          tick(state, {}, 0.05);
          if (j % 45 === 0) {
            now += 120;
            draw();
          }
          if (
            state.diversion?.count >= 4 &&
            state.enemies.some(
              (e) =>
                e.route === d.route && Math.hypot(e.x - d.x, e.z - d.z) < 1.25,
            )
          ) {
            for (let k = 0; k < 4; k++) {
              now += 100;
              draw();
            }
            diversion = image();
            break;
          }
        }
        if (!diversion) throw Error("No troops crossing " + d.name);
      }
      if (map.bridge) {
        v.zoom(2.25);
        v.pan(-2, -5);
        verifyPick(0, -6);
        for (const side of [-1, 1])
          verifyPick(side * map.bridge.pad, map.bridge.z, map.bridge.height);
        const party = fresh(id);
        join(party, 1, "Ranger", { hero: 0 });
        join(party, 2, "Warden", { hero: 1 });
        const [west, north] = party.players;
        Object.assign(west, { x: -9, z: -6 });
        Object.assign(north, { x: 0, z: -14 });
        if (
          act(party, west, {
            op: "place",
            type: 0,
            x: -map.bridge.pad,
            z: map.bridge.z,
          }) ||
          act(party, west, { op: "place", type: 13, x: 0, z: -4.7 })
        )
          throw Error("Bridge placement failed");
        for (let i = 0; i < 30; i++)
          tick(party, { 1: { x: 1, z: 0 }, 2: { x: 0, z: 1 } }, 0.05);
        if (!west.deck || north.deck) throw Error("Routes crossed");
        v.pan(0, -6);
        now += 250;
        v.draw(party, 1, -1, { x: 0, z: -6 }, null, false, 0, null);
        bridge = image();
        v.pan(-2, -5);
        state.wave = 5;
        act(state, state.players[0], { op: "place", type: 0, x: -13.5, z: -6 });
        act(state, state.players[0], { op: "ready" });
        let best = 0;
        for (let i = 0; i < 850; i++) {
          tick(state, {}, 0.05);
          const near = state.enemies.filter(
            (e) => e.type !== 7 && Math.abs(e.x) < 8 && Math.abs(e.z + 6) < 2,
          );
          if (
            !near.some((e) => e.lane === 1) ||
            !near.some((e) => e.lane !== 1 && Math.abs(e.x) < 3) ||
            near.length <= best
          )
            continue;
          best = near.length;
          now += 250;
          draw();
          crossing = image();
        }
      }
      if (id === 1) {
        v.zoom(1.68);
        v.pan(-8, 1);
        draw(0);
        cover = image();
      }
      v.dispose();
      if (document.querySelector("canvas")) throw Error("undisposed renderer");
      return {
        overview,
        cover,
        crossing,
        bridge,
        diversion,
        name: maps[id].name,
      };
    }, id);
    for (const key of ["overview", "cover", "crossing", "bridge", "diversion"])
      if (out[key])
        await writeFile(
          `/tmp/field-${id}-${key}.jpg`,
          Buffer.from(out[key], "base64"),
        );
    console.log(out.name);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
