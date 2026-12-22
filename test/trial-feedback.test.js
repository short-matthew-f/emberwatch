import assert from "node:assert/strict";
import { test, after } from "node:test";
import { battlefields as maps } from "../public/campaign.js";
import { act, tick, objectiveFor } from "../public/game.js";
import { startFerry } from "../public/ferry.js";
import { startPond } from "../public/pond.js";
import { startKiln } from "../public/kiln.js";
import { startMarket } from "../public/market.js";
import { startHearth, startDye } from "../public/country.js";
import { coastIds, startCoast } from "../public/coast.js";
import {
  previewPaths,
  trialDisplay,
  defeatReason,
  objectiveRule,
} from "../public/trial-display.js";
const original = maps.length;
after(() => maps.splice(original));
const starts = {
  ferry: startFerry,
  kiln: startKiln,
  pond: startPond,
  market: startMarket,
  hearths: startHearth,
  dye: startDye,
  ...Object.fromEntries(
    coastIds.map((id) => [id, (h, w) => startCoast(id, h, w)]),
  ),
};

test("All 18 trials preview their change on the right wave, including delays and bait", () => {
  assert.equal(Object.keys(starts).length, 18);
  for (const [id, start] of Object.entries(starts)) {
    assert.deepEqual(previewPaths(start(0, 1), id), []);
    for (const wave of id === "dye" ? [5] : [4, 6]) {
      const s = start(0, wave),
        paths = previewPaths(s, id);
      assert.ok(paths.length, id + " " + wave);
      for (const path of paths)
        assert.ok(path.length > 1 && path.flat().every(Number.isFinite), id);
      if (id === "market") {
        s.builds.push({ x: 12, z: 7, id: 5, spent: 99 });
        assert.ok(previewPaths(s, id)[0].some(([x, z]) => x === 12 && z === 7));
      }
    }
  }
  for (const id of ["glass", "hill"]) {
    const s = starts[id](0, 4);
    if (id === "glass") s.pruned = true;
    else s.lullaby = 4;
    assert.deepEqual(previewPaths(s, id), []);
    s.wave++;
    assert.ok(previewPaths(s, id).length);
  }
});

test("The build HUD draws all eight waves on every changing map", (t) => {
  // Exercise the display cache as well as previewPaths. Market Cross has
  // no next street once the second Collector has opened the last road.
  globalThis.innerWidth = 1280;
  globalThis.innerHeight = 720;
  let markers;
  const approaches = {
    classList: { toggle() {} },
    replaceChildren(...children) {
      markers = children.filter((c) => c.tag === "button");
    },
  };
  globalThis.document = {
    getElementById: () => approaches,
    querySelectorAll: () => [],
    createElement: (tag) => ({ tag, dataset: {}, style: {}, setAttribute() {} }),
  };
  t.after(() => {
    delete globalThis.innerWidth;
    delete globalThis.innerHeight;
    delete globalThis.document;
  });
  const frame = { x: 0, z: 0, halfWidth: 64, halfDepth: 36, slope: 0.75 };
  for (const [id, start] of Object.entries(starts)) {
    const hud = {};
    const draw = trialDisplay(id, (key, value) => (hud[key] = value));
    for (let wave = 1; wave <= 8; wave++) {
      const s = start(0, wave);
      draw(s, s.board ?? maps[s.map], frame, false);
      assert.ok(markers.length > 0, id + " wave " + wave);
      for (const marker of markers) {
        assert.match(marker.title, /×/);
        if (!marker.hidden) assert.doesNotMatch(marker.style.transform, /NaN/);
      }
      assert.equal(
        hud.routes.includes("<polyline"),
        previewPaths(s, id).length > 0,
        id + " wave " + wave,
      );
    }
  }
});

function startBattle(s) {
  assert.equal(act(s, s.players[0], { op: "ready" }), undefined);
  for (let i = 0; i < 180 && !s.enemies.length; i++) tick(s, {}, 0.05);
  return s.enemies[0];
}
function attack(s, e, site) {
  const map = maps[s.map];
  const route = map.goals.indexOf(site.point);
  assert.ok(route >= 0);
  Object.assign(e, site.point, {
    route,
    lane: route,
    type: 2,
    cd: 0,
    index: map.paths[route].length - 1,
  });
  assert.equal(objectiveFor(s, e), site.point);
  tick(s, {}, 0.05);
}
test("The first fatal attacker names the breached crystal and wave", () => {
  const s = starts.bridge(0, 1),
    e = startBattle(s),
    m = maps[s.map],
    site = m.sites[1];
  assert.match(objectiveRule(m, "bridge"), /any crystal/);
  attack(s, e, site);
  assert.ok(e.attackingSite);
  assert.equal(s.watch.damage, 1000 - s[site.key]);
  assert.equal(s.watch.hits[site.key].type, 2);
  assert.ok(!s.watch.fallen);
  s[site.key] = 1;
  attack(s, e, site);
  assert.equal(s.phase, "Defeat");
  assert.equal(defeatReason(s, "bridge"), "Crystal 2 fell to Brute on wave 1");
});
test("Beacon Shore tolerates individual losses and names the decisive one", () => {
  const s = starts.shore(0, 1),
    e = startBattle(s),
    m = maps[s.map];
  const sites = m.sites.filter((v) => m.goals.includes(v.point));
  s[sites[0].key] = 1;
  attack(s, e, sites[0]);
  assert.equal(s.phase, "Battle");
  assert.ok(!s.watch.fallen);
  for (const v of m.sites) s[v.key] = 0;
  const last = sites.at(-1);
  s[last.key] = 1;
  s[sites[1].key] = 1000;
  attack(s, e, last);
  assert.equal(s.phase, "Defeat");
  assert.match(
    defeatReason(s, "shore"),
    new RegExp("Village " + last.number + " fell to Brute"),
  );
});
test("Two telegraphed casts follow each pilot change without replacing the finale", () => {
  for (const id of ["pond", "hill"])
    for (let wave = 1; wave <= 8; wave++) {
      const s = starts[id](0, wave),
        plan = maps[s.map].plan(wave, s);
      assert.equal(
        plan.queue.filter((e) => e.type === 3).length,
        Number(wave === 8),
      );
      const casters = plan.queue.filter((e) => e.siege);
      assert.equal(casters.length, wave >= 4 && wave <= 7 ? 2 : 0);
      for (const entry of casters) {
        assert.ok(entry.rune && entry.rune === plan.rune);
        assert.equal(entry.type, 8);
        assert.equal(entry.route, entry.rune.route);
        assert.equal(entry.formation, undefined);
      }
    }
});
test("Automatic fire breaks the cast even with a closer target", () => {
  const s = startPond(0, 4),
    p = s.players[0];
  startBattle(s);
  let caster;
  for (let i = 0; i < 1400; i++) {
    tick(s, {}, 0.05);
    s.hp = 1000;
    caster = s.enemies.find((e) => e.channel > 0);
    if (caster) break;
  }
  assert.ok(caster);
  Object.assign(p, { x: caster.x + 3, z: caster.z, cd: 0, dead: 0, hp: 100 });
  const other = s.enemies.find((e) => e !== caster);
  s.enemies = [caster, other];
  Object.assign(other, { x: p.x + 0.5, z: p.z, attackingSite: false });
  tick(s, { 1: { x: 0, z: 0, fire: true, auto: true } }, 0.05);
  assert.ok(s.watch.interrupted.count >= 2);
  assert.ok(other.stun > 1);
  assert.equal(caster.rune, undefined);
  assert.equal(caster.channel, undefined);
});
