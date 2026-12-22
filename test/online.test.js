import { patchFrame } from "../public/road-wire.js";
import { forks } from "../public/realm-data.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { WebSocket } from "ws";
import { spawn } from "node:child_process";
import { once } from "node:events";
test(
  "room state, capacity, ready gate, movement, attacks and disconnects",
  { timeout: 14000 },
  async (t) => {
    const server = spawn(process.execPath, ["server.js"], {
      env: { ...process.env, PORT: "0" },
    });
    t.after(() => server.kill());
    const port = parseInt((await once(server.stdout, "data"))[0]);
    const health = await fetch("http://127.0.0.1:" + port + "/healthz");
    assert.equal(await health.text(), "ok");
    async function connect(code, opts = {}) {
      const c = new WebSocket("ws://127.0.0.1:" + port + "/road");
      t.after(() => c.terminate());
      await once(c, "open");
      const road = opts.road ?? "keep";
      c.write = (msg) => c.send(JSON.stringify({ road, ...msg }));
      c.on("message", (raw) => {
        const m = JSON.parse(raw);
        if (m.frame) c.state = m.frame;
        if (m.delta) c.state = patchFrame(c.state, m.delta);
      });
      c.write({ op: "join", kind: "story", seed: 305, tier: 0, code, ...opts });
      c.hello = JSON.parse((await once(c, "message"))[0]);
      return c;
    }
    async function until(c, cond) {
      while (!c.state || !cond(c.state)) await once(c, "message");
      return structuredClone(c.state);
    }
    assert.match(
      (await connect(null, { road: "invalid" })).hello.error,
      /Invalid/,
    );
    assert.match((await connect(null, { tier: 3 })).hello.error, /Invalid/);
    {
      const a = await connect();
      const b = await connect(a.hello.code, { goldMode: "shared" });
      assert.match(a.hello.code, /^R[A-Z2-9]{5}$/);
      const pair = await until(b, (s) => s.players.length === 2);
      assert(pair.personal);
      assert.deepEqual(
        pair.players.map((p) => p.gold),
        [123, 122],
      );
      assert.equal(pair.realm.waves.length, 6);
      a.write({ op: "begin" });
      await until(a, (s) => !s.realm.lobby);
      a.write({ op: "place", type: 0, x: 0, z: 2.4 });
      const { id } = (await until(b, (s) => s.builds.length)).builds[0];
      b.write({ op: "sell", id });
      b.write({ op: "giveGold", to: a.hello.id, amount: 25 });
      const gift = await until(a, (s) => s.players[1].gold === 97);
      assert.equal(gift.builds.length, 1);
      assert.equal(gift.players[0].gold, 113);
      // Two clients upgrading from the same level should spend only once.
      for (const peer of [a, b])
        peer.write({ op: "upgrade", id, fromLevel: 1 });
      await Promise.all(
        [a, b].map((peer) => until(peer, (s) => s.builds[0].level === 2)),
      );
      a.write({ op: "leave" });
      const remaining = await until(b, (s) => s.players.length === 1);
      assert.equal(remaining.builds[0].owner, b.hello.id);
      assert.equal(remaining.builds[0].level, 2);
      b.write({ op: "leave" });
    }
    {
      const road = forks(305, 0)[0].id;
      const night = await connect(null, {
        kind: "long",
        road,
        load: { hero: 4, level: 30, art: 2, spec: 6 },
      });
      const lobby = await until(night, (s) => s.realm.lobby);
      assert.equal(lobby.realm.stage, 0);
      // Act I trains every hero for the first draft, ignoring campaign gear.
      assert.equal(lobby.players[0].level, 4);
      assert.equal(lobby.players[0].art, 0);
      assert(!lobby.players[0].spec);
      night.write({ op: "begin" });
      night.write({ op: "pick", index: 0 });
      night.write({ op: "ready" });
      const fight = await until(night, (s) => s.phase === "Battle");
      assert.equal(fight.players[0].cards.length, 1);
      night.write({ op: "leave" });
    }
    const host = await connect(null, {
      load: { hero: 4, level: 14, art: 2, rune: 3, setCode: 170 },
    });
    const { code, id, token } = host.hello;
    const peers = [];
    for (const hero of [5, 4, 0])
      peers.push(await connect(code, { load: { hero } }));
    assert.match((await connect(code)).hello.error, /Four heroes/);
    const lobby = await until(host, (s) => s.players.length === 4);
    assert.deepEqual(
      lobby.players.map((p) => p.hero),
      [4, 5, 4, 0],
    );
    host.write({ op: "begin" });
    await until(peers[2], (s) => !s.realm.lobby);
    for (const peer of peers) peer.write({ op: "ready" });
    const waiting = await until(
      host,
      (s) => s.players.filter((p) => p.ready).length === 3,
    );
    assert.equal(waiting.phase, "Build");
    host.write({ op: "ready" });
    await until(host, (s) => s.phase === "Battle");
    host.write({ op: "art" });
    host.write({ op: "burst" });
    peers[0].write({ op: "burst" });
    const fight = await until(
      peers[2],
      (s) => s.players[0].legion && s.players[1].skill > 0,
    );
    assert.equal(fight.players[0].legion.length, 3);
    assert.equal(fight.players[0].rune, 3);
    assert.deepEqual(fight.players[0].sets, [0, 0, 4, 0]);
    assert.ok(fight.players[0].overdrive > 0);
    assert.ok(fight.players[0].artTime > 0);
    assert(!fight.players[2].legion);
    const start = fight.players[0].x;
    host.write({ op: "input", x: 1, z: 0, fire: true, auto: true });
    await Promise.all(
      peers.map((c) => until(c, (s) => s.players[0].x > start)),
    );
    host.terminate();
    await until(peers[0], (s) => s.players[0].offline);
    assert.match(
      (await connect(code, { token: "invalid" })).hello.error,
      /Construction has begun/,
    );
    const restored = await connect(code, { token });
    assert.equal(restored.hello.id, id);
    const joined = await until(restored, (s) => !s.players[0].offline);
    assert.equal(joined.players[0].hero, 4);
    assert.equal(joined.players[0].gold, peers[0].state.players[0].gold);
    const closed = once(restored, "close");
    const replacement = await connect(code, { token });
    assert.equal((await closed)[0], 4001);
    assert.equal(replacement.hello.id, id);
    replacement.write({ op: "leave" });
    await until(peers[2], (s) => s.players.length === 3);
    for (const c of peers) c.write({ op: "leave" });
  },
);

test("Soundtrack requests stream complete files and seekable audio ranges", async (t) => {
  const server = spawn(process.execPath, ["server.js"], {
    env: { ...process.env, PORT: "0" },
  });
  t.after(() => server.kill());
  const port = parseInt((await once(server.stdout, "data"))[0]);
  const url = "http://127.0.0.1:" + port + "/metal-lullaby.mp3";
  const full = await fetch(url);
  assert.equal(full.status, 200);
  assert.equal(full.headers.get("content-type"), "audio/mpeg");
  assert.equal(full.headers.get("accept-ranges"), "bytes");
  const data = await full.bytes();
  const size = data.length;
  assert.ok(size > 1024);
  for (const [range, start, end] of [
    ["0-1", 0, 1],
    ["200-299", 200, 299],
    [size - 10 + "-", size - 10, size - 1],
    ["-64", size - 64, size - 1],
  ]) {
    const part = await fetch(url, { headers: { Range: "bytes=" + range } });
    assert.equal(part.status, 206);
    assert.equal(
      part.headers.get("content-range"),
      `bytes ${start}-${end}/${size}`,
    );
    assert.deepEqual(await part.bytes(), data.slice(start, end + 1));
  }
  const past = await fetch(url, { headers: { Range: "bytes=" + size + "-" } });
  assert.equal(past.status, 416);
  assert.equal(past.headers.get("content-range"), "bytes */" + size);
});
