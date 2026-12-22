import * as T from "three";
import { woodcuts } from "../public/woodcuts.js";
import { toyShop } from "../public/toy-shop.js";
import test from "node:test";
import assert from "node:assert/strict";
import { health, pose, attackPlan } from "../public/contact.js";
import { walk, enemyPose, fall, recoil, strike } from "../public/motion.js";
import { carvings } from "../public/figures.js";
import { heroes } from "../public/campaign.js";

const { Group } = T;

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

function group(parent, x = 0, y = 0, z = 0) {
  const part = new Group();
  parent.add(part);
  part.position.set(x, y, z);
  return part;
}
function shape(parent, color, x, y, z, w, h = w, d = w) {
  const part = group(parent, x, y, z);
  part.scale.set(w, h, d);
  return part;
}
const shop = toyShop({
  box: shape,
  ball: shape,
  cyl: shape,
  group,
  gem: shape,
  ring: shape,
});

test("the Ballista string follows the loaded bolt, snaps and returns to rest", () => {
  const body = new Group();
  shop(body, { type: 4, level: 1 }, 1);
  const {
    shaft: bolt,
    cradle,
    arms: [, { cord }],
  } = body.userData.bow;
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
  assert.ok(cradle.position.z < 0);
  draw(plan.end);
  assert.equal(bolt.position.z, rest);
  draw(plan.follow, true);
  assert.equal(bolt.position.z, rest);
  assert.equal(bolt.visible, true);
});

const figures = carvings({
  cut: woodcuts(T, new Map(), new Map()),
  box: shape,
  ball: shape,
  cyl: shape,
  group,
  gem: shape,
  ring: shape,
});
function finiteParts(body) {
  body.updateMatrixWorld(true);
  body.traverse((p) => {
    assert.ok(p.matrixWorld.elements.every(Number.isFinite));
    if (!p.isMesh) return;
    const attrs = p.geometry.attributes;
    for (const name of ["normal", "position", "color"]) {
      assert.equal(attrs[name].count, attrs.position.count);
      assert.ok(attrs[name].array.every(Number.isFinite), p.name);
    }
    p.geometry.computeBoundingSphere();
    const sphere = p.geometry.boundingSphere;
    assert.ok(
      sphere.radius > 0 && sphere.radius + sphere.center.length() < 5,
      p.name,
    );
  });
}
test("all six heroes and their articulated defenses can load, strike and settle", () => {
  const plan = attackPlan("sweep", 4);
  for (const [hero, { kit }] of heroes.entries()) {
    const unit = new Group();
    figures.hero(unit, { hero });
    for (const age of [0, plan.wind, plan.follow, plan.end]) {
      strike(unit, { hero, moving: true }, pose(plan, age), 0, age, false);
      finiteParts(unit);
    }
    for (const type of kit) {
      if (type === 5 || type === 6) continue;
      const body = new Group(),
        o = { type, level: 1 };
      shop(body, o, hero);
      for (const age of [0, plan.wind, plan.follow, plan.end]) {
        recoil(body, o, pose(plan, age), age, age, plan);
        finiteParts(body);
      }
    }
  }
});
test("the snare closes inward, the bell changes direction, and reduced motion leaves both open", () => {
  const plan = attackPlan("spikes", 1);
  for (const [hero, type] of [
    [0, 13],
    [3, 11],
  ]) {
    const body = new Group();
    shop(body, { type }, hero);
    const draw = (age, reduced = false) => {
      recoil(body, { type }, pose(plan, age, reduced), age, age, plan);
      const { jaws, bell } = body.userData;
      if (jaws)
        assert.ok(Math.abs(jaws[0].rotation.z + jaws[1].rotation.z) < 1e-6);
      return bell ? -bell.rotation.x : jaws[1].rotation.z;
    };
    assert.ok(draw(plan.wind) < 0);
    assert.ok(draw(plan.follow) > 0);
    assert.ok(draw(plan.follow, true) === 0);
    assert.ok(draw(plan.end) === 0);
  }
});
test("enemy rigs keep valid transforms through movement, warning, contact and stun", () => {
  const plan = attackPlan("hurt", 0, 3);
  for (let k = 0; k < 12; k++) {
    if (k === 10) continue;
    for (let j = 0; j < (k === 3 ? 9 : 1); j++) {
      const body = new Group(),
        unit = { type: k, id: 1, angle: 0 };
      if (k === 3) figures.boss(body, Math.min(j, 7), j === 8 ? 1 : 0);
      else figures.invader(body, k);
      const m = { body, side: -1 };
      for (const age of [0, plan.wind, plan.follow, plan.end]) {
        unit.stun = age === plan.end ? 1 : 0;
        walk(m, unit, 0.016, age, 0.05, false);
        enemyPose(
          m,
          unit,
          pose(plan, age),
          age < plan.wind ? 0.45 : 0,
          age,
          false,
        );
        finiteParts(body);
        for (const hand of body.userData.hands ?? []) {
          if (!hand.userData.sleeve) continue;
          const cuff = hand.userData.sleeve.localToWorld(
            new T.Vector3(0, 1, 0),
          );
          const fist = hand.localToWorld(new T.Vector3(0, 0.84, 0));
          assert.ok(cuff.distanceTo(fist) < 1e-6);
        }
      }
    }
  }
});
test("each formation reuses the carving but animates its own pivots", () => {
  const first = new Group(),
    second = new Group();
  for (const g of [first, second]) figures.invader(g, 1);
  const a = first.getObjectByName("swept ears"),
    b = second.getObjectByName("swept ears");
  assert.ok(a && b);
  assert.equal(a.geometry, b.geometry);
  assert.notEqual(a.parent, b.parent);
  const unit = { id: 1, type: 1, angle: 0 },
    m = { body: first, side: 1 };
  walk(m, unit, 0.016, 10, 0.16, false);
  enemyPose(m, unit, pose(null), 0, 10, false);
  assert.notEqual(a.parent.rotation.x, 0);
  assert.equal(b.parent.rotation.x, 0);
  walk(m, unit, 0.016, 26, 0.12, true);
  enemyPose(m, unit, pose(null), 0, 26, true);
  assert.equal(a.parent.rotation.x, 0);
});
test("the Ranger keeps the free hand and both string halves on the nock", () => {
  const g = new Group();
  figures.hero(g, { hero: 0 });
  const { arms, arrow, limbs } = g.userData;
  const plan = attackPlan("arrow", 6);
  for (const t of [0, plan.wind / 2, plan.wind, plan.follow, plan.end]) {
    strike(g, { hero: 0, moving: true }, pose(plan, t), 0, t, false);
    g.updateMatrixWorld();
    const nock = arrow.localToWorld(new T.Vector3(0, 0, -0.785));
    const hand = arms[0].userData.hand.getWorldPosition(new T.Vector3());
    assert.ok(nock.distanceTo(hand) < 1e-6);
    for (const limb of limbs) {
      const { side, string } = limb.userData;
      const root = string.localToWorld(new T.Vector3(0, -0.5 * side, 0));
      assert.ok(nock.distanceTo(root) < 1e-6);
    }
  }
});
test("boss swings cross the warning boundary smoothly and reduced motion cancels the release", () => {
  const body = new Group(),
    unit = { type: 3, id: 3, angle: 0 },
    m = { body, side: 1 };
  const draw = (ms, reduced = false) => {
    body.rotation.set(0, 0, 0);
    body.position.set(0, 0, 0);
    walk(m, unit, 0.016, ms, 0, reduced);
    enemyPose(
      m,
      unit,
      pose(null),
      Math.max(0, (1000 - ms) / 1000),
      ms,
      reduced,
    );
    return body.rotation.x;
  };
  assert.ok(draw(780) < 0);
  assert.ok(draw(950) > 0);
  assert.ok(Math.abs(draw(999) - draw(1000)) < 0.004);
  assert.equal(draw(1030, true), 0);
  assert.equal(draw(1090), 0);
});
test("an interrupted siege cast immediately lowers the Invoker's crystal", () => {
  const body = new Group(),
    unit = { type: 8, id: 2, angle: 0 },
    m = { body, side: 1 };
  figures.invader(body, 8);
  const crystal = body.userData.crystal;
  const rest = crystal.position.y;
  walk(m, unit, 0.016, 0, 0, false);
  enemyPose(m, unit, pose(null), 0, 820, false, 0.75);
  assert.ok(crystal.position.y > rest + 0.4);
  enemyPose(m, unit, pose(null), 0, 836, false, 0);
  assert.equal(crystal.position.y, rest);
});
