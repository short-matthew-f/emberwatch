import { waygate, rosette } from "./marquetry.js";
import { workshop } from "./atlas-kit.js";
import { hearths, dye } from "./atlas-country.js";
import { hearthBook, dyeBook } from "./country-layout.js";
import { changing } from "./shift.js";
import { fork, hidden, nextScreen } from "./country.js";

export const hearthBoard = (tools) => countryBoard(tools, true);
export const dyeBoard = (tools) => countryBoard(tools, false);
function countryBoard(
  { T, live, shake, group, ball, box, materials, scene, batchScenery, grain },
  twin,
) {
  const book = twin ? hearthBook : dyeBook;
  const scale = book.width / 120;
  const k = workshop(new T.Scene(), book);
  const moving = group(live);
  moving.scale.setScalar(scale);
  const state = { scale, up: new Set(), moving };
  (twin ? hearths : dye)(k, state);
  const { root } = k;
  root.scale.setScalar(scale);
  // Keep terrain and buildings in the scenery cache. Preserve the radial
  // shader on light and shadow planes when sharing the game instance batches.
  for (const [key, value] of k.materials) {
    if (value.transparent && String(key).startsWith("actor-")) {
      materials.set(key, value);
      materials.set(key.replace("actor-", "terrain-"), value);
    }
  }
  root.traverse((part) => {
    if (
      part.isMesh &&
      !part.material.transparent &&
      !part.material.isMeshBasicMaterial
    )
      grain(part);
  });
  const cull = batchScenery(root, scene, materials);
  const roads = book.stages.map((layout, i) => {
    const g = k.group(moving);
    const portals = new Set();
    const arrows = [];
    for (const lane of layout.lanes) {
      const path = [...lane.points, layout.crystals[lane.target - 1]];
      const river = lane.kind === "water",
        cross = !lane.gate;
      const y = cross ? 0.64 : river ? 0.54 : 0.21;
      k.line(g, river ? 0x205374 : 0x793b27, path, cross ? 3.1 : 3.8, 0.08, y);
      k.line(
        g,
        river
          ? 0x40bbcf
          : cross
            ? 0xe79536
            : i && lane.gate === "N"
              ? 0xffae47
              : 0xedb879,
        path,
        cross ? 2.7 : 3.34,
        0.09,
        y + 0.09,
      );
      const [x, z] = path[0];
      if (!cross && !portals.has(lane.gate)) {
        portals.add(lane.gate);
        if (twin && lane.gate === "N") {
          // The trestle ends at this stage’s fork, never beyond the landslide.
          const end = path[1][1], span = end - z;
          for (const side of [-1, 1]) {
            k.box(g, 0x67402b, side * 2, y, z + span / 2, 0.41, 0.54, span);
            for (let v = z + 3; v < end - 1; v += 4) {
              k.box(g, 0x693621, side * 2, y + 0.29, v, 0.62, 0.93, 0.68);
              k.box(g, 0xffbd55, side * 2, y + 0.81, v, 0.67, 0.15, 0.71);
            }
          }
          for (let v = z + 2; v < end; v += 1.5)
            k.box(g, 0xb96431, 0, y + 0.14, v, 3.4, 0.016, 0.065);
        }
        k.disk(g, 0x592633, x, y + 0.18, z, 3.3);
        k.ring(g, 0xffcb56, x, y + 0.24, z, 1.76, 0.13);
        waygate(k, g, path, y + 0.19, twin ? 0x156057 : 0x622856);
      }
      const hints = k.group(g);
      for (let j = 1; j < path.length; j++) {
        const [a, b] = path[j - 1],
          [u, v] = path[j],
          dx = u - a,
          dz = v - b,
          d = Math.hypot(dx, dz);
        if (twin && lane.gate === "N" && j === 1 && lane.target === 2) continue;
        for (let l = 4; l < d - 1; l += 6) {
          const arrow = k.group(g, a + (dx * l) / d, y + 0.2, b + (dz * l) / d);
          arrow.rotation.y = Math.atan2(dx, dz);
          for (const side of [-1, 1])
            k.box(
              arrow,
              river ? 0xd3fbff : 0x854022,
              side * 0.3,
              0,
              0,
              0.22,
              0.06,
              0.96,
            ).rotation.y = -side * 0.74;
          if (twin && lane.gate === "N" && j > 1)
            k.disk(
              hints,
              0xffed7a,
              arrow.position.x,
              y + 0.32,
              arrow.position.z,
              1.18,
            );
        }
      }
      if (twin && lane.gate === "N") arrows.push(hints);
    }
    return { g, arrows };
  });
  // Both crystals sit above the road paint, including the last crossing.
  book.stages[0].crystals.forEach(([x, z], i) => {
    rosette(k, moving, x, 0.54, z, 3.08);
    k.disk(moving, 0x532d27, x, 0.76, z, 4.1, 4.1, 0.68);
    k.disk(moving, 0xe9ae44, x, 0.94, z, 3.7, 3.7, 0.26);
    k.disk(moving, i ? 0x823865 : 0x117d85, x, 1.08, z, 3.1, 3.1, 0.25);
    k.ring(moving, i ? "#ffb1ff" : "#94ffff", x, 1.24, z, 1.44, 0.12);
  });
  const halo = k.ring(moving, 0xffed77, 0, 0.53, 0, 4.75, 0.048);
  const pebbles = twin
    ? Array.from({ length: 12 }, (_, i) =>
        k.ball(moving, i % 2 ? 0xb49171 : 0x604835, 0, 0, 0, 0.82),
      )
    : [];
  let stage;
  return {
    cull,
    update(s, map, reduced) {
      state.player = s.players[0];
      const change = changing(s),
        t = s.time;
      const time = twin
        ? map.stage * 8 + (change ? Math.min(8, t) : 0)
        : map.stage
          ? 20
          : change
            ? t
            : 0;
      if (!twin) {
        state.cut = s.cutIds;
        state.up.clear();
        for (const c of s.screens ?? []) state.up.add(c.id);
        const rack = s.cutWave === s.wave ? null : nextScreen(s, state.player);
        halo.visible = !!rack;
        if (rack) halo.position.set(rack.x / scale, 0.42, rack.z / scale);
      } else {
        const next = fork(s);
        const target =
          next && next.delay <= 7
            ? next.route
            : s.forkUntil > t && s.phase === "Battle"
              ? s.forkTarget
              : null;
        for (const [i, g] of roads[map.stage].arrows.entries())
          g.visible = target === i + 2;
        halo.visible = !!target;
        if (target) halo.position.set(target === 2 ? -34 : 34, 0.61, -13);
        pebbles.forEach((r, i) => {
          r.visible = !map.stage && !reduced && s.phase === "Battle";
          const f = (t * 0.77 + i / 12) % 1;
          r.position.set(
            (i % 2 ? 1 : -1) * (15 - 10 * f),
            3.4 * (1 - f * f),
            -6 + i * 0.92,
          );
          r.scale.setScalar(0.8 * (1 - f * f));
        });
      }
      k.update(reduced ? (twin ? map.stage * 8 : time) : time);
      for (const [i, o] of roads.entries()) o.g.visible = map.stage === i;
      if (stage !== undefined && stage !== map.stage && !reduced && twin)
        shake(map.stage === 1 ? 8 : 5);
      stage = map.stage;
    },
    equip(body, o) {
      if (twin && o.route >= 2) {
        const raft = group(body);
        for (let i = -1; i <= 1; i++)
          box(raft, 0x9f6229, i * 0.65, 0.1, 0, 0.59, 0.28, 2.36);
        for (const z of [-0.82, 0.82])
          box(raft, 0x502d21, 0, 0.23, z, 2, 0.18, 0.16);
        body.userData.raft = raft;
      }
    },
    position(s, o, m, body, g, bar) {
      if (twin) {
        if (o.ride) g.position.y = scale * (2.3 + Math.abs(o.x / scale) * 0.09);
        if (body.userData.raft)
          body.userData.raft.visible =
            stage === 2 && o.route < 4 && o.index === 1;
        if (!o.ride)
          g.position.y += stage > 0 && Math.abs(o.x) < 25 ? 0.91 : 0.42;
      } else {
        g.position.y += 0.4;
        if (o.route === undefined) return;
        const covered = hidden(s, o);
        if (covered && !m.shade) {
          const h = (m.shade = group(g));
          ball(h, 0x28213b, 0, 1.74, 0, 1.05, 1.08, 1.05);
          box(h, 0x312443, 0, 0.79, 0, 1.16, 1.25, 0.95);
          for (const d of [-1, 1])
            ball(h, 0xffd470, d * 0.21, 1.95, 0.36, 0.15);
        }
        if (m.shade) m.shade.visible = covered;
        body.visible = !covered;
        if (covered) bar.visible = false;
      }
    },
    dispose: k.dispose,
  };
}
