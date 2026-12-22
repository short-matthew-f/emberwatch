import { heroes } from "../public/campaign.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  nightRun,
  join,
  act,
  tick,
  limit,
  towers,
  upgrade,
} from "../public/game.js";
import {
  resetWallets,
  closeWallet,
  earn,
  slotsLeft,
  slotInfo,
  slotsUsed,
  isLight,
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
  assert.deepEqual(balances(s), [65, 100]);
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
  assert.deepEqual(balances(s), [20, 100]);
  assert.match(place(s, 0, 4), /gold/);
  assert.match(act(s, owner, { op: "upgrade", id: b.id }), /gold/);
  act(s, owner, { op: "sell", id: b.id });
  assert.deepEqual(balances(s), [84, 100]);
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
  assert.deepEqual(balances(s), [65, 90]);
  const mana = helper.mana;
  assert.equal(act(s, helper, { op: "upgrade", id, fromLevel: 1 }), undefined);
  assert.equal(helper.mana, mana - 5);
  assert.equal(b.owner, owner.id);
  assert.equal(b.spent, 80);
  assert.deepEqual(balances(s), [65, 45]);
  assert.match(act(s, helper, { op: "fundPath", id }), /gold/);
  assert.match(act(s, owner, { op: "upgrade", id, fromLevel: 1 }), /changed/);
  assert.equal(act(s, owner, { op: "sell", id }), undefined);
  assert.deepEqual(balances(s), [93, 81]);
});
test("Only the owner chooses a funded path, and updates preserve every payer", () => {
  const s = room(3);
  earn(s, 30);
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
  assert.deepEqual(balances(s), [55, 45, 0]);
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
  assert.equal(b.funding.amount, 90);
  owner.mana = 5;
  assert.equal(act(s, owner, choice), undefined);
  assert.equal(b.branch, 2);
  assert.equal(owner.mana, 0);
  assert.deepEqual(balances(s), [55, 45, 0]);
  assert.equal(b.funding, undefined);
  assert.deepEqual(b.contributions, [
    [owner.id, 35],
    [helper.id, 45],
    [sponsor.id, 90],
  ]);
  sync();
  earn(s, 1200);
  assert.match(act(s, helper, { op: "upgrade", id, branch: 1 }), /builder/);
  for (const fromLevel of [3, 4]) {
    assert.equal(act(s, helper, { op: "upgrade", id, fromLevel }), undefined);
    sync();
  }
  assert.equal(b.level, 5);
  assert.equal(b.branch, 2);
  assert.deepEqual(balances(s), [455, 170, 400]);
  act(s, owner, { op: "sell", id });
  assert.deepEqual(balances(s), [483, 426, 472]);
});
function fundedRoom() {
  const s = room(3);
  earn(s, 30);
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
  assert.deepEqual(balances(s), [155, 145, 190]);
  act(s, sponsor, { op: "fundPath", id });
  act(s, owner, { op: "sell", id });
  assert.deepEqual(balances(s), [183, 181, 190]);
  const battle = fundedRoom();
  for (const p of battle.players) act(battle, p, { op: "ready" });
  battle.builds[0].hp = 0;
  tick(battle, {}, 0.05);
  assert.equal(battle.builds.length, 0);
  assert.deepEqual(balances(battle), [55, 45, 90]);
});
test("Permanent departures release pending funds and split departed investors' refunds", () => {
  const s = fundedRoom();
  leave(s, 0);
  assert.deepEqual(balances(s), [73, 117]);
  const b = s.builds[0];
  assert.equal(b.funding, undefined);
  act(
    s,
    s.players.find((p) => p.id === b.owner),
    { op: "sell", id: b.id },
  );
  assert.deepEqual(balances(s), [123, 131]);
  const t = fundedRoom();
  leave(t, 2);
  assert.equal(t.builds[0].funding, undefined);
  assert.deepEqual(balances(t), [100, 90]);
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
  assert.deepEqual(balances(s), [165]);
  assert.equal(s.builds[0].owner, s.players[0].id);
  for (let i = 0; i < 3; i++) {
    join(s, 10 + i, "Guest", { hero: 2 });
    assert.deepEqual(balances(s), [165, 0]);
    leave(s, 1);
  }
  join(s, 30, "New", { hero: 1 });
  join(s, 31, "Newer", { hero: 1 });
  assert.deepEqual(balances(s), [165, 0, 40]);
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
  assert.equal(shared.gold, 135);
  join(shared, 2, "Guest", { hero: 1 });
  assert.ok(
    act(shared, shared.players[1], { op: "giveGold", to: 1, amount: 25 }),
  );
  act(shared, shared.players[1], { op: "sell", id: shared.builds[0].id });
  assert.equal(shared.gold, 163);
  assert.equal(unpack(JSON.parse(pack(shared))).personal, undefined);
});

test("All staged prices keep path investment intact and reward early construction", () => {
  for (const [type, t] of towers.entries()) {
    const price = t.basePrice;
    const costs = [
      t.price,
      ...[1, 2, 3, 4].map((level) => upgrade({ type, level })),
    ];
    assert.equal(costs[0], 5 * Math.round((price * 0.7) / 5));
    assert.equal(costs[1], 5 * Math.round((price * 0.9) / 5));
    assert.equal(costs[0] + costs[1] + costs[2], price * 3.4, t.name);
    assert.equal(costs[3], 5 * Math.round((price * 2.3) / 5));
    assert.equal(costs[4], 5 * Math.round((price * 3.2) / 5));
  }
  assert.deepEqual(
    [towers[0].price, ...towers[0].upgrades],
    [35, 45, 90, 115, 160],
  );
});

test("Every hero can finish and replace their own light pair on a full field", () => {
  for (const [hero, { kit }] of heroes.entries()) {
    const s = room();
    const owner = s.players[0];
    owner.hero = hero;
    earn(s, 2400);
    const light = kit[3];
    assert.deepEqual(kit.filter(isLight), [light]);
    for (const x of [-9, -6])
      assert.equal(place(s, 0, x, 0, kit[0]), undefined);
    assert.equal(place(s, 0, -3, 0, light), undefined);
    for (const i of [1, 2, 3])
      for (const z of [0, 3]) assert.equal(place(s, i, 3 * i, z, 0), undefined);
    assert.equal(slotsUsed(s), 9);
    assert.match(place(s, 1, 0, 0, 13), /limit/);
    assert.match(place(s, 0, 0, 0, kit[0]), /limit/);
    const gold = owner.gold;
    assert.equal(place(s, 0, 0, 0, light), undefined);
    assert.equal(owner.gold, gold - towers[light].price);
    assert.equal(s.builds.length, 10);
    assert.equal(slotsUsed(s), 9);
    assert.match(place(s, 0, 0, 3, light), /limit/);
    act(s, owner, { op: "sell", id: s.builds[2].id });
    assert.match(place(s, 1, -3, 0, 13), /limit/);
    assert.equal(place(s, 0, -3, 0, light), undefined);
    assert.equal(slotsUsed(s), 9);
  }
});

const lend = (s, p, from = 0) => act(s, p, { op: "lendSlot", from });
const reclaim = (s, p, from = 1) => act(s, p, { op: "reclaimSlot", from });
const info = (s, p) => slotInfo(s, p, limit(s));
test("Voluntary loans use spare protected slots only and survive compact and JSON frames", () => {
  const s = room(),
    [builder, fighter, second, third] = s.players;
  earn(s, 2000);
  assert.equal(lend(s, fighter), undefined);
  assert.match(lend(s, fighter), /changed/);
  assert.equal(info(s, fighter).open, 2);
  assert.equal(info(s, builder).open, 4);
  assert.equal(reclaim(s, fighter), undefined);
  assert.equal(info(s, builder).open, 3);
  assert.equal(lend(s, fighter), undefined);
  assert.equal(lend(s, fighter, 1), undefined);
  assert.match(lend(s, fighter, 2), /protected/);
  assert.equal(reclaim(s, fighter, 2), undefined);
  for (const p of [second, third]) assert.equal(lend(s, p), undefined);
  assert.equal(info(s, builder).open, 6);
  const encode = compactEncoder(),
    decode = compactDecoder();
  const prev = snapshot(s);
  const before = unpack(decode(encode(1, prev).buffer).frame);
  assert.equal(info(before, before.players[0]).open, 6);
  for (const x of [-9, -6, -3]) assert.equal(place(s, 0, x), undefined);
  assert.equal(info(s, fighter).offered, 1);
  builder.mana = 0;
  assert.match(place(s, 0, 0), /Mana/);
  assert.equal(info(s, fighter).offered, 1);
  builder.mana = 100;
  for (const x of [0, 3, 6]) assert.equal(place(s, 0, x), undefined);
  assert.match(place(s, 0, 9), /reserved/);
  assert.ok(reclaim(s, fighter, 0));
  const after = unpack(decode(encode(2, snapshot(s), 1, prev).buffer).frame);
  for (const state of [s, after, unpack(JSON.parse(pack(s)))]) {
    assert.equal(info(state, state.players[0]).borrowed, 3);
    for (const p of state.players.slice(1)) {
      assert.equal(info(state, p).lent, 1);
      assert.equal(info(state, p).open, 1);
    }
  }
  act(s, builder, { op: "sell", id: s.builds[3].id });
  assert.equal(info(s, fighter).open, 2);
  assert.equal(info(s, builder).open, 0);
  assert.equal(info(s, builder).borrowed, 2);
  leave(s, 3);
  assert.equal(info(s, builder).borrowed, 0);
  assert.equal(info(s, second).lent, 0);
  assert.equal(s.builds.length, 5);
});

test("Borrowed space follows a surviving light and returns on destruction, including wave retry", () => {
  const s = room(),
    [builder, fighter] = s.players;
  earn(s, 2000);
  assert.equal(lend(s, fighter), undefined);
  for (const x of [-9, -6, -3]) assert.equal(place(s, 0, x), undefined);
  for (const x of [0, 3]) assert.equal(place(s, 0, x, 0, 13), undefined);
  act(s, builder, { op: "sell", id: s.builds[3].id });
  assert.equal(info(s, fighter).lent, 1);
  assert.equal(info(s, builder).pairOpen, true);
  for (const p of s.players) act(s, p, { op: "ready" });
  assert.match(lend(s, fighter), /Build/);
  s.builds.at(-1).hp = 0;
  tick(s, {}, 0.05);
  assert.equal(info(s, fighter).lent, 0);
  assert.equal(info(s, fighter).held, 2);
  s.phase = "Defeat";
  assert.equal(act(s, builder, { op: "retryWave" }), undefined);
  assert.equal(info(s, s.players[1]).lent, 1);
  assert.equal(info(s, s.players[0]).pairOpen, true);
});

test("Solo and Shared Gold retain flat capacity and cannot offer slots", () => {
  const s = fresh(0, 0, Array(8).fill(1));
  join(s, 1, "One", { hero: 0 });
  for (let i = 0; i < 2; i++) {
    assert.equal(place(s, 0, -3 * i, 0, 13), undefined);
    assert.equal(slotsUsed(s), i + 1);
    assert.ok(lend(s, s.players[0]));
    if (!i) join(s, 2, "Two", { hero: 1 });
  }
});

test("Regrouping four borrowed lights always releases exactly one loan on a sale", () => {
  const s = room(3);
  const [builder, a, b] = s.players;
  earn(s, 900);
  for (const p of [builder, a]) {
    for (let n = 0; n < 3; n++) assert.equal(lend(s, p, n), undefined);
  }
  for (const x of [-9, -6, -3, 0])
    assert.equal(place(s, 0, x, 0, 13), undefined);
  assert.equal(info(s, a).lent, 3);
  const sell = (index) =>
    act(s, builder, { op: "sell", id: s.builds[index].id });
  sell(1);
  assert.equal(info(s, a).lent, 2);
  assert.equal(info(s, builder).canLend, false);
  assert.equal(info(s, b).available, 3);
  sell(0);
  assert.equal(info(s, a).lent, 1);
  sell(0);
  assert.equal(info(s, a).lent, 1);
  sell(0);
  assert.equal(info(s, a).lent, 0);
});

// A full Keep with four pairs, four Longbows and one shared Longbow.
function pairedKeep() {
  const s = room();
  earn(s, 4000);
  for (const i of [0, 1, 2, 3]) {
    const x = -9 + 3 * i;
    for (const z of [0, 3]) assert.equal(place(s, i, x, z, 13), undefined);
    assert.equal(place(s, i, 3 + (i % 3) * 3, i === 3 ? 3 : 0, 0), undefined);
  }
  assert.equal(place(s, 0, 6, 3, 0), undefined);
  assert.equal(slotsUsed(s), 9);
  return s;
}

test("Inherited pairs stay together and keep their original footprint across seats and snapshots", () => {
  const s = pairedKeep();
  const encode = compactEncoder(),
    decode = compactDecoder();
  const prev = snapshot(s);
  decode(encode(1, prev).buffer);
  const [first, second] = s.builds;
  const payer = s.players[1];
  assert.equal(act(s, payer, { op: "upgrade", id: first.id }), undefined);
  assert.equal(act(s, payer, { op: "fundPath", id: first.id }), undefined);
  const reserved = first.funding.amount,
    before = s.gold;
  leave(s, 0);
  assert.equal(s.gold, before + reserved);
  assert.equal(first.funding, undefined);
  assert.equal(slotsUsed(s), 9);
  assert.equal(first.owner, second.owner);
  const after = unpack(decode(encode(2, snapshot(s), 1, prev).buffer).frame);
  for (const state of [s, after, unpack(JSON.parse(pack(s)))]) {
    assert.equal(slotsUsed(state), 9);
    assert.deepEqual(
      state.builds.slice(0, 2).map((b) => b.inherited),
      [0, 0],
    );
  }
  // Repeated joins and a second handoff cannot produce extra discounts.
  for (let i = 0; i < 4; i++) {
    join(s, 20 + i, "New", { hero: 0 });
    assert.ok(info(s, s.players.at(-1)).pairBlocked);
    assert.equal(slotsUsed(s), 9);
    leave(s, 3);
  }
  leave(
    s,
    s.players.findIndex((p) => p.id === first.owner),
  );
  assert.equal(first.owner, second.owner);
  assert.equal(slotsUsed(s), 9);
  const newOwner = s.players.find((p) => p.id === first.owner);
  assert.equal(act(s, newOwner, { op: "sell", id: second.id }), undefined);
  assert.equal(slotsUsed(s), 9);
  assert.equal(first.inherited, -1);
  assert.equal(act(s, newOwner, { op: "sell", id: first.id }), undefined);
  assert.equal(slotsUsed(s), 8);
  balances(s);
});

test("A replacement can lend the first slot freed without spending it twice", () => {
  const s = pairedKeep();
  leave(s, 3);
  join(s, 22, "New", { hero: 0 });
  const replacement = s.players.at(-1),
    builder = s.players[0];
  assert.equal(info(s, replacement).canLend, false);
  const wall = s.builds.at(-1);
  assert.equal(act(s, builder, { op: "sell", id: wall.id }), undefined);
  assert.equal(slotsUsed(s), 8);
  assert.equal(info(s, replacement).held, 1);
  assert.equal(lend(s, replacement), undefined);
  assert.equal(info(s, replacement).open, 0);
  assert.ok(lend(s, replacement, 1));
  assert.equal(place(s, 0, wall.x, wall.z, 0), undefined);
  assert.equal(s.builds.at(-1).lender, replacement.id);
  assert.equal(slotsUsed(s), 9);
});

test("Breaking an inherited pair restores the replacement's own pair and returns its second loan", () => {
  const s = room(2);
  earn(s, 4000);
  assert.equal(place(s, 1, -6, 0, 13), undefined);
  assert.equal(place(s, 1, -3, 0, 13), undefined);
  leave(s, 1);
  join(s, 13, "Replacement", { hero: 0 });
  earn(s, 4000);
  const [owner, newcomer] = s.players;
  assert.equal(lend(s, owner), undefined);
  for (const x of [0, 3, 6, 9]) assert.equal(place(s, 1, x, 3, 0), undefined);
  assert.equal(place(s, 1, 0, 0, 13), undefined);
  assert.equal(info(s, newcomer).pairOpen, false);
  assert.equal(place(s, 1, 3, 0, 13), undefined);
  assert.equal(info(s, newcomer).borrowed, 1);
  assert.equal(slotsUsed(s), 7);
  for (const p of s.players) act(s, p, { op: "ready" });
  s.builds[0].hp = 0;
  tick(s, {}, 0.05);
  assert.equal(info(s, newcomer).paired, true);
  assert.equal(info(s, owner).lent, 0);
  assert.equal(slotsUsed(s), 6);
  s.phase = "Defeat";
  assert.equal(act(s, owner, { op: "retryWave" }), undefined);
  assert.equal(slotsUsed(s), 7);
  assert.equal(info(s, s.players[1]).pairBlocked, true);
});

test("A level-five Longbow uses the builder's Craft even when a guest pays for both late upgrades", () => {
  for (const bonus of [0, 75]) {
    const s = room(2);
    earn(s, 600);
    const [owner, guest] = s.players;
    owner.bonus[1] = bonus;
    guest.bonus[1] = 75 - bonus;
    place(s, 0);
    const b = s.builds[0];
    const buy = { op: "upgrade", id: b.id };
    assert.equal(act(s, owner, buy), undefined);
    assert.equal(act(s, owner, { ...buy, branch: 3 }), undefined);
    assert.equal(act(s, guest, buy), undefined);
    assert.equal(act(s, guest, buy), undefined);
    assert.equal(b.spent, 445);
    for (const p of s.players) act(s, p, { op: "ready" });
    s.enemies = [
      {
        id: 100,
        x: 0,
        z: -2,
        hp: 3000,
        max: 3000,
        type: 0,
        engaged: true,
        stun: 2,
        slow: 0,
        cd: 0,
        pulse: 0,
        index: 1,
        lane: 1,
        offset: 0,
      },
    ];
    tick(s, {}, 0.05);
    assert.equal(
      b.damage,
      Math.round(towers[0].damage * 4.26 * (1 + bonus / 100)),
    );
    assert.equal(owner.damage, b.damage);
    assert.equal(guest.damage, 0);
  }
});
