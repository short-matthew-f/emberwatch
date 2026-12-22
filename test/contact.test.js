import test from "node:test";
import assert from "node:assert/strict";
import { attackPlan, flightTime, health, pose } from "../public/contact.js";
import { fresh, join, act, tick } from "../public/game.js";
import { pack, unpack } from "../public/net.js";

test("wind-up, release and recovery bracket the rendered impact", () => {
  for (const kind of [
    "arrow",
    "sweep",
    "lob",
    "bolt",
    "lightning",
    "beam",
    "spirit",
  ]) {
    const plan = attackPlan(kind, 7);
    assert.equal(plan.wind + flightTime(kind, 7), plan.contact);
    assert.equal(pose(plan, 0).load, 0);
    assert.equal(pose(plan, plan.wind).load, 1);
    assert.equal(pose(plan, plan.follow).strike, 1);
    assert.equal(pose(plan, plan.end).strike, 0);
    assert.equal(pose(plan, plan.wind, true).load, 0);
    assert.equal(pose(plan, plan.follow, true).spent, false);
  }
  assert.equal(attackPlan("lob", 7).contact, 400);
  assert.equal(attackPlan("sweep", 3).contact, 180);
  const contact = (type) => attackPlan("hurt", 0, type).contact;
  assert.ok(
    contact(1) < contact(0) &&
      contact(0) < contact(2) &&
      contact(2) < contact(3),
  );
});

test("a fast hit overtakes a flask without erasing its damage or direction", () => {
  const m = { hp: 100, shownHp: 100, contact: { at: 400, angle: 0.2 } };
  health(m, 70, 0, false);
  assert.equal(m.shownHp, 100);
  m.contact = { at: 230, angle: 2 };
  health(m, 56, 50, false);
  health(m, 56, 230, false);
  assert.equal(m.shownHp, 86);
  assert.equal(m.force, 14);
  assert.equal(m.direction, 2);
  health(m, 56, 400, false);
  assert.equal(m.shownHp, 56);
  assert.equal(m.force, 30);
  assert.equal(m.direction, 0.2);
  assert.equal(m.hits.length, 0);
});
test("reduced motion settles pending impacts immediately", () => {
  const m = { hp: 100, shownHp: 100, contact: { at: 200 } };
  health(m, 70, 0, false);
  health(m, 70, 10, true);
  assert.equal(m.shownHp, 70);
  assert.equal(m.hits, undefined);
  assert.equal(m.hurt, undefined);
});
test("target, attacker and boss cast IDs survive multiplayer alongside bridge flags", () => {
  const s = fresh();
  join(s, 1, "Hero", { hero: 0 });
  const p = s.players[0];
  act(s, p, { op: "ready" });
  s.next = 100;
  const e = {
    id: ++s.uid,
    x: p.x + 2,
    z: p.z,
    type: 2,
    lane: 1,
    route: 1,
    index: 3,
    angle: 0,
    hp: 650,
    max: 650,
    slow: 0,
    cd: 1,
    stun: 0,
    burn: 0,
    pulse: 5,
    stage: 1,
    speed: 0,
    offset: 0,
  };
  s.enemies.push(e);
  tick(s, { 1: { fire: true, auto: true } }, 0.05);
  assert.ok(e.hp < 650);
  const f = s.fx.find((f) => f.tx != null);
  assert.equal(f.targetId, e.id);
  f.targetUpper = true;
  s.fx.push({
    x: 1,
    z: 2,
    color: 0xff4834,
    r: 0.8,
    attacker: 921,
    upper: true,
  });
  s.marks.push({ x: 1, z: 2, r: 2, warning: 1.2, kind: 3, source: 44 });
  const frame = unpack(JSON.parse(pack(s)));
  const arrow = frame.fx.find((f) => f.tx != null);
  assert.equal(arrow.r, 0);
  assert.equal(arrow.targetId, e.id);
  assert.equal(arrow.targetUpper, true);
  const enemyHit = frame.fx.at(-1);
  assert.equal(enemyHit.attacker, 921);
  assert.equal(enemyHit.upper, true);
  assert.equal(enemyHit.targetUpper, false);
  assert.equal(enemyHit.r, 0.8);
  assert.equal(frame.marks.at(-1).source, 44);
});

test("A stopped charge kicks back along its approach and the wall settles without drift", async () => {
  const { ramPose, bracePose } = await import("../public/motion.js");
  const collision = { time: 1100, angle: Math.PI / 2, blocked: true };
  const model = () => ({
    collision,
    body: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      userData: { ramHead: { rotation: { x: 0 } } },
    },
  });
  const ram = model(),
    wall = model();
  ramPose(ram, {}, 1180, false);
  bracePose(wall, 1180, false);
  assert.ok(ram.body.position.x < -0.3);
  assert.ok(wall.body.position.x > 0);
  assert.ok(Math.abs(wall.body.position.z) < 0.0001);
  bracePose(wall, 1500, false);
  assert.equal(wall.body.position.x, 0);
  assert.equal(wall.collision, undefined);
  const quiet = model();
  ramPose(quiet, {}, 1180, true);
  bracePose(quiet, 1180, true);
  assert.deepEqual(quiet.body.position, { x: 0, y: 0, z: 0 });
  assert.equal(quiet.body.userData.ramHead.rotation.x, 0);
});
