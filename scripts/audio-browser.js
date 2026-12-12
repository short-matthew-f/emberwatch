// Verify the actual decoded audio and stereo mix using the browser's offline renderer.
// Optionally pass a test:combat output directory to render its timeline as a stereo WAV.
import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const dir = process.argv[2];
const cues = dir
  ? JSON.parse(await readFile(dir + "/audio.json", "utf8"))
  : null;
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.URL || "http://localhost:3000/");
  const result = await p.evaluate(async (cues) => {
    const { combatAudio } = await import("./combat-audio.js");
    const hero = { id: 1, x: -3, z: 5 },
      rate = 44100;
    function create(seconds) {
      const ctx = new OfflineAudioContext(2, rate * seconds, rate);
      return { ctx, mix: combatAudio(ctx, () => 0.8) };
    }
    const { ctx, mix } = create(9);
    const loaded = await mix.ready;
    if (!loaded.sounds || !loaded.landscapes)
      throw Error("Failed decoding " + JSON.stringify(loaded));
    const audio = [];
    function energy(data, t, d) {
      const start = Math.round(t * rate),
        end = start + Math.round(d * rate);
      let sum = 0;
      for (let i = start; i < end; i++) sum += data[i] ** 2;
      return Math.sqrt(sum / (end - start));
    }
    mix.play("arrow", { x: -16, z: 5 }, hero, 0);
    mix.play("arrow", { x: 10, z: 5 }, hero, 0.6);
    for (let rarity = 0; rarity < 5; rarity++)
      mix.play("reward", { rarity }, hero, 1.25 + rarity * 1.36);
    const rendered = await ctx.startRendering();
    for (let i = 0; i < 2; i++) {
      const data = rendered.getChannelData(i);
      audio.push([
        energy(data, 0, 0.32),
        energy(data, 0.6, 0.32),
        energy(data, 1.9, 0.45),
        energy(data, 7.34, 0.45),
      ]);
    }
    const test = create(1);
    test.mix.soundscape(0);
    await test.mix.ready;
    const maps = [];
    for (let i = 0; i < 8; i++) {
      test.mix.soundscape(i);
      maps.push(test.mix.stats());
    }
    test.mix.visibility(true);
    test.mix.play("arrow");
    const hidden = test.mix.stats();
    test.mix.visibility(false);
    for (let i = 0; i < 300; i++) test.mix.play("bolt", { x: 0, z: 0 }, hero);
    const spam = test.mix.stats();
    test.mix.play("arrow", { source: "p1" }, hero);
    const local = test.mix.stats();
    test.mix.clear();
    const cleared = test.mix.stats();
    const summary = { audio, maps, hidden, spam, local, cleared };
    if (!cues) return summary;
    const film = create(9);
    await film.mix.ready;
    film.mix.soundscape(0);
    let peakVoices = 0;
    for (const [time, kind, event] of cues) {
      film.mix.play(kind, event || {}, hero, time / 1000);
      peakVoices = Math.max(peakVoices, film.mix.stats().voices);
    }
    const stereo = await film.ctx.startRendering();
    const pcm = new Int16Array(stereo.length * 2);
    let peak = 0;
    for (let c = 0; c < 2; c++) {
      const data = stereo.getChannelData(c);
      for (let i = 0; i < data.length; i++) {
        peak = Math.max(peak, Math.abs(data[i]));
        pcm[i * 2 + c] = Math.round(32767 * Math.max(-1, Math.min(1, data[i])));
      }
    }
    const bytes = new Uint8Array(pcm.buffer);
    let raw = "";
    for (let i = 0; i < bytes.length; i += 8192)
      raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return { ...summary, peak, peakVoices, pcm: btoa(raw) };
  }, cues);
  const [[ll, lr, common, legendary], [rl, rr]] = result.audio;
  console.log("RMS", result.audio);
  assert.ok(ll > 2 * rl && rr > 2 * lr && rl > 0 && lr > 0);
  assert.ok(common < 0.0001 && legendary > 0.002);
  assert.ok(result.maps.every((m, i) => m.map === i && m.loop));
  assert.equal(result.hidden.voices, 0);
  assert.equal(result.spam.voices, 1);
  assert.equal(result.local.voices, 2);
  assert.deepEqual(result.cleared, { map: null, voices: 0, loop: false });
  if (cues) {
    console.log("Combat peak", result.peak, "peak voices", result.peakVoices);
    assert.ok(result.peak > 0.08 && result.peak < 1);
    assert.ok(result.peakVoices <= 24);
    const data = Buffer.from(result.pcm, "base64");
    const header = Buffer.from(
      "524946460000000057415645666d7420100000000100020044ac000010b10200040010006461746100000000",
      "hex",
    );
    header.writeUInt32LE(36 + data.length, 4);
    header.writeUInt32LE(data.length, 40);
    await writeFile(dir + "/combat.wav", Buffer.concat([header, data]));
  }
  await p.route("**/*.mp3", (route) => route.abort());
  const fallback = await p.evaluate(async () => {
    const { combatAudio } = await import("./combat-audio.js");
    const ctx = new OfflineAudioContext(1, 22050, 44100);
    const mix = combatAudio(ctx, () => 0.5);
    const loaded = await mix.ready;
    mix.play("warning");
    const data = (await ctx.startRendering()).getChannelData(0);
    return (
      !loaded.sounds &&
      !loaded.landscapes &&
      data.some((v) => Math.abs(v) > 0.01)
    );
  });
  assert.ok(fallback);
  assert.deepEqual(errors, []);
  console.log(
    "Stereo direction, loot tiers, map loops, mute, local priority, cleanup and fallback passed.",
  );
} finally {
  await browser.close();
}
