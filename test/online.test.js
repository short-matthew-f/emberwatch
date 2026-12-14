import { unpack } from "../public/net.js";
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
      let c = new WebSocket("ws://localhost:" + port);
      t.after(() => c.terminate());
      await once(c, "open");
      c.write = (msg) => c.send(JSON.stringify(msg));
      c.write({ op: "join", code, ...opts });
      let msg = JSON.parse((await once(c, "message"))[0]);
      Object.assign(c, { hello: msg });
      return c;
    }
    async function until(c, cond) {
      for (;;) {
        let { frame } = JSON.parse((await once(c, "message"))[0]);
        const state = frame && unpack(frame);
        if (state && cond(state)) return state;
      }
    }
    assert.match((await connect(null, { map: 1 })).hello.error, /locked/);
    assert.match(
      (await connect(null, { map: 0, mode: 1 })).hello.error,
      /locked/,
    );
    const load = {
      hero: 4,
      setCode: 170,
      level: 30,
      art: 2,
      rune: 3,
      spec: 6,
      relic: true,
      origin: 5,
      stats: [75, 75, 95, 40, 35],
    };
    // Only the creator chooses the economy. A guest cannot opt the room
    // out of protected spending or modify someone else's tower.
    {
      const a = await connect();
      const b = await connect(a.hello.code, { goldMode: "shared" });
      const pair = await until(b, (s) => s.players.length === 2);
      assert.ok(pair.personal);
      assert.deepEqual(
        pair.players.map((p) => p.gold),
        [100, 100],
      );
      a.write({ op: "place", type: 0, x: 0, z: 0 });
      const placed = await until(b, (s) => s.builds.length);
      b.write({ op: "sell", id: placed.builds[0].id });
      b.write({ op: "giveGold", to: a.hello.id, amount: 25 });
      const gift = await until(a, (s) => s.players[1].gold === 75);
      assert.equal(gift.builds.length, 1);
      assert.equal(gift.players[0].gold, 75);
      a.write({ op: "leave" });
      const remaining = await until(b, (s) => s.players.length === 1);
      assert.equal(remaining.players[0].gold, 150);
      assert.equal(remaining.builds[0].owner, b.hello.id);
      b.write({ op: "leave" });
    }
    // Both clients inspect the same level-two trap before either receives
    // the other's upgrade. Only one purchase can consume the shared purse.
    {
      const a = await connect(null, { goldMode: "shared", load: { hero: 0 } });
      const b = await connect(a.hello.code, { load: { hero: 2 } });
      a.write({ op: "place", type: 13, x: 0, z: 0 });
      const { id } = (await until(b, (s) => s.builds.length === 1)).builds[0];
      a.write({ op: "upgrade", id, fromLevel: 1 });
      await Promise.all(
        [a, b].map((c) => until(c, (s) => s.builds[0]?.level === 2)),
      );
      for (const client of [a, b])
        client.write({
          op: "upgrade",
          id,
          fromLevel: 2,
          fromBranch: 0,
          branch: 3,
        });
      const both = await Promise.all(
        [a, b].map((c) => until(c, (s) => s.builds[0]?.level >= 3)),
      );
      for (const state of both) {
        assert.equal(state.gold, 85);
        assert.equal(state.builds[0].branch, 3);
        assert.equal(state.builds[0].level, 3);
      }
      b.write({ op: "retrain", id, fromLevel: 3, fromBranch: 3, branch: 2 });
      const switched = await until(a, (s) => s.builds[0]?.branch === 2);
      assert.equal(switched.gold, 72);
      assert.equal(switched.builds[0].level, 3);
      a.write({ op: "leave" });
      b.write({ op: "leave" });
    }
    const watch = await connect(null, { night: true, map: 7, mode: 2, load });
    const visitors = [watch];
    for (let i = 0; i < 3; i++)
      visitors.push(
        await connect(watch.hello.code, {
          campaign: Array(8).fill(7),
          load: { ...load, hero: i },
        }),
      );
    const lobbyNight = await until(watch, (s) => s.players.length === 4);
    assert.equal(lobbyNight.night.stage, 0);
    assert.deepEqual(
      lobbyNight.players.map((p) => p.gold),
      [70, 70, 70, 70],
    );
    assert.equal(lobbyNight.campaign, null);
    assert.equal(lobbyNight.map, 0);
    assert.ok(
      lobbyNight.players.every(
        (p) =>
          p.level === 1 &&
          !p.art &&
          !p.rune &&
          !p.setCode &&
          p.spec === 0 &&
          p.picks.length === 0,
      ),
    );
    visitors[1].write({ op: "loadout", load });
    for (const client of visitors) client.write({ op: "ready" });
    const firstNight = await until(watch, (s) => s.phase === "Battle");
    assert.equal(firstNight.players[1].hero, 0);
    assert.equal(firstNight.players[1].level, 1);
    for (const client of visitors) client.write({ op: "leave" });
    const summoner = await connect(null, {
        load: { hero: 4, level: 14, art: 2, rune: 3, setCode: 170 },
      }),
      brewer = await connect(summoner.hello.code, { load: { hero: 5 } }),
      twin = await connect(summoner.hello.code, { load: { hero: 4 } }),
      archer = await connect(summoner.hello.code, { load: { hero: 0 } });
    const party = [summoner, brewer, twin, archer];
    const lobby = await until(brewer, (s) => s.players.length === 4);
    assert.deepEqual(
      lobby.players.map((p) => p.hero),
      [4, 5, 4, 0],
    );
    for (const peer of party) peer.write({ op: "ready" });
    await until(summoner, (s) => s.phase === "Battle");
    summoner.write({ op: "art" });
    summoner.write({ op: "burst" });
    brewer.write({ op: "burst" });
    const fight = await until(
      archer,
      (s) => s.players[0].legion && s.players[1].skill > 0,
    );
    assert.equal(fight.players[0].legion.length, 3);
    assert.equal(fight.players[0].rune, 3);
    assert.deepEqual(fight.players[0].sets, [0, 0, 4, 0]);
    assert.ok(fight.players[0].overdrive > 0);
    assert.equal(fight.players[2].setCode, undefined);
    assert.equal(fight.players[0].art, 2);
    assert.ok(fight.players[0].artTime > 0);
    assert.equal(fight.players[2].legion, undefined);
    for (const peer of party) peer.write({ op: "leave" });
    const leader = await connect(null, { map: 1, campaign: [1] }),
      visitor = await connect(leader.hello.code, {
        freePlay: true,
        map: 5,
        campaign: Array(8).fill(7),
      });
    const campaign = await until(visitor, (s) => s.players.length === 2);
    assert.equal(campaign.map, 1);
    assert.deepEqual(
      campaign.players.map((p) => p.cleared),
      [1, 0],
    );
    assert.deepEqual(campaign.campaign, [1, 0, 0, 0, 0, 0, 0, 0]);
    leader.write({ op: "travel", map: 5, mode: 0, freePlay: true });
    leader.write({ op: "ready" });
    assert.equal((await until(visitor, (s) => s.players[0].ready)).map, 1);
    leader.write({ op: "travel", map: 0, mode: 2 });
    await until(visitor, (s) => s.map === 0 && s.mode === 2);
    for (const peer of [leader, visitor]) peer.write({ op: "leave" });
    const west = await connect(null, {
        map: 6,
        freePlay: true,
        goldMode: "shared",
      }),
      east = await connect(west.hello.code);
    west.write({ op: "warp", side: 0 });
    east.write({ op: "warp", side: 1 });
    west.write({ op: "place", type: 0, x: -25, z: 0 });
    const state = await until(
      east,
      (s) =>
        s.builds.length === 1 &&
        s.players[0].x === -16 &&
        s.players[1].x === 16,
    );
    assert.equal(state.builds[0].x, -25);
    for (const peer of [east, west]) peer.write({ op: "ready" });
    const both = await until(west, (s) => s.gold === 160);
    assert.deepEqual(both.beacons, [1.5, 1.5]);
    west.write({ op: "warp", side: 1 });
    const jumped = await until(east, (s) => s.players[0].x === 16);
    assert.ok(jumped.players[0].warp > 5 && jumped.players[0].warp <= 6);
    for (const peer of [east, west]) peer.write({ op: "leave" });
    const first = await connect(null, {
      freePlay: true,
      reconnect: true,
      load: { hero: 2, level: 6, setCode: 5 },
      map: 2,
    });
    const { code: roomCode, id, resume } = first.hello;
    first.write({ op: "place", type: 7, x: 3, z: 3 });
    await until(first, (s) => s.builds.length);
    first.terminate();
    await once(first, "close");
    assert.equal(
      (await connect(roomCode, { resume: "invalid" })).hello.error,
      "Session expired",
    );
    const resumed = await connect(roomCode, { resume });
    assert.equal(resumed.hello.id, id);
    const match = await until(resumed, (s) => s.builds.length);
    assert.equal(match.map, 2);
    assert.equal(match.players[0].hero, 2);
    assert.deepEqual(match.players[0].sets, [0, 2, 0, 0]);
    assert.equal(match.players.length, 1);
    assert.equal(match.builds[0].owner, id);
    // A page reload can establish the replacement socket before the old TCP connection closes.
    resumed.write({ op: "input", x: 1, z: 0, seq: 7 });
    resumed.write({ op: "input", x: -1, z: 0, seq: 6 });
    resumed.write({ op: "input", x: -1, z: 0, seq: 7.5 });
    const moved = await until(resumed, (s) => s.players[0].ack);
    assert.equal(moved.players[0].ack[0], 7);
    assert.ok(moved.players[0].ack[1] > 0);
    assert.ok(moved.players[0].x > match.players[0].x);
    const closed = once(resumed, "close");
    const replacement = await connect(roomCode, { resume });
    assert.equal((await closed)[0], 4001);
    assert.equal(replacement.hello.id, id);
    const next = await until(replacement, (s) => s.players.length === 1);
    assert.equal(next.builds[0].owner, id);
    assert.equal(next.players[0].ack, undefined);
    replacement.write({ op: "input", x: 0, z: 0, seq: 1 });
    const reset = await until(replacement, (s) => s.players[0].ack);
    assert.equal(reset.players[0].ack[0], 1);
    replacement.write({ op: "ready" });
    const started = await until(
      replacement,
      (s) => s.phase === "Battle" && s.enemies.length,
    );
    assert.equal(started.players[0].x, next.players[0].x);
    replacement.write({ op: "leave" });
    const captain = await connect();
    const departing = await connect(captain.hello.code, { reconnect: true });
    captain.write({ op: "ready" });
    await until(departing, (s) => s.players[0].ready);
    departing.write({ op: "leave" });
    const solo = await until(captain, (s) => s.players.length === 1);
    assert.equal(solo.phase, "Battle");
    captain.write({ op: "leave" });
    const host = await connect(null, { goldMode: "shared" }),
      code = host.hello.code;
    const peers = await Promise.all([
      connect(code),
      connect(code),
      connect(code),
    ]);
    assert.equal((await connect(code)).hello.error, "Room full");
    host.write({ op: "place", x: 0, z: -6, type: 14 });
    for (let c of peers) c.write({ op: "ready" });
    let s = await until(
      host,
      (s) => s.players.filter((p) => p.ready).length === 3 && s.builds.length,
    );
    assert.equal(s.phase, "Build");
    assert.equal(s.gold, 25);
    assert.deepEqual(s.builds[0].pet, { x: 0, z: -6 });
    peers[1].write({ op: "priority", id: s.builds[0].id, mode: 2 });
    await until(host, (state) => state.builds[0]?.priority === 2);
    host.write({ op: "ready" });
    host.write({ op: "input", x: 1, z: 0, fire: true, auto: true });
    s = await until(peers[0], (s) => s.enemies.length);
    assert.equal(s.phase, "Battle");
    assert.ok(s.players[0].x > -2);
    // Same tick must describe the same world on every client, including a slow reader.
    const frames = new Map();
    await new Promise((resolve) => {
      const sockets = [host, ...peers];
      for (const [index, c] of sockets.entries())
        c.on("message", (raw) => {
          const { frame, tick } = JSON.parse(raw);
          if (!frame || !(unpack(frame).builds[0]?.pet?.z < -6)) return;
          setTimeout(() => {
            if (!frames.has(tick)) frames.set(tick, []);
            const group = frames.get(tick);
            group.push(frame);
            if (group.length === 4) resolve();
          }, [0, 25, 50, 80][index]);
        });
    });
    const synced = [...frames.values()].find((arr) => arr.length === 4);
    for (const frame of synced) assert.deepEqual(frame, synced[0]);
    assert.equal(unpack(synced[0]).builds[0].priority, 2);
    assert.ok(unpack(synced[0]).builds[0].target);
    host.close();
    await until(peers[2], (s) => s.players.length === 3);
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
