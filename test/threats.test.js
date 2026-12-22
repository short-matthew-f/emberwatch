import assert from "node:assert/strict";
import test from "node:test";
import { act, fresh, join, forecast, tick, nightRun } from "../public/game.js";
import { pack, unpack, binaryFrame, decoder } from "../public/net.js";
import {
  CHARGER,
  HEXER,
  DISRUPT,
  HEX_RADIUS,
  threatHint,
} from "../public/threats.js";
import { combatCue } from "../public/combat.js";
import { battlePlan } from "../public/tactics.js";
function fight(type, build = 0) {
  const s = fresh();
  join(s, 1, "Rowan", { hero: build === 6 ? 1 : 0 });
  const [p] = s.players;
  s.wave = 5;
  assert.equal(act(s, p, { op: "place", type: build, x: 0, z: 1 }), undefined);
  const [b] = s.builds;
  b.cd = 20;
  act(s, p, { op: "ready" });
  s.next = 0;
  s.left = type === CHARGER ? 15 : 23;
  tick(s, {}, 0.05);
  s.next = 100;
  const [e] = s.enemies;
  assert.equal(e.type, type);
  Object.assign(e, { x: 0, z: -3, index: 2, lane: 1, route: 1, offset: 0 });
  return {
    s,
    p,
    b,
    e,
    step(n = 1) {
      for (let i = 0; i < n; i++) tick(s, {}, 0.05);
    },
  };
}
const remote = (s) => unpack(JSON.parse(pack(s)));

test("Scout shows the right introductions, no extra troops and no rushes with twin bosses", () => {
  for (const s of [fresh(), nightRun(1867), fresh(5), fresh(7)]) {
    join(s, 1, "A");
    for (const wave of s.night ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 8]) {
      s.wave = wave;
      const { gates, total } = forecast(s);
      const count = (type) => gates.reduce((n, g) => n + g.types[type], 0);
      assert.equal(
        gates.reduce((n, g) => n + g.types.reduce((a, b) => a + b), 0),
        total,
      );
      assert.equal(
        count(CHARGER) > 0,
        wave >= 2 && !(wave === 8 && [5, 7].includes(s.map)),
      );
      assert.equal(count(HEXER) > 0, wave >= 4);
      assert.equal(battlePlan(s).includes("Hexer"), wave >= 4);
      assert.deepEqual(forecast(remote(s)), forecast(s));
    }
  }
});
test("Twin bosses bring one Hexer in Free Play, two on the Crown and six more in the Bastion escort", () => {
  for (const map of [5, 7])
    for (const record of [null, Array(8).fill(7)]) {
      const s = fresh(map, 1, record, 0);
      join(s, 1, "A");
      s.wave = 8;
      const count = forecast(s).gates.reduce(
        (total, g) => total + g.types[HEXER],
        0,
      );
      assert.equal(count, !record ? 1 : map === 7 ? 8 : 2);
      assert.deepEqual(forecast(s), forecast(remote(s)));
    }
});
test("A charge carries one launch and one correct impact through the co-op frame", () => {
  for (const [type, kind] of [
    [0, "ram"],
    [6, "brace"],
  ]) {
    const { s, e, step } = fight(CHARGER, type);
    const cues = [];
    for (let i = 0; i < 36; i++) {
      step();
      if (!s.fx.length) continue;
      const frame = remote(s);
      for (const f of frame.fx) {
        const cue = combatCue(f, frame).kind;
        if (["gallop", "ram", "brace", "hurt"].includes(cue)) cues.push(cue);
        if (cue === kind) assert.equal(f.attacker, e.id);
      }
    }
    assert.deepEqual(cues, ["gallop", kind]);
    e.cd = 0;
    e.stun = 0;
    step();
    assert.equal(s.fx.filter((f) => combatCue(f, s).kind === "hurt").length, 1);
  }
});
test("Charger telegraphs before rushing and doubles only its first hit", () => {
  const { s, e, b, step } = fight(CHARGER);
  step(10);
  assert.equal(e.z, -3);
  assert.ok(remote(s).enemies[0].windup > 0);
  assert.match(threatHint(s), /Charger/);
  step(16);
  assert.ok(remote(s).enemies[0].rushing);
  assert.ok(e.z > -2.75);
  step(10);
  assert.equal(b.max - b.hp, 42);
  assert.equal(e.rushing, undefined);
  e.cd = 0;
  step();
  assert.equal(b.max - b.hp, 63);
});
test("A wall absorbs a rush and stuns the Charger", () => {
  const { b, e, step } = fight(CHARGER, 6);
  step(36);
  assert.equal(b.hp, b.max);
  assert.ok(e.stun > 1);
  assert.equal(e.rushing, undefined);
});
test("Slow, root and stun can each cancel a rush during windup or in motion", () => {
  for (const status of ["slow", "root", "stun"])
    for (const elapsed of [8, 27]) {
      const { s, e, step } = fight(CHARGER);
      step(elapsed);
      s.fx = [];
      e[status] = 0.8;
      step();
      assert.ok(
        s.fx.every((f) => !["ram", "brace"].includes(combatCue(f, s).kind)),
      );
      assert.equal(e.windup, undefined);
      assert.equal(e.rushing, undefined);
      step(18);
      assert.ok(
        s.fx.every((f) => !["ram", "brace"].includes(combatCue(f, s).kind)),
      );
      assert.equal(e.windup, undefined);
      assert.equal(e.rushing, undefined);
    }
});
test("The Hexer locks a tower once. Any living hero can guard it, even on the last tick", () => {
  const { s, p, b, e, step } = fight(HEXER);
  step(47);
  assert.equal(e.hexTarget, b.id);
  assert.match(threatHint(s), /pink ring/);
  p.x = HEX_RADIUS;
  p.z = b.z;
  assert.match(threatHint(s), /Hold/);
  step(50);
  assert.equal(b.hex, undefined);
  assert.equal(e.hexTarget, undefined);
  assert.equal(e.windup, undefined);
});
test("Dead and disconnected heroes cannot guard. A teammate can clear a silence early", () => {
  for (const disabled of [{ dead: 5 }, { offline: true }]) {
    const { s, p, b, step } = fight(HEXER);
    Object.assign(p, { x: 0, z: 1 }, disabled);
    step(48);
    assert.equal(b.hex, 3);
    assert.match(threatHint(s), /restore/);
    const cooldown = b.cd;
    step(5);
    assert.equal(b.cd, cooldown);
    join(s, 2, "B");
    Object.assign(s.players[1], { x: 1, z: 1 });
    step();
    assert.equal(b.hex, undefined);
    assert.ok(b.cd < cooldown);
  }
});
test("Stun, killing the caster, losing the tower and pulling the caster away all interrupt", () => {
  for (const action of ["stun", "hp", "remove", "pull"]) {
    const { s, e, b, step } = fight(HEXER);
    step(12);
    if (action === "remove") b.hp = 0;
    else if (action === "pull") e.z = -12;
    else e[action] = action === "hp" ? 0 : 1;
    step(43);
    assert.equal(b.hex, undefined);
    assert.ok(!s.enemies.some((m) => m.hexTarget));
  }
});
test("Hex state expires on its own or at wave end and never affects ordinary walls", () => {
  const plain = fight(HEXER, 6);
  plain.step(50);
  assert.equal(plain.b.hex, undefined);
  const { s, b, e, step } = fight(HEXER);
  step(48 + 59);
  assert.ok(b.hex > 0);
  step();
  assert.equal(b.hex, undefined);
  b.hex = 2;
  e.hp = 0;
  s.left = 0;
  step();
  assert.equal(s.phase, "Build");
  assert.equal(b.hex, undefined);
});
test("Disrupt chooses a casting Hexer before a rushing Charger, then supports and nearby troops", () => {
  const { s, b, p, e, step } = fight(HEXER);
  step();
  assert.equal(
    act(s, p, { op: "priority", id: b.id, mode: DISRUPT }),
    undefined,
  );
  const unit = (id, type, x, traits = {}) => ({
    ...e,
    type,
    id,
    x,
    z: 1,
    cd: 20,
    speed: 0,
    hexTarget: undefined,
    windup: undefined,
    ...traits,
  });
  const grunt = unit(51, 0, 1);
  const healer = unit(52, 5, 2);
  const charger = unit(53, CHARGER, 3, { rushing: true });
  s.enemies.push(grunt, healer, charger);
  for (const target of [e, charger, healer, grunt]) {
    b.cd = 0;
    step();
    assert.equal(b.target, target.id);
    target.hp = 0;
  }
});
test("A multiplayer delta preserves the Hexer target, companion and silence separately from boss exposure", () => {
  for (const type of [0, 14]) {
    const { s, b, step } = fight(HEXER, type);
    step();
    const decode = decoder(),
      base = Buffer.from(pack(s));
    const start = unpack(decode(binaryFrame(1, base).buffer).frame);
    assert.equal(start.enemies[0].hexTarget, b.id);
    assert.equal(start.enemies[0].exposed, undefined);
    assert.equal(start.enemies[0].windup, 2.35);
    step(47);
    const end = unpack(
      decode(binaryFrame(2, Buffer.from(pack(s)), 1, base).buffer).frame,
    );
    assert.equal(end.enemies[0].hexTarget, undefined);
    assert.equal(end.builds[0].hex, 3);
    assert.equal(!!end.builds[0].pet, type === 14);
  }
});
