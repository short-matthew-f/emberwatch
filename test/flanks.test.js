import test from "node:test";
import assert from "node:assert/strict";
import { maps } from "../public/campaign.js";
import {
  act,
  defenseHit,
  forecast,
  fresh,
  join,
  objectiveFor,
  siegeRune,
  siegeSlot,
  tick,
} from "../public/game.js";
import { pack, unpack } from "../public/net.js";
import { battlePlan, gateForecast } from "../public/tactics.js";
import { gateDetail } from "../public/gates.js";

function room(map, wave, count = 1, roll = 0) {
  const s = fresh(map, 0, Array(8).fill(7), roll);
  for (let i = 1; i <= count; i++) join(s, i, "Keeper", { hero: 1 });
  s.wave = wave;
  return s;
}

test("Campaign flanks open in stages, point to the correct objective and agree over the wire", () => {
  for (const map of [1, 2, 3, 4, 5, 6, 7]) {
    const m = maps[map];
    assert.equal(m.gateNames.length, m.entrances.length);
    assert.equal(
      new Set(m.paths.map((p) => p[0].join())).size,
      m.entrances.length,
    );
    for (const [i, lane] of m.rearFronts.entries())
      assert.equal(m.goals[m.entrances[i + 3].routes[0]], m.goals[lane]);
    for (const count of [1, 4])
      for (let roll = 0; roll < 9; roll++) {
        const s = room(map, 3, count, roll);
        assert.match(battlePlan(s), /Next wave opens (SW|SE|NE)/);
        for (let w = 3; w <= 8; w++) {
          s.wave = w;
          const plan = gateForecast(s);
          assert.deepEqual(gateForecast(unpack(JSON.parse(pack(s)))), plan);
          assert.equal(
            plan.gates.slice(3).filter((g) => g.count).length,
            w === 3 ? 0 : w === 4 ? 1 : m.rearFronts.length,
          );
          for (const [i, g] of plan.gates.entries()) {
            assert.ok(g.queue.every((e) => m.gateForRoute[e.route] === i));
            assert.equal(g.count, g.queue.length);
            assert.ok(g.queue.every((e, j) => !j || e.at > g.queue[j - 1].at));
            if (i >= 3)
              assert.ok(!g.queue.some((e) => e.siege || e.type === 3));
          }
        }
      }
  }
});

test("One north gate serves both forks while each new entrance delivers its own forecast", () => {
  for (const id of [6, 7]) {
    const s = room(id, 8, 4);
    const m = maps[id];
    const plan = gateForecast(s);
    assert.deepEqual(m.entrances[1].routes, [1, 3]);
    assert.equal(plan.gates[1].count, plan.routes[1] + plan.routes[3]);
    const scout = battlePlan(s);
    const incoming = new Map(m.sites.map((site) => [site.point, 0]));
    for (const player of s.players) act(s, player, { op: "ready" });
    for (let slot = plan.total; slot > 0; slot--) {
      s.left = slot;
      s.next = 0;
      s.enemies = [];
      tick(s, {}, 0.05);
      const enemy = s.enemies[0];
      const gate = m.gateForRoute[enemy.route];
      const entry = plan.gates[gate].queue.shift();
      assert.equal(entry.slot, slot);
      assert.equal(entry.route, enemy.route);
      assert.equal(entry.type, enemy.type);
      const goal = objectiveFor(s, enemy);
      incoming.set(goal, incoming.get(goal) + 1);
      if (gate >= 3) {
        const site = m.sites.find((a) => a.point === goal);
        assert.ok(
          scout.includes(
            `${m.gateNames[gate]} → ${site.name} · ${plan.gates[gate].count}`,
          ),
        );
      }
    }
    for (const site of m.sites)
      assert.ok(scout.includes(`${site.name} · ${incoming.get(site.point)}`));
    for (const mode of [0, 3]) {
      const practice = fresh(id, mode);
      practice.wave = 5;
      assert.ok(
        gateForecast(practice)
          .gates.slice(3)
          .every((g) => !g.count),
      );
    }
  }
});

test("Late siege is forecast, reaches its rune, and only hits the assigned objective", () => {
  for (let map = 1; map <= 7; map++)
    for (let wave = 6; wave <= 8; wave++) {
      const s = room(map, wave);
      const rune = siegeRune(s);
      const gate = forecast(s).gates[rune.lane];
      assert.equal(
        gate.queue.filter((e) => e.siege && e.route === rune.lane).length,
        1,
      );
      assert.match(gateDetail(s, rune.lane), /220 base HP/);
      act(s, s.players[0], { op: "ready" });
      s.left = siegeSlot;
      s.next = 0;
      tick(s, {}, 0.05);
      s.next = 200;
      const enemy = s.enemies[0],
        goal = objectiveFor(s, enemy);
      for (let n = 0; n < 1500 && enemy.rune; n++) tick(s, {}, 0.05);
      for (const site of maps[map].sites)
        assert.equal(
          s[site.key],
          site.max - (site.point === goal ? 220 : 0),
          maps[map].name + " " + wave,
        );
    }
});

test("Earthshatter breaks Brute armor within its radius", () => {
  const s = room(0, 3),
    p = s.players[0];
  act(s, p, { op: "ready" });
  s.left = 6;
  s.next = 0;
  tick(s, {}, 0.05);
  const brute = s.enemies[0];
  assert.ok(brute.plated);
  const far = { ...brute, id: 99 };
  s.enemies.push(far);
  Object.assign(brute, { x: p.x, z: p.z - 2 });
  act(s, p, { op: "burst" });
  assert.equal(brute.plated, false);
  assert.ok(brute.stun > 0);
  assert.equal(far.plated, true);
});

test("Adventure rewards broad coverage after level three while upgrades remain beneficial", () => {
  for (const s of [room(0, 6), room(0, 6, 4)]) {
    const value = (level) => defenseHit({ type: 0, level }, s);
    const hits = [1, 2, 3, 4, 5, 6, 7].map(value);
    assert.equal(hits[2], defenseHit({ type: 0, level: 3 }));
    assert.ok(hits[4] > hits[3] && hits[3] > hits[2]);
    assert.ok(hits[4] - hits[3] < hits[2] - hits[1]);
    s.mode = 1;
    assert.equal(value(5), defenseHit({ type: 0, level: 5 }));
  }
});
