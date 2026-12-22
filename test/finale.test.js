import test from "node:test";
import assert from "node:assert/strict";
import { crystalLoss } from "../public/last-stand.js";
import { overlap } from "../public/realm-combat.js";
import {
  createQuest,
  recruit,
  encodeState,
  restoreState,
  command,
  retryQuest,
} from "../public/quest.js";

const core = { key: "hp", max: 1000 };
const other = { key: "spire", max: 1000 };
const state = () => ({
  realm: { id: "hearths" },
  wave: 6,
  time: 12,
  watch: {},
  hp: 160,
  spire: 160,
});
test("Crystal shields are per objective, expire at three seconds and never recharge", () => {
  const s = state();
  assert.equal(crystalLoss(s, core, 50, { type: 3 }), 10);
  s.hp = 150;
  assert.equal(crystalLoss(s, core, 1000, { type: 3 }), 0);
  s.time += 1;
  assert.equal(crystalLoss(s, other, 80, { type: 2 }), 10);
  s.time += 2;
  assert.equal(crystalLoss(s, other, 80, { type: 2 }), 0);
  assert.equal(crystalLoss(s, core, 180, { type: 3 }), 150);
  s.hp = 210;
  s.wave++;
  s.time = 0;
  s.watch = {};
  assert.equal(crystalLoss(s, core, 150, { type: 2 }), 150);
  s.realm.id = "shore";
  delete s.realm.wards;
  assert.equal(crystalLoss(s, core, 200, { type: 2 }), 200);
});
test("Concurrent hits diminish independently and reset after the impact window", () => {
  const s = state();
  s.hp = s.spire = 1000;
  const strike = () => crystalLoss(s, core, 100, { type: 0 });
  assert.deepEqual(
    [strike(), strike(), strike(), strike()],
    [100, 100, 90, 80],
  );
  assert.equal(crystalLoss(s, other, 100, { type: 0 }), 100);
  assert.equal(crystalLoss(s, core, 100, { type: 3 }), 100);
  s.time++;
  assert.equal(strike(), 100);
  delete s.realm;
  assert.deepEqual([strike(), strike(), strike()], [100, 100, 100]);
});
test("Ward history survives travel through a frame and rewinds on retry", () => {
  const s = createQuest({ id: "keep", kind: "story", seed: 33 });
  const p = recruit(s, 1, "Ember", { hero: 0 });
  assert(!command(s, p, { op: "ready" }));
  s.hp = 160;
  crystalLoss(s, core, 50, { type: 2 });
  assert.equal(
    restoreState(structuredClone(encodeState(s))).realm.wards.hp.wave,
    1,
  );
  s.phase = "Defeat";
  assert(!retryQuest(s));
  assert.equal(s.realm.wards, undefined);
});
test("Campaign crossfire requires two different defenses from the same hero", () => {
  const e = {},
    a = { owner: 1, type: 0 },
    b = { owner: 1, type: 1 },
    c = { owner: 2, type: 1 };
  assert.equal(overlap(e, a, 0), 1);
  assert.equal(overlap(e, a, 0.2), 1);
  assert.equal(overlap(e, c, 0.4), 1);
  assert.equal(overlap(e, b, 0.6), 1.25);
  assert.equal(overlap(e, a, 2.61), 1);
  assert.equal(overlap({}, b, 2.8), 1);
});
test("Victory equipment uses a real, private drop and cannot grant it twice", async () => {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (k) => data.get(k),
    setItem: (k, v) => data.set(k, v),
  };
  globalThis.sessionStorage = {};
  const { give, heroSave } = await import("../public/road-save.js");
  const { equipReward, relicReward } = await import("../public/finale.js");
  const road = {
    s: { phase: "Victory", wave: 8, realm: { id: "keep" } },
    player: { hero: 0 },
  };
  const msg = {
    kind: "story",
    road: "keep",
    hero: 0,
    tier: 0,
    token: "first",
    drop: { stat: 1, slot: 0, value: 4, rarity: 0, xp: 22, wave: 1 },
  };
  give(msg);
  msg.token = "winner";
  msg.drop = {
    stat: 0,
    slot: 0,
    value: 19,
    rarity: 4,
    boss: true,
    origin: 0,
    xp: 41,
    wave: 8,
  };
  give(msg, (r) => (road.receipt = r));
  assert.equal(give(msg), undefined);
  assert(!heroSave(0).gear[0].boss);
  equipReward(road);
  equipReward(road);
  const after = heroSave(0);
  assert.equal(after.gear[0].boss, true);
  assert.equal(after.bag.length, 1);
  assert.equal(after.xp, 63);
  const r = { relics: [], gift: 0, stage: 0 };
  assert.match(relicReward(r), /Party relics · Firesteel/);
  assert.deepEqual(r.relics, []);
  assert.match(relicReward({ ...r, relics: [0] }), /45 gold/);
  assert.doesNotMatch(relicReward({ ...r, stage: 4 }), /earned|45 gold/);
});
