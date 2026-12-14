import test from "node:test";
import assert from "node:assert/strict";
import {
  chapters,
  campaignRecord,
  nextChapter,
  canStart,
  recordVictory,
  needsChapter,
  partyChapter,
} from "../public/progression.js";
import { fresh, join, act, tick } from "../public/game.js";
import { pack, unpack } from "../public/net.js";
const frame = (s) => unpack(JSON.parse(pack(s)));
function party(record = [], map = 0, mode = 0) {
  const s = fresh(map, mode, record);
  join(s, 1, "A", { hero: 2 });
  join(s, 2, "B", { hero: 3 });
  return s;
}
function finish(s, win = true, wave = s.mode === 3 ? 6 : 8) {
  s.wave = wave;
  for (const p of s.players) act(s, p, { op: "ready" });
  s.left = 0;
  if (!win) s.hp = 0;
  tick(s, {}, 0.05);
}
test("Campaign advances in order, preserves heroes and ends at The Ashen Crown", () => {
  const s = party();
  assert.deepEqual(chapters, [0, 1, 2, 3, 4, 6, 7, 5]);
  for (const [index, id] of chapters.entries()) {
    assert.equal(s.map, id);
    assert.equal(s.mode, 0);
    assert.equal(s.wave, 1);
    assert.equal(nextChapter(s.campaign), id);
    assert.deepEqual(
      s.players.map((p) => p.hero),
      [2, 3],
    );
    assert.equal(canStart(s.campaign, id, 1), false);
    for (const later of chapters.slice(index + 1))
      assert.equal(canStart(s.campaign, later, 0), false);
    finish(s);
    assert.equal(s.phase, "Victory");
    for (const p of s.players)
      assert.deepEqual(p.reward.clear, { map: id, mode: 0 });
    assert.equal(s.campaign[id], 1);
    assert.deepEqual(frame(s).campaign, s.campaign);
    assert.equal(nextChapter(s.campaign), chapters[index + 1]);
    act(s, s.players[1], { op: "continue" });
    assert.equal(s.phase, "Victory");
    act(s, s.players[0], { op: "continue" });
  }
  assert.equal(s.phase, "Victory");
  assert.equal(nextChapter(s.campaign), undefined);
  assert.equal(s.map, 5);
  act(s, s.players[0], { op: "harder" });
  assert.equal(s.mode, 1);
  assert.equal(s.map, 5);
});
test("Veteran and Nightmare are per-map replay clears. Continue resumes the first uncleared chapter", () => {
  const s = party();
  finish(s);
  for (const mode of [1, 2, 3]) assert.ok(canStart(s.campaign, 0, mode));
  for (const mode of [1, 2]) {
    act(s, s.players[0], { op: "harder" });
    assert.equal(s.mode, mode);
    finish(s);
    assert.equal(s.campaign[0], mode === 1 ? 3 : 7);
  }
  act(s, s.players[0], { op: "harder" });
  assert.equal(s.phase, "Victory");
  act(s, s.players[0], { op: "continue" });
  assert.equal(s.map, 1);
  assert.equal(s.mode, 0);
  const host = s.players[0];
  assert.match(act(s, host, { op: "travel", map: 1, mode: 1 }), /locked/);
  assert.match(
    act(s, host, {
      op: "travel",
      map: 3,
      mode: 0,
      freePlay: true,
      campaign: chapters.map(() => 7),
    }),
    /locked/,
  );
  act(s, s.players[1], { op: "travel", map: 0, mode: 2 });
  assert.equal(s.map, 1);
  act(s, host, { op: "travel", map: 0, mode: 2 });
  assert.equal(s.map, 0);
  assert.equal(s.mode, 2);
  finish(s, false);
  assert.equal(s.phase, "Defeat");
  act(s, s.players[0], { op: "continue" });
  assert.equal(s.phase, "Defeat");
  act(s, s.players[0], { op: "reset" });
  assert.equal(s.map, 0);
  assert.equal(s.mode, 2);
  assert.equal(s.campaign[0], 7);
});
test("No campaign awards for early waves, defeats, Free Play, Endless or joining after victory", () => {
  const s = party();
  finish(s, true, 5);
  assert.equal(s.players[0].reward.clear, undefined);
  assert.equal(nextChapter(s.campaign), 0);
  finish(s, false);
  assert.equal(nextChapter(s.campaign), 0);
  const free = party(null, 7, 2);
  finish(free);
  assert.equal(free.phase, "Victory");
  assert.equal(free.players[1].reward.clear, undefined);
  assert.equal(frame(free).campaign, null);
  const endless = party([1], 0, 3);
  finish(endless);
  assert.equal(endless.wave, 7);
  assert.equal(endless.players[0].reward.clear, undefined);
  assert.equal(endless.campaign[0], 1);
  const late = party();
  finish(late);
  join(late, 3, "Late", { hero: 1 });
  assert.equal(late.players[2].reward, undefined);
});
test("Progress is sequential across saves, guest rewards and map IDs", () => {
  for (const input of [undefined, {}, null, ["1"], [2], [8], [true]])
    assert.deepEqual(campaignRecord(input), Array(8).fill(0));
  const record = campaignRecord([1, 5, 0, 7, 7, 7, 7, 7]);
  assert.deepEqual(record, [1, 5, 0, 0, 0, 0, 0, 0]);
  assert.equal(recordVictory(record, 3, 0), false);
  assert.equal(recordVictory(record, 2, 2), false);
  assert.equal(recordVictory(record, 2, 0), true);
  assert.equal(recordVictory(record, 2, 2), true);
  assert.equal(record[2], 5);
  for (const bad of [1.5, -1, 8, "0", null, undefined]) {
    assert.equal(canStart(record, bad, 0), false);
    assert.equal(canStart(null, 0, bad), false);
  }
  assert.equal(fresh(5, 0, record).map, 3);
});
test("A guest reconnecting after Continue can still claim the previous victory", () => {
  const s = party();
  finish(s);
  const [host, guest] = s.players;
  host.reward = null;
  guest.offline = true;
  act(s, host, { op: "continue" });
  assert.equal(s.map, 1);
  assert.equal(s.players[0].reward, undefined);
  assert.equal(s.players[1].offline, true);
  assert.equal(s.players[1].reward, guest.reward);
  assert.deepEqual(s.players[1].reward.clear, { map: 0, mode: 0 });
});

test("Catch-up follows the least advanced player through branched maps and a completed campaign", () => {
  const s = fresh(5, 0, Array(8).fill(7));
  join(s, 1, "Host", { hero: 0 });
  join(s, 2, "Newcomer", { hero: 1 }, 5);
  join(s, 3, "Friend", { hero: 3 }, 6);
  assert.equal(partyChapter(s), 6);
  assert.deepEqual(
    frame(s).players.map((p) => p.cleared),
    [8, 5, 6],
  );
  assert.ok(needsChapter(s.players[1], 6, 1));
  assert.equal(needsChapter(s.players[1], 6, 0), false);
  finish(s);
  assert.equal(s.players[1].cleared, 5);
  assert.equal(partyChapter(frame(s)), 6);
  act(s, s.players[1], { op: "together", map: 6 });
  assert.equal(s.phase, "Victory");
  assert.match(act(s, s.players[0], { op: "together", map: 7 }), /changed/);
  for (const id of [6, 7, 5]) {
    act(s, s.players[0], { op: "together", map: id });
    assert.equal(s.map, id);
    assert.equal(s.mode, 0);
    assert.equal(s.phase, "Build");
    assert.deepEqual(
      s.players.map((p) => p.hero),
      [0, 1, 3],
    );
    finish(s);
  }
  assert.equal(partyChapter(s), undefined);
  assert.deepEqual(
    frame(s).players.map((p) => p.cleared),
    [8, 8, 8],
  );
});
test("Adventure counts ignore replays, defeats, invalid guest data and Free Play", () => {
  const s = fresh(0, 2, [1, 1, 1]);
  join(s, 1, "Host", {}, 3);
  join(s, 2, "Guest", {}, 42);
  assert.equal(s.players[1].cleared, 0);
  assert.equal(partyChapter(s), 0);
  finish(s);
  assert.deepEqual(
    s.players.map((p) => p.cleared),
    [3, 0],
  );
  act(s, s.players[0], { op: "together", map: 0 });
  finish(s, false);
  assert.deepEqual(
    s.players.map((p) => p.cleared),
    [3, 0],
  );
  act(s, s.players[0], { op: "together", map: 0 });
  assert.equal(s.phase, "Defeat");
  const free = party(null);
  finish(free);
  assert.equal(partyChapter(free), undefined);
  act(free, free.players[0], { op: "together", map: 0 });
  assert.equal(free.phase, "Victory");
  assert.ok(!("cleared" in frame(free).players[0]));
});
test("The recommendation respects room unlocks, host changes and reconnect windows", () => {
  const s = party([1, 1], 2);
  join(s, 3, "Behind", {}, 1);
  s.players[2].offline = true;
  join(s, 4, "Ahead", {}, 8);
  assert.equal(partyChapter(s), 1);
  s.players = s.players.slice(2);
  assert.equal(partyChapter(s), 1);
  s.players.shift();
  assert.equal(partyChapter(s), 2);
  finish(s);
  assert.equal(s.players[0].cleared, 8);
  assert.equal(partyChapter(s), 3);
  assert.equal(canStart(s.campaign, 6, 0), false);
});
test("Party progression data stays out of battle frames", () => {
  const s = party([7, 5], 2);
  assert.deepEqual(
    frame(s).players.map((p) => p.cleared),
    [2, 2],
  );
  for (const p of s.players) act(s, p, { op: "ready" });
  const data = pack(s);
  assert.equal(s.phase, "Battle");
  assert.ok(!("cleared" in frame(s).players[0]));
  s.players[1].cleared = 0;
  assert.equal(pack(s), data);
});
