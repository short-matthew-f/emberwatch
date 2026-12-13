import * as T from "./three.module.js";
import { roadHeight } from "./elevation.js";
import { routesFor, trailPoints, ALL, OFF } from "./routes.js";

// Two instanced batches. Keep arrows at fixed positions so turns stay readable
// in reduced motion. A traveling glint shows direction without moving units.
export function routeView(map, scene, shapes, materials) {
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  materials.set("guides", mat);
  const dummy = new T.Object3D(),
    color = new T.Color(),
    white = new T.Color(0xffffff);
  function batch(air) {
    const geo = new T.BufferGeometry(),
      pos = [],
      colors = [];
    function poly(a, y, shade) {
      for (const [x, z] of a) {
        pos.push(x, y, z);
        colors.push(shade, shade, shade);
      }
    }
    for (const sign of [-1, 1]) {
      function half(w, front, back, inside, y, c) {
        const a = [0, front],
          b = [sign * w, back + 0.17],
          d = [sign * w * 0.81, back],
          e = [0, inside];
        poly([a, b, d, a, d, e], y, c);
      }
      if (air) {
        poly(
          [
            [0, 0.37],
            [0.28 * sign, 0],
            [0, -0.37],
          ],
          0,
          0.06,
        );
        poly(
          [
            [0, 0.25],
            [0.18 * sign, 0],
            [0, -0.25],
          ],
          0.02,
          1,
        );
      } else {
        half(0.65, 0.54, -0.4, -0.04, 0, 0.045);
        half(0.49, 0.36, -0.27, 0.084, 0.024, 1);
      }
    }
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    shapes.set(air ? "airmarks" : "footmarks", geo);
    const model = new T.InstancedMesh(geo, mat, 256);
    model.frustumCulled = false;
    model.count = 0;
    scene.add(model);
    return { model, points: [] };
  }
  const batches = [batch(false), batch(true)];
  let last,
    mode,
    frame = -1;
  return (plan, focus, visible, now, reduced) => {
    const show = visible && focus !== OFF;
    for (const { model } of batches) model.visible = show;
    if (!show) return;
    if (last !== plan || mode !== focus) {
      last = plan;
      mode = focus;
      frame = -1;
      const points = trailPoints(map, routesFor(map, plan.gates, focus), focus);
      for (const [k, b] of batches.entries()) {
        b.points = points.filter((p) => +p.air === k);
        b.model.count = b.points.length;
        b.points.forEach((p, i) => {
          const h = p.air ? 0 : roadHeight(map, p);
          dummy.position.set(
            p.x,
            h + (p.air ? 0.48 : 0.29) + p.lane * 0.032,
            p.z,
          );
          dummy.rotation.set(0, p.yaw, 0, "YXZ");
          if (!p.air) {
            const sample = (d) =>
              roadHeight(
                map,
                p,
                p.x + d * Math.sin(p.yaw),
                p.z + d * Math.cos(p.yaw),
              );
            dummy.rotation.x = -Math.atan2(sample(0.33) - sample(-0.33), 0.66);
          }
          dummy.scale.setScalar(
            (map.jumps ? 1.24 : 1) * (focus === ALL ? 0.92 : 1.12),
          );
          dummy.updateMatrix();
          b.model.setMatrixAt(i, dummy.matrix);
          p.tint = new T.Color(p.color);
        });
        b.model.instanceMatrix.needsUpdate = true;
      }
    }
    const stamp = reduced ? -2 : Math.floor(now / 60);
    if (stamp === frame) return;
    frame = stamp;
    for (const { points, model } of batches) {
      points.forEach((p, i) => {
        const phase = now / (p.air ? 180 : 315) - p.order;
        const shine = reduced
          ? 0
          : Math.max(0, Math.cos((phase * Math.PI) / 3)) ** 6;
        model.setColorAt(i, color.copy(p.tint).lerp(white, shine * 0.78));
      });
      if (model.instanceColor) model.instanceColor.needsUpdate = true;
    }
  };
}
