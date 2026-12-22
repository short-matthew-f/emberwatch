import { eruptionView } from "./eruption-view.js";
import { iceAnchor, onIce, floe } from "./ice.js";
import { rowing, post } from "./wonders.js";
import { workshop } from "./atlas-kit.js";
import { setLight } from "./atlas-light.js";
import { harvest, glass } from "./atlas-country.js";
import { pans, yard, shore, lighthouse, roundhouse } from "./atlas-coast.js";
import { hill, thaw, bridge, palace, fair } from "./atlas-wonders.js";
import { roads } from "./atlas-roads.js";
import { changing } from "./shift.js";
import { books, coastIds, coastStages, turns, lit } from "./coast.js";
import { dikes } from "./coast-land.js";

export function boardClock(s, m) {
  let t = m.stage * 8;
  if (changing(s) && s.phase === "Battle") {
    t +=
      m.trial === "yard" && !m.stage ? s.time - (s.launched ?? s.time) : s.time;
  }
  return Math.min(16, t);
}
function sluices(k, m, scale) {
  const blocks = dikes.map(({ x, z }) => {
    const g = k.group(k.root, x / scale, 1, z / scale);
    for (const side of [-1, 1])
      k.box(g, 0x753929, 0, 0, side * 2, 0.89, 2.3, 0.89);
    k.box(g, 0xbf3e29, 0, 0.6, 0, 0.97, 2.15, 4.12);
    k.box(g, 0xfed671, 0, 1.8, 0, 1, 0.3, 5);
    return g;
  });
  const lines = m.paths.map((path) => {
    const g = k.group(k.root);
    const points = path.map(([x, z]) => [x / scale, z / scale]);
    k.line(g, 0x834626, points, 3.22, 0.12, 0.63);
    k.line(g, 0xffd388, points, 2.84, 0.13, 0.75);
    return g;
  });
  return (s, map) => {
    const active = map.stage ? [] : turns(s);
    lines.forEach((g, i) => (g.visible = active.includes(i)));
    blocks.forEach(
      (g, i) =>
        (g.visible = !map.stage && !!(s.dikes & (1 << i)) && s.broken !== i),
    );
  };
}
export function coastBoard(
  id,
  { live, scene, camera, materials, shake, group, box, ball },
) {
  const index = coastIds.indexOf(id),
    book = books[index],
    scale = book.width / 120;
  const k = workshop(scene, book, true);
  k.play = true;
  [
    harvest,
    glass,
    pans,
    yard,
    shore,
    lighthouse,
    roundhouse,
    hill,
    thaw,
    bridge,
    palace,
    fair,
  ][index](k);
  // Salt roads are selected by the current dike mask.
  roads(
    k,
    id === "pans"
      ? {
          ...book,
          stages: book.stages.map((v, i) => (i ? v : { ...v, lanes: [] })),
        }
      : book,
  );
  const salt = id === "pans" && sluices(k, coastStages(id)[0], scale);
  k.root.scale.set(scale, scale, book.depth / 80);

  const sky = scene.children.find((v) => v.isHemisphereLight);
  const sun = scene.children.find((v) => v.isDirectionalLight);
  setLight(book.id, sky, sun);
  // Live effects (including the bale glow) share the workshop shaders.
  for (const [key, value] of k.materials)
    if (value.transparent && String(key).startsWith("actor-"))
      materials.set(key, value);

  const erupt =
    id === "glass" || id === "palace"
      ? eruptionView(k, live, id === "glass", shake)
      : null;
  let animateRise;
  const marker = k.group(live);
  k.ring(marker, "#97ffeb", 0, 0.12, 0, 2.18, 0.067);
  for (const dir of [-1, 1])
    k.box(marker, "#fff3ae", dir * 0.58, 6.3, 0, 0.41, 1.85, 0.41).rotation.z =
      -dir * 0.74;
  const bale = k.group(live),
    roll = k.group(bale);
  if (id === "harvest") {
    k.cyl(roll, 0xe9a13c, 0, 0, 0, 4.5, 5).rotation.z = Math.PI / 2;
    for (const d of [-1, 1])
      k.cyl(roll, 0x653718, 1.4 * d, 0, 0, 4.7, 0.48).rotation.z = Math.PI / 2;
    for (let i = 0; i < 8; i++)
      k.ball(
        roll,
        i % 2 ? "#ffef83" : 0xd8530b,
        Math.sin(i) * 2,
        2.1 * Math.cos(i),
        2.1 * Math.sin(i),
        1.53,
      );
    k.glow(bale, 0, -1.3, 0, 14);
  }
  const pool = k.ring(live, "#5bffff", 0, 1, 0, 10, 0.04);
  const walkers = k.group(live);
  if (id === "shore")
    for (let i = 0; i < 4; i++) {
      const villager = group(
        walkers,
        ((i % 2) - 0.5) * 1.4,
        0,
        1.6 + 1.4 * (i >> 1),
      );
      const coat = [0xb7392a, 0x248687, 0xe99824, 0x995888][i];
      for (const side of [-1, 1])
        ball(villager, 0x482727, side * 0.27, 0.23, -0.06, 0.47, 0.48, 0.68);
      k.cyl(villager, coat, 0, 0.89, 0, 1.36, 1.25, 0.64, 7);
      box(villager, 0x7e3926, 0, 1, 0.48, 0.89, 0.86, 0.44);
      box(villager, 0xe6ae4e, 0, 1.15, 0.71, 0.91, 0.19, 0.12);
      ball(villager, 0xffc885, 0, 1.74, 0, 0.93);
      k.cyl(villager, 0xf4c27b, 0, 2.08, 0, 1.39, 0.2);
      k.cyl(villager, coat, 0, 2.37, 0, 1.04, 0.53, 0.34, 7);
      if (i > 1) {
        const side = i === 2 ? -1 : 1;
        box(villager, 0x703416, side * 0.94, 1.41, 0, 0.17, 1.36, 0.17);
        ball(villager, "#ffef96", side * 0.94, 2.17, 0, 0.58, 0.76, 0.58);
      }
    }
  const signal = k.group(live);
  if (id === "light") {
    for (const angle of [-0.4, 0.4]) {
      for (let j = 4; j < 61; j += 4) {
        const g = k.group(signal, j * Math.sin(angle), 0, j * Math.cos(angle));
        k.disk(g, "#ffe591", 0, 0, 0, 0.54);
      }
    }
  }
  const siding =
    id === "roundhouse" &&
    coastStages(id).map((m) => {
      // The switch track belongs behind the gate and crystal in both passes.
      const g = k.group(k.root);
      g.scale.set(1 / scale, 1 / scale, 80 / book.depth);
      k.line(g, 0x6f401e, m.paths[3], 2.4, 0.14, 1.1);
      k.line(g, "#ffcb58", m.paths[3], 0.69, 0.14, 1.22);
      return g;
    });
  const door = k.group(live);
  if (id === "palace") {
    for (let j = -3; j <= 3; j++)
      k.box(door, 0x803816, j, 1.95, 0, 0.92, 3.8, 0.65);
    for (const y of [1, 3.4]) k.box(door, 0xffcc64, 0, y, 0.4, 7.4, 0.42, 0.48);
    k.box(door, "#ffef9d", 0, 2.2, 0.71, 1.24, 1.24, 0.3).rotation.z =
      Math.PI / 4;
  }
  const pole = k.group(live);
  if (id === "thaw") {
    k.ring(pole, "#ffa734", 0, 0, 0, 3.4, 0.15);
    for (const dir of [-1, 1])
      k.box(pole, 0xad4819, 0.2, 0.09, dir * 0.72, 2.5, 0.17, 0.53).rotation.y =
        dir * 0.74;
  }
  const rope = k.group(live);
  if (id === "bridge") {
    k.ring(rope, "#ffd056", post.x, 7.68, post.z, 2.3, 0.13);
    k.beam(rope, 0x77361c, [1, 6, 7], [1, 6, 12], 0.44, 0.44);
    k.beam(rope, "#ffca60", [1, 6, 12], [-7, 16, 1], 0.29, 0.29);
  }
  const steppingIce = k.group(live);
  if (id === "thaw") {
    k.cyl(steppingIce, 0x70c8dc, 0, 0, 0, 3.9, 0.29);
    k.cyl(steppingIce, 0xe5faff, 0, 0.15, 0, 3.7, 0.13);
  }
  let previous, cached, iceTime;
  const ambient = id === "hill" || id === "fair";
  let lastAmbient;
  return {
    objectives: true,
    // The same key that invalidates instance matrices invalidates the
    // overview texture. Moving scenes draw directly to avoid an extra pass.
    backdropKey() {
      return ambient || iceTime % 8 ? null : cached;
    },
    // Cache shadow depth between changes. Quantize the moving landscape
    // independently of ambient lights, rides and the beam.
    shadowKey() {
      return [
        Math.round(iceTime * 6),
        camera.right,
        camera.top,
        Math.floor(camera.position.x),
        Math.floor(camera.position.z),
      ].join("/");
    },
    cull() {},
    update(s, m, reduced) {
      erupt?.(s, m, reduced);
      animateRise = !reduced;
      const t = boardClock(s, m);
      const frame = reduced ? m.stage * 8 : t;
      // The atlas can stay on the GPU between changes. Only the hero,
      // interaction effects and combatants need the moving actor batch.
      const visibleFires = k.fires
        ? coastStages(id)[0]
            .sites.map((v) => Number(s[v.key] > 0))
            .join("")
        : "";
      k.growth =
        id === "glass" && !m.stage && !s.pruned
          ? Math.min(1.55, 0.5 * (s.wave - 1))
          : 0;
      // Animate the sleeping village and fair rides independently of
      // the transition timeline. Leave static scenes cached.
      if (ambient && !reduced) {
        const now = performance.now();
        k.ambient =
          (k.ambient ?? 0) +
          Math.min(0.15, (now - (lastAmbient ?? now)) / 1000);
        lastAmbient = now;
      }
      k.combat = s.phase === "Battle";
      k.poles = s.poles;
      iceTime = frame;
      if (siding)
        siding.forEach(
          (v, i) => (v.visible = i === m.stage && s.points === s.wave),
        );
      door.visible = !!s.sealed;
      if (s.sealed)
        door.position.set(
          (s.sealed === 2 ? -4 : 4) * scale,
          0,
          (-6 * book.depth) / 80,
        );
      rope.visible = id === "bridge" && m.stage > 0;
      const chosen = s.poles?.[m.stage + 1];
      pole.visible = !!chosen;
      if (chosen) {
        const d = chosen[1] === "E" ? 1 : -1;
        const f = floe(frame, d, chosen[0] === "S" ? 1 : -1, k.poles);
        pole.position.set(f.x * scale, 1.45, (f.z * book.depth) / 80);
        pole.rotation.y = d * (m.stage ? 1 : -1) > 0 ? 0 : Math.PI;
      }
      const key = [
        frame,
        ambient && Math.floor(12 * (k.ambient ?? 0)),
        k.growth,
        siding && s.points === s.wave,
        s.poles?.[1],
        s.poles?.[2],
        camera.position.x,
        camera.position.z,
        camera.right,
        camera.top,
        s.dikes,
        s.broken,
        visibleFires,
        s.beam,
        k.dark && s.enemies.some((e) => e.type === 3),
      ].join("/");
      if (key !== cached) k.update(frame);
      if (previous !== undefined && m.stage !== previous && !reduced)
        shake(id === "light" ? 8 : 5);
      previous = m.stage;
      const hero = s.players.find(p=>p.id===s.localSeat)??s.players[0];
      steppingIce.visible =
        id === "thaw" && !hero.dead && m.overWater(hero.x, hero.z);
      if (steppingIce.visible) steppingIce.position.set(hero.x, 0.55, hero.z);
      marker.visible = !hero.dead && !hero.ride;
      marker.position.set(hero.x, m.surface(hero.x, hero.z) + 0.32, hero.z);
      if (salt && key !== cached) salt(s, m);
      if (k.fires && key !== cached)
        k.fires.forEach((fire, i) => {
          if (s[coastStages(id)[0].sites[i].key] <= 0) {
            fire.visible = false;
            k.gems[i].visible = false;
          }
        });
      if (k.ray && key !== cached) {
        k.ray.rotation.y = s.beam + Math.PI / 2;
        k.dark.visible = !s.enemies.some((e) => e.type === 3);
        signal.position.set(7 * scale, 0, -4 * scale);
        signal.rotation.y = s.beam;
        for (const g of signal.children) {
          const v = g.position
            .clone()
            .applyQuaternion(signal.quaternion)
            .add(signal.position);
          g.position.y = m.surface(v.x, v.z) + 0.6;
        }
      }
      if (key !== cached) {
        k.sync(camera);
        cached = key;
      }
      pool.visible = s.crack?.until > s.time;
      if (pool.visible) pool.position.set(s.crack.x, 1.4, s.crack.z);
      bale.visible = !!s.bale;
      if (s.bale) {
        const b = s.bale;
        bale.rotation.y = b.a;
        roll.rotation.x = (s.time - b.start) * 10;
        bale.position.set(b.x, m.surface(b.x, b.z) + 2.25, b.z);
      }
      walkers.visible = !!s.party;
      if (s.party) {
        const p = s.players.find(u=>u.id===s.party.guide&&!u.offline)??s.players[0];
        walkers.position.set(p.x, 1.1, p.z);
        walkers.rotation.y = p.angle + Math.PI;
        for (const [i, child] of walkers.children.entries()) {
          const step = reduced ? 0 : Math.sin(s.time * 8 + i * 2.4);
          child.position.y = 0.16 * Math.abs(step);
          child.rotation.z = step * 0.095;
        }
      }
    },
    equip(body, o) {
      if (o.type === 3 && id === "glass") {
        const shield = group(body);
        for (let j = -4; j <= 4; j++) {
          const plate = group(shield);
          plate.rotation.y = j * 0.34;
          box(plate, 0x289373, 0, 2, 2.18, 0.82, 3.19, 0.23);
          box(plate, 0xf7d256, 0, 3.55, 2.18, 0.85, 0.28, 0.26);
        }
        body.userData.guard = shield;
      }
      if (
        id === "pans" ||
        id === "light" ||
        id === "shore" ||
        id === "bridge"
      ) {
        const boat = group(body);
        for (let j = -1; j <= 1; j++)
          box(
            boat,
            0x924329,
            j * 0.6,
            0.13,
            0,
            0.58,
            0.35,
            2.9 - Math.abs(j) * 0.52,
          );
        for (const sign of [-1, 1]) {
          box(boat, 0xe59449, sign * 0.86, 0.34, 0, 0.18, 0.25, 2.44);
          box(boat, 0x5c2e1d, 0, 0.31, sign * 0.83, 1.58, 0.24, 0.33);
          box(boat, 0xe59449, 0, 0.28, sign * 1.32, 0.69, 0.34, 0.87).rotation.y = 0.785;
        }
        body.userData.skiff = boat;
      }
      if (o.type === 3 && id === "light") {
        const shadow = group(body);
        for (let j = 0; j < 9; j++)
          ball(
            shadow,
            0x302144,
            1.5 * Math.cos(j * 0.7),
            2.1,
            1.5 * Math.sin(j * 0.7),
            1.75,
            3.9,
            1.75,
          );
        body.userData.veil = shadow;
      }
    },
    position(s, o, m, body, g) {
      if (id === "thaw" && iceTime > previous * 8 && s.builds.includes(o)) {
        const a = iceAnchor(o, book, previous, s.poles);
        if (a) {
          const pt = onIce(a, book, iceTime, s.poles);
          g.position.x = pt.x;
          g.position.z = pt.z;
          if (pt.heading !== undefined)
            body.rotation.y += pt.heading - o.heading;
        }
      }
      if (id === "bridge" && o.ride)
        g.position.y =
          scale * (6 - 5 * Math.sin((o.ride.time * Math.PI) / 1.8));
      if (o.route === undefined) return;
      if (animateRise && o.emerged !== undefined) {
        const t = (s.time - o.emerged) / 0.5;
        if (t < 1) {
          g.position.y +=
            t < 0.76
              ? 3.1 * 4 * t * (0.76 - t)
              : -0.21 * Math.sin(((t - 0.76) * Math.PI) / 0.24);
          g.scale.y *=
            t < 0.25 ? 0.48 + t * 2.4 : 1 + 0.14 * Math.sin(2 * Math.PI * t);
        }
      }
      const stage = previous;
      if (body.userData.guard) {
        const p = s.players[0];
        body.userData.guard.rotation.y =
          Math.atan2(p.x - o.x, p.z - o.z) - body.rotation.y;
      }
      if (body.userData.veil) body.userData.veil.visible = !lit(s, o);
      if (body.userData.skiff)
        body.userData.skiff.visible =
          book.stages[stage].paths[o.route]?.kind === "water" &&
          (id !== "bridge" || rowing(o));
      if (id === "bridge") {
        const path = book.stages[stage].paths[o.route].path;
        const i = Math.max(1, Math.min(o.index, path.length - 1));
        const [x, z, h] = path[i - 1],
          [u, v, y] = path[i];
        const f = Math.min(
          1,
          Math.max(
            0,
            ((o.x - x) * (u - x) + (o.z - z) * (v - z)) /
              ((u - x) ** 2 + (v - z) ** 2),
          ),
        );
        g.position.y = Math.max(0.6, h + f * (y - h));
      }
      if (id === "light" && o.type === 7)
        g.position.y = coastStages(id)[stage].surface(o.x, o.z);
      if (id === "yard" && o.route === 2 && o.index >= 3 && o.index <= 5)
        g.position.y =
          (0.72 + 4 * Math.min(1, (20 - Math.abs(o.x) / scale) / 9)) * scale;
      if (
        id === "yard" &&
        o.route === 3 &&
        stage === 0 &&
        Math.abs(o.z + 8 * scale) < 8 * scale
      )
        g.position.y = 5 * scale;
    },
    dispose: k.dispose,
  };
}
