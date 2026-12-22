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
    ...(type === 14 ? { pet: { x: type * 2, z: 6 } } : {}),
    ...(type >= 21 && type <= 25
      ? { troops: [null, { x: type * 2, z: 6, hp: 50 }] }
      : {}),
  }));
  const expected = [
    "arrow",
    "volley",
    "bolt",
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
    "pierce",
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
    "bolt",
    "lob",
    "fire",
    "pulse",
    "lob",
  ];
  const colors = [
    0x99ffee,
    0xffca57,
    0xffca57,
    null,
    0x99ffee,
    0xffcc55,
    0x68eaff,
    0x99ffee,
    0xff6633,
    0xc884ff,
    0x99ffee,
    0x53ff99,
    0x68eaff,
    towers[13].tint,
    towers[14].tint,
    0xff9483,
  ];
  for (const b of builds) {
    if (b.type === 3) continue; // The wall has no active attack.
    const shot = [
      0, 1, 2, 4, 7, 8, 9, 10, 14, 15, 16, 18, 21, 22, 23, 24, 25, 26, 27, 28,
      30,
    ].includes(b.type);
    const { x, z } = b.pet || b.troops?.[1] || b;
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

test("repairs animate only the Sanctuary at the source", () => {
  const builds = [
    { type: 20, x: 0, z: 0, id: 31 },
    { type: 11, x: 2, z: 0, id: 32 },
  ];
  const pulse = { x: 0, z: 0, tx: 1, tz: 2, color: 0x83ffa3 };
  assert.deepEqual(combatCue(pulse, { builds }), {
    kind: "heal",
    source: "o31",
    tower: 20,
  });
  assert.deepEqual(combatCue({ ...pulse, x: 2 }, { builds }), { kind: "heal" });
});
