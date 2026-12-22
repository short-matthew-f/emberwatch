import test from "node:test";
import assert from "node:assert/strict";
import { inviteCode } from "../public/invites.js";
import { catalog, offersFor, card, forks } from "../public/realm-data.js";
import { preview, dilemmas } from "../public/briefing.js";
import { guardHit, guardSpawn } from "../public/road-guard.js";
import { ability, realmDamage } from "../public/realm-combat.js";
import { createQuest, recruit, command, advance } from "../public/quest.js";
test("Party invitations accept complete six-character codes and reject retired rooms", () => {
  assert.equal(inviteCode(" r23456 "), "R23456");
  assert.equal(
    inviteCode("https://emberwatch.fly.dev/realm.html?party=r23456&hero=3"),
    "R23456",
  );
  assert.equal(inviteCode("https://emberwatch.fly.dev/?room=R3AJ8"), "");
  for (const bad of ["", "R3AJ8", "R2323!", "abcdef", "Q34567", "A".repeat(7)])
    assert.equal(inviteCode(bad), "");
});
test("All roads have a tactical brief and finite board preview", () => {
  for (const id of catalog.keys()) {
    assert(dilemmas[id]);
    assert.match(preview(id), /polyline/);
    assert.doesNotMatch(preview(id), /NaN|Infinity|undefined/);
  }
});
test("Every first draft offers all three paths, only the chosen upgrade appears and no final act offers Harvester", () => {
  for (let hero = 0; hero < 6; hero++)
    for (let seed = 1; seed <= 1000; seed++) {
      const p = { hero, cards: [] };
      for (let n = 0; n < 10; n++) {
        const choices = offersFor(seed, p);
        assert.equal(new Set(choices).size, 3);
        if (!n) assert.deepEqual(choices.slice().sort(), [12, 13, 14]);
        if (n === 4) assert.equal(choices[0], p.cards[0] + 3);
        for (const k of choices) {
          assert(card(hero, k));
          assert(!p.cards.includes(k));
          if (n) assert(!(k >= 12 && k <= 14));
          if (k >= 15 && k <= 17) assert(n >= 4 && k === p.cards[0] + 3);
          if (n >= 8) assert.notEqual(k, 10);
        }
        p.cards.push(choices[(seed + n) % 3]);
      }
    }
});
test("Repeating a victory relic pays once on the next map", () => {
  const id = forks(6, 3)[0].id;
  const make = (relics) =>
    createQuest({ kind: "long", id, stage: 3, seed: 6, relics });
  const a = make([1, 3]),
    b = make([1, 3, 1]);
  assert.equal(b.gold - a.gold, 45);
  assert.deepEqual(b.realm.relics, a.realm.relics);
  assert.equal(make([...b.realm.relics, 2]).realm.salvage, undefined);
});
test("Gold shields reward crossfire, hero hits, the light and lakebed positions", () => {
  const s = {
    realm: { id: "fair", region: 4 },
    board: { sites: [{ point: { x: 0, z: 0 } }] },
    wave: 4,
    left: 9,
    time: 12,
    fx: [],
  };
  const enemy = () => {
    const v = { type: 0, route: 2, x: 12, z: 0 };
    guardSpawn(s, v);
    return v;
  };
  const a = enemy();
  assert(a.roadGuard);
  assert(guardHit(s, a, { type: 0 }, false) < 1);
  assert(guardHit(s, a, { type: 0 }, false) < 1);
  assert.equal(guardHit(s, a, { type: 1 }, false), 1);
  assert(!a.roadGuard);
  assert.equal(a.exposed, 1.5);
  const late = enemy();
  late.x = 4;
  guardHit(s, late, { type: 0 }, false);
  assert(guardHit(s, late, { type: 1 }, false) < 1);
  const b = enemy();
  guardHit(s, b, null, true);
  assert(!b.roadGuard);
  s.lantern = "A";
  assert(!enemy().roadGuard);
  s.realm.id = "pond";
  const c = enemy();
  assert(c.roadGuard);
  guardHit(s, c, { x: 1, z: 3, type: 0 }, false);
  assert(!c.roadGuard);
});
test("All evolved dash paths resolve for six heroes, living and fallen allies", () => {
  for (let hero = 0; hero < 6; hero++) {
    const p = {
      hero,
      cards: [14, 17],
      x: 0,
      z: 0,
      skill: 9,
      hp: 50,
      max: 100,
      mana: 0,
    };
    const b = {
        x: 0,
        z: 0,
        hp: 50,
        max: 100,
        troops: [{ hp: 20, max: 50, x: 40, z: 30 }],
      },
      e = { x: 1, z: 2, stun: 0, slow: 0, hp: 100 };
    const s = {
      realm: { relics: [] },
      fx: [],
      enemies: [e],
      players: [p, { ...p, dead: 1, hp: 0 }],
      builds: [b],
    };
    ability(s, p, "dash", () => {});
    assert(
      [
        e.exposed === 3,
        b.hp === 66,
        p.skill === 7,
        p.hp === 68,
        b.troops[0].hp === 30,
        e.oil === 4,
      ][hero],
    );
    assert.equal(s.players[1].hp, 0);
  }
});
test("Quarry supports teammates and expires on the battle clock", () => {
  const s = { time: 10, realm: { relics: [] } },
    p = { hero: 0, cards: [13, 16] },
    e = { type: 2 };
  realmDamage(s, p, e, null);
  assert.equal(realmDamage(s, null, e, { type: 1 }), 1.25);
  s.time = 17;
  assert.equal(realmDamage(s, null, e, { type: 1 }), 1);
});
test("Build checkpoints survive serialization on every road and keep subsequent waves playable", async () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  };
  globalThis.sessionStorage = {};
  const { roadSlot, pendingRoad } =
    await import("../public/road-checkpoint.js");
  for (const id of catalog.keys()) {
    const s = createQuest({ kind: "free", id, seed: 11 });
    const p = recruit(s, 1, "Ash", { hero: 0 });
    p.reward = { wave: 1 };
    const slot = roadSlot("free");
    assert(slot.write("42", s));
    assert.equal(pendingRoad("free").id, id);
    const copy = roadSlot("free").restore("42", {
      road: id,
      seed: 11,
      tier: 0,
      load: { hero: 0 },
    });
    assert.equal(copy.players[0].reward, undefined);
    assert.equal(copy.map, s.map);
    assert.equal(command(copy, copy.players[0], { op: "ready" }), undefined);
    advance(copy, {});
    assert.equal(copy.phase, "Battle");
  }
  const stale = roadSlot("free");
  const current = roadSlot("free");
  assert(current.write("42", { phase: "Victory" }));
  assert.equal(stale.write("42", { phase: "Victory" }), false);
  assert(!pendingRoad("free"));
});
test("Twin Hearths starts friends on both banks with distinct positions", () => {
  for (const kind of ["story", "long", "free"]) {
    const s = createQuest({
      id: "hearths",
      kind,
      seed: 1870,
      stage: 1,
      online: true,
    });
    for (let id = 1; id <= 4; id++) {
      const p = recruit(s, id, "Hero", { hero: id - 1 });
      assert.equal(Math.sign(p.x), id % 2 ? -1 : 1);
    }
    assert.equal(new Set(s.players.map((p) => [p.x, p.z].join(","))).size, 4);
  }
});

test("Only the new save generation contributes gear, XP, progress and run history", async () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  };
  globalThis.sessionStorage = {};
  const { saveKey, heroSave, record, unlocked, save, load } =
    await import("../public/road-save.js");
  const { roadSlot, pendingRoad } =
    await import("../public/road-checkpoint.js");
  const quest = createQuest({ kind: "story", id: "keep", seed: 11 });
  recruit(quest, 1, "Ember", { hero: 0 });
  const slot = roadSlot("story");
  assert(slot.write("1234", quest));
  const valid = store.get(saveKey("emberRoadSave.story"));
  assert(valid);
  store.clear();
  for (const prefix of ["", "friends."]) {
    for (let i = 0; i < 6; i++)
      store.set(
        prefix + "emberHero" + i,
        JSON.stringify({ xp: 2900, gear: [{ value: 25 }] }),
      );
    store.set(prefix + "emberCampaign", "[1,1,1]");
    store.set(prefix + "emberRoads", '{"keep":7}');
    store.set(prefix + "nightJournal", '{"best":5}');
    store.set(prefix + "emberRoadSave.story", valid);
    store.set(prefix + "emberSoloRun", valid);
  }
  for (let i = 0; i < 6; i++) {
    assert.equal(heroSave(i).xp, 0);
    assert(heroSave(i).gear.every((g) => g === null));
  }
  assert.deepEqual(record(), {});
  assert(!unlocked("ferry", 0));
  assert(!pendingRoad("story"));
  assert.equal(load("nightJournal", null), null);
  save("emberHero0", { ...heroSave(0), xp: 195 });
  store.set("emberHero0", '{"xp":800}');
  assert.equal(heroSave(0).xp, 195);
  assert(roadSlot("story").write("5678", quest));
  assert.equal(pendingRoad("story").wave, 1);
});
