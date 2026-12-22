// Exercise actual combat frames in a controlled arena. With a capture directory,
// also save a 20 fps, HUD-free render and the audio cue timeline.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const capture = process.argv[2];
const url = process.env.URL || "http://localhost:3000/";
if (capture) await mkdir(capture, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 180));
  });
  await p.route("**/arena.html", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="interface.css"><div id="game"></div>',
    }),
  );
  await p.goto(new URL("arena.html", url).href);
  await p.evaluate(async () => {
    const { createView } = await import("./view.js");
    const { fresh, join, act, tick } = await import("./game.js");
    const { pack, unpack } = await import("./net.js");

    const s = fresh();
    let now = 1000,
      seed = 461;
    performance.now = () => now;
    localStorage.graphics = "2";
    const audio = (window.cues = []);
    const view = createView(document.querySelector("#game"), 0, (k, event) =>
      audio.push([now - 1000, k, event]),
    );
    view.zoom(1.94);
    view.pan(0, 2.45);
    for (let i = 0; i < 4; i++) {
      join(s, i + 1, "Player " + i, { hero: i, level: 6, spec: 3 });
      const [x, z] = [
        [-3, 5],
        [0, 3],
        [3.5, 4.6],
        [1.8, 6.1],
      ][i];
      Object.assign(s.players[i], { x, z, angle: Math.PI });
    }
    s.gold = 1200;
    for (const [owner, type, x, z] of [
      [0, 1, -6, 5],
      [0, 0, -9, 1],
      [0, 2, -4, 0.6],
      [2, 7, 4, 0.6],
      [2, 18, 7, 5.3],
      [1, 16, 9, 1],
      [3, 11, 0, 6.9],
      [3, 12, 0, 0.6],
    ]) {
      const reason = act(s, s.players[owner], { op: "place", type, x, z });
      if (reason) throw Error(reason);
    }
    s.wave = 8;
    for (const u of s.players) act(s, u, { op: "ready" });
    s.next = 100;
    s.fx = [];
    const mob = (x, z, type, lane, hp, index = 2) =>
      s.enemies.push({
        id: s.uid++,
        x,
        z,
        type,
        lane,
        route: lane,
        index,
        angle: 0,
        hp,
        max: hp,
        slow: 0,
        cd: 0,
        stun: 0,
        burn: 0,
        pulse: 2,
        stage: 1,
        speed: type === 3 ? 0.8 : 1.7,
        offset: 0,
      });
    function form(n) {
      for (const side of [-1, 1])
        for (let j = 0; j < n; j++)
          mob(
            side * (6 + j * 1.6),
            1.7 - j * 0.69,
            j % 3,
            side < 0 ? 0 : 2,
            200 + j * 21,
            3,
          );
      for (let j = 0; j < 4; j++)
        mob(j % 2 ? 0.44 : -0.44, -1 - j * 1.23, j === 2 ? 5 : 0, 1, 250);
    }
    form(4);
    const inputs = Object.fromEntries(
      s.players.map((p) => [p.id, { auto: true, fire: true }]),
    );
    function draw(frame) {
      view.draw(frame, 1, -1, { x: 0, z: 0 }, null, true, 0, null);
    }
    draw(s);
    window.step = (n, shot) => {
      now = 1000 + 50 * n;
      if (n === 22) mob(0, -3.8, 3, 1, 5700);
      if (n === 51 || n === 99 || n === 144) form(4);
      const burst = [41, 112, 72, 135].indexOf(n);
      if (burst >= 0) act(s, s.players[burst], { op: "burst" });
      const pending = s.fx;
      // Game rolls use a private stream, independent of renderer randomness.
      const random = Math.random;
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      try {
        tick(s, inputs, 0.05);
      } finally {
        Math.random = random;
      }
      s.fx = pending.concat(s.fx);
      const frame = unpack(JSON.parse(pack(s)));
      s.fx = [];
      for (const f of frame.fx) view.fx(f, frame);
      draw(frame);
      return {
        stats: { ...view.effectStats(), ...view.renderStats() },
        image: shot
          ? view.canvas.toDataURL("image/jpeg", 0.94).split(",")[1]
          : null,
      };
    };
    window.check = () => {
      const f = { x: 0, z: 1, tx: 6, tz: 1, r: 0, color: 0xc68cff };
      for (let i = 0; i < 240; i++) view.fx(f, s);
      draw(s);
      const crowded = view.effectStats();
      now += 2000;
      draw(s);
      const expired = view.effectStats();
      localStorage.emberMotion = "reduced";
      view.preferences();
      for (let i = 0; i < 75; i++) view.fx(f, s);
      draw(s);
      const quiet = view.effectStats();
      localStorage.emberMotion = "full";
      localStorage.emberShake = "off";
      view.preferences();
      const noShake = view.effectStats();
      localStorage.graphics = "1";
      view.preferences();
      for (let i = 0; i < 75; i++) view.fx(f, s);
      draw(s);
      const economy = view.effectStats();
      const consumed = window.cues.length;
      // Start a clean match on the same map. Repeated blasts should reuse
      // a patch, with no live particles left once the ground cools.
      view.clearCombat();
      localStorage.graphics = "2";
      view.preferences();
      const arena = fresh();
      join(arena, 1, "Player", { hero: 0 });
      arena.phase = "Battle";
      draw(arena);
      const blast = (x, z) => view.fx({ x, z, r: 2.4, color: 0xff6526 }, arena);
      for (let i = 0; i < 20; i++) blast(1, 1);
      now += 5000;
      arena.phase = "Build";
      arena.wave++;
      draw(arena);
      const cooled = view.effectStats();
      for (let x = -15; x <= 15; x += 3)
        for (let z = -12; z <= 12; z += 3) blast(x, z);
      now += 5000;
      draw(arena);
      const full = view.effectStats();
      arena.phase = "Defeat";
      draw(arena);
      arena.phase = "Build";
      draw(arena);
      const reset = view.effectStats();
      view.dispose();
      return {
        cooled,
        full,
        reset,
        crowded,
        expired,
        quiet,
        noShake,
        economy,
        consumed,
        remaining: document.querySelectorAll("canvas,#floaters").length,
      };
    };
  });
  const images = [2, 25, 43, 74, 114, 138];
  const stats = [];
  for (let n = 0; n < 180; n++) {
    const shot = !!capture || images.includes(n);
    const result = await p.evaluate(
      ([n, shot]) => window.step(n, shot),
      [n, shot],
    );
    stats.push(result.stats);
    if (shot)
      await writeFile(
        (capture || "/tmp") + "/combat-" + String(n).padStart(3, "0") + ".jpg",
        Buffer.from(result.image, "base64"),
      );
    if (n % 40 === 0) console.log("frame", n, result.stats);
  }
  const average = (key) =>
    Math.round(
      stats.reduce((sum, frame) => sum + frame[key], 0) / stats.length,
    );
  console.log("Combat frame averages", {
    calls: average("calls"),
    triangles: average("triangles"),
  });
  assert.ok(average("calls") < 55, "Combat draw budget exceeded");
  assert.ok(
    average("triangles") > 10000,
    "Expected fully populated combat frames",
  );
  const cues = await p.evaluate(() => window.cues);
  if (capture) await writeFile(capture + "/audio.json", JSON.stringify(cues));
  const check = await p.evaluate(() => window.check());
  console.log([...new Set(cues.map((c) => c[1]))], check);
  assert.equal(cues.filter((c) => c[1] === "arrival").length, 1);
  assert.ok(cues.some((c) => c[1] === "phase"));
  assert.ok(cues.some((c) => c[1] === "warning"));
  assert.ok(cues.some((c) => c[1] === "arrow" && c[2]?.source === "p1"));
  for (const kind of [
    "arrow",
    "volley",
    "bolt",
    "sweep",
    "lightning",
    "spirit",
    "ice",
    "beam",
    "ultimate",
    "vanish",
    "armor",
  ])
    assert.ok(
      cues.some((c) => c[1] === kind),
      kind,
    );
  assert.ok(stats.some((v) => v.dying > 0));
  assert.equal(check.crowded.events, 110);
  assert.equal(check.crowded.instances[1], 340);
  assert.ok(
    check.crowded.instances.every((n, i) => n <= [560, 340, 90, 32, 160][i]),
  );
  assert.equal(check.expired.events, 0);
  assert.equal(check.expired.dying, 0);
  assert.ok(check.quiet.reduced && !check.quiet.shake && !check.noShake.shake);
  assert.equal(check.quiet.events, 32);
  assert.equal(check.economy.events, 54);
  assert.equal(check.cooled.scars, 1);
  assert.ok(check.cooled.instances.every((n) => n === 0));
  assert.equal(check.full.scars, 48);
  assert.equal(check.reset.scars, 0);
  assert.equal(check.remaining, 0);
  assert.deepEqual(errors, []);
  console.log(
    "Combat presentation, phase cues, budgets, cleanup and motion controls passed.",
  );
} finally {
  await browser.close();
}
