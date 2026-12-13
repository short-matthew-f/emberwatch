import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  nightRun,
  act,
  move,
  join,
  spot,
  tick,
  forecast,
  siegeRune,
} from "../public/game.js";
import { maps } from "../public/campaign.js";
import { pack, unpack } from "../public/net.js";
import { gateDetail } from "../public/gates.js";
import { battlePlan, waveRecap } from "../public/tactics.js";
import { nightEvent, pending, offers } from "../public/night.js";
import { HEXER } from "../public/threats.js";
import { inBasin } from "../public/terrain.js";

const online = (s) => unpack(JSON.parse(pack(s)));
function draft(s, pact) {
  const p = s.players[0];
  while (pending(s, p)) {
    const step = p.picks.length;
    const pick =
      step === 6 && pact
        ? offers(s.night, p.hero, p.picks).findIndex((x) => x.pact === pact)
        : 0;
    assert.equal(act(s, p, { op: "draft", step, pick }), undefined);
  }
}

test("A party sees the Keep siege at the correct gate on wave five", () => {
  for (const n of [1, 2, 3, 4]) {
    const s = fresh(0, 0, [], 3);
    for (let i = 1; i <= n; i++) join(s, i, "Keeper", { hero: 0 });
    for (const wave of [4, 5, 6]) {
      s.wave = wave;
      const rune = siegeRune(s);
      assert.equal(!!rune, n >= 3 && wave === 5);
      if (rune) {
        assert.deepEqual(rune, siegeRune(online(s)));
        assert.ok(forecast(s).gates[rune.lane].queue.some((e) => e.siege));
        for (const p of s.players) act(s, p, { op: "ready" });
        s.left = 13;
        s.next = 0;
        tick(s, {}, 0.05);
        assert.deepEqual(s.enemies[0].rune, rune);
      }
    }
  }
});

test("Hexers prefer unguarded high value targets, split casts and skip traps", () => {
  const s = fresh();
  join(s, 1, "A", { hero: 0 });
  s.wave = 5;
  act(s, s.players[0], { op: "ready" });
  s.left = 23;
  s.next = 0;
  tick(s, {}, 0.05);
  s.next = 100;
  const e = s.enemies[0];
  assert.equal(e.type, HEXER);
  Object.assign(e, { x: 0, z: -3, offset: 0, lane: 1, route: 1, index: 2 });
  s.enemies.push({ ...e, id: 92 });
  Object.assign(s.players[0], { x: -4, z: 0 });
  s.builds = [
    [-4, 5, 0],
    [0, 1, 0],
    [3, 4, 0],
    [1, 5, 13],
  ].map(([x, level, type], i) => ({
    id: 42 + i,
    x,
    z: 0,
    type,
    level,
    hp: 100,
    max: 100,
    cd: 50,
    owner: 1,
  }));
  tick(s, {}, 0.05);
  assert.deepEqual(
    s.enemies.map((m) => m.hexTarget),
    [44, 43],
  );
  assert.deepEqual(
    online(s).enemies.map((m) => m.hexTarget),
    [44, 43],
  );
  Object.assign(s.players[0], { x: 3, z: 0 });
  for (let j = 0; j < 49; j++) tick(s, {}, 0.05);
  assert.equal(s.builds[2].hex, undefined);
  assert.ok(s.builds[1].hex > 0);
});

test("All turquoise crossings pass heroes in both directions, constrain dashes and reject foundations", () => {
  for (const id of [3, 5, 6, 7]) {
    const m = maps[id],
      { x, z, span, rail } = m.footbridges[0];
    assert.ok(inBasin(m, x, z));
    assert.equal(spot(fresh(id), { x, z }), false);
    assert.match(battlePlan(fresh(id)), /Footbridge/);
    for (const dir of [-1, 1]) {
      const p = { hero: 0, x: x - dir * span, z, dash: 0 };
      for (let n = 0; n < Math.ceil((2 * span) / 0.34); n++)
        move(p, { x: dir }, 0.05, id);
      assert.ok(dir * (p.x - x) >= span - 0.01);
      assert.equal(p.z, z);
      Object.assign(p, { x, z, dash: 3 });
      move(p, { x: 0.25, z: 1 }, 0.05, id);
      assert.ok(Math.abs(p.z - z - rail) < 1e-5);
    }
  }
});

test("Seeded events match the gate queue and award the team once for a flawless wave", () => {
  const seen = new Set();
  for (let stage = 0; stage < 5; stage++) {
    const s = nightRun(1867, stage);
    join(s, 1, "A", { hero: 0 });
    const pair = [2, 4].map((w) => nightEvent(s.night, w));
    assert.notEqual(pair[0].name, pair[1].name);
    assert.notEqual(pair[0].lane, pair[1].lane);
    for (const wave of [2, 4]) {
      s.wave = wave;
      const e = nightEvent(s.night, wave);
      seen.add(e.name);
      assert.ok(battlePlan(online(s)).includes(e.name));
      assert.ok(gateDetail(online(s), e.lane).includes(e.name));
      assert.deepEqual(
        forecast(s)
          .gates[e.lane].queue.filter((a) => a.slot <= 54 && a.slot >= 50)
          .map((a) => a.type),
        e.column,
      );
    }
  }
  assert.equal(seen.size, 4);
  for (const leak of [0, 1]) {
    const s = nightRun(1867);
    join(s, 1, "A", { hero: 0 });
    s.wave = 2;
    draft(s);
    const gold = s.gold,
      prize = nightEvent(s.night, 2).gold;
    act(s, s.players[0], { op: "ready" });
    s.left = 0;
    s.round.breaches[1] = leak;
    tick(s, {}, 0.05);
    tick(s, {}, 0.05);
    assert.equal(s.gold, gold + 70 + (leak ? 0 : prize));
    assert.equal(waveRecap(online(s)).includes("Challenge +"), !leak);
  }
});

test("Each run pact modifies an active skill and survives the next leg", () => {
  for (const pact of ["winter", "echo", "tempo", "mend"]) {
    let s;
    for (let i = 0; i < 100; i++) {
      s = nightRun(i, 2);
      join(s, 1, "A", { hero: 0 });
      if (offers(s.night, 0, [0, 0, 0, 0, 0, 0]).some((c) => c.pact === pact))
        break;
    }
    draft(s, pact);
    const p = s.players[0];
    assert.equal(p.pact, pact);
    act(s, p, { op: "ready" });
    p.skill = 7;
    const b = { hp: 30, max: 100, x: p.x, z: p.z };
    s.builds.push(b);
    const e = { hp: 10000, max: 10000, type: 1, x: p.x, z: p.z, slow: 0 };
    s.enemies.push(e);
    assert.equal(act(s, p, { op: "art" }), undefined);
    if (pact === "tempo") {
      const before = p.artTime;
      act(s, p, { op: "dash" });
      assert.equal(p.artTime, before - 1.5);
    }
    if (pact === "winter") assert.equal(e.slow, 2);
    if (pact === "echo") assert.equal(p.skill, 3);
    if (pact === "mend") assert.equal(b.hp, 42);
    s.phase = "Victory";
    act(s, p, { op: "continue" });
    assert.equal(s.players[0].pact, pact);
  }
});
