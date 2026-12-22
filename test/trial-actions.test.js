import { test, after } from "node:test";
import assert from "node:assert/strict";
import { battlefields as maps } from "../public/campaign.js";
import { act, tick } from "../public/game.js";
import { startCoast, useCoast, books, coastIds } from "../public/coast.js";
import { opportunity, trailHit } from "../public/trial-actions.js";
import { trials } from "../public/trial-list.js";

const original = maps.length;
after(() => maps.splice(original));
function ready(s) {
  assert.equal(act(s, s.players[0], { op: "ready" }), undefined);
}
function run(s, seconds) {
  for (let i = 0; i < seconds * 20; i++) tick(s, {}, 0.05);
}

test("Each of the sixteen new plays has a distinct prompt in its wave window", () => {
  const names = new Set();
  for (const [id] of trials) {
    if (["pond", "hill"].includes(id)) continue;
    const hints = Array.from({ length: 8 }, (_, i) =>
      opportunity(id, i + 1),
    ).filter(Boolean);
    assert.ok(hints.length, id);
    names.add(hints[0].split(" · ")[0]);
  }
  assert.equal(names.size, 16);
  assert.equal(opportunity("yard", 5), "");
  assert.equal(opportunity("market", 5), "");
  assert.equal(opportunity("thaw", 5), "");
});
test("The automatic launch clears the slip but only a player can arm the salvos", () => {
  for (const manual of [false, true]) {
    const s = startCoast("yard", 0, 4);
    ready(s);
    run(s, 5);
    if (manual) assert.equal(useCoast(s), undefined);
    run(s, 12);
    assert.ok(s.kills > 0);
    assert.equal(s.watch.guns !== undefined, manual);
    assert.equal(s.watch.crushed >= 6, manual);
  }
});
test("Pruning snares the tunnel pack, never the road that shares its crystal", () => {
  const s = startCoast("glass", 0, 4);
  assert.equal(useCoast(s), undefined);
  s.wave = 5;
  ready(s);
  for (let i = 0; i < 800 && !s.watch.snared; i++) tick(s, {}, 0.05);
  assert.equal(s.watch.snared, true);
  const lanes = books[coastIds.indexOf("glass")].stages[1].paths;
  const caught = s.enemies.filter((e) => e.root > 4);
  assert.ok(caught.length >= 4);
  assert.ok(caught.every((e) => lanes[e.route].kind === "tunnel"));
});
test("Tempered and frost shots respect tower identity, duration and boss immunity", () => {
  const s = startCoast("thaw", 0, 4);
  ready(s);
  const foe = () => ({ x: 0, z: 0, type: 0, slow: 0, burn: 0 });
  Object.assign(s.watch, {
    frost: new Set([5]),
    frostUntil: 35,
    glass: new Set([6]),
  });
  const e = foe();
  trailHit(s, e, { id: 4 });
  assert.equal(e.slow, 0);
  trailHit(s, e, { id: 5 });
  assert.ok(e.slow > 0 && e.exposed > 0);
  const boss = { ...foe(), type: 3 };
  trailHit(s, boss, { id: 5 });
  assert.equal(boss.slow, 0);
  s.time = 35;
  const f = foe();
  trailHit(s, f, { id: 5 });
  assert.equal(f.slow, 0);
  trailHit(s, f, { id: 6, x: 0, z: 0 });
  assert.ok(f.burn > 0);
  f.burn = 0;
  trailHit(s, f, { id: 6 });
  assert.equal(f.burn, 0);
  assert.equal(s.watch.plays, 2);
});
