import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { heroes, kit, maps, profile } from "../public/campaign.js";
import {
  act,
  fresh,
  join,
  priorities,
  spot,
  tick,
  towers,
} from "../public/game.js";
import { firstWaveStep } from "../public/guide.js";
import {
  checkpoint,
  restoreCheckpoint,
  soloSlot,
  recallRoom,
} from "../public/recovery.js";

const cleared = maps.map(() => 7);
const saves = heroes.map(() => profile());
function run(hero = 0, map = 0, mode = 0, record = cleared) {
  const s = fresh(map, mode, record);
  join(s, 1, "Player", kit(hero, saves[hero]));
  return s;
}
test("each specialist's entire kit round-trips on every map", () => {
  for (const hero of heroes.keys())
    for (const map of maps.keys()) {
      const s = run(hero, map, 2);
      const p = s.players[0];
      s.gold = 20000;
      for (const [i, type] of heroes[hero].kit.entries()) {
        p.mana = 100;
        const x = (i - 2.5) * 3;
        const z = [1, 5, 8, -5, -9].find((z) => spot(s, { x, z }));
        assert.equal(act(s, p, { op: "place", type, x, z }), undefined);
        const b = s.builds.at(-1);
        while (b.level < 5)
          assert.equal(
            act(s, p, { op: "upgrade", id: b.id, branch: (i % 2) + 1 }),
            undefined,
          );
        if (priorities(type).length)
          act(s, p, {
            op: "priority",
            id: b.id,
            mode: priorities(type).at(-1),
          });
        if (type === 4) act(s, p, { op: "rotate", id: b.id });
        b.hp -= 20;
        b.kills = 1;
        b.damage = 211;
        b.delay = 0.55;
        b.cd = 1.4;
      }
      Object.assign(s, {
        wave: 5,
        hp: 320,
        ward: 20,
        kills: 6,
        gold: 14,
        defenseDamage: 1210,
        heroDamage: 56,
      });
      Object.assign(p, {
        kills: 6,
        damage: 1266,
        shots: 72,
        reward: { wave: 4 },
        mana: 1,
      });
      const saved = checkpoint(s);
      const loaded = restoreCheckpoint(saved, cleared, saves);
      assert.ok(loaded, heroes[hero].name + " on " + maps[map].name);
      assert.deepEqual(loaded.builds, s.builds);
      assert.equal(loaded.defenseDamage, 1210);
      assert.equal(loaded.heroDamage, 56);
      assert.equal(checkpoint(loaded), saved);
      assert.equal(loaded.players[0].reward, undefined);
      assert.equal(loaded.players[0].mana, 100);
      assert.deepEqual(loaded.fx, []);
    }
});
test("only solo construction saves, including free play after wave six", () => {
  const s = run(1, 7, 3, null);
  s.wave = 12;
  const p = s.players[0];
  act(s, p, { op: "ready" });
  assert.equal(checkpoint(s), null);
  s.left = 0;
  tick(s, {}, 0.05);
  const restored = restoreCheckpoint(checkpoint(s), [], saves);
  assert.equal(restored.wave, 13);
  assert.equal(restored.campaign, null);
  assert.equal(restored.players[0].reward, undefined);
  join(s, 2, "Guest", kit(0, saves[0]));
  assert.equal(checkpoint(s), null);
  for (const phase of ["Defeat", "Victory"])
    assert.equal(checkpoint({ ...restored, phase }), null);
});
test("reject corrupt, impossible and locked saves without starting a different map", () => {
  const s = run(0, 1);
  act(s, s.players[0], { op: "place", type: 0, x: 1, z: 1 });
  const raw = checkpoint(s);
  assert.equal(restoreCheckpoint(raw, [], saves), null);
  for (const value of [null, "bad", "1".repeat(32769)])
    assert.equal(restoreCheckpoint(value, cleared, saves), null);
  const data = JSON.parse(raw);
  const b = data.builds[0];
  for (const change of [
    { version: 2 },
    { hero: 4 },
    { gold: -1 },
    { map: 80 },
    { map: "0" },
    { wave: 9 },
    { ward: 0 },
    { hp: 0 },
    { x: null },
    { builds: [b, b] },
    ...[
      { type: 4 },
      { level: 6 },
      { x: 300 },
      { hp: 999999 },
      { branch: 1 },
      { priority: 10 },
    ].map((mod) => ({ builds: [{ ...b, ...mod }] })),
  ]) {
    assert.equal(
      restoreCheckpoint(JSON.stringify({ ...data, ...change }), cleared, saves),
      null,
      JSON.stringify(change),
    );
  }
});
test("older tabs cannot overwrite or erase a more recent checkpoint", () => {
  const m = new Map();
  const storage = {
    getItem: (key) => m.get(key) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  };
  const a = soloSlot(storage),
    b = soloSlot(storage);
  a.read();
  b.read();
  assert.ok(a.write("first"));
  assert.equal(b.write("wrong"), false);
  assert.equal(b.write(null), false);
  assert.equal(b.read(), "first");
  assert.ok(b.write(null));
  assert.equal(a.write("stale"), false);
});
test("a refresh may recover only the same room with a valid seat", () => {
  const seat = { code: "AB123", token: randomUUID(), lastClaim: randomUUID() };
  const raw = JSON.stringify(seat);
  assert.deepEqual(recallRoom(raw, "reload", ""), seat);
  assert.deepEqual(recallRoom(raw, "reload", seat.code), seat);
  assert.equal(recallRoom(raw, "reload", "OTHER"), null);
  assert.equal(recallRoom(raw, "navigate", seat.code), null);
  assert.equal(recallRoom(raw, "back_forward", seat.code), null);
  assert.equal(
    recallRoom(JSON.stringify({ ...seat, token: "fake" }), "reload", ""),
    null,
  );
  assert.equal(recallRoom("bad", "reload", ""), null);
});
test("first watch follows each hero's choices and stays out of replays and other maps", () => {
  for (const i of heroes.keys()) {
    const s = run(i),
      starter = heroes[i].kit[0];
    assert.equal(firstWaveStep(s, -1), "choose");
    assert.ok(towers[starter].price <= s.gold);
    assert.equal(firstWaveStep(s, starter), "place");
    assert.equal(
      act(s, s.players[0], { op: "place", type: starter, x: 0, z: 2.4 }),
      undefined,
    );
    assert.equal(firstWaveStep(s, -1), "ready");
    assert.equal(firstWaveStep(s, starter), null);
    act(s, s.players[0], { op: "ready" });
    assert.equal(firstWaveStep(s, -1), "fight");
    assert.equal(firstWaveStep(s, -1, true), "skill");
    assert.equal(firstWaveStep(s, -1, true, true), "hold");
    s.left = 0;
    tick(s, {}, 0.05);
    assert.equal(firstWaveStep(s, -1), "loot");
  }
  for (const s of [run(0, 0, 0, null), run(0, 0, 1), run(0, 1)])
    assert.equal(firstWaveStep(s, -1), null);
});

test("A v4.1 checkpoint keeps valid sites and rescues structures stranded in Sunfall lake", () => {
  const s = run(0, 6),
    p = s.players[0];
  for (const x of [7, -7]) act(s, p, { op: "place", type: 0, x, z: 0 });
  const data = JSON.parse(checkpoint(s));
  assert.equal(data.builds.length, 2);
  data.landscape = 1;
  data.x = data.z = data.builds[0].x = 0;
  const restored = restoreCheckpoint(JSON.stringify(data), cleared, saves);
  assert.ok(restored);
  assert.deepEqual(restored.builds[1], s.builds[1]);
  assert.equal(restored.gold, s.gold);
  assert.ok(
    spot({ ...restored, builds: [restored.builds[1]] }, restored.builds[0]),
  );
  assert.ok(Math.hypot(restored.players[0].x, restored.players[0].z) > 5);
});

test("Older Keep checkpoints move a stranded tower off the new northwest shelf", () => {
  const s = run();
  const p = s.players[0];
  assert.equal(act(s, p, { op: "place", x: 2, z: 1, type: 0 }), undefined);
  assert.equal(act(s, p, { op: "place", x: -2, z: 1, type: 0 }), undefined);
  const data = JSON.parse(checkpoint(s));
  data.landscape = 5;
  Object.assign(data.builds[0], { x: -16, z: -12 });
  assert.equal(spot(s, data.builds[0]), false);
  const restored = restoreCheckpoint(JSON.stringify(data), cleared, saves);
  assert.equal(restored.gold, s.gold);
  assert.equal(restored.builds.length, 2);
  const [moved, kept] = restored.builds;
  assert.ok(spot(restored, moved, moved.id));
  assert.deepEqual([kept.x, kept.z], [-2, 1]);
});

test("Moonrift saves keep existing defenses when new rifts cut through old land", () => {
  const s = run(0, 7);
  for (const x of [-18, 18])
    assert.equal(
      act(s, s.players[0], { op: "place", x, z: 7, type: 0 }),
      undefined,
    );
  const data = JSON.parse(checkpoint(s));
  data.landscape = 6;
  data.x = data.builds[0].x = 34;
  data.z = data.builds[0].z = 28;
  const restored = restoreCheckpoint(JSON.stringify(data), cleared, saves);
  assert.equal(restored.gold, s.gold);
  assert.equal(restored.builds.length, 2);
  const [moved, kept] = restored.builds;
  assert.ok(spot(restored, moved, moved.id));
  assert.deepEqual([kept.x, kept.z], [18, 7]);
  assert.ok(restored.players[0].x > 37);
});

test("A pre-discount checkpoint keeps actual tower spending through upgrades and another save", () => {
  const s = run();
  act(s, s.players[0], { op: "place", type: 0, x: 0, z: 0 });
  const data = JSON.parse(checkpoint(s));
  data.gold = 120;
  data.builds[0].spent = 9999;
  assert.equal(restoreCheckpoint(JSON.stringify(data), cleared, saves), null);
  delete data.builds[0].spent;
  const old = restoreCheckpoint(JSON.stringify(data), cleared, saves);
  assert.equal(old.builds[0].spent, 50);
  act(old, old.players[0], { op: "upgrade", id: old.builds[0].id });
  const next = restoreCheckpoint(checkpoint(old), cleared, saves);
  assert.equal(next.gold, 75);
  assert.equal(next.builds[0].spent, 95);
  act(next, next.players[0], { op: "sell", id: next.builds[0].id });
  assert.equal(next.gold, 151);
});

test("Restoring a previous level 4 or 5 preserves its paid price and later refunds", () => {
  const s = run();
  s.gold = 1000;
  act(s, s.players[0], { op: "place", type: 0, x: 0, z: 0 });
  const id = s.builds[0].id;
  const buy = { op: "upgrade", id };
  for (let i = 0; i < 3; i++) act(s, s.players[0], buy);
  const data = JSON.parse(checkpoint(s));
  for (const paid of [300, 330, 345]) {
    // A Bolt paid 170 through its path and 160 at level 4. Older saves
    // can also have the original 50 placement followed by staged upgrades.
    data.builds[0].spent = paid;
    data.gold = 1000 - paid;
    const old = restoreCheckpoint(JSON.stringify(data), cleared, saves);
    assert.equal(old.builds[0].spent, paid);
    assert.equal(act(old, old.players[0], buy), undefined);
    const upgraded = restoreCheckpoint(checkpoint(old), cleared, saves);
    assert.equal(upgraded.builds[0].spent, paid + 160);
    act(upgraded, upgraded.players[0], { op: "sell", id });
    assert.equal(
      upgraded.gold,
      1000 - paid - 160 + Math.floor(0.8 * (paid + 160)),
    );
  }
  act(s, s.players[0], buy);
  const five = JSON.parse(checkpoint(s));
  for (const spent of [490, 520]) {
    five.builds[0].spent = spent;
    assert.equal(
      restoreCheckpoint(JSON.stringify(five), cleared, saves).builds[0].spent,
      spent,
    );
  }
  five.builds[0].spent = 570;
  const old = restoreCheckpoint(JSON.stringify(five), cleared, saves);
  assert.equal(old.builds[0].spent, 570);
  five.builds[0].spent = 569;
  assert.equal(restoreCheckpoint(JSON.stringify(five), cleared, saves), null);
});
