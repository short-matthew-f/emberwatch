import test from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { health, pose, attackPlan } from "../public/contact.js";
import { walk, enemyPose, fall, recoil } from "../public/motion.js";

test("a critical holds only the struck model at impact while damage keeps arriving", () => {
  const actor = {
    hp: 100,
    shownHp: 100,
    body: new Group(),
    side: 1,
    stride: 1,
    weight: 1,
  };
  const enemy = { type: 1, angle: 0, id: 7 };
  actor.contact = { at: 100, angle: Math.PI / 2, critical: true };
  health(actor, 60, 0, false);
  assert.equal(actor.shownHp, 100);
  function draw(time, reduced = false) {
    actor.body.rotation.set(0, 0, 0);
    actor.body.position.y = 0;
    walk(actor, enemy, 0.016, time, 0.1, reduced);
    enemyPose(actor, enemy, pose(null), 0, time, reduced);
    return actor.body.position.x;
  }
  health(actor, 60, 100, false);
  const kick = draw(100);
  assert.ok(kick > 0.3);
  actor.contact = { at: 125, angle: -Math.PI / 2 };
  health(actor, 56, 130, false);
  assert.equal(actor.shownHp, 56);
  assert.equal(draw(130), kick);
  assert.equal(actor.stride, 1);
  assert.equal(draw(135, true), 0);
  assert.ok(draw(240) < kick);
  assert.ok(actor.stride > 1);
  assert.equal(draw(400), 0);
});

test("a killing blow carries the victim along the impact direction before settling", () => {
  const m = {
    g: new Group(),
    body: new Group(),
    height: 0,
    pitch: 0,
    roll: 0,
    side: 1,
    type: 1,
    x: 2,
    z: 3,
    yaw: Math.PI,
    direction: Math.PI / 2,
    contact: { critical: true },
  };
  fall(m, 0.25);
  assert.ok(m.body.position.y > 0);
  fall(m, 0.64);
  assert.ok(m.g.position.x > 3);
  assert.equal(m.g.position.z, 3);
  assert.ok(Math.abs(m.body.position.y) < 1e-6);
  m.type = 3;
  fall(m, 0.64);
  assert.ok(m.g.position.x < 2.5);
  fall(m, 1);
  assert.ok(m.g.scale.x < 0.001);
});

test("the Ballista string follows the loaded bolt, snaps and returns to rest", () => {
  const body = new Group(),
    bolt = new Group(),
    limb = new Group(),
    cord = new Group();
  body.userData = { crown: new Group(), bolt, limbs: [limb] };
  limb.position.z = 0.61;
  limb.userData = { cord, side: 1, reach: 1.42 };
  const plan = attackPlan("pierce", 6);
  const draw = (age, reduced) =>
    recoil(body, { type: 4 }, pose(plan, age, reduced));
  draw(0);
  const rest = bolt.position.z;
  draw(plan.wind - 1);
  assert.ok(bolt.visible && bolt.position.z < rest);
  const tip = cord.position.z + (Math.sin(cord.rotation.y) * cord.scale.x) / 2;
  assert.ok(Math.abs(tip - bolt.position.z) < 1e-6);
  draw(plan.follow);
  assert.equal(bolt.visible, false);
  assert.ok(body.userData.crown.position.z < 0);
  draw(plan.end);
  assert.equal(bolt.position.z, rest);
  draw(plan.follow, true);
  assert.equal(bolt.position.z, rest);
  assert.equal(bolt.visible, true);
});
