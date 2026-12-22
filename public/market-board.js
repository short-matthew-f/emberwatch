import { waygate } from "./marquetry.js";
import { atlas } from "./atlas-maps.js";
import { market } from "./atlas-country.js";
import { workshop, phase } from "./atlas-kit.js";
import { streets, scale, gap, projection } from "./market-layout.js";
import { changing, changeAt } from "./shift.js";
import { mark, runAt, street } from "./market.js";
import { rentCollector } from "./rent-collector.js";

export function marketBoard(tools) {
  const {
    T,
    scene,
    live,
    group,
    box,
    ball,
    ring,
    grain,
    materials,
    shake,
    batchScenery,
  } = tools;
  const k = workshop(new T.Scene(), atlas[0]);
  const town = market(k, true);
  const flags = new Map();
  k.root.scale.setScalar(scale);
  for (const [b, m] of town) {
    const flag = { hidden: false };
    flags.set(b, flag);
    m.traverse((o) => {
      if (o.isMesh) o.parent.userData.decoration = flag;
    });
  }
  // Use the atlas buildings at battlefield scale and bake their transforms
  // once. Only the falling pieces move to the actor batch during a charge.
  function road(parent, path, cut) {
    for (const [width, paint, h] of [
      [4.1, 0x723423, 0.31],
      [3.56, cut ? 0xe8882f : 0xefba75, 0.4],
    ]) {
      k.line(parent, paint, path, width, 0.105, h);
    }
    for (const [i, end] of path.entries()) {
      if (!i) continue;
      const [x, z] = path[i - 1],
        dx = end[0] - x,
        dz = end[1] - z,
        d = Math.hypot(dx, dz);
      for (let a = 6; a < d - 2; a += 7) {
        const j = group(parent, x + (dx * a) / d, 0.49, z + (dz * a) / d);
        j.rotation.y = Math.atan2(dx, dz);
        for (const side of [-1, 1])
          box(
            j,
            cut ? 0xffdc7d : 0xa95c31,
            0.34 * side,
            0,
            0,
            0.23,
            0.09,
            1.08,
          ).rotation.y = -side * 0.76;
      }
    }
    const [x, z] = path[0];
    k.disk(parent, 0x702128, x, 0.55, z, 3.54);
    k.ring(parent, 0xffd469, x, 0.59, z, 1.81, 0.11);
    waygate(k, parent, path, 0.41, 0x175863);
  }
  const base = group(scene);
  base.add(k.root);
  for (const path of streets.slice(0, 4)) road(base, path, false);
  base.traverse((m) => {
    if (m.isMesh && !m.material.transparent && !m.material.isMeshBasicMaterial)
      grain(m);
  });
  // The background batch has baked light, so omit the atlas glow planes.
  const washes = [];
  base.traverse((m) => {
    if (m.isMesh && m.material.transparent) washes.push(m);
  });
  for (const m of washes) m.removeFromParent();
  const cull = batchScenery(base, scene, materials);
  const newStreets = group(live),
    debris = group(live),
    danger = group(live);
  const circle = ring(danger, "#fff08c", 0, 0.74, 0, 2.22, 0.13);
  const target = ring(danger, "#ff4e29", 0, 0.6, 0, 2.53, 0.1);
  const dashes = Array.from({ length: 65 }, () =>
    box(danger, "#ff4629", 0, 0.78, 0, 0.45, 0.13, 1.14),
  );
  const links = Array.from({ length: 48 }, () =>
    box(danger, "#ffbd47", 0, 0.72, 0, 0.26, 0.12, 0.86),
  );
  function trace(parts, a, b) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = Math.hypot(dx, dz);
    for (const [i, m] of parts.entries()) {
      const d = i * 1.95 + 1;
      m.visible = d < len;
      if (!m.visible) continue;
      m.position.x = a[0] + (dx * d) / len;
      m.position.z = a[1] + (dz * d) / len;
      m.rotation.y = Math.atan2(dx, dz);
    }
  }
  const shock = ring(live, "#ffed96", 0, 0.64, 0, 1, 0.075);
  const splinters = group(live);
  const spray = Array.from({ length: 21 }, (_, i) =>
    ball(splinters, i % 2 ? 0xfacb85 : 0xfff0be, 0, 0, 0, 0.8),
  );
  const pose = rentCollector(tools);
  const collapse = group(live);
  collapse.scale.setScalar(scale);
  const chips = Array.from({ length: 48 }, (_, i) =>
    box(
      debris,
      [0xa55127, 0xffdf99, 0xbe3223][i % 3],
      0,
      0,
      0,
      0.54,
      0.43,
      0.91,
    ),
  );
  let last,
    charge,
    dirty = false;
  const falling = [];
  function breakRow(m) {
    const a = [m.x, m.z],
      b = [m.tx, m.tz];
    for (const block of last.blocks) {
      if (gap(a, b, block) >= 4.35) continue;
      const f = projection(a, b, block);
      const model = town.get(block);
      const time = runAt + (changeAt - runAt) * Math.sqrt(f);
      flags.get(block).hidden = true;
      collapse.add(model);
      falling.push({
        model,
        block,
        time,
        height: model.scale.y,
        base: model.position.y,
      });
    }
    dirty = true;
  }
  return {
    update(s, map, reduced) {
      const t = s.time,
        m = s.collector,
        warning = changing(s),
        aim = warning ? m || mark(s) : null;
      if (last !== map) {
        for (const [b, flag] of flags) flag.hidden = !map.blocks.includes(b);
        newStreets.clear();
        for (const path of map.paths.slice(4, 4 + map.stage))
          road(newStreets, path, true);
        if (last && !reduced) shake(7);
        last = map;
      }
      danger.visible = !!aim;
      if (aim) {
        const path = street(aim);
        trace(dashes, [aim.x, aim.z], [aim.tx, aim.tz]);
        trace(links, path.length > 2 ? path[1] : [0, 0], [0, 0]);
        const y = map.roof(aim.tx, aim.tz);
        target.position.set(aim.tx, y + 0.6, aim.tz);
        circle.position.set(aim.tx, y + 0.66, aim.tz);
        circle.scale.setScalar(2.2 + (reduced ? 0 : 0.18 * Math.sin(t * 7)));
        if (!reduced && m && m !== charge && t >= runAt) {
          charge = m;
          breakRow(m);
        }
      }
      pose(m, t, reduced);
      for (let i = falling.length - 1; i >= 0; i--) {
        const { block, model, time, height, base } = falling[i];
        const p = phase(t, time - 0.09, time + 0.58);
        model.rotation.z = (block.id % 2 ? 1 : -1) * p * 1.24;
        model.scale.y = height * (1 - 0.8 * p);
        model.position.y = base + Math.sin(p * Math.PI) * 1.47 - 3 * p * p;
        if (p === 1 || !m || reduced) {
          model.removeFromParent();
          falling.splice(i, 1);
        }
      }
      const pulse = phase(t, changeAt, changeAt + 0.56);
      shock.visible = splinters.visible =
        !!m && !reduced && pulse > 0 && pulse < 1;
      if (shock.visible) {
        shock.position.set(m.tx, 0.64, m.tz);
        shock.scale.setScalar(1 + 6 * pulse);
        splinters.position.set(m.tx, 0, m.tz);
        spray.forEach((piece, i) => {
          const r = pulse * (5 + (i % 5));
          piece.position.set(
            r * Math.sin(2.4 * i),
            0.54 + Math.sin(Math.PI * pulse) * (1 + (i % 3)),
            r * Math.cos(2.4 * i),
          );
          piece.scale.setScalar(1.17 * (1 - pulse));
        });
      }
      debris.visible = !!m && !reduced && t >= runAt && t < changeAt + 1.02;
      if (debris.visible)
        for (const [i, chip] of chips.entries()) {
          const n = i % 4 === 0 ? 1 : (i % 13) / 13;
          const age = t - (runAt + (changeAt - runAt) * Math.sqrt(n));
          chip.visible = age > 0 && age < 0.94;
          if (!chip.visible) continue;
          const r = age * (4 + (i % 7));
          chip.position.set(
            m.x + (m.tx - m.x) * n + Math.sin(i * 17) * r,
            0.44 + (10 + (i % 4)) * age - 14 * age * age,
            m.z + (m.tz - m.z) * n + Math.cos(i * 17) * r,
          );
          chip.rotation.set(i * age, age * 7, age * 4);
        }
    },
    clearSites() {
      const result = dirty;
      dirty = false;
      return result;
    },
    cull,
    dispose: k.dispose,
  };
}
