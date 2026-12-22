// Export the actual game primitives and transforms, including pivots. No GPU required.
import * as T from "three";
import { clasp, rosette, joinery, waygate } from "../../public/marquetry.js";
import { stronghold } from "../../public/strongholds.js";

const root = new T.Group(),
  scene = new T.Scene(),
  sun = new T.DirectionalLight();
scene.add(new T.HemisphereLight());
const shapes = new Map();
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function piece(g, name, make, c, x, y, z, w, h, d) {
  if (!shapes.has(name)) shapes.set(name, make());
  const p = group(g, x, y, z);
  p.scale.set(w, h, d);
  p.userData = { shape: name, color: new T.Color(c).toArray() };
  return p;
}
const tools = {
  sun,
  scene,
  group,
  motion: [],
  box: (g, c, x, y, z, w, h, d) =>
    piece(g, "Block", () => new T.BoxGeometry(), c, x, y, z, w, h, d),
  ball: (g, c, x, y, z, w, h = w, d = w) =>
    piece(
      g,
      "Carving",
      () => new T.DodecahedronGeometry(0.5),
      c,
      x,
      y,
      z,
      w,
      h,
      d,
    ),
  cyl: (g, c, x, y, z, w, h, top = 1, n = 8) =>
    piece(
      g,
      "Turning " + n + " " + top,
      () => new T.CylinderGeometry(top * 0.5, 0.5, 1, n),
      c,
      x,
      y,
      z,
      w,
      h,
      w,
    ),
};
const gate = group(root);
gate.name = "North gate";
tools.live = gate;
const kit = stronghold(
  tools,
  gate,
  { halfX: 36, halfZ: 25, paths: [] },
  0,
  0x713821,
  0x1a5850,
  0xb92f1f,
);
kit.entrance(0, 0, 0);
for (const pole of gate.children.slice(1)) {
  pole.name = "Mast";
  pole.children.at(-1).name = "Pennant hinge";
}
for (const [i, tower] of gate.children[0].children.slice(0, 2).entries())
  tower.name = i ? "East turret" : "West turret";
joinery(tools).cottage(root, -8, 0, 0, 1, 0xb33822).name = "Orchard cottage";
waygate(
  tools,
  root,
  [
    [8, 0],
    [8, 1],
  ],
  0,
  0x175863,
).name = "River lamps";
clasp(tools, root, -3, 0, 6, 1.1).name = "Four seats";
rosette(tools, root, 3, 0, 6, 2.74).name = "Crystal sanctuary";
function unpack(geo) {
  const a = geo.attributes.position;
  const vertices = [],
    faces = [],
    ids = new Map(),
    points = [];
  for (let i = 0; i < a.count; i++) {
    const p = new T.Vector3()
      .fromBufferAttribute(a, i)
      .toArray()
      .map((x) => +x.toFixed(6));
    const key = p.join();
    if (!ids.has(key)) ids.set(key, vertices.push(p) - 1);
    points.push(ids.get(key));
  }
  const idx = geo.index?.array ?? points.map((_, i) => i);
  for (let i = 0; i < idx.length; i += 3) {
    const face = [points[idx[i]], points[idx[i + 1]], points[idx[i + 2]]];
    if (new Set(face).size === 3) faces.push(face);
  }
  return { vertices, faces };
}
function part(o) {
  return {
    name: o.name,
    ...o.userData,
    position: o.position.toArray(),
    rotation: o.rotation.toArray().slice(0, 3),
    scale: o.scale.toArray(),
    children: o.children.map(part),
  };
}
console.log(
  JSON.stringify({
    shapes: Object.fromEntries(
      [...shapes].map(([name, g]) => [name, unpack(g)]),
    ),
    root: part(root),
  }),
);
