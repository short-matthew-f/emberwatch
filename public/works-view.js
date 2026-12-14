import * as T from "./three.module.js";
import { landmarks, works, lavaHot } from "./works.js";
export function worksView(
  id,
  map,
  { scene, box, cyl, ring, group, mesh, gem, cube, sound, materials },
) {
  const config = works[id];
  if (!config) return;
  const root = group(scene),
    body = group(root),
    glow = config.color;
  const iron = 0x384052,
    brass = 0xcc8843;
  const jewel = (g, x, y, z, c, r) => mesh(g, gem, c, x, y, z, r, 1.65 * r, r);
  let rails,
    rotor,
    flames = [],
    gates = [],
    prev = "";
  if (id === 1) {
    // The selected track is a single submission, independent of lane length.
    const railMat = new T.MeshLambertMaterial({ color: 0xb57735 });
    materials.set("worksRails", railMat);
    rails = new T.InstancedMesh(cube, railMat, 160);
    rails.frustumCulled = false;
    root.add(rails);
    box(body, iron, 0, 0.66, 0, 1.25, 0.66, 1.78);
    box(body, brass, 0, 1, 0, 1.42, 0.15, 1.93);
    for (const a of [-1, 1]) {
      box(body, 0x965332, 0, 0.74, 0.91 * a, 1.15, 0.46, 0.08);
      for (const b of [-1, 1]) {
        cyl(body, iron, a * 0.65, 0.38, b * 0.55, 0.66, 0.23).rotation.z =
          Math.PI / 2;
        jewel(body, a * 0.31, 1.23, b * 0.38, b === 1 ? glow : 0x613b31, 0.6);
      }
    }
    box(body, "#fff9c5", 0, 0.74, 0.99, 0.38, 0.31, 0.12);
  } else if (id === 6) {
    cyl(body, iron, 0, 0.36, 0, 1.93, 0.72, 0.69);
    cyl(body, brass, 0, 0.8, 0, 1.52, 0.2);
    ring(body, glow, 0, 0.13, 0, 7, 0.012);
    rotor = group(body, 0, 2, 0);
    ring(rotor, glow, 0, 0, 0, 0.9, 0.095).rotation.x = -0.63;
    jewel(rotor, 0, 0, 0, glow, 0.81);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      jewel(
        rotor,
        Math.cos(a) * 1.2,
        Math.sin(a) * 0.96,
        -Math.sin(a) * 0.72,
        brass,
        0.27,
      ).rotation.z = a - Math.PI / 2;
    }
  } else if (id === 7) {
    // One entry and one exit per road to the selected base.
    const pairs = Math.max(
      ...map.sites.map(
        ({ point }) => map.goals.filter((goal) => goal === point).length,
      ),
    );
    for (let i = 0; i < pairs * 2; i++) {
      const g = group(root),
        color = i % 2 ? "#77f9ed" : glow;
      ring(g, color, 0, 0.14, 0, 1.68, 0.08);
      const disc = group(g, 0, 1.45, 0);
      ring(disc, color, 0, 0, 0, 1.35, 0.09).rotation.x = -0.48;
      ring(disc, 0x62428e, 0, 0, 0, 1.56, 0.13).rotation.x = -0.48;
      for (const a of [-1, 1]) jewel(g, a * 1.38, 1.5, 0, color, 0.43);
      gates.push({ g, disc });
    }
  } else {
    ring(body, glow, 0, 0.17, 0, 3.6, 0.038);
    rotor = ring(body, "#ffe986", 0, 0.2, 0, 3.5, 0.045);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = 0.6 + i * 0.23;
      const g = group(body, Math.cos(a) * r, 0, Math.sin(a) * r);
      cyl(g, 0x552634, 0, 0.12, 0, 0.8, 0.24, 0.78, 6);
      cyl(g, glow, 0, 0.27, 0, 0.61, 0.05);
      flames.push(jewel(g, 0, 0.33, 0, i % 2 ? "#ff6930" : "#ffdb70", 0.5));
    }
  }
  return (s, time, reduced) => {
    root.visible = !!s.works && (s.phase === "Build" || s.phase === "Battle");
    if (!root.visible) {
      prev = "";
      return;
    }
    const pts = landmarks(s, map),
      a = pts[0],
      t = reduced ? 0 : time * 0.001;
    body.position.set(a.x, 0, a.z);
    if (id === 1) {
      if (prev !== s.works) {
        prev = s.works;
        const p = map.paths[s.works - 1],
          m = new T.Object3D();
        rails.count = 0;
        for (let i = 1; i < p.length; i++) {
          const [x, z] = p[i - 1],
            [X, Z] = p[i],
            angle = Math.atan2(X - x, Z - z);
          for (const k of [-0.55, 0.55]) {
            m.position.set(
              (x + X) / 2 + k * Math.cos(angle),
              0.14,
              (z + Z) / 2 - k * Math.sin(angle),
            );
            m.rotation.y = angle;
            m.scale.set(0.092, 0.09, Math.hypot(x - X, z - Z) + 0.15);
            m.updateMatrix();
            rails.setMatrixAt(rails.count++, m.matrix);
          }
        }
        rails.instanceMatrix.needsUpdate = true;
      }
      body.visible = !a.hidden;
      body.rotation.y = a.angle;
      body.position.y = 0.04 * Math.sin(t * 14);
    } else if (id === 6) {
      rotor.position.y = 2 + 0.17 * Math.sin(t * 2);
      rotor.rotation.y = 0.45 * Math.sin(t);
    } else if (id === 7) {
      gates.forEach(({ g, disc }, i) => {
        const pt = pts[i >> 1];
        g.visible = !!pt;
        if (!pt) return;
        const pos = i % 2 ? pt.end : pt;
        g.position.set(pos.x, 0, pos.z);
        disc.visible = !s.engine?.until || s.engine.until > s.time;
        disc.scale.setScalar(1 + 0.085 * Math.sin(t * 3 + i));
      });
    } else {
      const hot = lavaHot(s),
        cycle = s.time % 12;
      rotor.scale.setScalar(hot ? 3.45 : 3.5 * (1 - Math.min(1, cycle / 6)));
      flames.forEach((f, i) => {
        f.scale.y = hot ? 2.4 + 1.1 * Math.sin(i + t * 8) : 0.36;
        f.position.y = 0.28 + f.scale.y * 0.5;
      });
      if (hot && !prev) sound("meteor", a);
      prev = hot;
    }
  };
}
