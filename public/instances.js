import * as T from "./three.module.js";

// Only transfer the occupied prefix of the reusable GPU buffers.
export function uploadInstances(mesh) {
  mesh.visible = mesh.count > 0;
  if (!mesh.visible) return;
  for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, mesh.count * attr.itemSize);
    attr.needsUpdate = true;
  }
}

// Keep the articulated models for animation. Only their batched meshes enter
// the render scene. Actor parts use solid flat-lit or unlit colors, plus a
// separate translucent material for ground shadows.
export function batchActors(scene, materials, terrain = false) {
  const root = new T.Group();
  const frustum = new T.Frustum();
  const projection = new T.Matrix4();
  const batches = new Map();
  const membership = new WeakMap();

  function collect(part) {
    if (!part.isMesh || !frustum.intersectsObject(part)) return;
    let batch = membership.get(part);
    if (!batch) {
      const mat = part.material;
      const style = mat.transparent
        ? mat.uuid
        : mat.vertexColors
          ? "carved"
          : mat.type;
      const key = part.geometry.id + ":" + style + ":" + part.receiveShadow;
      batch = batches.get(key);
      if (!batch) {
        const materialKey = "actor-" + style;
        if (!materials.has(materialKey)) {
          const white = mat.clone();
          if (mat.transparent) {
            white.onBeforeCompile = mat.onBeforeCompile;
            white.customProgramCacheKey = mat.customProgramCacheKey;
          }
          white.color.set(0xffffff);
          materials.set(materialKey, white);
        }
        batch = { parts: [], material: materials.get(materialKey), mesh: null };
        batches.set(key, batch);
      }
      membership.set(part, batch);
    }
    batch.parts.push(part);
  }

  function sync(camera) {
    projection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    frustum.setFromProjectionMatrix(projection);
    root.updateMatrixWorld();
    root.traverseVisible(collect);
    for (const batch of batches.values()) {
      const { parts, material } = batch;
      let mesh = batch.mesh;
      if (!mesh || parts.length > mesh.instanceMatrix.count) {
        mesh?.removeFromParent();
        mesh?.dispose();
        const capacity = Math.max(8, 2 ** Math.ceil(Math.log2(parts.length)));
        mesh = batch.mesh = new T.InstancedMesh(
          parts[0].geometry,
          material,
          capacity,
        );
        mesh.matrixAutoUpdate = false;
        mesh.frustumCulled = false; // Already tested each part above.
        mesh.receiveShadow = parts[0].receiveShadow;
        if (terrain) {
          mesh.layers.set(1);
          mesh.castShadow = material.isMeshLambertMaterial === true;
        }
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.setColorAt(0, material.color);
        mesh.instanceColor.setUsage(T.DynamicDrawUsage);
        scene.add(mesh);
      }
      mesh.count = parts.length;
      for (let i = 0; i < parts.length; i++) {
        mesh.setMatrixAt(i, parts[i].matrixWorld);
        mesh.setColorAt(i, parts[i].material.color);
      }
      uploadInstances(mesh);
      parts.length = 0;
    }
  }
  return { root, sync };
}
