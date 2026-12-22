// Seeded build-phase stress test. Grant gold and mana to exercise slot turnover,
// shared purchases and funding refunds independently of combat difficulty.
import assert from "node:assert/strict";
import {
  fresh,
  limit,
  join,
  act,
  upgrade,
  towers,
  spot,
  repair,
} from "../public/game.js";
import {
  resetWallets,
  closeWallet,
  earn,
  slotInfo,
  slotsUsed,
  isLight,
  returnFunding,
  removeDefense,
} from "../public/economy.js";
import { heroes } from "../public/campaign.js";
import { snapshot, unpack } from "../public/net.js";
import { compactEncoder, compactDecoder } from "../public/wire.js";
let seed = 1013;
const n = (m) =>
    Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * m),
  pick = (a) => a[n(a.length)];
const sum = (a) => a.reduce((a, b) => a + b, 0);
function money(s) {
  return s.gold + sum(s.builds.map((b) => b.funding?.amount ?? 0));
}
let events = 0,
  samples = 0,
  denied = 0,
  over = 0,
  excess = 0,
  rosters = 0,
  applied = {},
  loanPeak = 0;
function check(s) {
  const cap = limit(s);
  assert.equal(s.gold, sum(s.players.map((p) => p.gold)));
  assert(s.players.every((p) => Number.isSafeInteger(p.gold) && p.gold >= 0));
  let used = 0,
    lent = 0,
    borrow = 0;
  for (const p of s.players) {
    const own = s.builds.filter((b) => b.owner === p.id);
    const light = own.filter((b) => isLight(b.type) && b.inherited == null);
    const blocked = s.builds.some((t) => t.inherited === p.slot);
    const pairs = new Set(
      own.filter((t) => t.inherited >= 0).map((t) => t.inherited),
    );
    for (const seat of pairs) {
      assert.equal(own.filter((b) => b.inherited === seat).length, 2);
      assert.equal(s.builds.filter((b) => b.inherited === seat).length, 2);
    }
    if (!blocked && light.length > 1) assert.equal(light[1].lender, undefined);
    const cost = own.length - pairs.size - (!blocked && light.length >= 2);
    const row = slotInfo(s, p, cap);
    assert.equal(row.pairOpen, !blocked && light.length === 1);
    assert(row.held >= 0 && row.open >= 0 && row.open <= cap);
    assert(row.lent + row.offered <= row.quota);
    assert(row.borrowed <= cost);
    lent += row.lent;
    borrow += row.borrowed;
    used += cost;
  }
  loanPeak = Math.max(loanPeak, lent);
  assert.equal(lent, borrow);
  assert.equal(used, slotsUsed(s));
  assert(used <= cap);
  assert(s.builds.length <= cap + 4);
  for (const b of s.builds) {
    assert(s.players.some((p) => p.id === b.owner));
    if (b.funding)
      assert(
        b.level === 2 &&
          s.players.some((p) => p.id === b.funding.id && p.id !== b.owner),
      );
    if (b.contributions)
      assert.equal(sum(b.contributions.map((row) => row[1])), b.spent);
  }
  if (used >= cap)
    assert(s.players.every((p) => slotInfo(s, p, cap).open === 0));
}
for (let map = 0; map < 8; map++)
  for (let party = 2; party <= 4; party++)
    for (let replay = 0; replay < 3; replay++) {
      const s = fresh(map, 0, Array(8).fill(7));
      resetWallets(s);
      let uid = 0;
      for (let i = 0; i < party; i++)
        join(s, ++uid, "Player", { hero: (i + replay + map) % 6 });
      const sites = [];
      for (let z = -14; z <= 14; z += 3)
        for (let x = -16; x <= 16; x += 3)
          if (spot(s, { x, z })) sites.push({ x, z });
      earn(s, 50000);
      const encode = compactEncoder(),
        decode = compactDecoder();
      let last,
        seq = 0;
      for (let j = 0; j < 5000; j++) {
        events++;
        s.fx.length = 0;
        const p = pick(s.players),
          b = pick(s.builds),
          own = b && s.players.find((u) => u.id === b.owner),
          other = pick(s.players.filter((u) => u !== p));
        const before = money(s),
          cap = limit(s),
          used = slotsUsed(s);
        const move = n(100);
        let who = p,
          cost = 0,
          cmd,
          skip = false;
        p.mana = 100;
        if (move < 35 || !b) {
          const type = heroes[p.hero].kit[pick([0, 1, 2, 3, 3, 3, 3, 3, 3, 4])];
          cmd = { op: "place", type, ...pick(sites) };
          cost = towers[type].price;
        } else if (move < 44) {
          cmd = { op: "sell", id: b.id };
          who = n(8) ? own : p;
          cost = -Math.floor(b.spent * 0.8);
        } else if (move < 47) {
          if (b.funding) returnFunding(s, b);
          removeDefense(s, b);
          skip = true;
          cmd = { op: "loss" };
        } else if (move < 60) {
          if (b.level === 5) continue;
          who = n(2) ? own : p;
          cmd = {
            op: "upgrade",
            id: b.id,
            fromLevel: b.level,
            ...(b.level === 2 ? { branch: 1 + n(3) } : {}),
          };
          cost = upgrade(b);
        } else if (move < 69) cmd = { op: "lendSlot", from: p.offered || 0 };
        else if (move < 75) cmd = { op: "reclaimSlot", from: p.offered || 0 };
        else if (move < 79) {
          cmd = { op: "giveGold", to: other.id, amount: pick([10, 25, 50]) };
        } else if (move < 84) {
          const target = s.builds.find(
            (t) => t.level === 2 && t.owner !== p.id && !t.funding,
          );
          cmd = { op: "fundPath", id: (target || b).id };
        } else if (move < 86) {
          const target = s.builds.find((t) => t.funding?.id === p.id);
          cmd = { op: "cancelFunding", id: (target || b).id };
        } else if (move < 93) {
          b.hp = 1 + n(b.max);
          cmd = { op: "repair", id: b.id };
          cost = repair(b);
        } else if (move < 98) {
          const extra = 1 + n(350);
          earn(s, extra);
          cost = -extra;
          cmd = { op: "earn" };
          skip = true;
        } else {
          rosters++;
          s.players.splice(s.players.indexOf(p), 1);
          closeWallet(s, p);
          if (slotsUsed(s) > cap) {
            over++;
            excess = Math.max(excess, slotsUsed(s) - cap);
          }
          check(s);
          join(s, ++uid, "New", { hero: n(6) });
          cmd = { op: "replace" };
          skip = true;
        }
        let err;
        if (!skip) err = act(s, who, cmd);
        if (err) {
          denied++;
          assert.equal(money(s), before);
          assert.equal(slotsUsed(s), used);
        } else {
          assert.equal(
            money(s),
            before - cost,
            JSON.stringify({ map, party, cmd, cost }),
          );
          applied[cmd.op] = (applied[cmd.op] || 0) + 1;
          if (cmd.op === "place") assert(slotsUsed(s) <= Math.max(cap, used));
        }
        check(s);
        if (j % 20 === 0) {
          const frame = snapshot(s);
          const bytes = encode(seq + 1, frame, seq, last);
          if (bytes) {
            last = frame;
            seq++;
            const wire = unpack(decode(bytes.buffer).frame);
            check(wire);
            assert.equal(money(wire), money(s));
            assert.deepEqual(
              wire.players.map((p) => slotInfo(wire, p, cap)),
              s.players.map((p) => slotInfo(s, p, cap)),
            );
            samples++;
          }
        }
      }
    }
console.log(
  JSON.stringify({
    events,
    applied,
    denied,
    samples,
    rosters,
    over,
    excess,
    loanPeak,
  }),
);
