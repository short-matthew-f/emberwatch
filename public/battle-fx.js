import { flightTime } from "./contact.js";
import { uploadInstances } from "./instances.js";
import * as T from "./three.module.js";

// A fixed set of batches replaces the per-shot meshes. All transients share
// these five draws, including trails, embers, frost shards and impact lights.
const tau = Math.PI * 2;
const colors = {
  arrow: 0xffbd47,
  spirit: 0x52ffbe,
  lightning: 0xbc75ff,
  fire: 0xff612c,
  blast: 0xff8c36,
  ice: 0x53daff,
  rift: 0xb872ff,
  sweep: 0x84ceff,
  heal: 0x60ffad,
  beam: 0xff6dec,
  arrival: 0xff695a,
  phase: 0xf957aa,
  critical: 0xffcc4a,
  vanish: 0xc486ff,
  meteor: 0xff8132,
  impact: 0xff5328,
  roots: 0xafff4f,
};
function haloTexture() {
  const pixels = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < 1024; i++) {
    const r = Math.hypot(((i % 32) - 15.5) / 16, ((i >> 5) - 15.5) / 16);
    pixels.set(
      [255, 255, 255, Math.round(255 * Math.max(0, 1 - r) ** 2.4)],
      4 * i,
    );
  }
  const tex = new T.DataTexture(pixels, 32, 32);
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
export function battleFX(scene) {
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const tex = haloTexture();
  const light = new T.MeshBasicMaterial({
    map: tex,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  const batches = [];
  function batch(geometry, limit, mat = material) {
    const mesh = new T.InstancedMesh(geometry, mat, limit);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0, new T.Color());
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    batches.push(mesh);
    scene.add(mesh);
    return mesh;
  }
  const shard = batch(new T.OctahedronGeometry(0.5), 560),
    line = batch(new T.BoxGeometry(), 340),
    circle = batch(new T.RingGeometry(0.965, 1, 48), 90),
    crescent = batch(new T.RingGeometry(0.952, 1, 32, 1, -1.22, 2.44), 32),
    halo = batch(new T.PlaneGeometry(), 160, light);
  const dummy = new T.Object3D(),
    color = new T.Color(),
    up = new T.Vector3(0, 0, 1),
    direction = new T.Vector3();
  function stamp(mesh, tint, intensity = 1) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    dummy.updateMatrix();
    mesh.setMatrixAt(mesh.count, dummy.matrix);
    mesh.setColorAt(mesh.count++, color.setHex(tint).multiplyScalar(intensity));
  }
  function piece(
    mesh,
    tint,
    x,
    y,
    z,
    w,
    h = w,
    d = w,
    rx = 0,
    ry = 0,
    rz = 0,
    power = 1,
  ) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rx, ry, rz);
    stamp(mesh, tint, power);
  }
  function glow(tint, x, y, z, size, brightness = 1) {
    piece(halo, tint, x, y, z, size, size, 1, -0.9273, 0, 0, brightness);
  }
  function segment(tint, x, y, z, X, Y, Z, w) {
    direction.set(X - x, Y - y, Z - z);
    const len = direction.length();
    if (!len || w <= 0) return;
    dummy.position.set((X + x) / 2, (Y + y) / 2, (Z + z) / 2);
    dummy.scale.set(w, w, len);
    dummy.quaternion.setFromUnitVectors(up, direction.normalize());
    stamp(line, tint);
  }
  function ring(tint, x, z, r, width, y = 0.16) {
    if (r <= 0) return;
    // The instance radius determines ring width. Keep large bursts translucent-looking
    // by switching to separated arcs instead of covering the warning circles.
    if (r > 2.2) {
      for (const offset of [0, Math.PI])
        piece(
          crescent,
          tint,
          x,
          y,
          z,
          r,
          r,
          1,
          -Math.PI / 2,
          0,
          offset + width,
        );
    } else piece(circle, tint, x, y, z, r, r, 1, -Math.PI / 2);
  }
  const events = [];
  let reduced = false,
    low = false,
    limit = 110;
  function configure(quiet, economy) {
    reduced = quiet;
    low = economy;
    limit = reduced ? 32 : low ? 54 : 110;
    if (events.length > limit) events.splice(0, events.length - limit);
  }
  function emit(kind, f, now, angle = 0, tower = false) {
    const boss = kind === "arrival" || kind === "phase";
    const important = boss || kind === "ultimate";

    if (events.length >= limit) {
      if (!important) return;
      events.shift();
    }
    const beam = f.tx != null && (kind === "beam" || kind === "lightning");
    const shot = f.tx != null && kind !== "sweep";
    const distance = shot ? Math.hypot(f.x - f.tx, f.z - f.tz) : 0;
    const flight = flightTime(kind, distance);
    const duration =
      kind === "charge"
        ? f.wind + 100
        : boss
          ? 900
          : kind === "ultimate"
            ? 570
            : beam
              ? 205
              : shot
                ? flight + 148
                : kind === "sweep"
                  ? 265
                  : kind === "critical"
                    ? 235
                    : 370;
    events.push({
      kind,
      f,
      now,
      angle,
      tower,
      shot,
      beam,
      boss,
      flight,
      duration,
      tint:
        f.color === 0x63daff || f.color === 0xa780f0
          ? f.color
          : (colors[kind] ?? f.color),
    });
  }
  function sparks(x, y, z, t, tint, count, reach = 1, high = 1) {
    const fade = 1 - t;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + x + z,
        speed = reach * (0.6 + (i % 4) * 0.14);
      const dx = Math.sin(a) * speed,
        dz = Math.cos(a) * speed;
      const py = y + t * (high * (2 + (i % 3) * 0.7) - 3.8 * t),
        w = (0.085 + (i % 3) * 0.028) * fade;
      if (py < 0.08) continue;
      piece(
        shard,
        i % 3 ? tint : 0xfff8d2,
        x + t * dx,
        py,
        z + t * dz,
        w,
        w * 2.7,
        w,
        a + 5 * t,
        a,
        t * 9,
      );
    }
  }
  function render(e, age) {
    const { kind: k, tint: c, f, flight, boss } = e;
    const t = age / e.duration,
      u = 1 - t;
    if (k === "charge") {
      if (reduced) return;
      const { x, y, z, arc, wind, angle, height } = f;
      const load = Math.min(1, age / wind);
      const energy = age < wind ? load : 1 - (age - wind) / 100;
      const Y = y + height * (arc ? 2.5 : 2.1);
      const dx = Math.sin(angle),
        dz = Math.cos(angle);
      if (arc) {
        glow(0xc983ff, x, Y, z, 3.5 * energy, 1.7);
        if (!low && age < wind) {
          const spread = 0.85 - load * 0.2;
          const lift = 0.39 * Math.sin(age * 0.11);
          for (const s of [-1, 1]) {
            const X = x + s * dz * spread,
              Z = z - s * dx * spread;
            const mx = (x + X) / 2,
              mz = (z + Z) / 2;
            segment(0xf5ddff, X, Y, Z, mx, Y + s * lift, mz, 0.08);
            segment(
              0xcc87ff,
              mx,
              Y + s * lift,
              mz,
              x,
              Y + load * 0.32,
              z,
              0.07,
            );
          }
        }
      } else {
        const reach = age < wind ? 1 : 1.45;
        glow(0xff6018, x, Y, z, 3.6 * energy, 1.7);
        glow(0xffdb61, x + reach * dx, Y, z + reach * dz, 2.6 * energy, 2.1);
      }
      return;
    }
    // Stop tracking at contact so the burst stays where the shot landed.
    if (f.follow) {
      f.tx = f.follow.x;
      f.tz = f.follow.z;
      f.ty = f.follow.y;
      if (age >= flight) f.follow = null;
    }
    const { x, z, tx, tz } = f;
    const y = (e.tower ? 2 : 1.3) + (f.y || 0),
      ty = 1 + (f.ty || 0);
    if (reduced) {
      if (t > 0.67) return;
      if (e.shot) segment(c, x, y, z, tx, ty, tz, 0.052);
      else ring(c, x, z, Math.min(f.r || 0.5, 3), 0);
      glow(c, tx ?? x, 1, tz ?? z, 1.4, 0.48);
      return;
    }
    if (k === "hoof") {
      if (!low) sparks(x, (f.y || 0) + 0.12, z, t, c, 3, 0.66, 0.52);
      return;
    }
    if (k === "hammer" || k === "brace" || k === "ram") {
      const slam = k === "hammer",
        floor = f.y || 0;
      const X = x + (slam ? 1.27 * Math.sin(e.angle) : 0),
        Z = z + (slam ? 1.27 * Math.cos(e.angle) : 0);
      const h = floor + (slam ? 0.28 : 0.94);
      const flash = Math.max(0, 1 - age / 145);
      if (flash) glow(0xffe4a8, X, h, Z, 4.4 * flash, 2);
      if (t < 0.69)
        ring(c, x, z, (slam ? f.r : 1.5) * (1 - u ** 4), t * 1.6, floor + 0.14);
      if (slam && t < 0.38)
        ring(0xfff3bf, x, z, f.r * (1 - u * u), -0.6, floor + 0.19);
      // Chunks of maple follow short ballistic arcs, with the smaller
      // flecks travelling farther. Reuse the existing instance buffers.
      const count = low ? 5 : 12;
      for (let i = 0; i < count; i++) {
        const a = i * 2.4 + e.angle,
          d = 0.25 + t * (1.4 + (i % 4) * 0.59);
        const height = h + t * (2.65 + (i % 3) * 0.92 - 6.1 * t);
        if (height < floor + 0.08) continue;
        const size = (0.11 + 0.028 * (i % 3)) * u;
        piece(
          line,
          [0x934b27, 0xffdd95, 0xe39953][i % 3],
          X + Math.sin(a) * d,
          height,
          Z + Math.cos(a) * d,
          size,
          size * 2.3,
          size * 0.7,
          a + t * 10,
          a,
          t * 13,
        );
      }
      return;
    }
    if (k === "scatter") {
      sparks(x, (f.y || 0) + 0.5, z, t, c, low ? 3 : 8, f.r * 1.8, 1.1);
      if (!low) glow(c, x, 1, z, 1.65 * u, 0.68);
      return;
    }
    if (k === "arrival") {
      const h = 6 * u * u;
      for (let i = 0; i < (low ? 3 : 7); i++) {
        const angle = i * 2.4 + t * 2;
        const X = x + Math.cos(angle) * 2.2,
          Z = z + Math.sin(angle) * 2.2;
        segment(c, X, 0.16, Z, X, h + 0.2, Z, 0.13 * u);
        glow(c, X, h + 0.2, Z, u * 1.7, 0.9);
      }
    }
    if (k === "reaction" || k === "upgrade") {
      const rise = k === "upgrade";
      const radius = rise ? 1.22 : 0.6 + 1.45 * t;
      ring(c, x, z, radius, t * 2, rise ? 0.1 + 2.6 * t : 0.25);
      glow(c, x, 0.7 + t, z, 3.4 * u, 1.5);
      for (let i = 0; i < (low ? 4 : 9); i++) {
        const a = (i * tau) / (low ? 4 : 9) + t * (rise ? 2 : 0.48);
        piece(
          shard,
          i % 3 ? c : 0xfff1be,
          x + Math.cos(a) * radius,
          0.26 + (rise ? 2.74 * t : 4 * t * u),
          z + Math.sin(a) * radius,
          0.17 * u,
          0.79 * u,
          0.17 * u,
          rise ? 0 : Math.sin(a) * 0.8,
          a,
          0.21,
        );
      }
      return;
    }
    if (e.beam) {
      const n = k === "beam" || low ? 1 : 7;
      let px = x,
        py = y,
        pz = z;
      for (let j = 1; j <= n; j++) {
        const a = j / n,
          bend =
            j === n ? 0 : 0.31 * Math.sin(j * 15.1 + Math.floor(age / 45) * 4);
        const X = x + (tx - x) * a + bend,
          Y = y + (ty - y) * a + bend * 0.5,
          Z = z + (tz - z) * a - bend;
        segment(c, px, py, pz, X, Y, Z, (n === 1 ? 0.21 : 0.13) * u);
        segment(0xfff8ff, px, py + 0.052, pz, X, Y + 0.052, Z, 0.055 * u);
        if (!low) glow(c, X, Y, Z, 1.22, u * 0.88);
        px = X;
        py = Y;
        pz = Z;
      }
      glow(c, tx, ty, tz, 2.6, u);
      return;
    }
    if (e.shot) {
      const q = Math.min(1, age / flight),
        lob = k === "lob",
        fire = k === "fire",
        rain = k === "volley";
      const sx = rain ? tx - 0.8 : x,
        sz = rain ? tz - 0.6 : z,
        sy = rain ? ty + 4 : y;
      // Both shells detonate on the same clock. A short barrel fires
      // high while the cannon drives its heavier shot down the lane.
      const height =
        f.defenseType === 30
          ? 0.52
          : lob
            ? 3.5
            : fire
              ? f.defenseType === 28
                ? 0.32
                : 1.5
              : k === "spirit"
                ? 0.68
                : 0.24;
      const X = sx + (tx - sx) * q,
        Z = sz + (tz - sz) * q,
        Y = sy + (ty - 0.17 - sy) * q + 4 * height * q * (1 - q);
      if (q < 1) {
        const w = lob ? 0.65 : fire ? 0.46 : k === "spirit" ? 0.33 : 0.19;
        piece(
          shard,
          lob
            ? f.flask || f.defenseType === 27
              ? 0xbeff46
              : 0x523e39
            : 0xfff6cf,
          X,
          Y,
          Z,
          w,
          w,
          w,
          age * 0.02,
          age * 0.01,
        );
        if (f.flask)
          piece(
            shard,
            0xffd765,
            X,
            Y + 0.34 * Math.cos(age * 0.024),
            Z + 0.34 * Math.sin(age * 0.024),
            0.23,
            0.32,
            0.23,
            age * 0.024,
          );
        glow(c, X, Y, Z, lob ? 1.4 : fire ? 2.4 : 1.6, 1.6);
        let px = X,
          py = Y,
          pz = Z;
        const steps = low ? 2 : 5;
        for (let i = 1; i <= steps; i++) {
          const b = Math.max(0, q - (i * 0.34) / steps),
            a = 1 - i / (steps + 1);
          const tailX = sx + (tx - sx) * b,
            tailZ = sz + (tz - sz) * b,
            tailY = sy + (ty - 0.17 - sy) * b + 4 * height * b * (1 - b);
          segment(
            i === 1 && !lob ? 0xfff8d2 : c,
            px,
            py,
            pz,
            tailX,
            tailY,
            tailZ,
            w * 0.7 * a,
          );
          if (fire || k === "spirit") glow(c, px, py, pz, 1.2 * a, 0.8);
          px = tailX;
          py = tailY;
          pz = tailZ;
        }
      } else {
        const v = (age - flight) / 148;
        glow(c, X, Y, Z, (fire || lob ? 3 : 1.9) * (1 - v), 1.8);
        sparks(X, Y, Z, v, c, low ? 2 : 5, 0.8, 0.48);
        if (e.tower && !low && v < 0.8)
          ring(c, X, Z, (0.2 + v) * (lob ? 2.2 : 1), 0, ty - 0.72);
      }
      return;
    }
    if (k === "sweep") {
      const a = e.angle + 1.15 - Math.min(1, age / 120) * 2.3,
        r = (f.r || 3.2) * (0.69 + 0.23 * Math.sin(Math.PI * t));
      piece(crescent, c, x, 1, z, r, r, 1, -Math.PI / 2, 0, a - Math.PI / 2);
      piece(
        crescent,
        0xfff9dc,
        x,
        1.07,
        z,
        r * 0.955,
        r * 0.955,
        1,
        -Math.PI / 2,
        0,
        a - Math.PI / 2 + 0.17,
      );
      glow(c, x + r * Math.sin(a), 1, z + r * Math.cos(a), 2 * u, 1.6);
      return;
    }
    if (k === "clash" || k === "armor") {
      const v = Math.min(1, age / 180);
      if (v >= 1) return;
      const h = (f.y || 0) + 1;
      glow(k === "armor" ? 0xc3eaff : 0xffeca5, x, h, z, 3.7 * (1 - v) ** 2, 2);
      sparks(x, h, z, v, 0xffc359, low ? 3 : 8, 1.65, 0.94);
      return;
    }
    if (k === "critical" || k === "hurt" || k === "vanish") {
      const crit = k === "critical";
      glow(c, x, 1, z, (crit ? 3.6 : 2.5) * u, 1.8);
      if (crit)
        for (const a of [-0.67, 0.67])
          piece(
            shard,
            0xfff3a2,
            x,
            1,
            z,
            0.18 * u,
            2.4 * u,
            0.18 * u,
            -0.6,
            0,
            a,
          );
      sparks(x, 0.88, z, t, c, low ? 4 : crit ? 10 : 8, 1.45);
      return;
    }
    const cast = k === "ultimate",
      ice = k === "ice" || (cast && f.color === 0x75ffc7);
    const explosion = k === "blast" || k === "impact" || k === "meteor";
    const size = boss ? 3.4 : Math.min(8, f.r || 1),
      r = size * (1 - u * u * u);
    if (k === "meteor")
      segment(
        0xffb24a,
        x,
        0.75,
        z,
        x - 1.7 * u,
        1 + 5 * u,
        z - 0.7 * u,
        0.3 * u,
      );
    if (t < 0.78) ring(c, x, z, r, t * 1.8);
    if ((boss || cast || explosion) && t < 0.61)
      ring(0xffde92, x, z, r * 0.74, -3 * t, 0.22);
    glow(
      c,
      x,
      explosion ? 0.84 : 0.4,
      z,
      Math.min(size * 2 + 1, 6) * u,
      explosion ? 1.9 : 1,
    );
    const count = low ? 5 : boss ? 22 : cast ? 20 : 10;
    if (explosion || boss || cast)
      sparks(x, 0.4, z, t, c, count, size, boss ? 2.3 : 1.25);
    if (!low || ice || boss)
      for (let i = 0; i < count; i++) {
        const angle = (i * tau) / count + (ice ? 0 : t * 0.9);
        const height =
          (boss ? 4.6 : ice ? 1.6 : k === "roots" ? 1.2 : 0.48) *
          Math.sin(Math.PI * t) *
          (0.55 + 0.23 * (i % 3));
        const X = x + r * Math.sin(angle),
          Z = z + r * Math.cos(angle);
        piece(
          shard,
          i % 3 ? c : 0xfff3cb,
          X,
          0.2 + height / 2,
          Z,
          0.24 * u,
          height,
          0.27 * u,
          ice ? 0.32 : 0,
          angle,
        );
        if (boss || cast) glow(c, X, 0.24 + height, Z, 1.55 * u, 0.85);
      }
  }
  function draw(now, marks) {
    for (const m of batches) m.count = 0;
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i],
        age = now - e.now;
      if (age >= e.duration) events.splice(i, 1);
      else if (age >= 0) render(e, age);
    }
    // Spend only spare particle capacity on cooling embers.
    if (!reduced && !low && marks) {
      for (const m of marks) {
        const t = (now - m.heat) / 3700;
        if (t < 0 || t >= 1) continue;
        glow(0xff5c16, m.x, m.y + 0.19, m.z, 1.85 * m.radius, (1 - t) ** 2);
        for (let i = 0; i < 3; i++) {
          const a = m.x + i * 2.4;
          const lift = (t * 3 + i / 3) % 1;
          const w = 0.12 * (1 - t) * (1 - lift);
          piece(
            shard,
            0xffac39,
            m.x + 0.48 * Math.cos(a),
            m.y + 0.12 + lift * lift,
            m.z + 0.48 * Math.sin(a),
            w,
            w * 1.7,
            w,
          );
        }
      }
    }
    for (const m of batches) uploadInstances(m);
  }
  function dispose() {
    for (const m of batches) {
      scene.remove(m);
      m.geometry.dispose();
      m.dispose();
    }
    material.dispose();
    tex.dispose();
    light.dispose();
  }
  return {
    emit,
    draw,
    configure,
    dispose,
    clear() {
      events.length = 0;
    },
    stats: () => ({
      events: events.length,
      instances: batches.map((m) => m.count),
    }),
  };
}
