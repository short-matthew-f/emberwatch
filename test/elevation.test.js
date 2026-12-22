import assert from "node:assert/strict";
import test from "node:test";
import { maps, profile, heroes } from "../public/campaign.js";
import { checkpoint, restoreCheckpoint } from "../public/recovery.js";
import {
  fresh,
  act,
  join,
  spot,
  move,
  tick,
  rangeOf,
  trapWear,
} from "../public/game.js";
import {
  deckHeight,
  bridgePad,
  pickBuildSite,
  separateLevels,
  unprojectFloor,
  floorHeight,
  roadHeight,
} from "../public/elevation.js";
import { pack, unpack } from "../public/net.js";

test("Each terrace is buildable, boosts ranged defenses only and projects back to the same point", () => {
  let n = 0;
  for (const [id, map] of maps.entries()) {
    const s = fresh(id);
    for (const [x, z] of map.perches) {
      n++;
      assert.ok(spot(s, { x, z }));
      for (const type of [0, 3, 13]) {
        const b = { type, x, z, level: 2, branch: 2 };
        assert.equal(rangeOf(b, map), rangeOf(b) + (type === 0 ? 2 : 0));
        assert.equal(rangeOf({ ...b, z: z + 2 }, map), rangeOf(b));
      }
      for (let i = -2.5; i <= 2.5; i += 0.1) checkPick(map, x, z + i);
    }
    if (map.trench)
      for (let z = map.trench.north; z <= map.trench.south; z += 0.1)
        checkPick(map, map.trench.x, z);
  }
  assert.equal(n, 16);
});
function checkPick(map, x, z) {
  const p = unprojectFloor(map, { x, z: z - 0.75 * floorHeight(map, x, z) });
  assert.ok(Math.abs(p.z - z) < 0.001);
}
function crossing(type, x, z, lanes, offset = 0) {
  const s = fresh(4);
  join(s, 1, "Ranger", { hero: 0 });
  const p = s.players[0];
  assert.equal(act(s, p, { op: "place", type, x, z }), undefined);
  act(s, p, { op: "ready" });
  s.left = 1;
  s.next = 100;
  for (const lane of lanes)
    s.enemies.push({
      id: 55 + lane,
      type: 0,
      lane,
      route: lane,
      index: 1,
      x: x + offset,
      z,
      hp: 1000,
      max: 1000,
      speed: 0,
      offset: 0,
      angle: 0,
      burn: 0,
      slow: 0,
      cd: 10,
      stun: 0,
      pulse: 2,
      stage: 1,
    });
  tick(s, {}, 0.05);
  return s;
}
test("A Longbow can hit beyond normal reach from a terrace", () => {
  assert.ok(crossing(0, -13.5, -6, [0], 10).defenseDamage > 0);
  assert.equal(crossing(0, -11.5, -6, [0], 10).defenseDamage, 0);
});
test("Underpass traps ignore bridge traffic even in a mixed crowd, remote clients see both levels", () => {
  assert.equal(spot(fresh(4), { x: 4, z: -6 }), false);
  const clear = crossing(13, 0, -6, [0, 2]);
  assert.equal(clear.builds[0].hp, clear.builds[0].max);
  const s = crossing(13, 0, -6, [0, 1, 2]);
  assert.equal(s.builds[0].hp, s.builds[0].max - trapWear);
  const remote = unpack(JSON.parse(pack(s)));
  for (const [i, e] of s.enemies.entries()) {
    assert.equal(e.hp < 1000, i === 1);
    for (const foe of [e, remote.enemies[i]])
      assert.equal(roadHeight(maps[4], foe), i === 1 ? -1.25 : 2.25);
  }
});
test("Trench walls guide heroes along the rail and leave both ramps open", () => {
  for (const id of [1, 4]) {
    const s = fresh(id),
      t = maps[id].trench;
    join(s, 1, "Ranger");
    const p = s.players[0];
    Object.assign(p, { x: t.x, z: t.north - 1 });
    for (let i = 0; i < 10; i++) move(p, { x: 0, z: 1 }, 0.05, id);
    assert.ok(p.z > t.north + 1);
    for (let i = 0; i < 12; i++) move(p, { x: 1, z: 0 }, 0.05, id);
    assert.ok(p.x > t.x + 1 && p.x < t.x + t.half);
    for (let i = 0; i < 40; i++) move(p, { x: 0, z: 1 }, 0.05, id);
    assert.ok(p.z > t.south);
  }
});

const sky = maps[4],
  bridge = sky.bridge;
test("Walking and dashing through either ramp cross the whole span without switching lanes", () => {
  for (const dir of [-1, 1])
    for (const dash of [0, 3]) {
      const p = { x: -dir * 8.3, z: bridge.z, dash };
      let top = false;
      for (let i = 0; i < 54 && dir * p.x < 8; i++) {
        move(p, { x: dir, z: i > 6 && i < 10 ? 1 : 0 }, 0.05, 4);
        if (Math.abs(p.x) < 8) {
          assert.ok(p.deck);
          assert.ok(Math.abs(p.z - bridge.z) < bridge.half);
          top ||= deckHeight(sky, p) === bridge.height;
        }
      }
      assert.ok(top && dir * p.x >= 8 && !p.deck);
    }
  const side = { x: 4, z: -8, dash: 3 };
  move(side, { x: 0, z: 1 }, 0.05, 4);
  assert.ok(!side.deck && side.z < bridge.z - bridge.half);
});
test("The two projected teal marks snap to matching posts, reject overlaps and release on move", () => {
  const s = fresh(4);
  join(s, 1, "Ranger");
  const p = s.players[0];
  for (const sign of [-1, 1]) {
    const site = pickBuildSite(sky, {
      x: sign * bridge.pad + 0.1,
      z: bridge.z - 0.75 * bridge.height,
    });
    assert.ok(bridgePad(sky, site));
    assert.equal(
      act(s, p, { op: "place", type: 0, x: site.x, z: site.z }),
      undefined,
    );
    assert.equal(spot(s, site), false);
    assert.equal(deckHeight(sky, s.builds.at(-1)), bridge.height);
    assert.equal(s.fx.at(-1).upper, true);
    assert.equal(
      deckHeight(sky, unpack(JSON.parse(pack(s))).builds.at(-1)),
      bridge.height,
    );
  }
  const b = s.builds[0];
  assert.equal(
    act(s, p, { op: "move", id: b.id, x: 0, z: bridge.z }),
    undefined,
  );
  assert.equal(deckHeight(sky, b), 0);
  assert.ok(spot(s, { x: -bridge.pad, z: bridge.z }));
  assert.equal(spot(s, { x: bridge.pad + 0.01, z: bridge.z }), false);
});
test("Stationary heroes, loot, and a co-op revive distinguish the deck from the underpass", () => {
  const s = fresh(4);
  join(s, 1, "A");
  join(s, 2, "B");
  const [a, b] = s.players;
  Object.assign(a, { x: 0, z: -6, deck: true, moving: false, dead: 1 });
  Object.assign(b, { x: 0, z: -6 });
  s.drops.push({ id: 900, x: 0, z: -6, value: 1, deck: true });
  const remote = unpack(JSON.parse(pack(s)));
  assert.equal(remote.players[0].moving, false);
  assert.equal(deckHeight(sky, remote.players[0]), bridge.height);
  assert.ok(separateLevels(sky, remote.players[0], remote.players[1]));
  assert.ok(separateLevels(sky, remote.players[1], remote.drops[0]));
  tick(s, {}, 0.05);
  assert.equal(a.dead, 0.95);
  assert.equal(s.drops[0].value, 1);
  b.deck = true;
  tick(s, {}, 0.05);
  assert.equal(a.dead, 0.75);
  assert.ok(!s.drops[0]?.value);
  b.deck = false;
  a.dead = 0.04;
  tick(s, {}, 0.05);
  assert.ok(!a.dead && !a.deck);
});
test("A deck trap triggers on the two side lanes and a Warden cannot swing through the bridge", () => {
  const s = crossing(13, bridge.pad, -6, [0, 1, 2]);
  assert.deepEqual(
    s.enemies.map((e) => e.hp < 1000),
    [true, false, true],
  );
  const p = s.players[0];
  Object.assign(p, { hero: 1, x: 0, z: -6, deck: true, cd: 0 });
  for (const e of s.enemies) Object.assign(e, { x: 0, hp: 1000, cd: 0 });
  tick(s, { 1: { fire: true, auto: true } }, 0.05);
  assert.deepEqual(
    s.enemies.map((e) => e.hp < 1000),
    [true, false, true],
  );
  assert.ok(p.hp < p.max);
});
test("Bridge saves restore both layers, reject a false deck location and preserve old underpass saves", () => {
  const s = fresh(4);
  join(s, 1, "Ranger");
  const p = s.players[0];
  Object.assign(p, { x: 0, z: -6, deck: true });
  act(s, p, { op: "place", type: 0, x: bridge.pad, z: bridge.z });
  const saves = heroes.map(() => profile());
  const load = (data) =>
    restoreCheckpoint(
      JSON.stringify(data),
      maps.map(() => 7),
      saves,
    );
  const data = JSON.parse(checkpoint(s));
  const loaded = load(data);
  assert.ok(loaded.players[0].deck);
  assert.equal(deckHeight(sky, loaded.builds[0]), bridge.height);
  assert.equal(load({ ...data, x: 10 }), null);
  delete data.deck;
  assert.ok(!load(data).players[0].deck);
  s.builds = [];
  assert.equal(act(s, p, { op: "travel", map: 0 }), undefined);
  assert.equal(s.map, 0);
  assert.ok(!p.deck);
});
