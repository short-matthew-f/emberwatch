import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, nightRun, join, act, tick, limit } from "../public/game.js";
import {
  resetWallets,
  closeWallet,
  earn,
  slotsLeft,
} from "../public/economy.js";
import { snapshot, pack, unpack } from "../public/net.js";
import { compactDecoder, compactEncoder } from "../public/wire.js";

function room(count = 4, s = fresh(0, 0, Array(8).fill(1))) {
  resetWallets(s);
  for (let id = 1; id <= count; id++) join(s, id, "Player" + id, { hero: 0 });
  return s;
}
function balances(s) {
  const gold = s.players.map((p) => p.gold);
  assert.ok(gold.every((x) => Number.isSafeInteger(x) && x >= 0));
  assert.equal(
    gold.reduce((a, b) => a + b, 0),
    s.gold,
  );
  return gold;
}
function leave(s, i) {
  const [p] = s.players.splice(i, 1);
  closeWallet(s, p);
}
function place(s, index, x = 0, z = 0, type = 0) {
  return act(s, s.players[index], { op: "place", type, x, z });
}
test("Personal Gold divides chapter bonuses and rotates odd coins across all seats", () => {
  for (const [i, amount] of [170, 100, 80, 70].entries()) {
    const s = room(i + 1);
    assert.deepEqual(balances(s), Array(i + 1).fill(amount));
  }
  const s = room();
  leave(s, 3);
  assert.deepEqual(balances(s), [80, 80, 80]);
  act(s, s.players[0], { op: "travel", map: 1, mode: 0 });
  assert.deepEqual(balances(s), [82, 82, 81]);
  earn(s, 4);
  assert.deepEqual(balances(s), [83, 83, 83]);
  for (let i = 0; i < 9; i++) earn(s, 1);
  assert.deepEqual(balances(s), [86, 86, 86]);
});
test("Only the owner can sell, move, rotate, retarget, infuse or retrain a defense", () => {
  const s = room(2);
  const [owner, other] = s.players;
  assert.equal(place(s, 0), undefined);
  const b = s.builds[0];
  assert.deepEqual(balances(s), [50, 100]);
  for (const op of [
    "retrain",
    "sell",
    "move",
    "rotate",
    "infuse",
    "priority",
  ]) {
    const original = structuredClone(s);
    assert.match(
      act(s, other, { op, id: b.id, x: 3, z: 3, mode: 1, element: 1, from: 0 }),
      /builder/,
    );
    assert.deepEqual(s, original);
  }
  act(s, owner, { op: "upgrade", id: b.id });
  assert.deepEqual(balances(s), [10, 100]);
  assert.match(place(s, 0, 4), /gold/);
  assert.match(act(s, owner, { op: "upgrade", id: b.id }), /gold/);
  act(s, owner, { op: "sell", id: b.id });
  assert.deepEqual(balances(s), [82, 100]);
});
test("Teammates pay for repairs and upgrades, but only investment earns sale gold", () => {
  const s = room(2);
  const [owner, helper] = s.players;
  place(s, 0);
  const b = s.builds[0],
    id = b.id;
  b.hp = b.max / 2;
  assert.equal(act(s, helper, { op: "repair", id }), undefined);
  assert.equal(b.hp, b.max);
  assert.deepEqual(balances(s), [50, 90]);
  const mana = helper.mana;
  assert.equal(act(s, helper, { op: "upgrade", id, fromLevel: 1 }), undefined);
  assert.equal(helper.mana, mana - 5);
  assert.equal(b.owner, owner.id);
  assert.equal(b.spent, 90);
  assert.deepEqual(balances(s), [50, 50]);
  assert.match(act(s, helper, { op: "fundPath", id }), /gold/);
  assert.match(act(s, owner, { op: "upgrade", id, fromLevel: 1 }), /changed/);
  assert.equal(act(s, owner, { op: "sell", id }), undefined);
  assert.deepEqual(balances(s), [90, 82]);
});
test("Only the owner chooses a funded path, and updates preserve every payer", () => {
  const s = room(3);
  const [owner, helper, sponsor] = s.players;
  place(s, 0);
  const b = s.builds[0],
    id = b.id;
  const encode = compactEncoder(),
    decode = compactDecoder();
  let prev,
    seq = 0;
  function sync() {
    const frame = snapshot(s);
    const wire = decode(encode(seq + 1, frame, seq, prev).buffer).frame;
    prev = frame;
    seq++;
    for (const state of [unpack(wire), unpack(JSON.parse(pack(s)))]) {
      assert.deepEqual(balances(state), balances(s));
      assert.deepEqual(state.builds[0].funding, b.funding);
      assert.deepEqual(state.builds[0].contributions, b.contributions);
      assert.equal(state.builds[0].pet, undefined);
    }
  }
  sync();
  assert.equal(act(s, helper, { op: "upgrade", id }), undefined);
  sync();
  assert.match(act(s, owner, { op: "fundPath", id }), /unavailable/);
  assert.equal(act(s, sponsor, { op: "fundPath", id }), undefined);
  assert.deepEqual(balances(s), [30, 40, 0]);
  sync();
  assert.match(act(s, helper, { op: "fundPath", id }), /unavailable/);
  assert.match(act(s, owner, { op: "cancelFunding", id }), /sponsor/);
  for (const branch of [undefined, 1, 2, 3])
    assert.match(act(s, sponsor, { op: "upgrade", id, branch }), /builder/);
  const choice = {
    op: "upgrade",
    id,
    fromLevel: 2,
    fromSponsor: sponsor.id,
    branch: 2,
  };
  owner.mana = 4;
  assert.match(act(s, owner, choice), /Mana/);
  assert.equal(b.funding.amount, 80);
  owner.mana = 5;
  assert.equal(act(s, owner, choice), undefined);
  assert.equal(b.branch, 2);
  assert.equal(owner.mana, 0);
  assert.deepEqual(balances(s), [30, 40, 0]);
  assert.equal(b.funding, undefined);
  assert.deepEqual(b.contributions, [
    [owner.id, 50],
    [helper.id, 40],
    [sponsor.id, 80],
  ]);
  sync();
  earn(s, 900);
  assert.match(act(s, helper, { op: "upgrade", id, branch: 1 }), /builder/);
  for (const fromLevel of [3, 4]) {
    assert.equal(act(s, helper, { op: "upgrade", id, fromLevel }), undefined);
    sync();
  }
  assert.equal(b.level, 5);
  assert.equal(b.branch, 2);
  assert.deepEqual(balances(s), [330, 60, 300]);
  act(s, owner, { op: "sell", id });
  assert.deepEqual(balances(s), [370, 316, 364]);
});
function fundedRoom() {
  const s = room(3);
  place(s, 0);
  const id = s.builds[0].id;
  assert.equal(act(s, s.players[1], { op: "upgrade", id }), undefined);
  assert.equal(act(s, s.players[2], { op: "fundPath", id }), undefined);
  return s;
}
test("Withdrawals protect the owner's wallet and unused funding returns in full", () => {
  const s = fundedRoom(),
    [owner, helper, sponsor] = s.players,
    id = s.builds[0].id;
  earn(s, 300);
  assert.match(act(s, helper, { op: "cancelFunding", id }), /sponsor/);
  assert.equal(act(s, sponsor, { op: "cancelFunding", id }), undefined);
  assert.match(act(s, sponsor, { op: "cancelFunding", id }), /sponsor/);
  assert.match(
    act(s, owner, { op: "upgrade", id, branch: 3, fromSponsor: sponsor.id }),
    /Funding changed/,
  );
  assert.deepEqual(balances(s), [130, 140, 180]);
  act(s, sponsor, { op: "fundPath", id });
  act(s, owner, { op: "sell", id });
  assert.deepEqual(balances(s), [170, 172, 180]);
  const battle = fundedRoom();
  for (const p of battle.players) act(battle, p, { op: "ready" });
  battle.builds[0].hp = 0;
  tick(battle, {}, 0.05);
  assert.equal(battle.builds.length, 0);
  assert.deepEqual(balances(battle), [30, 40, 80]);
});
test("Permanent departures release pending funds and split departed investors' refunds", () => {
  const s = fundedRoom();
  leave(s, 0);
  assert.deepEqual(balances(s), [55, 95]);
  const b = s.builds[0];
  assert.equal(b.funding, undefined);
  act(
    s,
    s.players.find((p) => p.id === b.owner),
    { op: "sell", id: b.id },
  );
  assert.deepEqual(balances(s), [107, 115]);
  const t = fundedRoom();
  leave(t, 2);
  assert.equal(t.builds[0].funding, undefined);
  assert.deepEqual(balances(t), [70, 80]);
});
test("Gifts validate amount, recipient and funds, and survive compact and JSON updates", () => {
  const s = room(2);
  const [a, b] = s.players;
  const send = (amount, to = b.id) => act(s, a, { op: "giveGold", to, amount });
  for (const amount of [0, -10, 11, 1.5, "10", NaN, Infinity, null])
    assert.ok(send(amount));
  assert.ok(send(10, a.id));
  assert.ok(send(10, 123));
  b.offline = true;
  assert.ok(send(10));
  b.offline = false;
  const encode = compactEncoder(),
    decode = compactDecoder(),
    prev = snapshot(s);
  decode(encode(1, prev).buffer);
  for (const amount of [10, 25, 50]) assert.equal(send(amount), undefined);
  assert.match(send(25), /gold/);
  const frame = decode(encode(2, snapshot(s), 1, prev).buffer).frame;
  for (const state of [s, unpack(frame), unpack(JSON.parse(pack(s)))]) {
    assert.ok(state.personal);
    assert.deepEqual(balances(state), [15, 185]);
  }
  act(s, a, { op: "travel", map: 0, mode: 0 });
  assert.deepEqual(balances(s), [15, 185]);
});
test("A four-player Keep reserves two slots each and leaves a ninth flexible", () => {
  const s = room();
  earn(s, 1000);
  assert.equal(limit(s), 9);
  for (const x of [-9, -6, -3]) assert.equal(place(s, 0, x), undefined);
  assert.match(place(s, 0, 0), /reserved/);
  assert.equal(slotsLeft(s, s.players[0], limit(s)), 0);
  for (const i of [1, 2, 3]) {
    assert.equal(place(s, i, 3 * i, 0), undefined);
    assert.equal(place(s, i, 3 * i, 3), undefined);
  }
  assert.equal(s.builds.length, 9);
  assert.match(place(s, 3, 0), /limit/);
  act(s, s.players[0], { op: "sell", id: s.builds[0].id });
  assert.equal(place(s, 3, 0), undefined);
});
test("Deposits from pickups, uncollected drops, rush and hunt payouts reach every wallet", () => {
  const s = room();
  s.wave = 3;
  for (const p of s.players) act(s, p, { op: "ready" });
  s.drops.push(
    { id: s.uid++, x: -2, z: 7, value: 8 },
    { id: s.uid++, x: 10, z: 7, value: 4 },
  );
  tick(s, {}, 0.05);
  assert.deepEqual(balances(s), [72, 72, 72, 72]);
  s.hunt = 1;
  s.left = 0;
  tick(s, {}, 0.05);
  assert.deepEqual(balances(s), [101, 101, 100, 100]);
  for (const p of s.players) {
    act(s, p, { op: "rush", yes: true, wave: 4, map: 0 });
    act(s, p, { op: "ready" });
  }
  s.left = 0;
  tick(s, {}, 0.05);
  assert.equal(s.gold, 402 + 70 + 55);
  assert.deepEqual(balances(s), [132, 132, 132, 131]);
});
test("Permanent departures redistribute wallets and towers without farming join gold", () => {
  const s = room(2);
  place(s, 1);
  leave(s, 1);
  assert.deepEqual(balances(s), [150]);
  assert.equal(s.builds[0].owner, s.players[0].id);
  for (let i = 0; i < 3; i++) {
    join(s, 10 + i, "Guest", { hero: 2 });
    assert.deepEqual(balances(s), [150, 0]);
    leave(s, 1);
  }
  join(s, 30, "New", { hero: 1 });
  join(s, 31, "Newer", { hero: 1 });
  assert.deepEqual(balances(s), [150, 0, 40]);
  s.phase = "Defeat";
  act(s, s.players[0], { op: "reset" });
  assert.deepEqual(balances(s), [80, 80, 80]);
});
test("Game Night stages reset balances while solo and shared rooms keep a single purse", () => {
  const s = room(2, nightRun(1));
  act(s, s.players[0], { op: "giveGold", to: 2, amount: 25 });
  s.phase = "Victory";
  act(s, s.players[0], { op: "continue" });
  assert.deepEqual(balances(s), [105, 105]);
  const shared = fresh();
  join(shared, 1, "Solo", { hero: 0 });
  assert.equal(place(shared, 0), undefined);
  assert.equal(shared.gold, 120);
  join(shared, 2, "Guest", { hero: 1 });
  assert.ok(
    act(shared, shared.players[1], { op: "giveGold", to: 1, amount: 25 }),
  );
  act(shared, shared.players[1], { op: "sell", id: shared.builds[0].id });
  assert.equal(shared.gold, 160);
  assert.equal(unpack(JSON.parse(pack(shared))).personal, undefined);
});
