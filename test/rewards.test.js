import test from "node:test";
import assert from "node:assert/strict";
import { fresh, nightRun, join, act, tick } from "../public/game.js";
import { pack, unpack } from "../public/net.js";
import { profile, loot } from "../public/campaign.js";
import { packSize } from "../public/forge.js";
import { knows } from "../public/sets.js";
import {
  receive,
  swapPrize,
  prizeCard,
  waveReward,
  campFinds,
  nightPrize,
} from "../public/rewards.js";

const roundTrip = (s) => unpack(JSON.parse(pack(s)));
function clear(s, wave) {
  s.wave = wave;
  s.phase = "Battle";
  s.left = 0;
  tick(s, {}, 0.05);
}
const boss = (origin = 0) => ({ ...loot(8, 0, origin), wave: 8, value: 18 });
const player = { id: 1, hero: 0, name: "Pip" };
test("wave finds outlive private claims, preserve player order and expire at ready", (t) => {
  const s = fresh(0, 0, [], 0);
  for (let i = 1; i <= 4; i++) join(s, i, "Player" + i, { hero: i });
  t.mock.method(Math, "random", () => 0.95);
  clear(s, 1);
  const frame = pack(s);
  assert.ok(s.players.every((p) => p.find.rarity === 3));
  for (const p of s.players) p.reward = null;
  assert.equal(pack(s), frame);
  const state = roundTrip(s);
  assert.deepEqual(
    state.players.map((p) => p.find),
    s.players.map((p) => p.find),
  );
  assert.equal(state.players[0].reward, undefined);
  assert.match(campFinds(state, 1), /Wave 1 finds · 4/);
  delete s.players[1].find;
  assert.equal(roundTrip(s).players[1].find, undefined);
  assert.equal(roundTrip(s).players[2].find.rarity, 3);
  const find = s.players[0].find;
  for (const p of s.players) act(s, p, { op: "ready" });
  assert.equal(s.phase, "Battle");
  assert.ok(s.players.every((p) => !p.find));
  const battle = pack(s);
  s.players[0].find = find;
  assert.equal(pack(s), battle);
});
test("common solo rewards use the small toast", (t) => {
  const s = fresh();
  join(s, 1, "Pip", { hero: 0 });
  t.mock.method(Math, "random", () => 0.2);
  clear(s, 1);
  const save = profile(),
    p = s.players[0];
  assert.equal(campFinds(roundTrip(s), 1), "");
  assert.equal(waveReward(s, p, receive(save, p.reward), save, ""), "");
});
test("Keep, Free Play and Endless boss summaries round-trip without creating gear", () => {
  for (const s of [fresh(0, 0, [], 0), fresh(4, 1), fresh(7, 3)]) {
    join(s, 1, "Pip", { hero: 0 });
    clear(s, s.mode === 3 ? 6 : 8);
    const state = roundTrip(s);
    assert.deepEqual(state.campaign, s.campaign);
    const p = state.players[0],
      save = profile();
    assert.equal(p.find.origin, s.map);
    assert.equal(p.find.boss, true);
    assert.equal(p.find.xp, undefined);
    assert.match(prizeCard(p, save), /Legendary/);
    assert.doesNotMatch(prizeCard(p, save), /swapPrize/);
    assert.deepEqual(save, profile());
    if (s.mode === 3) assert.equal(state.phase, "Build");
    else {
      act(s, s.players[0], { op: "reset" });
      assert.equal(roundTrip(s).players[0].find, undefined);
    }
  }
});
test("duplicate rolls still swap the exact newly received relic and respect stat caps", () => {
  const save = profile();
  const first = receive(save, boss());
  assert.equal(first.first, true);
  assert.equal(first.item, save.gear[0]);
  assert.equal(swapPrize(save, first), false);
  const second = receive(save, boss());
  const third = receive(save, boss());
  assert.equal(third.first, false);
  assert.notEqual(second.item, third.item);
  assert.deepEqual(second.item, third.item);
  assert.equal(swapPrize(save, third), true);
  assert.equal(save.gear[0], third.item);
  assert.equal(swapPrize(save, third), true);
  assert.equal(save.gear[0], first.item);
  assert.equal(save.bag[0], third.item);
  assert.equal(save.bag[1], second.item);
  save.gear[1] = { slot: 1, stat: 0, value: 25 };
  save.gear[2] = { slot: 2, stat: 0, value: 25 };
  save.gear[3] = { slot: 3, stat: 0, value: 6 };
  const newRelic = receive(save, { ...boss(1), value: 19 });
  assert.match(prizeCard(player, save, newRelic), /\+1% Hero damage/);
  assert.match(
    prizeCard(player, save, newRelic),
    /Every fifth hit deals double damage/,
  );
  save.bag.shift();
  assert.equal(swapPrize(save, newRelic), false);
});
test("a fully locked pack salvages only the incoming item, keeping XP and learned patterns", () => {
  const save = profile();
  receive(save, boss());
  save.bag = Array.from({ length: packSize }, () => ({
    slot: 1,
    rarity: 1,
    value: 7,
    stat: 1,
    locked: true,
  }));
  const before = structuredClone(save.bag);
  const prize = receive(save, boss(2));
  assert.equal(save.xp, 140);
  assert.equal(save.shards, 8);
  assert.equal(prize.item, null);
  assert.equal(swapPrize(save, prize), false);
  assert.match(prizeCard(player, save, prize), /Auto-salvaged/);
  assert.doesNotMatch(prizeCard(player, save, prize), /swapPrize/);
  save.gear[1] = { ...save.bag[0] };
  const receipt = receive(save, {
    slot: 1,
    stat: 0,
    rarity: 3,
    value: 12,
    pattern: 1,
    xp: 35,
    wave: 1,
  });
  assert.equal(receipt.stored, false);
  assert.ok(knows(save, 1));
  assert.deepEqual(save.bag, before);
});
test("preview warns when a charm would break a pair or remove an active rune", () => {
  const save = profile();
  save.xp = 1200;
  save.gear[1] = { slot: 1, stat: 0, value: 9, pattern: 2 };
  save.gear[4] = { slot: 4, stat: 1, value: 11, pattern: 2, rune: 1 };
  const receipt = receive(save, {
    slot: 4,
    stat: 0,
    value: 13,
    pattern: 1,
    rarity: 3,
    xp: 35,
    wave: 1,
  });
  const preview = waveReward({ players: [player] }, player, receipt, save, "");
  assert.match(preview, /Lose Foundry · 2 pieces/);
  assert.match(preview, /Lose charm rune/);
  assert.match(preview, /-11% Tower damage/);
});
test("Game Night shows the route and keeps rewards entirely in the draft", () => {
  for (const stage of [0, 4]) {
    const s = nightRun(1867, stage);
    join(s, 1, "Pip", { hero: 0 });
    clear(s, 6);
    assert.equal(s.phase, "Victory");
    assert.ok(!s.players[0].reward);
    const state = roundTrip(s);
    assert.equal(state.players[0].find, undefined);
    assert.equal(campFinds(state, 1), "");
    assert.match(
      nightPrize(state),
      stage === 0 ? /Choose a boss relic/ : /Watch complete/,
    );
  }
});
