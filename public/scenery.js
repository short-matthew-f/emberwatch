import { tableSlope, adventureSlope } from "./camera.js";
import { finishBoard } from "./carved.js";
import { uploadInstances } from "./instances.js";
import * as T from "./three.module.js";

// Decorative pieces on the playable tabletop maps can yield to a defense.
// Mark the whole object so leaves, shadows, wheels etc. clear together.
export function decoration(parent, x, z, radius) {
  const g = new T.Group();
  g.userData.decoration = { x, z, radius, hidden: false };
  parent.add(g);
  return g;
}

// Bake static transforms once. One draw per geometry and shading mode, even
// for a forest of differently colored trees. A tile holds contiguous ranges of
// instances, not extra draw calls.
export function batchScenery(world, scene, materials) {
  world.updateMatrixWorld();
  const groups = new Map(),
    batches = [],
    bounds = new T.Box3();
  const casters = new Set(),
    props = new Set();
  world.traverse((m) => {
    if (!m.isMesh) return;
    if (m.scale.y > 0.45) casters.add(m.geometry.uuid + m.material.uuid);
  });
  world.traverse((m) => {
    if (!m.isMesh) return;
    const shadow = !m.material.transparent && casters.has(m.geometry.uuid + m.material.uuid);
    const style =
      m.userData.finish ??
      (m.material.transparent ? m.material.uuid : m.material.type);
    const key = m.geometry.uuid + style + shadow;
    if (!groups.has(key))
      groups.set(key, { shadow, style, tiles: new Map(), count: 0 });
    const batch = groups.get(key);
    const pos = m.matrixWorld.elements;
    // Group nearby pieces at overview pitch, then bound both camera angles.
    const prop = m.parent.userData.decoration;
    if (prop) props.add(prop);
    const tileKey =
      prop ??
      Math.floor(pos[12] / 3) +
        "," +
        Math.floor((pos[14] - 0.75 * pos[13]) / 3);
    if (!batch.tiles.has(tileKey))
      batch.tiles.set(tileKey, {
        prop,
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
    for (const slope of [tableSlope, adventureSlope]) {
      tile.near = Math.min(tile.near, bounds.min.z - slope * bounds.max.y);
      tile.far = Math.max(tile.far, bounds.max.z - slope * bounds.min.y);
    }
    tile.items.push(m);
    batch.count++;
  });
  for (const { shadow, style, tiles, count } of groups.values()) {
    const chunks = [...tiles.values()];
    const first = chunks[0].items[0];
    const key = "terrain-" + style;
    if (!materials.has(key)) {
      const material = first.material.clone();
      if (material.transparent) {
        material.onBeforeCompile = first.material.onBeforeCompile;
        material.customProgramCacheKey = first.material.customProgramCacheKey;
      }
      material.color.set(0xffffff);
      if (first.userData.finish) finishBoard(material, style);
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
  function cull(x, z, frame, full) {
    for (const { mesh, chunks, matrices, colors } of batches) {
      let changed = false;
      for (const tile of chunks) {
        const visible =
          !tile.prop?.hidden &&
          (full ||
            (tile.right >= x - frame.halfWidth &&
              tile.left <= x + frame.halfWidth &&
              tile.far >= z - frame.halfDepth &&
              tile.near <= z + frame.halfDepth));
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
      mesh.count = count;
      uploadInstances(mesh);
    }
  }
  if (props.size) {
    let prevX,
      prevZ,
      previous = [];
    cull.clearSites = (builds, hover) => {
      // Moving between two clear spots keeps the terrain cache intact.
      if (
        prevX === hover?.x &&
        prevZ === hover?.z &&
        builds.length === previous.length &&
        builds.every((b, i) => b.x === previous[i].x && b.z === previous[i].z)
      )
        return false;
      prevX = hover?.x;
      prevZ = hover?.z;
      previous = builds.map(({ x, z }) => ({ x, z }));
      let changed = false;
      for (const prop of props) {
        const near = (p) =>
          (p.x - prop.x) ** 2 + (p.z - prop.z) ** 2 < prop.radius ** 2;
        const hidden = (hover && near(hover)) || builds.some(near);
        if (prop.hidden !== hidden) {
          prop.hidden = hidden;
          changed = true;
        }
      }
      return changed;
    };
  }
  return cull;
}

// At a settled pitch the camera only translates. Render a border around the
// visible ground so following a hero can reuse the same image across frames.
// Keep the gameplay camera (and therefore picking) at the exact live position.
export function sceneryCache(renderer, scene, camera) {
  const sky = scene.background;
  const padded = camera.clone();
  const target = new T.WebGLRenderTarget(1, 1, { samples: 2 });
  const texture = target.texture;
  texture.colorSpace = T.SRGBColorSpace;
  let overview, border, scaleX, scaleZ, extent, lastX, lastZ, centerX, centerZ;

  function resize(frame, zoom) {
    const { width, height } = renderer.domElement;
    // Limit the extra render target area to about 380k pixels even on 4K.
    overview = zoom === 1;
    border = overview
      ? 0
      : Math.floor(
          Math.min(
            0.07 * Math.min(width, height),
            180000 / (width + height),
            (renderer.capabilities.maxTextureSize - Math.max(width, height)) /
              2,
          ),
        );
    border = Math.max(0, border);
    target.setSize(width + 2 * border, height + 2 * border);
    texture.repeat.set(width / target.width, height / target.height);
    scaleX = width / (2 * frame.halfWidth);
    scaleZ = height / (2 * frame.halfDepth);
    extent = {
      halfWidth: frame.halfWidth + border / scaleX,
      halfDepth: frame.halfDepth + border / scaleZ,
    };
    padded.copy(camera);
    padded.layers.set(1);
    padded.right = extent.halfWidth;
    padded.left = -padded.right;
    padded.top = frame.halfHeight / texture.repeat.y;
    padded.bottom = -padded.top;
    padded.updateProjectionMatrix();
    centerX = centerZ = NaN;
  }

  function prepare(cull, frame, direct = false) {
    if (direct) {
      cull(camera.position.x, camera.position.z - frame.eyeZ, frame, renderer.shadowMap.needsUpdate);
      scene.background = sky;
      centerX = centerZ = NaN;
      camera.layers.enableAll();
      return;
    }
    const { x, z } = camera.position;
    const dx = (x - centerX) * scaleX;
    const dy = (centerZ - z) * scaleZ;
    const fast =
      Math.abs(x - lastX) * scaleX > border ||
      Math.abs(z - lastZ) * scaleZ > border;
    lastX = x;
    lastZ = z;
    if (Math.abs(dx) <= border && Math.abs(dy) <= border) {
      texture.offset.set(
        (border + dx) / target.width,
        (border + dy) / target.height,
      );
    } else {
      scene.background = sky;
      // Fast drags and jumps use one pass, without paying for an unused border.
      if (fast && !overview) {
        centerX = centerZ = NaN;
        cull(x, z - frame.eyeZ, frame, renderer.shadowMap.needsUpdate);
        camera.layers.enableAll();
        return;
      }
      centerX = x;
      centerZ = z;
      padded.position.copy(camera.position);
      cull(x, z - frame.eyeZ, extent, overview || renderer.shadowMap.needsUpdate);
      renderer.setRenderTarget(target);
      renderer.render(scene, padded);
      renderer.setRenderTarget(null);
      texture.offset.set(border / target.width, border / target.height);
    }
    camera.layers.set(0);
    scene.background = texture;
  }

  return { resize, prepare, dispose: () => target.dispose() };
}
