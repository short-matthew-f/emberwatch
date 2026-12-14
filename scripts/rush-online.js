// Play the opening wave through a local server. Verify that disconnecting
// between the Rush vote and the last Ready cannot start the next wave.
import { WebSocket } from "ws";
import { once } from "node:events";
import { spawn } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
import { unpack } from "../public/net.js";

test(
  "Four real clients vote, resume an offline seat and start the same Rush",
  { timeout: 110000 },
  async (t) => {
    const server = spawn(process.execPath, ["server.js"], {
      env: { ...process.env, PORT: "0" },
    });
    t.after(() => server.kill());
    const port = parseInt((await once(server.stdout, "data"))[0]);
    async function connect(options = {}) {
      const socket = new WebSocket("ws://127.0.0.1:" + port);
      t.after(() => socket.terminate());
      const send = (o) => socket.send(JSON.stringify(o));
      let info, state;
      socket.on("message", (raw) => {
        const msg = JSON.parse(raw);
        if (msg.id) info = msg;
        if (msg.frame) state = unpack(msg.frame);
      });
      await once(socket, "open");
      send({ op: "join", reconnect: true, ...options });
      while (!info) await once(socket, "message");
      return {
        send,
        info,
        socket,
        async wait(predicate) {
          while (!state || !predicate(state)) await once(socket, "message");
          return state;
        },
      };
    }
    const host = await connect();
    const { code } = host.info;
    for (const [x, z] of [
      [0, 2.4],
      [2.2, 3.4],
      [-2.2, 3.4],
    ])
      host.send({ op: "place", type: 0, x, z });
    const ready = { op: "ready" };
    host.send(ready);
    host.send({ op: "input", auto: true, fire: true });
    await host.wait((s) => s.wave === 2);
    const clients = [
      host,
      await connect({ code }),
      await connect({ code }),
      await connect({ code }),
    ];
    const vote = { op: "rush", map: 0, wave: 2, yes: true };
    for (const c of clients) c.send(vote);
    const voted = await host.wait(
      (s) => s.players.length === 4 && s.players.every((p) => p.rushVote),
    );
    assert.equal(voted.phase, "Build");
    const last = clients.pop();
    last.send(ready);
    await host.wait((s) => s.players[3].ready);
    last.socket.close();
    const offline = await host.wait((s) => s.players[3].offline);
    assert.equal(offline.players[3].rushVote, false);
    for (const c of clients) c.send(ready);
    const waiting = await host.wait(
      (s) => s.players.filter((p) => p.ready).length === 3,
    );
    assert.equal(waiting.phase, "Build");
    const resumed = await connect({ code, resume: last.info.resume });
    clients.push(resumed);
    resumed.send(vote);
    resumed.send(ready);
    for (const c of clients) {
      const frame = await c.wait((s) => s.phase === "Battle" && s.wave === 2);
      assert.equal(frame.rush, 1);
      assert.ok(
        frame.players.every((p) => !p.ready && !p.rushVote && !p.offline),
      );
    }
  },
);
