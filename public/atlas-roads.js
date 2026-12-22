import {
  sin,
  PI,
  oak,
  red,
  gold,
  water,
  clamp,
  phase,
  mix,
} from "./atlas-kit.js";

// Each physical road and gate is built once, even if multiple layouts share it.
// A per-stage mask controls removal and reveal. Seeking never accumulates state.
const changeTimes = {
  4: [
    [2.45, 6.2],
    [10.45, 14.2],
  ],
  7: [
    [1.95, 6.5],
    [9.2, 14.7],
  ],
  10: [
    [3.8, 6.8],
    [11.7, 14.6],
  ],
  11: [
    [2.1, 6.5],
    [10, 13.7],
  ],
  16: [
    [3, 6.3],
    [10.6, 14.6],
  ],
  18: [
    [2, 6.6],
    [10, 14.75],
  ],
};
const svgNS = "http://www.w3.org/2000/svg";
const colors = {
  air: "#ff98cf",
  water: "#6cf4ff",
  tunnel: "#beff71",
  road: "#fff0b5",
};
export function roads(k, map, overlay) {
  const { root, group, box, beam, disk, cyl, ball, crystal, labels, animate } =
    k;
  const windows = changeTimes[map.id] || [
    [2.5, 5.9],
    [10.3, 14],
  ];
  const lines = new Map(),
    gates = new Map();
  const add = (store, data, i) => {
    const key = JSON.stringify(data);
    if (!store.has(key))
      store.set(key, { ...data, active: map.stages.map(() => 0) });
    store.get(key).active[i] = 1;
  };
  map.stages.forEach(({ crystals, lanes }, i) => {
    for (const { gate, target, kind, points } of lanes) {
      add(lines, { kind, path: [...points, crystals[target - 1]] }, i);
      if (gate) add(gates, { gate, start: points[0] }, i);
    }
  });
  function weight(active, t) {
    let n = active[0];
    for (let i = 1; i < active.length; i++)
      n += (active[i] - active[i - 1]) * phase(t, ...windows[i - 1]);
    return clamp(n);
  }
  function svg(name, attrs, parent = overlay) {
    if (!overlay) return { style: {}, remove() {} };
    const el = document.createElementNS(svgNS, name);
    for (const [a, v] of Object.entries(attrs)) el.setAttribute(a, v);
    parent.append(el);
    return el;
  }
  const outlines = svg("g", {}),
    tracks = svg("g", {});
  for (const { kind, path, active } of lines.values()) {
    const front = kind === "front",
      road = kind === "road";
    const stroke = colors[kind] || colors.road;
    const points = path.map(([x, z, y = 0]) => [x, z * 0.8 - (y + 0.78) * 0.6]);
    const under = svg(
      "polyline",
      { points: points.join(" "), stroke: "#441f16", "stroke-width": 0.95 },
      outlines,
    );
    const track = svg("g", {}, tracks);
    if (!front) {
      svg(
        "polyline",
        {
          points: points.join(" "),
          stroke,
          "stroke-width": 0.5,
          "stroke-dasharray": road ? "none" : "1.35 1",
        },
        track,
      );
    } else under.remove();
    const parts = [];
    const hints = !overlay && group(root);
    for (let j = 1; j < path.length; j++) {
      const [x, z] = points[j - 1],
        [u, v] = points[j],
        len = Math.hypot(u - x, v - z);
      const a = path[j - 1],
        b = path[j];
      if (hints) {
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (
          let d = front ? 12 : 3;
          d < length;
          d += front ? 22 : road ? 9 : 4
        ) {
          const mark = group(
            hints,
            mix(a[0], b[0], d / length),
            mix(a[2] || 0, b[2] || 0, d / length) + (kind === "air" ? 2.6 : 1),
            mix(a[1], b[1], d / length),
          );
          mark.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
          for (const dir of [-1, 1])
            box(
              mark,
              road ? 0x945623 : front ? 0xab4d1f : stroke,
              0.34 * dir,
              0,
              0,
              0.26,
              0.1,
              1.22,
            ).rotation.y = -dir * 0.72;
          if (front) mark.scale.setScalar(2.2);
        }
      }
      if (road) {
        for (const [tint, w, h] of [
          [0x85532c, 4.26, 0.53],
          [active[0] ? 0xf4ca84 : 0xffa13b, 3.67, 0.62],
        ]) {
          const edge = beam(root, tint, a, b, w, 0.16, h);
          const cap = disk(
            root,
            tint,
            a[0],
            h + 0.081 + (a[2] || 0),
            a[1],
            w,
            w,
            0.15,
            12,
          );
          edge.userData.surface = cap.userData.surface = "ground";
          parts.push({ edge, cap, w });
        }
      }
      for (let s = front ? 19 : 7; s < len - 3; s += front ? 24 : 15) {
        const position = `translate(${mix(x, u, s / len)} ${mix(z, v, s / len)}) rotate(${(Math.atan2(v - z, u - x) * 180) / PI})`;
        svg(
          "path",
          {
            transform: position + (front ? " scale(2.6)" : ""),
            d: "M-.8 -1 L.56 0 L-.8 1",
            stroke: front ? "#8d4720" : road ? "#814020" : stroke,
            "stroke-width": 0.61,
          },
          track,
        );
      }
    }
    animate((t) => {
      const p = weight(active, t);
      track.style.opacity = under.style.opacity = p;
      if (hints) hints.visible = p > 0.5;
      for (const { edge, cap, w } of parts) {
        edge.visible = cap.visible = p > 0.01;
        edge.scale.x = cap.scale.x = cap.scale.z = p * w;
      }
    });
  }
  for (const {
    gate,
    start: [x, z, y = 0],
    active,
  } of gates.values()) {
    const m = group(root, x, y + 0.3, z);
    cyl(m, oak, 0, 0.26, 0, 4.57, 0.68);
    for (const d of [-1, 1]) {
      box(m, red, d * 1.74, 1.6, 0, 0.55, 3.4, 0.66);
      ball(m, gold, d * 1.74, 3.55, 0, 0.88);
    }
    box(m, red, 0, 2.93, 0, 4.68, 0.65, 0.73);
    const crest = group(m, 0, 3.54, 0);
    const tile = {
      7: 0xa6381b, 8: 0x0d805d, 9: 0x28758a, 10: 0x274868,
      11: 0xa63629, 15: 0xd8fafb, 16: 0x8b3123, 17: 0x097773, 18: 0xab1653,
    }[map.id] ?? 0x154454;
    box(crest, gold, 0, 0, 0, 5.43, 0.22, 1.97);
    for (const d of [-1, 1]) {
      box(crest, tile, 0, 0.42, d * 0.52, 5.62, 0.41, 1.36).rotation.x =
        d * 0.55;
      box(crest, gold, d * 2.57, 0.73, 0, 0.28, 0.46, 2.14);
      cyl(crest, gold, d * 2.28, -0.69, 0, 0.18, 1.58);
      ball(crest, "#ff7732", d * 2.28, -1.44, 0, 1.06, 1.43, 1.06);
      cyl(crest, gold, d * 2.28, -2.15, 0, 0.53, 0.23);
      k.glow(m, d * 2.28, 0.74, 0, 6.3);
    }
    box(crest, gold, 0, 0.89, 0, 5.64, 0.22, 0.26);
    box(crest, red, 0, 0.38, 1.02, 1.47, 1.47, 0.36).rotation.z = 0.785;
    box(crest, "#ffdd6b", 0, 0.38, 1.24, 0.83, 0.83, 0.14).rotation.z = 0.785;
    // The two doors share one D label in the atlas.
    if (map.id === 17 && gate === "D") {
      if (x < 0)
        labels.push({
          g: group(m, -x, 0, 0),
          text: gate,
          kind: "gate",
          parent: m,
        });
    } else labels.push({ g: m, text: gate, kind: "gate" });
    animate((t) => {
      const p = weight(active, t);
      m.visible = p > 0.08;
      m.scale.setScalar(p);
    });
  }
  map.stages[0].crystals.forEach(([x, z, y = 0], i) => {
    const m = crystal(x, z, y + 0.63, i + 1);
    if (k.play) (k.gems ??= []).push(m);
    const last = map.stages.at(-1).crystals[i];
    if (map.id === 15)
      animate((t) => {
        const p = phase(t, 13.1, 15),
          q = phase(t, 4.5, 6) * (1 - phase(t, 8.6, 10));
        k.drifting[i].getWorldPosition(m.position);
        root.worldToLocal(m.position);
        m.position.x = mix(mix(m.position.x, x, q), last[0], p);
        m.position.z = mix(mix(m.position.z, z, q), last[1], p);
        m.position.y += 0.63;
      });
    if (!last) {
      const a = map.id === 12 ? 2.25 + i * 8 : 11.74;
      const [u, v, h = 0] =
        map.id === 12 ? map.stages[0].crystals[i + 1] : [x, z, 0];
      animate((t) => {
        const p = phase(t, a, a + (map.id === 12 ? 3.1 : 1.26));
        m.visible = p < 0.98;
        m.scale.setScalar(1 - phase(p, 0.68, 1));
        m.position.set(
          mix(x, u, p),
          mix(y, h, p) + 0.63 + sin(p * PI) * (map.id === 12 ? 12 : -4),
          mix(z, v, p),
        );
      });
    }
  });
}
