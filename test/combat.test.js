import test from "node:test";
import assert from "node:assert/strict";
import { combatCue, bossTransition, motionOptions } from "../public/combat.js";
import { heroes } from "../public/campaign.js";
import { act, fresh, join, towers } from "../public/game.js";
import { pack, unpack } from "../public/net.js";

test("All skills and primary casts survive the multiplayer snapshot round trip", () => {
  const s = fresh();
  for (const [i, h] of heroes.slice(0, 4).entries()) {
    join(s, i + 1, h.name, { hero: i });
    const p = s.players[i];
    p.x = i;
    p.z = 1;
  }
  for (const p of s.players) act(s, p, { op: "ready" });
  s.fx = [];
  for (const p of s.players) {
    s.fx.push({
      x: p.x,
      z: 1,
      tx: 0,
      tz: 2,
      r: 0,
      color: heroes[p.hero].color,
    });
    act(s, p, { op: "burst" });
  }
  const frame = unpack(JSON.parse(pack(s)));
  const cues = frame.fx.map((f) => combatCue(f, frame));
  assert.deepEqual(
    cues.map((c) => c.kind),
    [
      "arrow",
      "ultimate",
      "sweep",
      "ultimate",
      "lightning",
      "ultimate",
      "spirit",
      "ultimate",
    ],
  );
  assert.deepEqual(
    cues.map((c) => c.source),
    ["p1", "p1", "p2", "p2", "p3", "p3", "p4", "p4"],
  );
});

test("A shot animates the nearest matching hero and leaves distant players alone", () => {
  const s = {
    players: [
      { id: 12, hero: 0, x: 1, z: 0 },
      { id: 3, hero: 0, x: 0, z: 0 },
    ],
  };
  const f = { x: 0.15, z: 0.05, tx: 0, tz: 1, color: heroes[0].color };
  assert.equal(combatCue(f, s).source, "p3");
  assert.equal(combatCue({ ...f, x: 10 }, s).source, undefined);
  assert.equal(
    combatCue({ ...f, color: 0xffd33d, num: 10 }, s).kind,
    "critical",
  );
  assert.equal(combatCue({ ...f, color: 0xffffff, num: 10 }, s).kind, "damage");
});
test("Defenses sharing shot colors use the firing structure or its companion", () => {
  const builds = towers.map((_, type) => ({
    type,
    x: type * 2,
    z: 2,
    id: 100 + type,
    ...([14, 20, 23, 24].includes(type) ? { pet: { x: type * 2, z: 6 } } : {}),
  }));
  const expected = [
    "bolt",
    "fire",
    "ice",
    null,
    "pierce",
    "rotor",
    "pulse",
    "lightning",
    "fire",
    "rift",
    "spirit",
    "heal",
    "ice",
    "spikes",
    "arrow",
    "decoy",
    "lob",
    "rift",
    "beam",
    "roots",
    "spirit",
    "bolt",
    "rotor",
    "spirit",
    "sweep",
    "rift",
    "lob",
    "fire",
    "pulse",
    "ice",
    "lob",
  ];
  const colors = [
    0x99ffee,
    0xff6633,
    0x68eaff,
    null,
    0x99ffee,
    0xffcc55,
    0x68eaff,
    0x99ffee,
    0xff6633,
    0xdf75ff,
    0x99ffee,
    0x53ff99,
    0x68eaff,
  ];
  for (const b of builds) {
    if (b.type === 3) continue; // The wall has no active attack.
    const shot = [
      0, 1, 4, 7, 8, 10, 14, 16, 18, 21, 23, 24, 26, 27, 30,
    ].includes(b.type);
    const { x, z } = b.pet || b;
    const f = {
      x,
      z,
      color: colors[b.type] ?? towers[b.type].tint,
      ...(shot ? { tx: 0, tz: 4 } : { r: 3 }),
    };
    const cue = combatCue(f, { builds });
    assert.equal(cue.source, "o" + b.id);
    assert.equal(cue.kind, expected[b.type], towers[b.type].name);
  }
  assert.equal(
    combatCue({ x: 7, z: 2, r: 3, color: towers[16].tint }, { builds }).kind,
    "blast",
  );
});
test("Boss transitions fire once for each advance and ignore repeated or older frames", () => {
  assert.equal(bossTransition(undefined, 2), "arrival");
  assert.equal(bossTransition(2, 2), null);
  assert.equal(bossTransition(2, 1), null);
  assert.equal(bossTransition(2, 3), "phase");
});
test("Motion defaults to system preferences and shake has an independent override", () => {
  assert.deepEqual(motionOptions(undefined, true, true), {
    reduced: true,
    shake: false,
  });
  assert.deepEqual(motionOptions("auto", false, true), {
    reduced: false,
    shake: true,
  });
  assert.deepEqual(motionOptions("full", true, false), {
    reduced: false,
    shake: false,
  });
  assert.deepEqual(motionOptions("reduced", false, true), {
    reduced: true,
    shake: false,
  });
});
