import assert from "node:assert/strict";
import test from "node:test";
import { maps, profile, heroes } from "../public/campaign.js";
import {
  act,
  fresh,
  join,
  tick,
  nightRun,
  objectiveFor,
  spot,
  roadTime,
  forecast,
} from "../public/game.js";
import {
  diversionOpen,
  windowSeconds,
  passFork,
  approachingFork,
} from "../public/diversions.js";
import { inBasin, inland, onShelf } from "../public/terrain.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { pack, unpack } from "../public/net.js";
import { gateDetail } from "../public/gates.js";

function room(id, players = 1) {
  const s = fresh(id);
  for (let i = 0; i < players; i++) join(s, i + 1, "P" + i);
  return s;
}
const order = (s, extra = {}) => ({
  op: "divert",
  wave: s.wave,
  map: s.map,
  phase: s.phase,
  ...extra,
});
const ready = (s) => s.players.forEach((p) => act(s, p, { op: "ready" }));
const snapshot = (s) => unpack(JSON.parse(pack(s)));
for (const id of [2, 3]) {
  const map = maps[id],
    d = map.diversion;
  test(
    d.name +
      " has a longer inland route and never adds a gate or a new objective",
    () => {
      const s = room(id);
      assert.equal(map.paths.length, id === 2 ? 5 : 4);
      assert.equal(d.route, map.paths.length);
      assert.deepEqual(
        d.path.slice(0, d.fork + 1),
        map.paths[1].slice(0, d.fork + 1),
      );
      assert.equal(objectiveFor(s, { route: d.route }), map.core);
      assert.ok(roadTime(s, d.route) - roadTime(s, 1) > 8);
      assert.equal(spot(s, d), false);
      for (let i = 1; i < d.path.length; i++) {
        const [x, z] = d.path[i - 1],
          [a, b] = d.path[i];
        assert.ok(map.remaining[d.route][i] < map.remaining[d.route][i - 1]);
        for (let j = 0; j <= 20; j++) {
          const u = x + ((a - x) * j) / 20,
            v = z + ((b - z) * j) / 20;
          assert.ok(
            inland(map, u, v) &&
              !inBasin(map, u, v, 0.75) &&
              !onShelf(map, u, v, 0.75),
          );
        }
      }
      const plan = forecast(s);
      act(s, s.players[0], order(s, { auto: true }));
      assert.deepEqual(forecast(s), plan);
      assert.match(gateDetail(s, 1), /longer/);
    },
  );
  test(
    d.name +
      " waits for a real arrival and commits the whole route across snapshot and timeout",
    () => {
      const s = room(id, 4);
      const [p, q] = s.players;
      ready(s);
      const arm = order(s);
      const gold = s.gold;
      act(s, p, arm);
      act(s, q, arm);
      assert.equal(s.gold, gold);
      assert.equal(s.diversion.until, 0);
      for (let n = 0; n < 400 && !s.diversion.count; n++) tick(s, {}, 0.05);
      const e = s.enemies.find((e) => e.route === d.route);
      assert.ok(e);
      assert.ok(s.time > 1);
      const until = s.diversion.until;
      assert.equal(until, s.time + windowSeconds);
      const remote = snapshot(s);
      assert.equal(remote.diversion.count, s.diversion.count);
      assert.equal(
        remote.enemies.find((unit) => unit.id === e.id).route,
        d.route,
      );
      assert.ok(
        Math.abs(remote.diversion.until - remote.time - windowSeconds) < 0.001,
      );
      assert.ok(diversionOpen(remote));
      e.stun = 11;
      for (let i = 0; i < 200; i++) tick(s, {}, 0.05);
      act(s, q, arm);
      assert.equal(s.diversion.until, until);
      assert.ok(!diversionOpen(s) && !diversionOpen(snapshot(s)));
      assert.equal(e.route, d.route);
      const later = { index: d.fork, lane: 1, route: 1, type: 0 };
      passFork(s, map, later);
      assert.equal(later.route, 1);
      s.left = 0;
      s.enemies = [e];
      e.stun = 0;
      for (let i = 0; i < 1600 && s.hp === 1000; i++) tick(s, {}, 0.05);
      assert.ok(s.round.breaches[1] > 0);
      e.hp = 0;
      tick(s, {}, 0.05);
      assert.equal(s.phase, "Build");
      assert.equal(s.diversion, null);
      assert.ok(s.hp < 1000);
      assert.equal(s.ward, 850);
    },
  );
  test(
    d.name +
      " preserves siege, boss, flyer, side traffic and troops beyond the fork",
    () => {
      const s = room(id);
      ready(s);
      act(s, s.players[0], order(s));
      for (const changes of [
        { type: 3 },
        { type: 7 },
        { type: 8, siege: true },
        { type: 8, rune: {} },
        { route: 2 },
        { index: d.fork + 1 },
      ]) {
        const e = { route: 1, type: 0, index: d.fork, ...changes };
        passFork(s, map, e);
        assert.notEqual(e.route, d.route);
      }
      assert.ok(s.diversion.armed);
      assert.equal(s.diversion.count, 0);
    },
  );
  test(
    d.name +
      " can run unattended over multiple waves and restores the build choice only",
    () => {
      const s = room(id),
        p = s.players[0];
      const enable = order(s, { auto: true });
      act(s, p, enable);
      const load = restoreCheckpoint(
        checkpoint(s),
        maps.map(() => 7),
        heroes.map(() => profile()),
      );
      assert.ok(load.diversion.auto);
      assert.deepEqual(snapshot(s).diversion, load.diversion);
      ready(s);
      assert.ok(act(s, p, enable));
      s.left = 0;
      tick(s, {}, 0.05);
      assert.ok(s.diversion.auto && s.diversion.armed);
      assert.equal(s.wave, 2);
      assert.ok(act(s, p, { ...enable, auto: false }));
      act(s, p, order(s, { auto: false }));
      assert.equal(s.diversion, null);
    },
  );
}
test("Invalid orders cannot activate works or carry charges to a different map", () => {
  const s = room(2),
    p = s.players[0];
  for (const a of [
    { auto: 1 },
    { auto: true, map: 3 },
    { phase: "Battle" },
    { wave: 2 },
  ]) {
    assert.ok(act(s, p, order(s, a)));
    assert.equal(s.diversion, null);
  }
  p.offline = true;
  assert.ok(act(s, p, order(s, { auto: true })));
  p.offline = false;
  act(s, p, order(s, { auto: true }));
  act(s, p, { op: "travel", map: 0 });
  assert.equal(s.diversion, null);
  assert.ok(act(s, p, order(s, { auto: true })));
});
test("Game Night snapshots keep switch state separate from draft picks and input acknowledgements", () => {
  const s = nightRun(9, 1);
  join(s, 1, "A", { hero: 0 });
  act(s, s.players[0], order(s, { auto: true }));
  const remote = unpack(JSON.parse(pack(s, { 1: { seq: 1, firstTick: 3 } })));
  assert.deepEqual(remote.players[0].ack, [1, 3]);
  assert.deepEqual(remote.players[0].picks, []);
  assert.equal(remote.night.stage, 1);
  assert.ok(remote.diversion.auto);
});

test("Arming mid-column sends only the enemies still approaching the fork", () => {
  const s = room(2),
    m = maps[2];
  ready(s);
  let first;
  for (let n = 0; n < 100 && !first; n++) {
    tick(s, {}, 0.05);
    first = s.enemies.find((e) => approachingFork(m, e));
  }
  assert.ok(first);
  const approaching = () =>
    approachingFork(
      m,
      snapshot(s).enemies.find((e) => e.id === first.id),
    );
  assert.ok(approaching());
  for (let n = 0; n < 200 && first.index <= m.diversion.fork; n++)
    tick(s, {}, 0.05);
  assert.ok(!approaching());
  act(s, s.players[0], order(s));
  for (let n = 0; n < 200 && !s.diversion.count; n++) tick(s, {}, 0.05);
  assert.ok(s.diversion.count);
  assert.equal(first.route, 1);
});
