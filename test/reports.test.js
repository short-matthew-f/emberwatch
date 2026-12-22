import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { WebSocket } from "ws";
import { fresh, join, act, tick } from "../public/game.js";
import {
  startReport,
  finishReport,
  stats,
  buildIssue,
} from "../public/playtest.js";

const key = randomBytes(32).toString("hex");
async function server(t, enabled = true, path = ":memory:") {
  const child = spawn(process.execPath, ["server.js"], {
    env: {
      ...process.env,
      PORT: "0",
      HOST: "127.0.0.1",
      REPORT_TOKEN: enabled ? key : "",
      REPORT_DB: path,
    },
  });
  t.after(() => child.kill());
  const port = parseInt((await once(child.stdout, "data"))[0]);
  const url = "http://127.0.0.1:" + port;
  const status = async () =>
    (await (await fetch(url + "/api/reporting")).json()).available;
  for (let i = 0; enabled && i < 100 && !(await status()); i++) await delay(25);
  assert.equal(await status(), enabled);
  return url;
}
const read = async (url, filter = "") => {
  const response = await fetch(url + "/api/reports" + filter, {
    headers: { Authorization: "Bearer " + key },
  });
  assert.equal(response.status, 200);
  return response.json();
};
function run() {
  const s = fresh(0, 0, [], 0);
  join(s, 1, "PrivateName", { hero: 0 });
  let report;
  startReport(s, (r) => {
    report = r;
  });
  act(s, s.players[0], { op: "place", type: 0, x: 0, z: 0 });
  buildIssue(s, 0, "failed");
  buildIssue(s, 0, "canceled");
  act(s, s.players[0], { op: "ready" });
  act(s, s.players[0], { op: "burst" });
  for (let i = 0; i < 4000 && s.phase === "Battle"; i++)
    tick(s, { 1: { auto: true, fire: true } }, 0.05);
  if (s.phase === "Build") finishReport(s, "left");
  assert.equal(stats(s), undefined);
  assert.equal(report.waves.length, 1);
  assert.ok(report.waves[0].seconds >= 60);
  assert.equal(report.towers[0].placed, 1);
  assert.equal(report.towers[0].cost, 35);
  assert.equal(report.spent, 35);
  assert.ok(report.towers[0].damage > 0);
  assert.ok(report.heroes[0].damage > 0);
  assert.equal(report.heroes[0].burst, 1);
  assert.ok(!JSON.stringify(report).includes("PrivateName"));
  return report;
}
test("Without a reader key no reporting route accepts data", async (t) => {
  const url = await server(t, false);
  assert.equal(
    (await fetch(url + "/api/solo-report", { method: "POST" })).status,
    503,
  );
  assert.equal((await fetch(url + "/api/reports")).status, 503);
});
test("Strict report schema, private summaries and source filters", async (t) => {
  const url = await server(t);
  const report = run();
  for (const authorization of [
    "",
    "Bearer " + key.slice(1),
    "Bearer " + key.split("").reverse().join(""),
  ]) {
    assert.equal(
      (
        await fetch(url + "/api/reports?key=" + key, {
          headers: { authorization },
        })
      ).status,
      401,
    );
  }
  const send = (m, site = "same-origin") =>
    fetch(url + "/api/solo-report", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Playtest": "opted-in",
        "Sec-Fetch-Site": site,
      },
      body: JSON.stringify(m),
    });
  for (const bad of [
    { name: "Alice" },
    { party: 2 },
    { map: "0" },
    { heroes: [null] },
    { drops: 1 },
    { towers: [{ ...report.towers[0], x: 2 }] },
    { waves: [{ ...report.waves[0], room: "ABC" }] },
  ]) {
    assert.equal((await send({ ...report, ...bad })).status, 400);
  }
  assert.equal((await send(report, "cross-site")).status, 403);
  assert.equal((await send({ data: "x".repeat(20000) })).status, 413);
  assert.equal((await send(report)).status, 204);
  assert.equal((await read(url, "?source=online")).totals.matches, 0);
  const summary = await read(url, "?source=solo&map=0&party=1");
  assert.equal(summary.totals.matches, 1);
  assert.equal(summary.towers[0].failed, 1);
  assert.equal(summary.towers[0].canceled, 1);
  assert.equal(summary.waves[0].defense, report.waves[0].defense);
  assert.equal((await read(url, "?build=" + summary.build)).totals.matches, 1);
  assert.equal((await read(url, "?map=2")).totals.matches, 0);
});
test(
  "Online reporting requires every seat, respects withdrawal and reports only once",
  { timeout: 20000 },
  async (t) => {
    const url = await server(t);
    async function open(reports, code) {
      const socket = new WebSocket(url.replace("http", "ws"));
      t.after(() => socket.terminate());
      await once(socket, "open");
      const send = (data) => socket.send(JSON.stringify(data));
      send({ op: "join", reports, code, name: "DoNotStore" });
      const info = JSON.parse((await once(socket, "message"))[0]);
      return {
        send,
        code: info.code,
        async leave() {
          send({ op: "leave" });
          await once(socket, "close");
        },
      };
    }
    for (const scenario of ["default", "mixed", "withdraw", "yes"]) {
      const host = await open(scenario === "default" ? undefined : true);
      const guest = await open(scenario !== "mixed", host.code);
      host.send({ op: "place", type: 0, x: 0, z: 0 });
      guest.send({ op: "buildIssue", type: 1, kind: "canceled" });
      for (const c of [host, guest]) c.send({ op: "ready" });
      await delay(800);
      if (scenario === "withdraw") {
        guest.send({ op: "reports", enabled: false });
        guest.send({ op: "reports", enabled: true });
      }
      await guest.leave();
      await host.leave();
      await delay(80);
      const summary = await read(url, "?source=online");
      assert.equal(
        summary.totals.matches,
        Number(scenario === "yes"),
        scenario,
      );
      if (scenario === "yes") {
        assert.equal(summary.totals.left, 1);
        assert.equal(summary.totals.spent, 35);
        assert.equal(summary.waves[0].clears, 0);
        assert.equal(
          summary.towers.find((v) => v.name === "Volley Platform").canceled,
          1,
        );
        assert.ok(!JSON.stringify(summary).includes("DoNotStore"));
      }
    }
  },
);

test("One enemy striking the base repeatedly counts once per wave", () => {
  const s = fresh();
  join(s, 1, "Test");
  let match;
  startReport(s, (m) => (match = m));
  act(s, s.players[0], { op: "ready" });
  for (let i = 0; i < 10; i++) tick(s, {}, 0.05);
  assert.equal(s.enemies.length, 1);
  const enemy = s.enemies[0];
  s.left = 0;
  Object.assign(enemy, { x: 0, z: 9.25, hp: 10000, max: 10000, cd: 0 });
  Object.assign(s.players[0], { x: 0, z: -8 });
  for (let i = 0; i < 60; i++) tick(s, {}, 0.05);
  finishReport(s, "left");
  assert.deepEqual(match.waves[0].breaches, [0, 1, 0]);
  assert.ok(match.waves[0].losses[1] > 15);
});

test("Repeated dashboard reads and new writes survive pruning at the report cap", async (t) => {
  const { DatabaseSync } = await import("node:sqlite");
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const path = join(mkdtempSync(join(tmpdir(), "ew-retention-")), "test.db");
  const db = new DatabaseSync(path);
  t.after(() => db.close());
  db.exec(
    `CREATE TABLE matches(id INTEGER PRIMARY KEY,day INTEGER,build TEXT,source TEXT,data TEXT)`,
  );
  const today = Math.floor(Date.now() / 86400000);
  const report = run();
  report.waves = Array.from({ length: 8 }, (_, i) => ({
    ...report.waves[0],
    wave: i + 1,
    cleared: true,
  }));
  report.result = "victory";
  db.prepare(
    `WITH RECURSIVE n(v) AS (SELECT 1 UNION ALL SELECT v+1 FROM n WHERE v<5001)
   INSERT INTO matches SELECT v, ?, 'test','solo',? FROM n`,
  ).run(today, JSON.stringify(report));
  db.prepare("INSERT INTO matches(day) VALUES(?)").run(today - 30);
  const url = await server(t, true, path);
  const row = db
    .prepare(
      "SELECT min(id) AS earliest,max(id) AS latest, count(*) AS n FROM matches",
    )
    .get();
  assert.deepEqual({ ...row }, { earliest: 3, latest: 5001, n: 4999 });
  for (let i = 0; i < 5; i++) {
    const summary = await read(url);
    assert.equal(summary.totals.matches, row.n);
    assert.equal(summary.waves.length, 8);
    assert.equal(summary.waves[7].clears, row.n);
  }
  const response = await fetch(url + "/api/solo-report", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Playtest": "opted-in" },
    body: JSON.stringify(report),
  });
  assert.equal(response.status, 204);
  assert.equal((await read(url)).totals.matches, 5000);
});
