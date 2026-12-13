import { landmarks, works } from "./works.js";
import { diversionOpen } from "./diversions.js";
import { CHARGER, HEXER, HEX_COLOR, RUSH_COLOR } from "./threats.js";
import { fields, fieldRadius } from "./paths.js";
import { FROST, SAFE_EYE, HERALD, markerColor } from "./encounters.js";
import { calls } from "./signals.js";
import { beaconTime } from "./game.js";
import { maps } from "./campaign.js";

// The inset shows the same world bounds regardless of the main camera zoom.

export function mountScout(hud, view) {
  const box = document.createElement("div");
  box.id = "scout";
  box.hidden = true;
  box.innerHTML =
    '<canvas width="420" height="300" aria-label="Tactical map. Drag to scout."></canvas><button id="follow" title="Follow hero [X]">Follow hero [X]</button>';
  hud.append(box);
  const map = box.firstElementChild,
    follow = box.lastElementChild;
  const ctx = map.getContext("2d");
  const biome = maps[view.mapId],
    W = (biome.halfX + 2) * 2,
    H = (biome.halfZ + 2) * 2;
  map.width = W * 10;
  map.height = H * 10;
  function center(e) {
    const rect = map.getBoundingClientRect();
    view.pan(
      ((e.clientX - rect.left) / rect.width) * W - W / 2,
      ((e.clientY - rect.top) / rect.height) * H - H / 2,
    );
  }
  map.onpointerdown = (e) => {
    if (e.button !== 0) return;
    map.setPointerCapture(e.pointerId);
    center(e);
  };
  map.onpointermove = (e) => {
    if (map.hasPointerCapture(e.pointerId)) center(e);
  };
  follow.onclick = view.follow;
  let last = -Infinity;
  function dot(p, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.z, r, 0, 2 * Math.PI);
    ctx.fill();
  }
  return (s, id, zoom, time) => {
    if (zoom === 1) {
      if (!box.hidden) box.hidden = true;
      return;
    }
    const frame = view.frame();
    if (!box.hidden && time - last < 50) return;
    last = time;
    box.hidden = false;
    follow.hidden = frame.following;
    ctx.setTransform(10, 0, 0, 10, W * 5, H * 5);
    ctx.fillStyle = "#0b1626";
    ctx.fillRect(-W / 2, -H / 2, W, H);
    ctx.fillStyle = "#22394a";
    ctx.beginPath();
    for (const [x, z] of biome.outline) ctx.lineTo(x, z);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#101526";
    ctx.strokeStyle = "#8da0af";
    ctx.lineWidth = 0.23;
    for (const [w, n, e, south] of biome.shelves) {
      ctx.fillRect(w, n, e - w, south - n);
      ctx.strokeRect(w, n, e - w, south - n);
    }
    for (const [x, z, a, b] of biome.basins) {
      ctx.beginPath();
      ctx.ellipse(x, z, a, b, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#0b1626";
      ctx.fill();
      ctx.stroke();
    }
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#9d8764";
    for (const route of biome.paths) {
      ctx.beginPath();
      for (const [x, z] of route) ctx.lineTo(x, z);
      ctx.stroke();
      dot({ x: route[0][0], z: route[0][1] }, 0.85, "#cf7bff");
    }
    if (biome.diversion) {
      ctx.save();
      ctx.strokeStyle = diversionOpen(s) ? "#66ffdf" : "#589ca2";
      ctx.setLineDash([1.5, 1.2]);
      ctx.beginPath();
      for (const [x, z] of biome.diversion.spur) ctx.lineTo(x, z);
      ctx.stroke();
      ctx.restore();
    }
    if (s.works)
      for (const pt of landmarks(s, biome)) {
        if (!pt.hidden) dot(pt, 1.4, works[s.map].color);
        if (pt.end) dot(pt.end, 1, "#bdf5fc");
      }
    ctx.fillStyle = "#66ffdd";
    for (const { x, z, span } of biome.footbridges) {
      for (const side of [-1, 1])
        ctx.fillRect(x - span, z + side - 0.25, span * 2, 0.5);
    }
    for (const [x, z] of biome.perches) dot({ x, z }, 0.95, "#ffda86");
    const { x, z, halfWidth: w, halfDepth: h } = frame;
    ctx.fillStyle = "#fff2";
    ctx.fillRect(x - w, z - h, 2 * w, 2 * h);
    ctx.lineWidth = 0.36;
    ctx.strokeStyle = "#ffedbb";
    ctx.strokeRect(x - w, z - h, 2 * w, 2 * h);
    for (const p of s.players)
      if (p.field) {
        ctx.strokeStyle = fields[p.hero].color;
        ctx.beginPath();
        ctx.arc(p.field.x, p.field.z, fieldRadius(p), 0, Math.PI * 2);
        ctx.stroke();
      }
    ctx.fillStyle = "#adccd3";
    for (const b of s.builds) ctx.fillRect(b.x - 0.44, b.z - 0.44, 0.88, 0.88);
    if (biome.beacons)
      biome.jumps.forEach((pt, i) =>
        dot(pt, 1.35, s.beacons[i] >= beaconTime ? "#71f499" : "#ffd556"),
      );
    for (const e of s.enemies)
      dot(
        e,
        e.marked && !s.hunt
          ? 1.65
          : e.type === 3
            ? 1.42
            : biome.jumps
              ? 0.84
              : 0.53,
        e.marked && !s.hunt
          ? "#ffdf59"
          : e.plated
            ? "#94e4ff"
            : e.type === HERALD
              ? "#ffcf50"
              : e.type === CHARGER
                ? RUSH_COLOR
                : e.type === HEXER
                  ? HEX_COLOR
                  : "#ff614c",
      );

    for (const { point: p, color } of biome.sites) {
      ctx.save();
      ctx.translate(p.x, p.z);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = color;
      ctx.fillRect(-0.92, -0.92, 1.84, 1.84);
      ctx.restore();
    }
    for (const p of s.players)
      if (p.offline) continue;
      else if (p.dead) {
        const r = biome.jumps ? 1.8 : 1.06;
        dot(p, r * 1.4, "#811927");
        ctx.fillStyle = "#fff2d5";
        ctx.fillRect(p.x - r, p.z - r / 3, 2 * r, (2 * r) / 3);
        ctx.fillRect(p.x - r / 3, p.z - r, (2 * r) / 3, 2 * r);
      } else {
        dot(p, biome.jumps ? 1.7 : 1.04, "#101623");
        dot(p, biome.jumps ? 1.24 : 0.77, p.id === id ? "#fff" : "#8bfa9a");
      }
    for (const m of s.marks)
      if (m.kind === 2) {
        ctx.strokeStyle = calls[m.call || 0].color;
        ctx.lineWidth = biome.jumps ? 0.86 : 0.5;
        ctx.beginPath();
        ctx.arc(m.x, m.z, 2 + 0.45 * Math.sin(time * 0.01), 0, 2 * Math.PI);
        ctx.stroke();
      } else {
        ctx.strokeStyle = markerColor(s.map, m.kind);
        ctx.lineWidth = biome.jumps ? 0.65 : 0.35;
        ctx.beginPath();
        ctx.arc(m.x, m.z, m.r, 0, 2 * Math.PI);
        ctx.stroke();
        if (m.kind === FROST) {
          ctx.strokeStyle = "#82ffdf";
          ctx.beginPath();
          ctx.arc(m.x, m.z, SAFE_EYE, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
  };
}
