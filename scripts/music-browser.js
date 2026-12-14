import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  const errors = [];
  const ambientRequests = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/landscapes.mp3"))
      ambientRequests.push(request.url());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    // Old ambience preferences must never bring the wind back.
    localStorage.emberAmbience = "1";
    window.ambientLoops = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) window.ambientLoops++;
      return start.apply(this, args);
    };
    window.tracks = [];
    window.Audio = class extends Audio {
      constructor() {
        super();
        window.tracks.push(this);
      }
    };
  });
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.click("#settings");
  assert.equal(await page.evaluate(() => tracks.length), 0);
  assert.equal(await page.locator("#soundtrack option").count(), 10);
  await page.screenshot({ path: "/tmp/emberwatch-soundtrack.png" });
  const playing = (title) =>
    page.waitForFunction(
      (title) =>
        tracks.some(
          (t) =>
            t.src.endsWith("metal-" + title + ".mp3") &&
            !t.paused &&
            t.currentTime > 0 &&
            t.volume > 0 &&
            !t.muted,
        ),
      title,
      { timeout: 10000 },
    );
  await page.selectOption("#soundtrack", "Retro");
  await playing("retro");
  await page.click("#toggleTrack");
  await page.waitForFunction(() => tracks[0].paused);
  await page.click("#toggleTrack");
  await playing("retro");
  await page.selectOption("#trackMood", "2");
  await page.selectOption("#soundtrack", "Fugue");
  await page.reload();
  await page.click("#settings");
  assert.equal(await page.inputValue("#soundtrack"), "Retro");
  await page.click("#original");
  await page.selectOption("#trackMood", "2");
  assert.equal(await page.inputValue("#soundtrack"), "Fugue");
  await page.click("#original");
  await page.click("#return");
  await page.click("#solo");
  await page.click("#enter");
  await page.waitForSelector("#ready");
  await playing("lullaby");
  assert.equal(await page.evaluate(() => tracks.length), 1);
  await page.click("#ready");
  await playing("circus");
  assert.deepEqual(ambientRequests, []);
  assert.equal(await page.evaluate(() => window.ambientLoops), 0);
  console.log(
    "Saved selections, pause and first wave music without ambient loops passed",
  );

  await page.reload();
  await page.click("#settings");
  await page.evaluate(async () => {
    const { musicDeck } = await import("./music.js");
    window.deck = musicDeck((message) => {
      throw Error(message);
    });
  });
  const phase = (id) => page.evaluate((id) => deck.switchTo(id, 0), id);
  const finish = async () => {
    const track = await page.waitForFunction(() =>
      tracks.find(
        (t) =>
          !t.paused &&
          !t.loop &&
          t.volume > 0 &&
          t.seekable.length &&
          t.seekable.end(0) >= t.duration - 0.25,
      ),
    );
    await track.evaluate((t) => {
      t.currentTime = t.duration - 0.2;
    });
  };
  await phase(1);
  await playing("lullaby");
  await finish();
  await playing("calm");
  await phase(2);
  await playing("circus");
  await page.waitForFunction(() => tracks.slice(0, 2).every((t) => t.paused));
  await phase(1);
  await playing("calm");
  await page.waitForFunction(() => tracks[2].paused);
  const position = await page.evaluate(() => tracks[2].currentTime);
  await phase(2);
  await playing("circus");
  assert.ok((await page.evaluate(() => tracks[2].currentTime)) >= position);
  await page.waitForFunction(() => tracks[1].paused);
  for (const title of ["bluegrass", "retro", "fugue", "circus"]) {
    await finish();
    await playing(title);
  }
  await phase(3);
  await playing("big");
  await phase(4);
  await playing("duet");
  assert.equal(await page.evaluate(() => tracks.length), 8);
  await page.evaluate(() => {
    deck.muted = true;
  });
  assert.ok(await page.evaluate(() => tracks.every((t) => t.muted)));
  await page.evaluate(() => deck.choose(0, "original"));
  await page.waitForFunction(
    () => !deck.custom && tracks.every((t) => t.paused),
  );
  assert.deepEqual(errors, []);
  console.log("All eight songs, rotation, mute and original score passed");
} finally {
  await browser.close();
}
