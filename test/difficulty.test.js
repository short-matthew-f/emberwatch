import { night } from "../scripts/first-night.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  act,
  join,
  forecast,
  huntTarget,
  objectiveFor,
  tick,
  limit,
  nightRun,
  capacity,
  distance,
} from "../public/game.js";
import {
  budgets,
  huntGold,
  huntRadius,
  huntSlot,
  huntShards,
  variant,
} from "../public/difficulty.js";
import { pack, unpack } from "../public/net.js";
import { profile, heroes, grant, maps } from "../public/campaign.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { battlePlan } from "../public/tactics.js";
const cleared = maps.map(() => 7);
const remote = (s) => unpack(JSON.parse(pack(s)));
function room(map = 0, mode = 0, n = 1, roll = 0) {
  const s = fresh(map, mode, cleared, roll);
  for (let i = 0; i < n; i++) join(s, i + 1, "Guard", { hero: 0 });
  return s;
}
function start(s, wave) {
  s.wave = wave;
  for (const p of s.players) act(s, p, { op: "ready" });
}
function spawn(s, n) {
  s.left = n;
  s.next = 0;
  s.enemies = [];
  tick(s, {}, 0.05);
  return s.enemies[0];
}
test("Travel, capacity and checkpoint migration use the chapter's shared budget", () => {
  const s = room(),
    p = s.players[0];
  for (const [map, { gold, cap }] of budgets.entries()) {
    assert.equal(act(s, p, { op: "travel", map }), undefined);
    assert.equal(s.gold, gold);
    assert.equal(limit(remote(s)), cap);
  }
  act(s, p, { op: "travel", map: 0 });
  s.gold = 1000;
  for (let i = 0; i < 10; i++) {
    const result = act(s, p, { op: "place", type: 0, x: i * 2 - 10, z: 0 });
    assert.equal(result, i < 9 ? undefined : "Team defense limit reached");
  }
  const data = JSON.parse(checkpoint(s));
  delete data.roll;
  data.builds.push({ ...data.builds[0], x: 8 });
  const saves = heroes.map(profile);
  const loaded = restoreCheckpoint(JSON.stringify(data), cleared, saves);
  assert.equal(loaded.builds.length, 10);
  assert.equal(limit(loaded), 9);
  assert.equal(
    restoreCheckpoint(checkpoint(loaded), cleared, saves).builds.length,
    10,
  );
  assert.equal(
    act(loaded, loaded.players[0], { op: "place", type: 0, x: 10, z: 0 }),
    "Team defense limit reached",
  );
});
test("Campaign forecasts match live elite counts, hunt gates and destinations across party sizes", () => {
  for (const map of maps.keys())
    for (const mode of [0, 1, 2])
      for (const size of [1, 2, 3, 4])
        for (const wave of [1, 2, 3, 4, 5, 6, 7, 8]) {
          const s = room(map, mode, size, (size + map + wave) % 9);
          s.wave = wave;
          const client = remote(s),
            plan = forecast(client),
            target = huntTarget(client);
          const observed = plan.gates.map(() => [0, 0, 0, 0]);
          start(s, wave);
          let marks = 0;
          for (let n = plan.total; n > 0; n--) {
            const e = spawn(s, n);
            if (e.elite) observed[e.lane][e.elite]++;
            if (e.marked) {
              marks++;
              assert.equal(e.lane, target.lane);
              assert.equal(objectiveFor(s, e), target.goal);
              const echo = remote(s).enemies[0];
              assert.equal(echo.marked, true);
              assert.equal(echo.elite, e.elite);
            }
            if (e.type === 3) assert.ok(!e.elite);
          }
          assert.deepEqual(
            observed,
            plan.gates.map((g) => g.elites),
          );
          assert.equal(marks, +(wave === 3 || wave === 5));
          assert.equal(
            observed.flat().reduce((a, b) => a + b) > 0,
            !!(mode || marks),
          );
        }
});
test("All gates and traits can rotate. Reloading a solo build keeps its contract", () => {
  const gates = new Set(),
    traits = new Set();
  for (let roll = 0; roll < 9; roll++) {
    const s = room(7, 2, 1, roll);
    s.wave = 3;
    gates.add(huntTarget(s).lane);
    traits.add(variant(s));
    const loaded = restoreCheckpoint(
      checkpoint(s),
      cleared,
      heroes.map(profile),
    );
    assert.equal(battlePlan(loaded), battlePlan(s));
    assert.match(battlePlan(s), /Aftershock/);
  }
  assert.equal(gates.size, 3);
  assert.equal(traits.size, 3);
  for (const s of [fresh(1, 1), fresh(1, 2), room(0, 3), nightRun(47)]) {
    s.wave = 3;
    assert.equal(huntTarget(s), null);
    assert.equal(variant(s), 0);
  }
  assert.equal(limit(fresh()), capacity);
});
test("Hunts pay once on clear, including separate shards for every hero. Crossing the line forfeits only the bonus", () => {
  for (const mode of [0, 1, 2])
    for (const success of [false, true]) {
      const s = room(7, mode, 4, 2);
      start(s, 5);
      const e = spawn(s, huntSlot(s)),
        goal = objectiveFor(s, e);
      if (!success) {
        e.x = goal.x;
        e.z = goal.z - huntRadius + 1;
        e.stun = 1;
        tick(s, {}, 0.05);
        assert.equal(remote(s).hunt, -1);
        e.z -= 3;
      }
      e.hp = 0;
      tick(s, {}, 0.05);
      assert.equal(remote(s).hunt, success ? 1 : -1);
      const before = s.gold + s.drops.reduce((total, d) => total + d.value, 0);
      s.left = 0;
      tick(s, {}, 0.05);
      assert.equal(s.phase, "Build");
      assert.equal(s.hunt, 0);
      assert.equal(s.gold, before + 70 + (success ? huntGold : 0));
      for (const p of s.players) {
        const save = profile();
        grant(save, p.reward, 5);
        assert.equal(save.shards, success ? huntShards(mode) : 0);
        assert.ok(!JSON.stringify(save).includes("bounty"));
      }
    }
});
test("Only Nightmare elites leave delayed strikes. Dodging avoids the blast", () => {
  for (const mode of [1, 2]) {
    const s = room(0, mode, 2);
    start(s, 1);
    const e = spawn(s, 5);
    e.hp = 0;
    tick(s, {}, 0.05);
    assert.equal(s.marks.length, mode === 2 ? 1 : 0);
    if (mode === 1) continue;
    const [p, q] = s.players;
    s.next = 100;
    p.x = e.x;
    p.z = e.z;
    for (let i = 0; i < 33; i++) tick(s, {}, 0.05);
    assert.equal(p.hp, p.max);
    tick(s, {}, 0.05);
    assert.equal(p.hp, p.max - 45);
    assert.equal(q.hp, q.max);
  }
});
test("Gale accelerates, Bastion breaks once on approach and Mender heals only after a pause", () => {
  for (const roll of [6, 0, 3]) {
    const s = room(0, 1, 1, roll);
    start(s, 1);
    const e = spawn(s, 5);
    const from = { ...e };
    e.hp = Math.round(e.max * 0.3);
    e.regen = 2;
    tick(s, {}, 0.05);
    if (e.elite === 1) assert.ok(distance(e, from) > e.speed * 0.07);
    if (e.elite === 2) {
      const p = s.players[0];
      p.x = e.x;
      p.z = e.z;
      p.offline = true;
      tick(s, {}, 0.05);
      assert.ok(!e.broken);
      p.offline = false;
      tick(s, {}, 0.05);
      assert.ok(remote(s).enemies[0].broken);
      p.z = 4;
      tick(s, {}, 0.05);
      assert.ok(e.broken);
    }
    if (e.elite === 3) {
      const hp = e.hp;
      for (let i = 0; i < 38; i++) tick(s, {}, 0.05);
      assert.equal(e.hp, hp);
      tick(s, {}, 0.05);
      assert.ok(e.hp > hp);
    }
  }
});
test("Boss health scales up per party member, with lighter individual bosses on split maps", () => {
  for (const mode of [0, 1, 2]) {
    const single = [];
    for (const map of [0, 7]) {
      const health = [1, 2, 3, 4].map((n) => {
        const s = room(map, mode, n);
        start(s, 8);
        return spawn(s, 7).max;
      });
      assert.ok(health.every((n, i) => !i || n > health[i - 1]));
      if (map === 0) single.push(...health);
      else assert.ok(health.every((hp, i) => hp < single[i]));
    }
  }
});

test("Earned Nightmare builds can clear every chapter solo and every hero can clear the Keep", () => {
  const wins = maps.map(() => 0);
  for (const [hero, { name }] of heroes.entries())
    for (const [map, stage] of maps.entries()) {
      const trial = night(
        [hero],
        map,
        1867,
        "Six with upgrades",
        true,
        2,
        true,
      );
      if (map === 0) assert.equal(trial.win, 1, name + " at " + stage.name);
      wins[map] += trial.win;
    }
  // Six sites are intentionally an underbuilt party. Check the roster on
  // every map rather than requiring an identical build to win all 48 runs.
  for (const [map, count] of wins.entries())
    assert.ok(count >= 2, maps[map].name + " " + count + "/6");
  assert.ok(wins.reduce((a, b) => a + b, 0) >= 30, JSON.stringify(wins));
});

test("Early Adventure puts a Brute on the center road, then both flanks, without changing the purse", () => {
  for (const map of [0, 1, 2, 3])
    for (const count of [1, 2, 3, 4]) {
      const s = room(map, 0, count);
      assert.equal(forecast(s).gates[1].types[2], 1);
      assert.match(battlePlan(s), /blue armor/);
      s.wave = 2;
      const brutes = forecast(s).gates.map((g) => g.types[2]);
      assert.ok(
        brutes[0] >= (count > 2 ? 2 : 1) && brutes[2] >= (count > 2 ? 2 : 1),
      );
      start(s, 1);
      const brute = spawn(s, 5);
      assert.ok(brute.plated);
      brute.hp = 0;
      tick(s, {}, 0.05);
      assert.equal(s.drops[0].value, 4);
    }
  for (const s of [room(0, 1), room(4), nightRun(7), fresh(0)]) {
    if (!s.players.length) join(s, 1, "Solo");
    assert.equal(forecast(s).gates[1].types[2], 0);
  }
});
