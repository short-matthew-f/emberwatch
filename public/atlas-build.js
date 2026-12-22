import { Vector3 } from "./three.module.js";

// The atlas is a scale model. These samples are in tabletop units, not combat
// coordinates. Build the two depth maps only when inspecting a settled board.
const scale = 4,
  width = 120 * scale,
  height = 80 * scale,
  size = width * height;
const blocked = 0,
  land = 1,
  water = 2;
const radius = 5; // 1.25 units for a 2.34-wide test piece
const offsets = [];
for (let j = -radius; j <= radius; j++)
  for (let i = -radius; i <= radius; i++)
    if (i * i + j * j <= radius * radius) offsets.push(j * width + i);

function depthMap() {
  return { depth: new Float32Array(size).fill(-1), kind: new Uint8Array(size) };
}

// Rasterize the actual faces, including the moving islands and raised walks.
// The vertical view checks support under the base. The camera view resolves
// which surface is under the pointer, including occlusion by tall scenery.
function face(out, a, b, c, slope, surface) {
  const ax = a.x,
    ay = a.z - slope * a.y,
    bx = b.x - ax,
    by = b.z - slope * b.y - ay,
    cx = c.x - ax,
    cy = c.z - slope * c.y - ay,
    det = bx * cy - cx * by;
  if (Math.abs(det) < 1e-7) return;
  const left = Math.max(0, Math.ceil(ax + Math.min(0, bx, cx))),
    right = Math.min(width - 1, Math.floor(ax + Math.max(0, bx, cx))),
    top = Math.max(0, Math.ceil(ay + Math.min(0, by, cy))),
    bottom = Math.min(height - 1, Math.floor(ay + Math.max(0, by, cy)));
  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) {
      const u = ((col - ax) * cy - (row - ay) * cx) / det,
        v = (bx * (row - ay) - by * (col - ax)) / det;
      if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue;
      const y = a.y + u * (b.y - a.y) + v * (c.y - a.y),
        index = row * width + col;
      if (y < -0.001 || y < out.depth[index]) continue;
      out.depth[index] = y;
      out.kind[index] =
        surface === "water"
          ? water
          : surface === "ground" || y < 0.8
            ? land
            : blocked;
    }
  }
}

export function survey(root) {
  const plan = depthMap(),
    view = depthMap(),
    vertices = [];
  function visit(m) {
    if (!m.visible || m.userData.surface === "ignore") return;
    for (const child of m.children) visit(child);
    if (
      !m.isMesh ||
      m.material.transparent ||
      m.geometry.type === "RingGeometry"
    )
      return;
    const {
      attributes: { position },
      index,
    } = m.geometry;
    let high = -1;
    for (let i = 0; i < position.count; i++) {
      const p = (vertices[i] ??= new Vector3());
      p.fromBufferAttribute(position, i).applyMatrix4(m.matrixWorld);
      p.x = (p.x + 60) * scale - 0.5;
      p.z = (p.z + 40) * scale - 0.5;
      high = Math.max(high, p.y);
    }
    if (high < -0.001) return;
    const indices = index?.array;
    for (let i = 0; i < (indices?.length ?? position.count); i += 3) {
      const a = vertices[indices ? indices[i] : i],
        b = vertices[indices ? indices[i + 1] : i + 1],
        c = vertices[indices ? indices[i + 2] : i + 2];
      face(plan, a, b, c, 0, m.userData.surface);
      face(view, a, b, c, 0.75 * scale, m.userData.surface);
    }
  }
  visit(root);
  return { plan, view, width, height, scale, land, water };
}

export function buildSpace(k, canvas) {
  const { plan, view } = survey(k.root);
  const open = new Uint8Array(size);
  for (let row = radius; row < height - radius; row++) {
    for (let col = radius; col < width - radius; col++) {
      const i = row * width + col;
      if (plan.kind[i] !== land) continue;
      const h = plan.depth[i];
      if (
        offsets.every(
          (d) =>
            plan.kind[i + d] === land && Math.abs(plan.depth[i + d] - h) < 0.95,
        )
      )
        open[i] = 1;
    }
  }
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const art = context.createImageData(width, height);
  const slots = new Int32Array(size).fill(-1),
    pieces = [];
  for (let i = 0; i < size; i++) {
    if (view.kind[i] !== land) continue;
    const j = i + Math.round(0.75 * scale * view.depth[i]) * width;
    if (open[j] && Math.abs(plan.depth[j] - view.depth[i]) < 0.3) slots[i] = j;
  }
  const pos = (i) => ({
    x: ((i % width) + 0.5) / scale - 60,
    z: (Math.floor(i / width) + 0.5) / scale - 40,
    y: plan.depth[i],
  });
  // Mask out occupied bases too. Copy the static image instead of passing
  // through scene geometry again after each test placement.
  const occupied = new Uint8Array(size);
  function updatePieces() {
    occupied.fill(0);

    for (const { position: p } of pieces) {
      const x = (p.x + 60) * scale,
        z = (p.z + 40) * scale;
      for (
        let r = Math.max(0, Math.floor(z) - 10);
        r < Math.min(height, z + 10);
        r++
      )
        for (
          let c = Math.max(0, Math.floor(x) - 10);
          c < Math.min(width, x + 10);
          c++
        )
          if ((c + 0.5 - x) ** 2 + (r + 0.5 - z) ** 2 < 100)
            occupied[r * width + c] = 1;
    }
    if (!pieces.length) return context.putImageData(art, 0, 0);
    const copy = context.createImageData(width, height);
    copy.data.set(art.data);
    for (let i = 0; i < size; i++)
      if (occupied[slots[i]]) copy.data.set([16, 30, 20, 75], i * 4);
    context.putImageData(copy, 0, 0);
  }
  function paint() {
    for (let i = 0; i < size; i++) {
      const j = slots[i];
      if (view.depth[i] < 0) continue;
      const edge =
        j >= 0 &&
        (slots[i - 1] < 0 ||
          slots[i + 1] < 0 ||
          slots[i - width] < 0 ||
          slots[i + width] < 0);
      art.data.set(
        j < 0
          ? [9, 12, 24, 105]
          : edge
            ? [174, 255, 207, 220]
            : [69, 255, 154, 84],
        i * 4,
      );
    }
    context.putImageData(art, 0, 0);
  }
  paint();
  function inspect(u, v) {
    if (u < 0 || u >= 1 || v < 0 || v >= 1)
      return { message: "Outside the board" };
    const i = Math.floor(v * height) * width + Math.floor(u * width);
    const x = u * 120 - 60,
      z = v * 80 - 40;
    for (const m of pieces) {
      const p = m.position;
      const dz = z - (p.z - 0.75 * p.y);
      if (Math.hypot(x - p.x, dz + Math.min(3, Math.max(0, -dz))) < 1.4)
        return { remove: m, message: "Remove test tower" };
    }
    if (slots[i] < 0)
      return {
        message: view.kind[i] === water ? "Water" : "No room for the base",
      };
    const p = pos(slots[i]);
    if (occupied[slots[i]]) return { message: "Too close to another tower" };
    return {
      place: p,
      message: p.y > 1 ? "Open · raised ground" : "Open ground",
    };
  }
  function apply({ place, remove }) {
    if (remove) {
      remove.removeFromParent();
      pieces.splice(pieces.indexOf(remove), 1);
    } else if (place) {
      const m = k.tower(k.root, place.x, place.z, place.y);
      m.scale.setScalar(0.65);
      pieces.push(m);
    }
    updatePieces();
  }
  return {
    inspect,
    apply,
    dispose() {
      for (const m of pieces) m.removeFromParent();
    },
  };
}
