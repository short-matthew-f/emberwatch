import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { roadConnection, stepRoads } from "../road-room.js";
import {
  roads,
  catalog,
  progress,
  openRoad,
  forks,
  offersFor,
  card,
  schedule,
} from "../public/realm-data.js";
import {
  createQuest,
  choices,
  recruit,
  command,
  advance,
  restoreState,
  encodeState,
  vote,
  pendingDraft,
} from "../public/quest.js";
import { changes, patchFrame } from "../public/road-wire.js";
import { forecast } from "../public/game.js";
import { battlefields } from "../public/campaign.js";
const copy = (v) => JSON.parse(JSON.stringify(v));
test("17 campaign stops cover each road exactly once and preserve classic progress", () => {
  const ids = roads.flatMap((r) => r.options);
  assert.equal(roads.length, 17);
  assert.equal(ids.length, 26);
  assert.deepEqual(new Set(ids), new Set(catalog.keys()));
  const marks = {};
  for (const [i, stop] of roads.entries()) {
    assert.equal(progress(marks), i);
    for (const id of stop.options) {
      assert(openRoad(marks, [], id));
      assert(!openRoad(marks, [], id, 1));
    }
    marks[stop.options[0]] = 1;
    assert(openRoad(marks, [], stop.options[0], 2));
  }
  assert.equal(progress(marks), 17);
  assert.equal(progress({}, [1, 1]), 4);
  assert(!openRoad({}, [], "bastion"));
});
test("All 26 boards can host a party, forecast, start, and rehydrate an ordered delta", () => {
  for (const id of catalog.keys()) {
    const s = createQuest({ id, online: true });
    for (let i = 1; i <= 4; i++) recruit(s, i, "Hero", { hero: i });
    assert.equal(recruit(s, 5, "Extra", { hero: 0 }), undefined);
    assert.equal(
      s.gold,
      s.players.reduce((n, p) => n + p.gold, 0),
    );
    assert(forecast(s).total > 0);
    const a = copy(encodeState(s));
    for (const p of s.players) command(s, p, { op: "ready" });
    for (let i = 0; i < 70; i++) advance(s, {});
    assert.equal(s.phase, "Battle", id);
    const b = copy(encodeState(s));
    const frame = patchFrame(a, changes(a, b));
    assert.deepEqual(frame, b);
    const local = restoreState(frame);
    assert.equal(local.map, s.map);
    if (id === "market") assert.equal(typeof local.board.plan, "function");
  }
});
test("Long Night drafts have three distinct choices and no duplicate ownership", () => {
  for (let seed = 0; seed < 60; seed++) {
    for (let stage = 0; stage < 5; stage++) {
      const pool = forks(seed, stage);
      assert.deepEqual(pool, forks(seed, stage));
      assert.equal(new Set(pool.map((o) => o.id)).size, 3);
      for (const { id } of pool)
        assert(roads.some((v) => v.region === stage && v.options.includes(id)));
    }
    for (let hero = 0; hero < 6; hero++) {
      const p = { hero, cards: [] };
      for (let n = 0; n < 10; n++) {
        const picks = offersFor(seed, p);
        assert.equal(new Set(picks).size, 3);
        for (const pick of picks) {
          assert(!p.cards.includes(pick));
          assert(card(hero, pick));
        }
        p.cards.push(picks[n % 3]);
      }
    }
  }
  for (const id of ["hill", "glass", "palace"])
    assert.deepEqual(schedule(id), [1, 4, 5, 6, 7, 8]);
});
test("One shared retry carries the draft and the vote is settled by the first tied seat", () => {
  const id = forks(29, 0)[0].id;
  const s = createQuest({ id, kind: "long", online: true, seed: 29 });
  const team = [0, 1, 2, 3].map((i) =>
    recruit(s, i + 1, "P" + i, {
      hero: i,
      level: 30,
      stats: [100, 100, 100, 100, 100],
    }),
  );
  for (const p of team) {
    assert(pendingDraft(s, p));
    assert.equal(command(s, p, { op: "ready" }), "Choose your reward");
    assert.equal(command(s, p, { op: "pick", index: 0 }), undefined);
    assert(p.level < 10);
    command(s, p, { op: "ready" });
  }
  for (const site of battlefields[s.map].sites) s[site.key] = 0;
  advance(s, {});
  assert.equal(s.phase, "Defeat");
  assert(command(s, team[1], { op: "retry" }));
  command(s, team[0], { op: "retry" });
  assert(s.realm.used);
  assert(s.players.every((p) => !p.ready && p.cards.length === 1));
  for (const p of s.players) command(s, p, { op: "ready" });
  for (const site of battlefields[s.map].sites) s[site.key] = 0;
  advance(s, {});
  assert(!s.realm.retry);
  s.phase = "Victory";
  for (let i = 0; i < 3; i++)
    assert.equal(vote(s, s.players[i], i ? 0 : 1), undefined);
  assert.equal(vote(s, s.players[3], 1), choices(s.realm)[1].id);
});
test("Shortened runs still trigger both delayed changes and the mid-battle draft", () => {
  let seed = 0;
  while (!forks(seed, 3).find((v) => v.id === "hill")) seed++;
  const s = createQuest({
    id: "hill",
    kind: "long",
    seed,
    stage: 3,
    relics: [0, 0, 4],
  });
  assert.deepEqual(s.realm.relics, [0, 4]);
  const p = recruit(s, 1, "Hero", { hero: 0 }, [0, 1, 2, 3, 4, 5]);
  command(s, p, { op: "operate" });
  for (const w of schedule("hill")) {
    assert.equal(s.wave, w);
    if (pendingDraft(s, p))
      assert.equal(command(s, p, { op: "pick", index: 0 }), undefined);
    command(s, p, { op: "ready" });
    for (let i = 0; i < 165; i++) advance(s, {});
    s.left = 0;
    s.enemies = [];
    advance(s, {});
    assert.equal(p.reward, undefined);
  }
  assert.equal(battlefields[s.map].stage, 2);
  assert.equal(s.phase, "Victory");
  assert.equal(p.cards.length, 8);
});
test("Server accepts four clients and restores a seat without exposing its private token", () => {
  class Seat extends EventEmitter {
    readyState = 1;
    bufferedAmount = 0;
    packets = [];
    send(text) {
      this.packets.push(JSON.parse(text));
    }
    close() {
      this.readyState = 3;
      this.emit("close");
    }
    act(a) {
      this.emit("message", JSON.stringify({ road: "market", ...a }));
    }
  }
  const clients = [];
  function open(code, token) {
    const c = new Seat();
    clients.push(c);
    roadConnection(c);
    c.act({
      op: "join",
      code,
      token,
      kind: "story",
      tier: 0,
      seed: 1867,
      load: { hero: 1 },
    });
    return c;
  }
  try {
    const host = open(),
      { code, token } = host.packets[0];
    for (let i = 0; i < 3; i++) open(code);
    const other = clients[2];
    assert(!JSON.stringify(other.packets).includes(token));
    const prior = other.packets[0];
    other.close();
    const replacement = open(code, prior.token);
    assert.equal(replacement.packets[0].id, prior.id);
    replacement.act({ op: "begin" });
    host.act({ op: "ready" });
    assert.equal(host.packets.find((m) => m.frame).frame.realm.lobby, true);
    host.act({ op: "begin" });
    assert.equal(replacement.packets.at(-1).delta.realm.lobby[0], false);
    const late = open(code);
    assert.match(late.packets[0].error, /Construction/);
    for (const c of clients) if (c.readyState === 1) c.act({ op: "ready" });
    stepRoads(2, performance.now(), 2);
    assert.equal(replacement.packets.at(-1).delta.phase[0], "Battle");
  } finally {
    for (const c of clients) if (c.readyState === 1) c.act({ op: "leave" });
  }
});
