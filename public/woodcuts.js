// Build one faceted, vertex-painted mesh per rigid assembly. The same mesh
// can be shared by a whole formation. Pivots stay in the actor hierarchy.
export function woodcuts(T, shapes, materials) {
  function geometry(draw) {
    const points = [],
      paints = [];
    const color = new T.Color();
    const vector = ([x, y, z]) => new T.Vector3(x, y, z);
    function triangle(c, a, b, d) {
      color.set(c);
      for (const p of [a, b, d]) {
        points.push(p.x, p.y, p.z);
        paints.push(color.r, color.g, color.b);
      }
    }
    // Each section is a center and two radii. Carry the width axis along
    // the spine so the carving won't twist at vertical bends. A paint
    // change on a section starts a new band without another draw call.
    function sweep(paint, sections, n = 7, width = [1, 0, 0]) {
      const centers = sections.map(vector);
      let axis = vector(width),
        prev;
      for (let i = 0; i < sections.length; i++) {
        const [, , , w, d = w, c = paint] = sections[i];
        const tangent = centers[Math.min(i + 1, centers.length - 1)]
          .clone()
          .sub(centers[Math.max(0, i - 1)])
          .normalize();
        axis.addScaledVector(tangent, -axis.dot(tangent));
        if (axis.lengthSq() < 0.00001) axis.set(0, 0, 1).cross(tangent);
        axis.normalize();
        const depth = axis.clone().cross(tangent);
        const row = [];
        for (let j = 0; j < n; j++) {
          const a = (2 * Math.PI * (j + 0.5)) / n;
          row.push(
            centers[i]
              .clone()
              .addScaledVector(axis, w * Math.cos(a))
              .addScaledVector(depth, d * Math.sin(a)),
          );
        }
        for (let j = 0; j < n; j++) {
          const k = (j + 1) % n;
          if (prev) {
            triangle(c, prev[j], row[j], row[k]);
            triangle(c, prev[j], row[k], prev[k]);
          } else triangle(c, centers[i], row[j], row[k]);
          if (i === sections.length - 1)
            triangle(c, centers[i], row[k], row[j]);
        }
        prev = row;
      }
    }
    draw(sweep);
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(paints, 3));
    geo.computeVertexNormals();
    return geo;
  }
  return function cut(g, name, draw, x = 0, y = 0, z = 0) {
    const key = "woodcut-" + name;
    if (!shapes.has(key)) shapes.set(key, geometry(draw));
    if (!materials.has("paint"))
      materials.set(
        "paint",
        new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
      );
    const piece = new T.Mesh(shapes.get(key), materials.get("paint"));
    piece.name = name;
    piece.position.set(x, y, z);
    g.add(piece);
    return piece;
  };
}
