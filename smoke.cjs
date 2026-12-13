const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    const errors = [];
    async function tab() {
      let p = await b.newPage({ viewport: { width: 800, height: 500 } });
      p.setDefaultTimeout(65000);
      p.on("websocket", (w) =>
        w.on("close", () => console.log("socket closed")),
      );
      p.on("pageerror", (e) => {
        errors.push(e);
        console.error(e);
      });
      await p.goto(process.env.URL || "http://localhost:3000/");
      return p;
    }
    const p = await tab();
    await p.screenshot({ path: "/tmp/title.jpg" });
    await p.click("#settings");
    // A second of silence in 8-bit PCM.
    let buffer = Buffer.concat([
      Buffer.from(
        "52494646641f000057415645666d74201000000001000100401f0000401f00000100080064617461401f0000",
        "hex",
      ),
      Buffer.alloc(8000, 128),
    ]);
    await p.setInputFiles("#song", {
      name: "test.wav",
      mimeType: "audio/wav",
      buffer,
    });
    await p.waitForFunction(() =>
      document.querySelector("#trackName").textContent.includes("test.wav"),
    );
    assert.equal(await p.textContent("#toggleTrack"), "Pause");
    await p.click("#toggleTrack");
    await p.click("#return");
    console.log("Music playback OK");
    await p.click("#help");
    await p.click("#ok");
    await p.click("#solo");
    await p.screenshot({ path: "/tmp/select.jpg" });
    await p.click("#loadout");
    await p.click("#done");
    await p.click("#enter");
    await p.waitForSelector("canvas");
    await p.keyboard.press("1");
    await p.mouse.click(350, 246);
    await p.waitForFunction(() =>
      document.querySelector("#gold")?.textContent.includes("120"),
    );
    await p.mouse.click(350, 246);
    await p.click('[data-op="upgrade"]');
    await p.keyboard.press("g");
    await p.waitForFunction(() =>
      document.querySelector("#remaining")?.textContent.includes("enemies"),
    );
    await p.waitForTimeout(2400);
    await p.screenshot({ path: "/tmp/battle.jpg" });
    await p.keyboard.press("Escape");
    await p.click("#exit");
    console.log("Solo controls OK");
    // A returning host and three fresh saves can play the finale together.
    await p.evaluate(() =>
      localStorage.setItem(
        "emberCampaign",
        JSON.stringify([1, 1, 1, 1, 1, 0, 1, 1]),
      ),
    );
    await p.click("#multi");
    assert.equal(await p.inputValue("#map"), "5");
    const [socket] = await Promise.all([
      p.waitForEvent("websocket"),
      p.click("#create"),
    ]);
    await p.waitForSelector("#team button");
    const direction = (x) =>
      socket.waitForEvent("framesent", {
        predicate: ({ payload }) =>
          Buffer.isBuffer(payload) &&
          payload.length === 7 &&
          payload.readInt8(4) === x,
        timeout: 5000,
      });
    await Promise.all([direction(100), p.keyboard.down("d")]);
    await Promise.all([direction(0), p.keyboard.up("d")]);
    let code = (await p.textContent("#team button")).split(" ")[1];
    console.log("Room", code);
    let guests = await Promise.all([tab(), tab(), tab()]);
    await Promise.all(
      guests.map(async (g, i) => {
        await g.click("#multi");
        await g.click('[data-h="' + (i + 1) + '"]');
        await g.fill("#name", "Guest" + i);
        await g.fill("#code", code);
        await g.click("#join");
        await g.waitForSelector("#ready", { timeout: 65000 });
      }),
    );
    console.log("All joined");
    let players = [p, ...guests];
    // Each client can scout independently while sharing map signals.
    await p.keyboard.press("v");
    await p.waitForSelector("#scout canvas");
    assert.ok(await guests[0].isHidden("#scout"));
    await p.click(".site.ward");
    await Promise.all(
      players.map((g) => g.waitForSelector(".site.ward.called")),
    );
    console.log("Independent camera and shared ward ping OK");
    await p.keyboard.press("v");
    await p.waitForSelector("#scout", { state: "hidden" });
    await Promise.all(
      players.map(async (g) => {
        console.log(await g.locator("#team").textContent());
        await g.waitForFunction(
          () => document.querySelectorAll("#team .member").length === 4,
        );
        await g.keyboard.press("g");
      }),
    );
    await Promise.all(
      players.map(async (g) =>
        g.waitForFunction(() =>
          document.querySelector("#remaining")?.textContent.includes("enemies"),
        ),
      ),
    );
    assert.equal(errors.length, 0);
    console.log("Four-browser battle OK");
    await p.screenshot({ path: "/tmp/friends.jpg" });
  } finally {
    await b.close();
  }
})();
