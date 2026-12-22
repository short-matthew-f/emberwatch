import test from "node:test";
import { heroes } from "../public/campaign.js";
import assert from "node:assert/strict";
import { fresh, join, act, tick } from "../public/game.js";
import { pack, unpack, decoder, binaryFrame } from "../public/net.js";

function encounter() {
  const s = fresh(5);
  join(s, 1, "A", { hero: 0 });
  join(s, 2, "B", { hero: 3 });
  for (const x of [1, -8, -3])
    act(s, s.players[0], { op: "place", type: 0, x, z: 1 });
  for (const b of s.builds) b.cd = 30;
  s.wave = 8;
  for (const p of s.players) act(s, p, { op: "ready" });
  s.next = 100;
  s.enemies = [0, 1].map((lane) => ({
    id: s.uid++,
    type: 3,
    hp: 500,
    max: 1000,
    stage: 2,
    x: lane ? 0 : -7,
    z: -2,
    lane,
    index: 1,
    offset: 0,
    pulse: 0,
    speed: 1,
    cd: 0,
    slow: 0,
    stun: 0,
    burn: 0,
  }));
  return s;
}

test("Sovereigns aim for nearby defenses and telegraph their volleys independently", () => {
  const s = encounter();
  tick(s, {}, 0.05);
  assert.deepEqual(
    s.marks.filter((m) => m.kind === 1).map((m) => m.x),
    [-8, 1],
  );
  const heroMarks = s.marks.filter((m) => m.kind === 3);
  assert.equal(heroMarks.length, 4);
  const [a, b] = s.enemies;
  // Leave one of the first boss's circles occupied. Move the other cast's circles away.
  for (const m of heroMarks) {
    if (m.source === b.id || m.x > 0) m.z = -8;
    m.warning = 0.01;
  }
  tick(s, {}, 0.05);
  assert.ok(!a.exposed);
  assert.ok(b.exposed > 1.9 && b.cd > 1.9);
  assert.equal(s.players[0].hp, 88);
  assert.equal(s.players[1].hp, 135);
  for (let i = 0; i < 41; i++) tick(s, {}, 0.05);
  assert.ok(b.exposed <= 0);
});
test("Dash avoids a violet cast and the two-second opening replaces phase two armor", (t) => {
  t.mock.method(Math, "random", () => 0.99);
  const s = encounter(),
    p = s.players[0];
  const [boss] = s.enemies;
  s.enemies = [boss];
  boss.pulse = 10;
  // Isolate the exposure bonus outside the ward's rescue radius.
  p.z = -2;
  boss.x = p.x;
  boss.z = p.z - 2;
  s.marks = [
    { x: p.x, z: p.z, r: 2.5, kind: 3, source: boss.id, warning: 0.01 },
  ];
  act(s, p, { op: "dash" });
  tick(s, {}, 0.05);
  assert.equal(p.hp, p.max);
  assert.ok(boss.exposed > 0);
  tick(s, { 1: { fire: true, auto: true } }, 0.05);
  const damage = heroes[p.hero].power + 2 * s.wave;
  assert.equal(boss.hp, 500 - Math.round(damage * 1.25));
});
test("A missed ember or tower strike cannot expose a boss", () => {
  const s = encounter();
  s.marks = [0, 1].map((kind) => ({
    kind,
    x: 16,
    z: 10,
    r: 2.5,
    source: s.enemies[0].id,
    warning: 0.01,
  }));
  tick(s, {}, 0.05);
  assert.ok(s.enemies.every((e) => !e.exposed));
});
test("Binary frames preserve lane, violet telegraphs and which sovereign is exposed", () => {
  const s = encounter(),
    decode = decoder();
  tick(s, {}, 0.05);
  let previous;
  for (let n = 1; n <= 3; n++) {
    s.enemies[0].exposed = n === 2 ? 1.4 : 0;
    const bytes = Buffer.from(pack(s));
    const packet = binaryFrame(n, bytes, n - 1, previous);
    const frame = unpack(decode(packet.slice().buffer).frame);
    assert.deepEqual(
      frame.enemies.map((e) => e.lane),
      [0, 1],
    );
    assert.deepEqual(
      frame.enemies.map((e) => e.exposed),
      [+(n === 2), 0],
    );
    assert.equal(frame.marks.filter((m) => m.kind === 3).length, 4);
    previous = bytes;
  }
});
