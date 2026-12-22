// Play through a real wave and deliberately disconnect before acknowledging
// the drop. Keep this separate from the fast simulation tests.
import { WebSocket } from "ws";
import { once } from "node:events";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { test } from "node:test";

test(
  "reward survives interrupted delivery and stops after acknowledgment",
  { timeout: 110000 },
  async (t) => {
    const server = spawn(process.execPath, ["server.js"], {
      env: { ...process.env, PORT: "0" },
    });
    t.after(() => server.kill());
    const port = parseInt((await once(server.stdout, "data"))[0]);

    async function join(data = {}) {
      const c = new WebSocket("ws://127.0.0.1:" + port + "/road");
      t.after(() => c.terminate());
      c.write = (payload) =>
        c.send(JSON.stringify({ road: "keep", ...payload }));
      const packets = [];
      c.on("message", (raw) => packets.push(JSON.parse(raw)));
      c.read = async (pred) => {
        while (!packets.some(pred)) await once(c, "message");
        return packets.find(pred);
      };
      c.receivedDrop = () => packets.some((m) => m.reward);
      await once(c, "open");
      c.write({
        op: "join",
        kind: "story",
        tier: 0,
        seed: 305,
        load: { hero: 0 },
        ...data,
      });
      c.hello = await c.read((m) => m.id);
      return c;
    }

    const a = await join();
    const { code, token } = a.hello;
    a.write({ op: "begin" });
    for (const [x, z] of [
      [0, 2.4],
      [2.2, 3.4],
      [-2.2, 3.4],
    ])
      a.write({ op: "place", type: 0, x, z });
    a.write({ op: "ready" });
    const auto = setInterval(() => {
      if (a.readyState === 1) a.write({ op: "input", fire: true, auto: true });
    }, 300);
    t.after(() => clearInterval(auto));
    const first = await a.read((m) => m.reward);
    clearInterval(auto);
    assert.equal(first.reward.road, "keep");
    assert.equal(first.reward.drop.xp, 30);
    assert.ok(first.reward.token);
    a.write({ op: "claim", token: "stale" });
    a.close();
    await once(a, "close");

    const b = await join({ code, token });
    const second = await b.read((m) => m.reward);
    assert.deepEqual(second, first);
    b.write({ op: "claim", token: first.reward.token });
    b.close();
    await once(b, "close");

    const c = await join({ code, token });
    // Wait for the next idle snapshot, past delivery of any queued drop.
    const { frame } = await c.read((m) => m.frame);
    assert.equal(frame.wave, 2);
    await c.read((m) => m.delta);
    assert.equal(c.receivedDrop(), false);
    c.write({ op: "leave" });
  },
);
