import * as T from "./three.module.js";

// Bake static transforms once. One draw per geometry and shading mode, even
// for a forest of differently colored trees. A tile holds contiguous ranges of
// instances, not extra draw calls.
export function batchScenery(world, scene, materials) {
  world.updateMatrixWorld();
  const groups = new Map(),
    batches = [],
    bounds = new T.Box3();
  const casters = new Set();
  world.traverse((m) => {
    if (!m.isMesh) return;
    if (m.scale.y > 0.45) casters.add(m.geometry.uuid + m.material.uuid);
  });
  world.traverse((m) => {
    if (!m.isMesh) return;
    const shadow = casters.has(m.geometry.uuid + m.material.uuid);
    const style = m.material.transparent ? m.material.uuid : m.material.type;
    const key = m.geometry.uuid + style + shadow;
    if (!groups.has(key))
      groups.set(key, { shadow, style, tiles: new Map(), count: 0 });
    const batch = groups.get(key);
    const pos = m.matrixWorld.elements;
    // Ground projection for the fixed orthographic angle (52 high, 39 back).
    const tileKey =
      Math.floor(pos[12] / 6) +
      "," +
      Math.floor((pos[14] - 0.75 * pos[13]) / 6);
    if (!batch.tiles.has(tileKey))
      batch.tiles.set(tileKey, {
        items: [],
        left: Infinity,
        right: -Infinity,
        near: Infinity,
        far: -Infinity,
      });
    const tile = batch.tiles.get(tileKey);
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    bounds.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
    tile.left = Math.min(tile.left, bounds.min.x);
    tile.right = Math.max(tile.right, bounds.max.x);
    tile.near = Math.min(tile.near, bounds.min.z - 0.75 * bounds.max.y);
    tile.far = Math.max(tile.far, bounds.max.z - 0.75 * bounds.min.y);
    tile.items.push(m);
    batch.count++;
  });
  for (const { shadow, style, tiles, count } of groups.values()) {
    const chunks = [...tiles.values()];
    const first = chunks[0].items[0];
    const key = "terrain-" + style;
    if (!materials.has(key)) {
      const material = first.material.clone();
      material.color.set(0xffffff);
      materials.set(key, material);
    }
    const mesh = new T.InstancedMesh(first.geometry, materials.get(key), count);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.layers.set(1);
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false; // The tile test below uses exact projected bounds.
    let i = 0;
    for (const tile of chunks) {
      tile.start = i;
      tile.visible = true;
      for (const obj of tile.items) {
        mesh.setMatrixAt(i, obj.matrixWorld);
        mesh.setColorAt(i++, obj.material.color);
      }
      tile.end = i;
      delete tile.items;
    }
    scene.add(mesh);
    batches.push({
      mesh,
      chunks,
      matrices: mesh.instanceMatrix.array.slice(),
      colors: mesh.instanceColor.array.slice(),
    });
  }
  scene.remove(world);
  world.clear();
  // Preserve the complete island for the first (baked shadow) pass. Subsequent
  // camera moves only upload new instance data when a tile enters or exits.
  return function cull(x, z, frame, full) {
    for (const { mesh, chunks, matrices, colors } of batches) {
      let changed = false;
      for (const tile of chunks) {
        const visible =
          full ||
          (tile.right >= x - frame.halfWidth &&
            tile.left <= x + frame.halfWidth &&
            tile.far >= z - frame.halfDepth &&
            tile.near <= z + frame.halfDepth);
        if (tile.visible !== visible) {
          changed = true;
          tile.visible = visible;
        }
      }
      if (!changed) continue;
      let count = 0;
      for (const tile of chunks) {
        if (!tile.visible) continue;
        mesh.instanceMatrix.array.set(
          matrices.subarray(tile.start * 16, tile.end * 16),
          count * 16,
        );
        mesh.instanceColor.array.set(
          colors.subarray(tile.start * 3, tile.end * 3),
          count * 3,
        );
        count += tile.end - tile.start;
      }
      mesh.visible = count > 0;
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
  };
}

// Merge only rigid, opaque children. Moving joints, articulated turrets,
// equipment and glow layers keep their own transforms and materials.
export function bakeTrim(group, key, shapes, materials) {
  const rigid = group.children.filter(
    (m) =>
      m.isMesh && m.material.isMeshLambertMaterial && !m.material.transparent,
  );
  if (rigid.length < 2) return;
  if (!shapes.has(key)) {
    const pos = [],
      colors = [],
      v = new T.Vector3();
    for (const m of rigid) {
      m.updateMatrix();
      const {
        index,
        attributes: { position },
      } = m.geometry;
      const { r, g, b } = m.material.color;
      for (let i = 0; i < (index || position).count; i++) {
        v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(
          m.matrix,
        );
        pos.push(v.x, v.y, v.z);
        colors.push(r, g, b);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    shapes.set(key, geo);
  }
  if (!materials.has("trim"))
    materials.set(
      "trim",
      new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    );
  group.remove(...rigid);
  group.add(new T.Mesh(shapes.get(key), materials.get("trim")));
}
