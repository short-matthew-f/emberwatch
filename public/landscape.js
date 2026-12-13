import * as T from "./three.module.js";

// One continuous top surface. The shape clips the road and ground detail to
// the coastline, pools and ramp mouths, including at the ends of the rails.
export function landscapeSurface(scene, map, id, outline, shapes, materials) {
  const { halfX: w, halfZ: h } = map;
  const surface = document.createElement("canvas");
  const scale = Math.min(36, 1024 / w);
  surface.width = Math.round(2 * w * scale);
  surface.height = Math.round(2 * h * scale);
  const ctx = surface.getContext("2d", { alpha: false });
  ctx.scale(surface.width / (2 * w), surface.height / (2 * h));
  ctx.translate(w, h);
  let seed = 12347 + id;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tone = (color, factor) =>
    "#" + new T.Color(color).multiplyScalar(factor).getHexString();
  const { base, road } = map;
  ctx.fillStyle = tone(base, 1);
  ctx.fillRect(-w, -h, w * 2, h * 2);
  // Large patches and small facets give the floor a different grain from the roads.
  function stone(x, z, r, flat) {
    ctx.beginPath();
    for (let j = 0; j < 6; j++) {
      const a = ((j + 0.23) * Math.PI) / 3,
        v = r * (0.7 + 0.42 * rand());
      ctx.lineTo(x + Math.cos(a) * v, z + Math.sin(a) * v * flat);
    }
    ctx.closePath();
    ctx.fill();
  }
  for (const r of [2, 0.7, 0.16]) {
    const count = w * h * (r === 2 ? 1 : r === 0.7 ? 3 : 6);
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = rand() > 0.5 ? "#fffbcc13" : "#18143112";
      stone(
        (2 * rand() - 1) * w,
        (2 * rand() - 1) * h,
        r * (0.25 + rand()),
        0.78,
      );
    }
  }
  // Shore shadows, orchard furrows, cracks in the ice and tiled courts.
  const wash = ctx.createLinearGradient(0, -h, 0, h);
  wash.addColorStop(0, "#fef0cc21");
  wash.addColorStop(0.6, "#ffc66905");
  wash.addColorStop(1, "#11082c33");
  ctx.fillStyle = wash;
  ctx.fillRect(-w, -h, w * 2, h * 2);
  for (const [x, z, a, b] of map.basins) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(a, b);
    const shade = ctx.createRadialGradient(0, 0, 0.9, 0, 0, 1.5);
    shade.addColorStop(0, id === 5 ? "#ff65229e" : "#140e35a6");
    shade.addColorStop(1, "#140e3500");
    ctx.fillStyle = shade;
    ctx.fillRect(-1.5, -1.5, 3, 3);
    ctx.restore();
  }
  if ([1, 2, 5, 7].includes(id)) {
    for (let i = 0; i < (w * h) / 18; i++) {
      const x = (2 * rand() - 1) * w,
        z = (2 * rand() - 1) * h;
      ctx.beginPath();
      ctx.moveTo(x, z);
      ctx.lineTo(x + 0.4, z - 0.5);
      ctx.lineTo(x + 0.32, z - 1);
      ctx.lineTo(x + 0.92, z - 1.7);
      ctx.strokeStyle = [
        "",
        "#da9dff47",
        "#5997d154",
        "",
        "",
        "#ff733b81",
        "",
        "#af8bfa55",
      ][id];
      ctx.lineWidth = 0.065;
      ctx.stroke();
    }
  }
  for (const [l, n, r, b] of map.shelves) {
    ctx.fillStyle = "#21163329";
    for (let j = 1; j <= 3; j++)
      ctx.fillRect(
        l - j * 0.18,
        n - j * 0.13,
        r - l + j * 0.36,
        b - n + j * 0.39,
      );
    if (id === 6) {
      ctx.strokeStyle = "#a85a3180";
      ctx.lineWidth = 0.13;
      for (let i = l; i < r; i += 0.43) {
        ctx.beginPath();
        ctx.moveTo(i, n - 0.88);
        ctx.lineTo(i, b + 0.95);
        ctx.stroke();
      }
    }
  }
  const paths = map.paths.map((path) => {
    const p = new Path2D();
    path
      .slice(0, id === 0 ? -1 : undefined)
      .forEach(([x, z], i) => (i ? p.lineTo(x, z) : p.moveTo(x, z)));
    return p;
  });
  ctx.lineJoin = ctx.lineCap = "round";
  function draw(width, color) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    for (const path of paths) ctx.stroke(path);
  }
  draw(3.88, "#140f3029");
  draw(3.6, tone(road, 0.36));
  draw(3.42, tone(road, 0.69));
  ctx.setLineDash([0.52, 0.14]);
  draw(3.36, tone(road, 1.19));
  ctx.setLineDash([]);
  draw(3.02, tone(road, 0.59));
  draw(2.87, tone(road, 0.96));
  // Broken pavers and two soft wheel ruts follow every switchback.
  for (const path of map.paths) {
    const end = id === 0 ? path.length - 1 : path.length;
    for (let j = 1; j < end; j++) {
      const [x, z] = path[j - 1],
        dx = path[j][0] - x,
        dz = path[j][1] - z,
        d = Math.hypot(dx, dz);
      ctx.save();
      ctx.translate(x, z);
      ctx.rotate(Math.atan2(dz, dx));
      for (let k = 0; k < d; k += 0.38) {
        const side = (rand() - 0.5) * 2.38;
        ctx.fillStyle = rand() < 0.5 ? "#fff9c92a" : "#321f411a";
        stone(k, side, rand() * 0.23 + 0.05, 0.74);
        for (const offset of [-0.72, 0.72]) {
          ctx.fillStyle = "#291b3012";
          ctx.fillRect(k, offset, 0.4, 0.12 + rand() * 0.13);
        }
      }
      ctx.restore();
    }
  }
  for (const {
    point: { x, z },
    color,
  } of map.sites) {
    if (!id) continue;
    ctx.save();
    ctx.translate(x, z);
    for (const [r, ink] of [
      [2.37, "#251c38"],
      [2.28, color],
      [2.21, tone(road, 0.43)],
      [1.72, "#342a47"],
    ]) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 16; i++) {
      ctx.rotate(Math.PI / 8);
      ctx.fillStyle = i % 4 === 0 ? color : "#ffdc8f";
      ctx.fillRect(-0.06, 1.79, 0.12, i % 4 === 0 ? 0.42 : 0.21);
    }
    ctx.restore();
  }
  const geo = new T.ShapeGeometry(outline);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(
      i,
      0.5 + position.getX(i) / (2 * w),
      0.5 + position.getY(i) / (2 * h),
    );
  const texture = new T.CanvasTexture(surface);
  texture.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshLambertMaterial({ map: texture });
  const ground = new T.Mesh(geo, mat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.012;
  ground.layers.set(1);
  ground.receiveShadow = true;
  scene.add(ground);
  shapes.set("surface", geo);
  materials.set("surface", mat);
  return texture;
}
export function nearRoad(map, x, z, pad) {
  return map.roads.some((path) => {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        dx = path[i][0] - a,
        dz = path[i][1] - b;
      const t = Math.max(
        0,
        Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)),
      );
      if ((x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < pad * pad)
        return true;
    }
    return false;
  });
}
