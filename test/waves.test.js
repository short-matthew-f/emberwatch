import test from "node:test";
import assert from "node:assert/strict";
import { fresh, join, act, tick, forecast, nightRun } from "../public/game.js";
import { waveCount, waveTheme, bossWave } from "../public/waves.js";
import { profile, heroes } from "../public/campaign.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import { pack, unpack } from "../public/net.js";
import { battlePlan } from "../public/tactics.js";
import { night } from "../scripts/first-night.js";

function build(wave) {
  const s = fresh(0, 0, [], 2);
  join(s, 1, "Player", { hero: 1 });
  s.wave = wave;
  return s;
}
test("Air Raid alternates flanks and keeps center runners moving. The Royal Guard brings escorts on the same road", () => {
  const s = build(6);
  const { gates } = forecast(s);
  assert.equal(waveTheme(s).name, "Air Raid");
  assert.equal(gates[1].types[7], 0);
  assert.ok(gates[1].types[1] > 0);
  assert.ok(gates[0].types[7] > 0 && gates[2].types[7] > 0);
  assert.match(battlePlan(s), /alternating sides/);
  const queue = () =>
    forecast(s)
      .gates.flatMap((g, lane) => g.queue.map((e) => ({ ...e, lane })))
      .sort((a, b) => b.slot - a.slot);
  const flanks = queue()
    .filter((e) => e.type === 7 && e.slot <= 12)
    .map((e) => e.lane);
  assert.deepEqual(flanks, [2, 2, 2, 0, 0, 0]);
  s.wave = 7;
  assert.equal(waveTheme(s).name, "Royal Guard");
  const last = queue().slice(-12);
  assert.deepEqual(
    last.map((e) => e.type),
    [2, 0, 11, 0, 0, 1, 2, 0, 5, 0, 0, 1],
  );
  assert.ok(last.slice(0, 6).every((e) => e.lane === last[0].lane));
  assert.ok(last.slice(6).every((e) => e.lane === last[6].lane));
  assert.notEqual(last[0].lane, last[6].lane);
});
test("New waves save, resume and award regular loot before the eighth-wave boss", () => {
  const s = build(6),
    p = s.players[0];
  for (let wave = 6; wave <= 8; wave++) {
    assert.equal(s.wave, wave);
    assert.equal(
      restoreCheckpoint(
        checkpoint(s),
        [],
        heroes.map(() => profile()),
      ).wave,
      wave,
    );
    assert.equal(forecast(s).gates[1].types[3], +(wave === 8));
    act(s, p, { op: "ready" });
    s.left = 0;
    tick(s, {}, 0.05);
    assert.equal(p.reward.boss, wave === 8);
    assert.equal(!!p.reward.clear, wave === 8);
    assert.equal(s.phase, wave === 8 ? "Victory" : "Build");
  }
  for (const special of [fresh(0, 3), nightRun(1867)]) {
    special.wave = 6;
    assert.equal(waveCount(special), 6);
    assert.equal(waveTheme(special), undefined);
    assert.ok(bossWave(special));
  }
});
test("Standard Keep waves sustain a minute of combat without forcing a wait after the last enemy", () => {
  const game = night([0], 0, 1867, "Six, intermittent fire", true);
  assert.equal(game.win, 1);
  assert.equal(game.reports.length, 8);
  for (const r of game.reports) assert.ok(r.seconds >= 60, JSON.stringify(r));
});
test("A dragged heading survives snapshots and checkpoints. Only the builder can turn or relocate in Personal Gold", () => {
  const s = build(1),
    p = s.players[0];
  assert.equal(
    act(s, p, { op: "place", type: 4, x: 0, z: 0, heading: 0.54 }),
    undefined,
  );
  const b = s.builds[0],
    id = b.id;
  assert.equal(act(s, p, { op: "rotate", id, heading: -1.23 }), undefined);
  assert.equal(unpack(JSON.parse(pack(s))).builds[0].angle, -1.23);
  assert.equal(
    restoreCheckpoint(
      checkpoint(s),
      [],
      heroes.map(() => profile()),
    ).builds[0].heading,
    -1.23,
  );
  for (const heading of [NaN, Infinity, null, "0"])
    assert.ok(act(s, p, { op: "rotate", id, heading }));
  assert.equal(b.heading, -1.23);
  assert.equal(
    act(s, p, { op: "move", id, x: 3, z: 1, heading: 1.45 }),
    undefined,
  );
  assert.equal(b.angle, 1.45);
  join(s, 2, "Helper", { hero: 1 });
  s.personal = true;
  assert.match(
    act(s, s.players[1], { op: "rotate", heading: 0, id }),
    /builder/,
  );
  assert.equal(b.angle, 1.45);
});
