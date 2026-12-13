import { routeView } from "./route-view.js";
import { gateColors, ALL } from "./routes.js";
import { landscapeSurface, nearRoad } from "./landscape.js";
import { worksView } from "./works-view.js";
import { makeDiversion } from "./diversion-view.js";
import {
  inCut,
  bridgeHeight,
  roadHeight,
  floorHeight,
  pickBuildSite,
  bridgePad,
  deckHeight,
  perchHeight,
  footRadius,
  perchRadius,
  separateLevels,
} from "./elevation.js";
import { walk, fall } from "./motion.js";
import {
  coast,
  inland,
  inBasin,
  onShelf,
  clearShot,
  directFire,
} from "./terrain.js";
import {
  CHARGER,
  HEXER,
  RUSH_COLOR,
  HEX_COLOR,
  CLEANSE_COLOR,
  WINDUP,
  HEX_CAST,
  HEX_DURATION,
  HEX_RADIUS,
  guarded,
} from "./threats.js";
import { fields, fieldRadius } from "./paths.js";
import {
  CHALLENGE,
  FROST,
  SAFE_EYE,
  FROST_RADIUS,
  HERALD,
  BANNER_RANGE,
  encounters,
  isBoon,
  castDuration,
} from "./encounters.js";
import { variants, huntRadius } from "./difficulty.js";
import { battleFX } from "./battle-fx.js";
import {
  reactions,
  combatCue,
  motionOptions,
  bossTransition,
} from "./combat.js";
import * as T from "./three.module.js";
import { batchScenery, bakeTrim } from "./scenery.js";
import { cameraFrame, clampCamera, followTarget } from "./camera.js";
import { maps, heroes } from "./campaign.js";
import {
  huntTarget,
  BALLISTA_CONE_COS,
  CATAPULT_MIN_RANGE,
  dummy,
  dashLength,
  dashing,
  beaconTime,
  rangeOf,
  isTrap,
  isBarrier,
  siegeRune,
  siegeSlot,
  siegeTime,
  forecast,
  spot,
  towers,
} from "./game.js";
export const colors = [0xe63625, 0x22c3e5, 0x94d43d, 0xd678fc];
export function createView(root, mapId = 0, sound = () => {}) {
  const biome = maps[mapId],
    paths = biome.paths,
    { halfX: W, halfZ: D, ward, core } = biome,
    wide = !!biome.jumps,
    expansive = W >= 30;
  const motion = [];
  const labels = document.createElement("div");
  labels.id = "floaters";
  root.append(labels);
  const palette = (c, v) => new T.Color(c).multiplyScalar(v).getHex();
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.info.autoReset = false;

  const scenery = new T.WebGLRenderTarget(1, 1, { samples: 2 });
  scenery.texture.colorSpace = T.SRGBColorSpace;
  let cacheValid = false,
    lastCameraX = NaN,
    lastCameraZ = NaN,
    pixelLimit = 3200000,
    previousFrame = 0,
    slowFrames = 0;
  const canvas = renderer.domElement;
  root.prepend(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-24, 24, 15, -15, 0.1, 180);
  scene.background = new T.Color(0x5e98ac);
  scene.fog = new T.FogExp2(0x83b5cd, 0.003);
  let width,
    height,
    frame,
    scouting = null,
    heroPosition = { x: 0, z: 0 },
    zoom = 1;
  function positionCamera() {
    const target = scouting ?? heroPosition;
    const center = clampCamera(frame, target.x, target.z);
    camera.position.x = center.x;
    camera.position.z = 39 + center.z;
    camera.updateMatrixWorld();
  }
  function resize() {
    width = innerWidth;
    height = innerHeight;
    frame = cameraFrame(width, height, zoom, biome);
    Object.assign(camera, {
      left: -frame.halfWidth,
      right: frame.halfWidth,
      top: frame.halfHeight,
      bottom: -frame.halfHeight,
    });
    camera.updateProjectionMatrix();
    positionCamera();
    // Cap GPU work and render target memory on high-DPI and 4K displays.
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt(pixelLimit / (width * height))),
    );
    renderer.setSize(width, height);
    scenery.setSize(renderer.domElement.width, renderer.domElement.height);
    cacheValid = false;
  }
  function quality() {
    pixelLimit =
      [3200000, 720000, 5800000][+localStorage.graphics || 0] || 3200000;
    slowFrames = 0;
    resize();
  }
  camera.position.set(0, 52, 39);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  quality();
  const ray = new T.Raycaster(),
    ground = new T.Plane(new T.Vector3(0, 1, 0));
  function pick(x, z) {
    ray.setFromCamera(
      new T.Vector2((x / width) * 2 - 1, 1 - (z / height) * 2),
      camera,
    );
    return pickBuildSite(
      biome,
      ray.ray.intersectPlane(ground, new T.Vector3()),
    );
  }
  const sun = new T.DirectionalLight(0xffecd0, 2.36);
  sun.position.set(-18, 32, 12);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -26,
    right: 26,
    top: 24,
    bottom: -24,
    near: 0.5,
    far: 80,
  });
  if (expansive) {
    sun.position.multiplyScalar(2.1);
    Object.assign(sun.shadow.camera, {
      left: -W - 14,
      right: W + 14,
      top: D + 20,
      bottom: -D - 20,
      far: 175,
    });
  }
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00045;
  scene.add(sun, new T.HemisphereLight(0xfff5eb, 0xa49bc3, 1.55));
  const materials = new Map(),
    shapes = new Map();
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  function mesh(g, geo, c, x, y, z, w, h, d) {
    if (!materials.has(c))
      materials.set(
        c,
        typeof c === "string"
          ? new T.MeshBasicMaterial({ color: c })
          : new T.MeshLambertMaterial({ color: c, flatShading: true }),
      );
    let m = new T.Mesh(geo, materials.get(c));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    g.add(m);
    return m;
  }
  const cube = new T.BoxGeometry(),
    rock = new T.DodecahedronGeometry(0.5),
    gem = new T.OctahedronGeometry(0.5);
  const box = (g, c, x, y, z, w, h, d) => mesh(g, cube, c, x, y, z, w, h, d);
  const ball = (g, c, x, y, z, w, h = w, d = w) =>
    mesh(g, rock, c, x, y, z, w, h, d);
  function cyl(g, c, x, y, z, w, h, top = 1, n = 8) {
    let key = top + "," + n;
    if (!shapes.has(key))
      shapes.set(key, new T.CylinderGeometry(0.5 * top, 0.5, 1, n));
    return mesh(g, shapes.get(key), c, x, y, z, w, h, w);
  }
  function ring(g, c, x, y, z, r, thick = 0.035) {
    let key = "r" + thick;
    if (!shapes.has(key)) shapes.set(key, new T.RingGeometry(1 - thick, 1, 48));
    let m = mesh(g, shapes.get(key), c, x, y, z, r, r, r);
    m.rotation.x = -Math.PI / 2;
    return m;
  }
  const shadowMat = new T.MeshBasicMaterial({
    color: 0x191733,
    transparent: true,
    opacity: 0.29,
    depthWrite: false,
  });
  materials.set("shade", shadowMat);
  function shadow(g, r, x = 0, z = 0) {
    return cyl(g, "shade", x, 0.075, z, r, 0.005, 1, 12);
  }
  let seed = 47;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const choose = (a) => a[Math.floor(rand() * a.length)];
  const stone = 0x77798a,
    dark = 0x3e435a,
    cream = 0xeee0bb,
    gold = 0xe8a033,
    wood = 0x87442d,
    iron = 0x34344c;
  const world = group(scene);
  function pine(x, y, z, h) {
    let g = group(world, x, y, z);
    cyl(g, wood, 0, h * 0.24, 0, 0.16 * h, h * 0.5);
    if (mapId === 6) {
      const c = choose([0xc5481f, 0xda6425, 0xda8823, 0x818036]);
      for (const k of [-1, 1, 0]) {
        ball(
          g,
          k === 0 ? palette(c, 1.3) : c,
          k * h * 0.19,
          h * (k === 0 ? 0.91 : 0.64),
          0,
          h * 0.65,
          h * 0.72,
          h * 0.7,
        );
      }
      return;
    }
    if (mapId === 7) {
      for (const k of [-1, 1, 0]) {
        const c = choose([0x8687f5, 0x7285dc, 0x9957cc, 0x4fb9d5]);
        const t = mesh(
          g,
          gem,
          c,
          k * h * 0.14,
          h * (k === 0 ? 0.44 : 0.25),
          0,
          h * 0.4,
          h * (k === 0 ? 1.3 : 0.84),
          h * 0.48,
        );
        t.rotation.z = -k * 0.3;
      }
      return;
    }
    if (mapId === 1 || mapId === 5) {
      cyl(
        g,
        mapId === 1 ? 0x704c96 : 0x3f3040,
        0,
        h * 0.28,
        0,
        h * 0.54,
        h * 0.69,
        0.74,
        6,
      );
      mesh(
        g,
        gem,
        mapId === 1 ? 0xc383ef : 0xff5a2e,
        0,
        h * 0.67,
        0,
        h * 0.38,
        h * 0.74,
        h * 0.41,
      );
      return;
    }
    if (mapId === 4) {
      cyl(g, cream, 0, h * 0.4, 0, h * 0.37, h * 0.83);
      cyl(g, gold, 0, h * 0.85, 0, h * 0.54, h * 0.1);
      return;
    }
    let c =
      mapId === 2
        ? [0x255374, 0x8fbfd6, 0xf1fcff]
        : mapId === 3
          ? [0x035363, 0x1a7371, 0x46a685]
          : choose([
              [0x123f43, 0x16544f, 0x207062],
              [0x214a59, 0x265766, 0x336f71],
              [0x9d3930, 0xd65720, 0xff9c22],
            ]);
    for (let i = 0; i < 3; i++)
      cyl(
        g,
        c[i],
        0,
        h * (0.45 + 0.19 * i),
        0,
        h * (0.56 - 0.085 * i),
        h * 0.47,
        0,
        7,
      ).rotation.y = i;
  }
  box(
    world,
    [
      0x43a3b2, 0x1e1328, 0x86bbda, 0x116590, 0xb6d4f4, 0xa52722, 0x45898a,
      0x241f4f,
    ][mapId],
    0,
    -5.7,
    0,
    wide ? 320 : 160,
    1,
    wide ? 320 : 130,
  );
  for (let i = 0; i < 650; i++) {
    let x = (rand() - 0.5) * (W * 2 + 54),
      z = (rand() - 0.5) * (D * 2 + 48);
    if (inland(biome, x, z, -2.8)) continue;
    if ([3, 4, 5, 7].includes(mapId) && rand() < 0.66) continue;
    let y = -4 + rand() * 3;
    ball(
      world,
      choose([0x486572, 0x416573, 0x40586d]),
      x,
      y - 1,
      z,
      3 + rand() * 5,
      6,
      5,
    );
    pine(x, y + 0.3, z, 2 + rand() * 6);
  }
  // The top and its stepped basalt skirt follow the same cross-sections
  // used by player prediction and tower placement.
  const groundShape = new T.Shape(
    biome.outline.map(([x, z]) => new T.Vector2(x, -z)),
  );
  // Cut the pools out of both the island floor and its cliff skirt.
  for (const [x, z, a, b] of biome.basins) {
    const hole = new T.Path();
    hole.absellipse(x, -z, a, b, 0, Math.PI * 2, false);
    groundShape.holes.push(hole);
  }
  if (biome.trench) {
    const { x, half, north, south } = biome.trench;
    groundShape.holes.push(
      new T.Path(
        [
          [x - half, north],
          [x + half, north],
          [x + half, south],
          [x - half, south],
        ].map(([a, b]) => new T.Vector2(a, -b)),
      ),
    );
  }
  const surface = landscapeSurface(
    scene,
    biome,
    mapId,
    groundShape,
    shapes,
    materials,
  );
  const slab = new T.ExtrudeGeometry(groundShape, {
    depth: 1,
    bevelEnabled: false,
  });
  shapes.set("island", slab);
  mesh(world, slab, biome.base, 0, -0.46, 0, 1, 1, 0.46).rotation.x =
    -Math.PI / 2;
  mesh(world, slab, 0x494057, 0, -5.6, 0, 1, 1, 5.1).rotation.x = -Math.PI / 2;
  const rim = [
    0x596473, 0x4c3857, 0x6f9fbc, 0x426362, 0xb9a68d, 0x432937, 0x896341,
    0x34325c,
  ][mapId];
  for (const [i, [x, z]] of biome.outline.entries()) {
    const [u, v] = biome.outline[(i + 1) % biome.outline.length];
    const steps = Math.ceil(Math.hypot(u - x, v - z));
    for (let j = 0; j < steps; j++) {
      const a = x + ((u - x) * j) / steps,
        b = z + ((v - z) * j) / steps;
      const gate = paths.some(
        ([[gx, gz]]) => Math.hypot(gx - a, gz - b) < 2.15,
      );
      const h = gate ? -0.18 : 0.1 + rand() * 0.45;
      cyl(
        world,
        palette(rim, choose([0.67, 0.86, 1, 1.24])),
        a,
        -3 + h,
        b,
        1.65,
        6,
        0.84,
        6,
      );
      if (gate) continue;
      const keep = mapId === 0 || mapId === 3 || mapId === 5;
      if (keep) {
        const post = group(world, a, h, b);
        post.rotation.y = Math.atan2(z - v, u - x);
        box(post, stone, 0, 0.15, 0, 1.02, 0.45, 0.9);
        if (j % 2 === 0) box(post, 0xaaa595, 0, 0.58, 0, 0.87, 0.46, 0.81);
      } else if (j % 4 === 1 || rand() < 0.12)
        pine(a, h - 0.4, b, 1.3 + rand() * 2);
    }
  }
  // The same open sightline reads differently in each region. A sunken
  // lake, a lava vent or an open shaft has a low rim, unlike a tall shelf.
  for (const [x, z, a, b] of biome.basins) {
    const lava = mapId === 5,
      voided = mapId === 7 || mapId === 1;
    const glow = lava
      ? "#ffb22e"
      : voided
        ? mapId === 1
          ? "#d078ee"
          : "#8bdfff"
        : "#75ede4";
    const water = lava
      ? "#f04712"
      : voided
        ? mapId === 1
          ? "#241831"
          : "#151439"
        : mapId === 3
          ? "#096388"
          : "#268994";
    const pool = group(world, x, 0, z);
    const disc = cyl(
      pool,
      water,
      0,
      voided ? -1.12 : -0.33,
      0,
      2 * a + 0.1,
      0.12,
      1,
      24,
    );
    disc.scale.z = 2 * b + 0.1;
    const lip = ring(
      pool,
      lava ? "#581f26" : voided ? "#29243e" : "#4a7969",
      0,
      0.037,
      0,
      a + 0.28,
      0.14,
    );
    lip.scale.y = b + 0.28;
    const border = ring(pool, glow, 0, 0.055, 0, a, 0.036);
    border.scale.y = b;
    for (let j = 0; j < 20; j++) {
      const theta = (j * Math.PI) / 10,
        u = Math.cos(theta),
        v = Math.sin(theta);
      if (j % 3)
        ball(
          pool,
          choose([rim, palette(rim, 1.28), palette(rim, 0.8)]),
          u * (a + 0.09),
          0.08,
          v * (b + 0.09),
          0.35 + rand() * 0.73,
          0.25 + rand() * 0.52,
          0.62,
        );
      const f = 0.24 + rand() * 0.62;
      box(
        pool,
        glow,
        a * u * f,
        voided ? -0.87 : -0.24,
        b * v * f,
        voided ? 0.1 : 0.24 + rand() * 0.94,
        0.024,
        0.073,
      );
    }
    if (mapId === 7 || mapId === 1) {
      for (const side of [-1, 1]) {
        const shard = mesh(
          pool,
          gem,
          mapId === 7 ? 0x9a7fff : 0xc777ff,
          side * a * 0.45,
          0,
          side * b * 0.28,
          0.83,
          1.6 + rand() * 2.3,
          0.79,
        );
        shard.rotation.z = side * 0.22;
      }
    }
  }
  for (let i = -W + 1; i < W; i++)
    for (let j = -D + 1; j < D; j++) {
      if (!inland(biome, i, j, expansive ? 1.65 : 0.85)) continue;
      const spacing = wide ? 3 : expansive ? 2 : 1;
      if (inCut(biome, i, j, spacing * 1.55)) continue;
      if (i % spacing || j % spacing || inBasin(biome, i, j, spacing * 1.35))
        continue;
      let x = i + rand() - 0.5,
        z = j + rand() - 0.5;
      if (
        nearRoad(biome, x, z, 1.97) ||
        onShelf(biome, x, z, 0.25) ||
        inBasin(biome, x, z, 0.5) ||
        biome.perches.some(([u, v]) => Math.hypot(x - u, z - v) < 2.6) ||
        biome.sites.some(
          ({ point }) => Math.hypot(x - point.x, z - point.z) < 3.45,
        )
      )
        continue;
      if (rand() < 0.35) {
        for (let k = -1; k <= 1; k++)
          cyl(
            world,
            palette(biome.base, choose([0.72, 0.64, 1.33])),
            x + k * 0.1,
            0.1,
            z,
            0.15,
            0.19 + rand() * 0.28,
            0,
            4,
          ).rotation.z = -k * 0.38;
        if (rand() < 0.3)
          ball(world, choose([0xffc742, 0xffecbc, 0xe66323]), x, 0.29, z, 0.18);
      }
    }
  // Tall, capped rocks and ruined galleries are the only opaque terrain.
  // The dark footing matches the exact boundary used by targeting.
  for (const [w, n, e, s] of biome.shelves) {
    const x = (w + e) / 2,
      z = (n + s) / 2,
      a = e - w,
      b = s - n;
    const trim = [
      0xb9b5a0, 0xb08bc9, 0xd2f6ff, 0x93c4ab, 0xf5d69b, 0xee7649, 0xe8ac5e,
      0xaaa2e4,
    ][mapId];
    const mass = group(world, x, 0, z);
    if (mapId === 6) {
      // Harvest plots surrounded by timber fences and steep-roofed cottages.
      box(mass, wood, 0, 0.17, 0, a, 0.34, b);
      for (let i = -a / 2 + 0.26; i < a / 2; i += 0.55)
        box(
          mass,
          choose([0xecaa42, 0xffce61, 0xe09a2a]),
          i,
          0.49,
          0,
          0.4,
          0.61,
          b - 0.14,
        );
      for (const side of [-1, 1]) {
        box(mass, wood, (side * a) / 2, 0.76, 0, 0.14, 0.15, b);
        for (let v = -b / 2; v <= b / 2; v += 1.2)
          box(mass, wood, (side * a) / 2, 0.54, v, 0.18, 1.08, 0.18);
      }
      if (a >= 3 && b >= 3 && x !== 26 && x !== -27) {
        const cottage = group(mass, 0, 0.65, 0);
        box(cottage, cream, 0, 0.78, 0, 2.46, 1.68, 1.97);
        for (const side of [-1, 1]) {
          box(
            cottage,
            side === 1 ? 0xa03622 : 0xc85c34,
            side * 0.7,
            2,
            0,
            1.91,
            0.24,
            2.44,
          ).rotation.z = -side * 0.68;
          box(cottage, "#ffad46", side * 0.76, 0.97, 1, 0.35, 0.45, 0.1);
        }
        box(cottage, wood, 0, 0.56, 1, 0.61, 1.23, 0.09);
        box(cottage, stone, 0.88, 2, 0.36, 0.43, 1.36, 0.49);
      }
      continue;
    }
    if (mapId === 1 || mapId === 5 || mapId === 7) {
      const ice = mapId === 7;
      box(mass, rim, 0, 0.36, 0, a, 0.72, b);
      for (let i = 0; i < Math.ceil(a); i += 1.45)
        for (let j = 0; j < Math.ceil(b); j += 1.45) {
          const h = 1 + rand() * 1.2;
          const u = Math.min(a - 0.5, i + 0.65) - a / 2,
            v = Math.min(b - 0.5, j + 0.65) - b / 2;
          const basalt = cyl(
            mass,
            palette(rim, 0.92 + rand() * 0.7),
            u,
            h / 2,
            v,
            1.74,
            h,
            0.91,
            6,
          );
          basalt.rotation.y = 0.44;
          if (rand() < 0.4)
            mesh(mass, gem, trim, u, h + 0.14, v, 0.57, 0.77, 0.57);
        }
      if (ice) {
        cyl(mass, 0x514876, 0, 1.6, 0, 2.6, 2.3, 0.7, 8);
        mesh(mass, gem, 0x79dafd, 0, 3.51, 0, 1.1, 2.34, 1.1);
        ring(mass, "#dbbeff", 0, 3.5, 0, 1.12, 0.07).rotation.x += 0.65;
      }
      if (mapId === 1) {
        for (const side of [-1, 1])
          box(mass, wood, side * a * 0.39, 1.38, b / 2, 0.33, 2.8, 0.42);
        box(mass, wood, 0, 2.75, b / 2, a + 0.23, 0.41, 0.55);
        box(mass, "#ffcd78", 0, 2.21, b / 2 + 0.13, 0.46, 0.62, 0.5);
      }
      continue;
    }
    box(mass, iron, 0, 0.14, 0, a + 0.25, 0.28, b + 0.25);
    box(mass, rim, 0, 0.79, 0, a, 1.36, b);
    box(mass, trim, 0, 1.45, 0, a + 0.09, 0.14, b + 0.09);
    box(mass, palette(rim, 1.45), 0, 1.53, 0, a - 0.32, 0.13, b - 0.32);
    const stonework = [0, 3, 4, 5].includes(mapId);
    for (const side of [-1, 1]) {
      for (let k = 0.45; k < b - 0.1; k += 1.6) {
        box(
          mass,
          palette(rim, 1.25),
          (side * a) / 2,
          0.72,
          k - b / 2,
          0.29,
          1.5,
          0.49,
        );
      }
      for (let k = 0.34; k < a - 0.1; k += 1.48) {
        box(
          mass,
          palette(rim, 1.25),
          k - a / 2,
          0.72,
          (side * b) / 2,
          0.46,
          1.5,
          0.28,
        );
      }
    }
    for (let k = 0; k < Math.max(a, b); k++) {
      const u = x + (rand() - 0.5) * (a - 1),
        v = z + (rand() - 0.5) * (b - 1);
      if (!stonework && k % 3 === 1) pine(u, 1.43, v, 1.4 + rand() * 1.65);
      else
        ball(
          world,
          choose([rim, trim, stonework ? 0x5b8857 : rim]),
          u,
          1.64,
          v,
          0.5 + rand() * 0.86,
          0.45 + rand() * 0.73,
          0.85,
        );
    }
    if (stonework) {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const px = (i * (a - 0.56)) / 2,
            pz = (j * (b - 0.56)) / 2;
          box(mass, dark, px, 1.24, pz, 0.64, 1.52, 0.64);
          box(mass, trim, px, 2.02, pz, 0.73, 0.21, 0.73);
          if (mapId === 4 || mapId === 5)
            mesh(mass, gem, gold, px, 2.36, pz, 0.52, 0.75, 0.52);
        }
    }
  }
  // Embroidered wall pennants, frost crystals and snow caps on the ramparts.
  if (mapId === 0 || mapId === 2 || mapId === 4) {
    for (const [w, n, e, s] of biome.shelves) {
      const x = (w + e) / 2,
        z = (n + s) / 2;
      if (mapId === 2) {
        box(world, 0xe9f7fc, x, 1.634, z, e - w - 0.28, 0.105, s - n - 0.27);
        for (let j = -1; j <= 1; j++) {
          mesh(
            world,
            gem,
            j ? 0x63bedf : 0xb4faff,
            x + j * 0.32,
            2.04,
            z,
            0.53,
            j ? 1.17 : 1.95,
            0.56,
          ).rotation.z = -j * 0.31;
        }
      } else {
        const colors =
          mapId === 0 ? [0xa22e33, 0xf3bc57] : [0x236673, 0xfbe293];
        const crest = group(world, x, 1.7, z);
        crest.rotation.y = e - w > s - n ? Math.PI / 2 : 0;
        box(crest, colors[0], 0, 0, 0, 1.05, 0.16, 1.78);
        for (const side of [-1, 1])
          box(crest, colors[1], side * 0.51, 0.08, 0, 0.063, 0.08, 1.78);
        mesh(crest, gem, colors[1], 0, 0.19, 0, 0.74, 0.26, 1.18);
        mesh(crest, gem, 0xfffbd4, 0, 0.32, 0, 0.29, 0.19, 0.51);
      }
    }
  }
  function turret(x, z) {
    let g = group(world, x, 0, z);
    shadow(g, 3.2, 0.45, 0.38);
    cyl(g, dark, 0, 0.25, 0, 2.5, 0.6);
    cyl(g, stone, 0, 1.5, 0, 2.1, 2.5, 0.86);
    cyl(g, dark, 0, 2.55, 0, 2.25, 0.42);
    cyl(g, 0x444f78, 0, 3.62, 0, 2.8, 1.9, 0);
    cyl(g, gold, 0, 4.65, 0, 0.18, 1);
    const flag = group(scene, x, 4.9, z);
    const cloth = box(
      flag,
      mapId === 3 ? 0x258c98 : 0xc73425,
      0.59,
      0,
      0,
      1.19,
      0.62,
      0.08,
    );
    motion.push((time) => {
      flag.rotation.y = 0.25 * Math.sin(time * 0.003 + x);
      flag.rotation.z = 0.1 * Math.cos(time * 0.006 + z);
      cloth.scale.x = 1.15 + 0.08 * Math.sin(time * 0.005 + x + z);
    });
    box(g, "#ffbe55", 0, 1.65, 1, 0.3, 0.76, 0.1);
  }
  // Shallow boards keep the deck flush with terrain for movement and picking.
  // Instanced with the shoreline, including the two rows of guiding lights.
  for (const { x, z, span } of biome.footbridges) {
    const deck = group(world, x, 0, z);
    const timber = mapId === 5 ? 0x593c49 : mapId === 7 ? 0x555693 : 0xb36133;
    const n = Math.ceil(span * 3.6),
      pitch = (2 * span) / n;
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) * pitch - span;
      box(
        deck,
        j % 3 ? timber : palette(timber, 1.26),
        u,
        0,
        0,
        pitch - 0.035,
        0.18,
        2.54,
      );
      for (const side of [-1, 1])
        box(deck, iron, u, 0.102, side * 0.94, 0.087, 0.025, 0.08);
    }
    for (const side of [-1, 1]) {
      box(deck, iron, 0, 0.05, side * 1.25, 2 * span, 0.28, 0.19);
      box(deck, "#5dfbd9", 0, 0.22, side * 1.25, 2 * span, 0.055, 0.085);
      for (let k = 0; k <= 4; k++) {
        const u = ((k - 2) * span) / 2;
        box(deck, timber, u, 0.19, side * 1.25, 0.3, 0.9, 0.3);
        box(deck, gold, u, 0.65, side * 1.25, 0.36, 0.09, 0.36);
        if (k === 0 || k === 4)
          mesh(deck, gem, "#85fff0", u, 0.88, side * 1.25, 0.41, 0.59, 0.41);
      }
      for (const dir of [-1, 1])
        box(
          deck,
          "#8afff1",
          side * (span - 1),
          0.11,
          dir * 0.25,
          0.14,
          0.045,
          0.72,
        ).rotation.y = dir * side * 0.71;
    }
  }
  // Edges dress the playable surface without intruding on bridge mouths.
  for (const [x, z, a, b] of biome.basins) {
    const wet = [3, 4, 6].includes(mapId);
    const count = Math.ceil((a + b) * 1.5);
    for (let i = 0; i < count; i++) {
      const phase = ((i + 0.37) * 2 * Math.PI) / count;
      const u = x + Math.cos(phase) * (a + 0.24),
        v = z + Math.sin(phase) * (b + 0.24);
      if (
        nearRoad(biome, u, v, 2.3) ||
        onShelf(biome, u, v, 0.63) ||
        !inland(biome, u, v, 1) ||
        biome.footbridges.some((deck) => Math.abs(deck.z - v) < 1.93) ||
        biome.perches.some(([px, pz]) => Math.hypot(u - px, v - pz) < 2.9)
      )
        continue;
      if (wet) {
        for (let j = -1; j <= 1; j++) {
          const reed = box(
            world,
            j === 0 ? 0xa7b857 : 0x45765a,
            u + 0.14 * j,
            0.21,
            v,
            0.086,
            0.58 + 0.15 * Math.cos(i),
            0.085,
          );
          reed.rotation.z = -j * 0.33;
        }
        if (i % 3 === 1) {
          const lily = group(
            world,
            x + (u - x) * 0.78,
            -0.235,
            z + (v - z) * 0.78,
          );
          cyl(lily, 0x4eaf77, 0, 0, 0, 0.79, 0.08, 1, 8);
          for (let j = 0; j < 3; j++)
            mesh(
              lily,
              gem,
              j === 1 ? 0xffe2ba : 0xf88499,
              0.12 * (j - 1),
              0.13,
              0,
              0.24,
              0.26,
              0.26,
            );
        }
      } else if (i % 2 === 0) {
        const lip = group(world, u, 0.07, v);
        lip.rotation.y = -phase;
        for (let j = 0; j < 3; j++) {
          const h = 0.31 + 0.13 * ((i + j) % 3);
          cyl(lip, rim, 0, h * 0.38, 0.4 * (j - 1), 0.56, h, 0.84, 6);
          if (j === 1)
            mesh(
              lip,
              gem,
              mapId === 5 ? "#ffad3e" : mapId === 1 ? "#e59aff" : "#8af4ff",
              0,
              h,
              0,
              0.22,
              0.39,
              0.24,
            );
        }
      }
    }
  }
  // Stone steps, the pass below the bridge and castle rooms all use the same
  // placement coordinates as the simulation. No imported meshes or textures.
  for (const [x, z] of biome.perches) {
    const top = group(world, x, 0, z);
    const base = [
      0x514456, 0x584455, 0x527496, 0x346564, 0x9e7450, 0x663646, 0x85633f,
      0x564889,
    ][mapId];
    cyl(
      top,
      base,
      0,
      perchHeight / 2,
      0,
      footRadius * 2,
      perchHeight,
      perchRadius / footRadius,
      16,
    );
    for (let i = 0; i < 4; i++) {
      const r = footRadius - ((footRadius - perchRadius) * (i + 1)) / 4;
      cyl(
        top,
        i === 3 ? 0x343044 : palette(base, 1 + i * 0.18),
        0,
        (perchHeight * (i + 1)) / 4 - 0.082,
        0,
        2 * r + 0.22,
        0.19,
        1,
        16,
      );
    }
    ring(top, "#ffe68a", 0, perchHeight + 0.032, 0, perchRadius, 0.095);
    for (let i = 0; i < 8; i++) {
      const spoke = group(top);
      spoke.rotation.y = (i * Math.PI) / 4;
      const beam = box(
        spoke,
        i % 2 ? gold : 0xffedb4,
        0,
        0.63,
        1.86,
        0.19,
        0.09,
        1.65,
      );
      beam.rotation.x = 0.76;
    }
    for (const j of [-1, 1])
      for (const k of [-1, 1])
        box(
          top,
          "#ffdb66",
          0.27 * k,
          perchHeight + 0.055,
          j * 0.32,
          0.68,
          0.06,
          0.18,
        ).rotation.y = -k * 0.58;
  }
  if (biome.trench) {
    const { x, half, north, south, ramp, depth } = biome.trench;
    const mining = mapId === 1;
    const width = half * 2;
    const base = mining ? 0x4f3644 : 0x564959;
    const floor = (z) => floorHeight(biome, x, z);
    // The bottom of each ramp meets the recessed floor at exactly the
    // same grade used for click projection and for marching speed.
    const levels = [north, north + ramp, south - ramp, south];
    for (let i = 0; i < 3; i++) {
      const a = levels[i],
        b = levels[i + 1],
        rise = floor(b) - floor(a);
      const slab = box(
        world,
        base,
        x,
        (floor(a) + floor(b)) / 2 - 0.13,
        (a + b) / 2,
        width + 0.01,
        0.26,
        Math.hypot(b - a, rise) + 0.04,
      );
      slab.rotation.x = -Math.atan2(rise, b - a);
    }
    const count = Math.ceil((south - north) / 0.54);
    for (let i = 0; i < count; i++) {
      const a = north + (i * (south - north)) / count,
        b = north + ((i + 1) * (south - north)) / count,
        z = (a + b) / 2;
      const y = floor(z),
        pitch = -Math.atan2(floor(b) - floor(a), b - a);
      box(
        world,
        mining ? (i % 2 ? 0x986649 : 0x805044) : i % 2 ? 0xb29985 : 0xa68872,
        x,
        y + 0.016,
        z,
        width - 0.32,
        0.075,
        0.42,
      ).rotation.x = pitch;
      for (const k of [-1, 1]) {
        if (mining)
          box(
            world,
            0xc4bbc5,
            x + k * 0.82,
            y + 0.1,
            z,
            0.095,
            0.14,
            0.66,
          ).rotation.x = pitch;
        box(
          world,
          i % 2 ? rim : base,
          x + k * (half - 0.065),
          y / 2,
          z,
          0.19,
          0.26 - y,
          0.55,
        );
        if (i % 5 === 2) {
          box(
            world,
            mining ? wood : stone,
            x + k * half,
            0.24,
            z,
            0.31,
            0.62,
            0.31,
          );
          box(world, "#ffcf69", x + k * half, 0.58, z, 0.27, 0.16, 0.27);
        }
      }
    }
  }
  let span = null;
  if (biome.bridge) {
    const b = biome.bridge;
    // The center span is one live batch. Fade it as lower traffic comes
    // into view, with the supporting abutments still visible on the banks.
    const deck = new T.Group();
    for (let i = -b.span; i < b.span; i++) {
      const x = i + 0.5,
        lo = bridgeHeight(biome, i, b.z),
        hi = bridgeHeight(biome, i + 1, b.z);
      const tile = group(
        // Cache the entire socket tile so the live deck cannot cover its rim.
        Math.abs(x) < b.pad - 1.05 ? deck : world,
        x,
        (lo + hi) / 2,
        b.z,
      );
      tile.rotation.z = Math.atan(hi - lo);
      const w = Math.hypot(1, hi - lo);
      box(tile, 0x68494a, 0, -0.21, 0, w + 0.024, 0.43, b.half * 2);
      box(
        tile,
        i % 2 ? 0xffda99 : 0xf3bd7a,
        0,
        0.018,
        0,
        w - 0.025,
        0.083,
        b.half * 2 - 0.28,
      );
      for (const k of [-1, 1]) {
        box(tile, 0x714742, 0, 0.16, k * 1.55, w + 0.02, 0.29, 0.22);
        box(tile, 0xffc66b, 0, 0.33, k * 1.55, w + 0.02, 0.085, 0.24);
        if (i % 2 === 0)
          box(tile, 0x93475b, -0.32, 0.34, k * 1.54, 0.21, 0.58, 0.32);
      }
      if (Math.abs(x) > b.flat && Math.abs(x) < b.span - 1)
        box(
          world,
          0x8b6460,
          x,
          (lo + hi) / 4 - 0.27,
          b.z,
          1.04,
          (lo + hi) / 2,
          3.08,
        );
    }
    // Riveted teal inlays distinguish the two hardpoints from gold
    // range terraces. These stay visible when the middle span fades.
    for (const side of [-1, 1]) {
      const site = group(world, side * b.pad, b.height + 0.08, b.z);
      cyl(site, 0x393552, 0, 0.04, 0, 2.05, 0.11, 1, 8);
      cyl(site, 0x176778, 0, 0.11, 0, 1.79, 0.07, 1, 8);
      ring(site, "#85ffea", 0, 0.16, 0, 0.81, 0.11);
      for (const turn of [0, Math.PI / 2]) {
        const bar = box(site, "#caffee", 0, 0.18, 0, 0.88, 0.05, 0.22);
        bar.rotation.y = turn;
      }
      for (const i of [-1, 1])
        for (const k of [-1, 1])
          cyl(site, gold, i * 0.662, 0.103, k * 0.662, 0.15, 0.06);
    }
    const pieces = [];
    deck.updateMatrixWorld();
    deck.traverse((o) => {
      if (o.isMesh) pieces.push(o);
    });
    const mat = new T.MeshLambertMaterial({ transparent: true, opacity: 1 });
    materials.set("bridge", mat);
    span = new T.InstancedMesh(cube, mat, pieces.length);
    pieces.forEach((m, i) => {
      span.setMatrixAt(i, m.matrixWorld);
      span.setColorAt(i, m.material.color);
    });
    scene.add(span);
    for (const side of [-1, 1])
      for (const j of [-1, 1]) {
        const post = group(world, side * 3.18, 0, b.z + j * 1.75);
        cyl(post, 0x6c5559, 0, 1.22, 0, 0.76, 2.55, 1, 8);
        cyl(post, gold, 0, 2.56, 0, 0.99, 0.26);
        mesh(post, gem, 0x56e4de, 0, 3.07, 0, 0.66, 1.1, 0.66);
      }
  }
  const sconce = (x, z) => {
    const g = group(world, x, 0, z);
    cyl(g, iron, 0, 0.58, 0, 0.46, 1.16, 0.68);
    cyl(g, gold, 0, 1.12, 0, 0.64, 0.31, 1.4);
    mesh(g, gem, "#ff9a36", 0, 1.62, 0, 0.74, 1.16, 0.74);
    mesh(g, gem, "#fff7b5", 0, 1.5, 0.24, 0.4, 0.75, 0.4);
  };
  if (mapId === 3) {
    // Cutaway hall. Its two long walls occupy the existing opaque shelves.
    // Leave the middle open so the party can see the entire sluice lane.
    const hall = group(world, -1, 0.025, -1);
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 8; i++)
        box(
          hall,
          (i + j) % 2 ? 0x708988 : 0x809a97,
          i * 1.25 - 4.375,
          0.018,
          j * 1.24 - 4.96,
          1.21,
          0.076,
          1.2,
        );
    for (const k of [-1, 1]) {
      box(hall, gold, k * 1.77, 0.076, 0, 0.12, 0.046, 11.2);
      box(hall, 0x0b666b, k * 2.1, 0.078, 0, 0.53, 0.047, 11.2);
      for (let j = -4; j < 5; j += 2)
        box(hall, "#ffc475", k * 2.1, 0.119, j, 0.35, 0.035, 0.35).rotation.y =
          Math.PI / 4;
    }
    for (const [x, z] of [
      [-6.5, -6],
      [-6.5, -1.5],
      [-6.5, 3.25],
      [4.75, -5],
      [5.55, 1],
      [5.55, 5.3],
    ]) {
      const pillar = group(world, x, 0, z);
      for (const y of [1.65, 3.6]) {
        box(pillar, 0x914f3b, 0, y, 0, 1.25, 0.34, 1.25);
        box(pillar, gold, 0, y + 0.19, 0, 1.3, 0.12, 1.3);
      }
      cyl(pillar, 0xe7d7b1, 0, 2.68, 0, 0.89, 1.82, 0.92);
      box(pillar, 0x116264, 0, 2.65, 0.52, 0.51, 1.57, 0.08);
      mesh(pillar, gem, 0x7afdee, 0, 2.75, 0.63, 0.29, 0.56, 0.17);
      cyl(pillar, 0x265358, 0, 4.22, 0, 1.86, 0.94, 0.12, 4);
    }
    for (const z of [-6.2, 3.75]) for (const x of [-4.9, 2.9]) sconce(x, z);
    // Inlaid runner with an open exit into the southern courtyard.
    box(hall, 0x8f3b48, 0, 0.074, 0, 3.45, 0.049, 11.2);
    for (let j = -4; j <= 4; j += 2)
      box(hall, 0xd98854, 0, 0.11, j, 0.63, 0.019, 0.63).rotation.y =
        Math.PI / 4;
  }
  if (mapId === 5) {
    const [x, z] = paths[2][0];
    const crypt = group(world, x, 0, z);
    for (let i = 0; i < 5; i++) {
      const g = group(crypt);
      g.rotation.y = (i - 2) * 0.63;
      box(g, 0x3a2737, 0, 0.95, 2.7, 1.82, 1.94, 0.93);
      box(g, 0x945046, 0, 2, 2.7, 1.92, 0.24, 1);
      box(g, "#ff8955", 0, 1.31, 2.19, 0.19, 0.7, 0.08);
    }
    for (const k of [-1, 1]) sconce(x + k * 2.27, z - 0.85);
  }

  const portals = [];
  for (const [lane, path] of paths.slice(0, 3).entries()) {
    let [x, z] = path[0],
      g = group(scene, x, 0.1, z);
    g.rotation.y = Math.atan2(path[1][0] - x, path[1][1] - z);
    // A stone apron supports even the seaward half of a gate. Match
    // the enamel to the march markers on the road and the scouting report.
    const landing = group(world, x, 0, z);
    landing.rotation.y = g.rotation.y;
    cyl(landing, iron, 0, -0.41, 0, 4.85, 0.91, 1.02, 12);
    cyl(landing, stone, 0, 0.038, 0, 4.67, 0.08, 1, 12);
    ring(landing, gateColors[lane], 0, 0.09, 0, 2.16, 0.05);
    for (const side of [-1, 1]) {
      for (const h of [0.52, 2.23, 2.85])
        box(landing, gold, 1.67 * side, h, 0, 0.86, 0.135, 1.21);
      for (const face of [-1, 1]) {
        box(landing, iron, side * 1.67, 1.4, 0.582 * face, 0.48, 1.26, 0.12);
        mesh(
          landing,
          gem,
          gateColors[lane],
          side * 1.67,
          1.52,
          0.665 * face,
          0.42,
          0.85,
          0.22,
        );
      }
      const tip = group(landing, 1.68 * side, 3.56, 0);
      mesh(tip, gem, gateColors[lane], 0, 0.26, 0, 0.39, 0.67, 0.39);
    }
    box(landing, iron, 0, 2.68, 0, 3.55, 0.31, 0.64);
    box(landing, gold, 0, 2.9, 0, 3.52, 0.12, 0.77);
    mesh(landing, gem, gateColors[lane], 0, 2.96, 0, 0.8, 1.11, 0.84);

    for (let k of [-1, 1]) {
      box(g, dark, k * 1.67, 1.25, 0, 0.72, 2.5, 1.1);
      for (let h of [0.28, 2.45])
        box(g, stone, k * 1.67, h, 0, 0.96, 0.44, 1.25);
      cyl(g, 0x803c8e, k * 1.67, 3, 0, 0.86, 0.92, 0, 4);
    }
    let portal = group(g);
    ball(portal, "#832acc", 0, 1.17, 0, 3.6, 4, 0.7);
    ball(portal, "#361545", 0, 1.1, 0.18, 3.14, 3.6, 0.65);
    for (let i = 0; i < 6; i++)
      ball(
        portal,
        "#ed91ff",
        Math.cos(i * 0.6) * 1.26,
        1.13 + 1.68 * Math.sin(i * 0.6),
        0.47,
        0.2,
      );
    if (Math.cos(g.rotation.y) < -0.5) portal.rotation.y = Math.PI;
    const iris = group(portal, 0, 1.24, 0.53);
    const edge = ring(iris, "#db88ff", 0, 0, 0, 1.44, 0.066);
    edge.rotation.x = 0;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      mesh(
        iris,
        gem,
        i % 2 ? "#ffefcb" : "#e689ff",
        Math.sin(a) * 1.24,
        Math.cos(a) * 1.24,
        0,
        0.23,
        0.34,
        0.19,
      ).rotation.z = -a;
    }
    const pool = group(scene, x, 0.108, z);
    ring(pool, "#af5bff", 0, 0, 0, 1.82, 0.065);
    ring(pool, "#f0b8ff", 0, 0.015, 0, 1.42, 0.03);
    const doors = [-1, 1].map((side) => {
      const leaf = group(g, side * 0.72, 0, 0.64);
      box(leaf, iron, 0, 1.28, 0, 1.42, 2.6, 0.18);
      for (const y of [0.18, 1.45, 2.45])
        box(leaf, gold, 0, y, 0.1, 1.43, 0.12, 0.1);
      mesh(leaf, gem, "#d08cff", -side * 0.47, 1.37, 0.24, 0.27, 0.76, 0.25);
      return leaf;
    });
    portals.push({ portal, iris, pool, doors, open: 0, last: -Infinity });
  }
  for (let k of [-1, 1]) {
    turret(k * 3, -D + 0.4);
    const gateZ = paths[k < 0 ? 0 : 2][0][1];
    for (const z of [gateZ - 3, gateZ + 3, D - 2]) {
      if (z >= D || z <= -D) continue;
      const x = coast(biome, z)[k < 0 ? 0 : 1] - k * 0.47;
      if (
        paths.some(([[u, v]]) => Math.hypot(x - u, z - v) < 3.4) ||
        nearRoad(biome, x, z, 2.85)
      )
        continue;
      if ([0, 3, 5].includes(mapId)) turret(x, z);
      else pine(x, 0, z, 3.7);
    }
    const groves =
      mapId === 6
        ? [
            [7, -16],
            [18, -11],
            [25, -15],
            [7, 1],
            [24, 10],
            [15, 14],
            [26, 16],
            [21, -2],
          ]
        : mapId === 7
          ? [
              [10, -18],
              [26, -18],
              [17, -7],
              [5, -6],
              [5, 7],
              [26, 5],
              [31, 14],
              [8, 18],
              [30, -1],
            ]
          : [
              [6, -10],
              [14, 7],
              [16, 2],
              [10, 10],
              [14, -11],
              [6, -4],
            ];
    for (let [x, z] of groves) {
      for (let i = 0; i < 6; i++) {
        let a = k * (x + rand() * 3 - 1.5),
          b = z + rand() * 2 - 1;
        if (!inland(biome, a, b, 1.3) || onShelf(biome, a, b, 1.6)) continue;
        if (
          inBasin(biome, a, b, 1.5) ||
          biome.perches.some(([x, z]) => Math.hypot(a - x, b - z) < 3.1)
        )
          continue;
        if (mapId === 6 && Math.hypot(Math.abs(a) - 24, b - 8) < 3.3) continue;
        if (
          biome.sites.some(
            ({ point }) => Math.hypot(a - point.x, b - point.z) < 4,
          ) ||
          biome.jumps?.some((pt) => Math.hypot(a - pt.x, b - pt.z) < 3.6) ||
          nearRoad(biome, a, b, 2.7) ||
          biome.footbridges.some(
            ({ x, z, span }) =>
              Math.abs(a - x) < span + 1.4 && Math.abs(b - z) < 2.2,
          )
        )
          continue;
        shadow(world, 1.9, a + 0.2, b + 0.25);
        if (i < 2) pine(a, 0, b, 2 + rand() * 2.1);
        else
          ball(
            world,
            choose([0x447d41, 0x538c42, 0xc26724, 0x777883]),
            a,
            0.39,
            b,
            1.65,
            1.4,
            1.4,
          );
      }
    }
  }
  if (mapId === 0) {
    const court = group(world, core.x, 0, core.z);
    const slate = 0x555974,
      edging = 0xe3b75e;
    const length = core.z - paths[1].at(-2)[1] - 2.5;
    for (let j = 0; j < 6; j++) {
      const z = -2.5 - ((j + 0.5) * length) / 6;
      for (const k of [-1, 1]) {
        box(
          court,
          j % 2 ? 0xadb0af : 0xbfc0b6,
          k * 0.57,
          0.039,
          z,
          1.1,
          0.041,
          length / 6 - 0.028,
        );
        box(court, slate, k * 1.23, 0.04, z, 0.18, 0.06, length / 6 - 0.024);
      }
    }
    cyl(court, slate, 0, 0.027, 0, 6.54, 0.064, 1, 24);
    ring(court, edging, 0, 0.067, 0, 3.14, 0.025);
    // Cut-stone wedges and brass inlays stay flush with the playable surface.
    const step = Math.PI / 12;
    const paving = new T.RingGeometry(1.91, 3.01, 2, 1, 0, step - 0.018);
    shapes.set("court", paving);
    for (let j = 0; j < 24; j++) {
      const tile = mesh(
        court,
        paving,
        j % 2 ? 0xb2b4bb : 0x9299a6,
        0,
        0.069,
        0,
        1,
        1,
        1,
      );
      tile.rotation.x = -Math.PI / 2;
      tile.rotation.z = j * step + 0.009;
      if (j % 3 === 0) {
        const a = j * step;
        const crest = group(court, Math.sin(a) * 2.59, 0, Math.cos(a) * 2.59);
        crest.rotation.y = a;
        box(crest, iron, 0, 0.076, 0, 0.36, 0.01, 0.36).rotation.y =
          Math.PI / 4;
        box(crest, edging, 0, 0.084, 0, 0.25, 0.01, 0.25).rotation.y =
          Math.PI / 4;
      }
    }
  }
  // Distinct silhouettes frame the two new fronts.
  if (mapId === 6)
    for (const side of [-1, 1]) {
      const x = side < 0 ? -27 : 26,
        z = side < 0 ? -18 : 8;
      const mill = group(world, x, 0, z);
      cyl(mill, 0xf1d099, 0, 1.7, 0, 3.2, 3.4, 0.68, 10);
      cyl(mill, 0xaf3b21, 0, 4.45, 0, 3.5, 2.3, 0, 10);
      box(mill, wood, 0, 0.75, 1.38, 0.77, 1.5, 0.4);
      const sails = group(scene, x, 3.6, z + 1.54);
      sails.rotation.x = -0.48;
      for (let j = 0; j < 4; j++) {
        const arm = group(sails);
        arm.rotation.z = (j * Math.PI) / 2;
        box(arm, wood, 0, 1.5, 0, 0.13, 3, 0.14);
        box(arm, 0xffefba, 0.31, 1.86, 0, 0.56, 2.12, 0.12);
        box(arm, 0xcd6737, 0.31, 2.67, 0.08, 0.59, 0.21, 0.04);
      }
      ball(sails, gold, 0, 0, 0.1, 0.66);
      motion.push((time) => (sails.rotation.z = time * 0.00048 * side));
    }
  if (mapId === 7) {
    const moon = group(world, 0, 0, 2);
    cyl(moon, 0x313654, 0, 0.035, 0, 9, 0.06, 1, 24);
    for (const r of [2.8, 4.2]) ring(moon, "#aa99ff", 0, 0.1, 0, r, 0.019);
    for (let i = 0; i < 8; i++) {
      const spoke = group(moon);
      spoke.rotation.y = (i * Math.PI) / 4;
      mesh(spoke, gem, "#6ae7ef", 0, 0.15, 3.48, 0.58, 0.06, 1.14);
      if (i % 2) mesh(spoke, gem, 0xb2bfff, 0, 1.16, 4.52, 0.77, 3, 0.77);
    }
    const orbit = group(scene, 0, 2, 2);
    mesh(orbit, gem, 0x8d7bed, 0, 0, 0, 2.45, 3.6, 2.45);
    ring(orbit, "#b0fcff", 0, 0, 0, 1.85, 0.045).rotation.x += 0.58;
    motion.push((time) => {
      orbit.rotation.y = time * 0.0007;
      orbit.position.y = 2.1 + Math.sin(time * 0.0015) * 0.32;
    });
  }
  for (const [i, pad] of (biome.jumps || []).entries()) {
    const tone = biome.beacons ? "#ffd574" : biome.sites[i].color;
    const disc = group(world, pad.x, 0, pad.z);
    cyl(disc, 0x393b53, 0, 0.055, 0, 3.92, 0.08, 1, 16);
    ring(disc, tone, 0, 0.11, 0, 1.93, 0.06);
    for (let k = 0; k < 8; k++) {
      const spoke = group(disc);
      spoke.rotation.y = (k * Math.PI) / 4;
      mesh(spoke, gem, tone, 0, 0.128, 1.42, 0.34, 0.04, 0.52);
    }
    const halo = group(scene, pad.x, 0.15, pad.z);
    ring(halo, tone, 0, 0, 0, 1.06, 0.075);
    const rune = mesh(halo, gem, tone, 0, 0.02, 0, 0.7, 0.04, 1.3);
    motion.push((time, s) => {
      const charged = biome.beacons && s.beacons[i] >= beaconTime;
      halo.visible = !charged;
      halo.position.y = 0.16 + (s.beacons[i] || 0) * 0.64;
      rune.rotation.y = time * 0.001;
      halo.scale.setScalar(0.95 + Math.sin(time * 0.005) * 0.09);
    });
  }
  const altar = group(world, core.x, 0, core.z);
  shadow(altar, 4);
  for (let i = 0; i < 4; i++)
    cyl(
      altar,
      [dark, stone, gold, iron][i],
      0,
      0.14 + i * 0.22,
      0,
      3.9 - i * 0.48,
      0.27,
    );
  ring(altar, "#67ffff", 0, 0.96, 0, 1.14, 0.07);
  for (let i = 0; i < 6; i++) {
    let a = (i * Math.PI) / 3;
    cyl(
      altar,
      gold,
      Math.sin(a) * 1.52,
      0.76,
      Math.cos(a) * 1.52,
      0.35,
      1.1,
      0,
      5,
    );
  }
  if (ward) {
    const shrine = group(world, ward.x, 0, ward.z);
    cyl(shrine, iron, 0, 0.36, 0, 3, 0.75, 0.8);
    cyl(shrine, gold, 0, 0.72, 0, 2.6, 0.17);
    mesh(shrine, gem, 0xffbe38, 0, 2.3, 0, 1.9, 2.9, 1.9);
    ring(shrine, "#ffdd79", 0, 1.8, 0, 1.1, 0.07);
  }
  if (biome.spire) {
    const { x, z } = biome.spire;
    const tower = group(world, x, 0, z);
    cyl(tower, iron, 0, 0.32, 0, 3.4, 0.65, 0.78, 6);
    cyl(tower, 0x865292, 0, 0.88, 0, 2.7, 0.56, 0.62, 6);
    ring(tower, "#ff99df", 0, 1.18, 0, 1.32, 0.07);
    const star = group(scene, x, 2.55, z);
    mesh(star, gem, 0xff5bc0, 0, 0, 0, 1.65, 3.65, 1.65);
    for (const dir of [-1, 1]) {
      const hoop = ring(star, "#ffb6e7", 0, 0, 0, 1.28, 0.055);
      hoop.rotation.x += dir * 0.62;
    }
    motion.push((time) => {
      star.rotation.y = time * 0.0008;
      star.position.y = 2.7 + Math.sin(time * 0.002) * 0.18;
    });
  }
  const crystal = group(scene, core.x, 2.5, core.z);
  mesh(crystal, gem, 0x1ce7ff, 0, 0, 0, 1.94, 3.35, 1.94);
  ring(crystal, "#edffff", 0, 0, 0, 1.08).rotation.x += 0.25;
  scene.add(new T.PointLight(0x02eaff, 23, 6));
  scene.children.at(-1).position.set(core.x, 1.6, core.z);
  // Batch the scenery so forest density doesn't dictate the draw count.
  scene.children.filter((m) => m.isLight).forEach((m) => m.layers.enableAll());
  const updateWorks = worksView(mapId, biome, {
    scene,
    box,
    cyl,
    ring,
    group,
    mesh,
    gem,
    cube,
    sound,
    materials,
  });
  const updateDiversion = makeDiversion(biome, {
    world,
    scene,
    materials,
    cube,
    box,
    cyl,
    group,
  });
  const cullScenery = batchScenery(world, scene, materials);
  function hero(g, p) {
    const c = [0xe53922, 0x2e69ce, 0x9236ce, 0x129369, 0x2357a2, 0xf08021][
      p.hero
    ];
    const fur = [0xe86617, 0x833e24, 0xdce0ef, 0xe8d9bd, 0x1c2035, 0x85796e][
      p.hero
    ];
    const joints = (g.userData.joints = []);
    function joint(x, y, z, sign) {
      const bone = new T.Bone();
      g.add(bone);
      bone.position.set(x, y, z);
      bone.userData.sign = sign;
      joints.push(bone);
      return bone;
    }
    // Hold the gear at its rest position relative to the right shoulder.
    const grip = group(g, 0.49, 1.15, 0);
    const gear = group(grip, -0.49, -1.15, 0);
    g.userData.grip = grip;
    if (p.hero === 1) g.scale.setScalar(1.17);
    if (p.hero === 2 || p.hero === 3) {
      cyl(g, c, 0, 0.69, 0, 1.15, 1, 0.65);
      cyl(gear, gold, 0.63, 1.16, 0.15, 0.11, 2.16);
      mesh(
        gear,
        gem,
        p.hero === 2 ? "#cf78ff" : "#8effb7",
        0.63,
        2.38,
        0.15,
        0.52,
        0.8,
        0.52,
      );
    }

    if (p.hero === 4) {
      cyl(g, c, 0, 0.69, 0, 1.28, 1, 0.66);
      cyl(g, gold, 0, 0.22, 0, 1.28, 0.12);
      cyl(gear, gold, 0.77, 1.12, 0.18, 0.13, 2.2);
      ring(gear, gold, 0.77, 2.3, 0.18, 0.36, 0.055).rotation.x = 0;
      mesh(gear, gem, "#73faff", 0.77, 2.3, 0.18, 0.45, 0.8, 0.43);
    }
    if (p.hero === 5) {
      for (let n = 0; n < 5; n++)
        ball(
          g,
          n % 2 ? cream : iron,
          0,
          0.55 + n * 0.12,
          -0.74 - n * 0.21,
          0.54,
        );
      ball(gear, "#baff37", 0.77, 1.14, 0.61, 0.65, 0.7, 0.65);
      cyl(gear, gold, 0.77, 1.57, 0.61, 0.27, 0.22);
      ball(gear, "#fffaba", 0.91, 1.31, 0.84, 0.12);
    }
    box(g, 0x223448, 0, 0.84, 0, 0.79, 0.84, 0.64);
    box(g, gold, 0, 0.67, 0, 0.84, 0.13, 0.68);
    box(g, c, 0, 1.23, 0, 0.97, 0.23, 0.86);
    const mantle = (g.userData.mantle = group(g, 0, 1.31, -0.38));
    const lining = [0xffab37, 0xffce56, 0xe095ff, 0x75ffe2, 0x59d9ff, 0xfdf589][
      p.hero
    ];
    for (const side of [-1, 1]) {
      const x = side * 0.23;
      box(mantle, c, x, -0.52, 0, 0.49, 1.07, 0.13).rotation.z = side * 0.11;
      box(mantle, lining, side * 0.47, -0.52, 0, 0.075, 1.08, 0.16).rotation.z =
        side * 0.11;
      box(mantle, lining, x, -1, 0, 0.48, 0.095, 0.16).rotation.z = side * 0.21;
      mesh(mantle, gem, lining, x, -0.83, -0.09, 0.23, 0.31, 0.1);
    }
    bakeTrim(mantle, "cape" + p.hero, shapes, materials);
    // Each silhouette carries a different crest, visible even from behind.
    if (p.hero === 0) {
      for (let i = 0; i < 3; i++)
        ball(
          g,
          i === 1 ? 0xffd55c : 0xa72a18,
          -0.27 + i * 0.16,
          2.27 + i * 0.06,
          -0.46,
          0.19,
          0.74,
          0.22,
        ).rotation.x = -0.92;
    } else if (p.hero === 1) {
      cyl(g, 0x224889, 0, 2.19, 0, 1.17, 0.28, 0.67);
      cyl(g, gold, 0, 2.09, 0, 1.22, 0.11);
      for (let i = -2; i <= 2; i++)
        box(
          g,
          0xd23928,
          0,
          2.42 - 0.04 * i * i,
          i * 0.19,
          0.23,
          0.44,
          0.21,
        ).rotation.x = i * 0.22;
    } else if (p.hero === 2) {
      cyl(g, 0x562391, 0, 2.17, -0.05, 1.66, 0.14, 0.87);
      cyl(g, 0x562391, 0, 2.52, -0.15, 1.04, 0.85, 0.11).rotation.x = -0.31;
      cyl(g, gold, 0, 2.32, -0.08, 0.95, 0.13, 0.89);
      mesh(g, gem, lining, 0, 2.95, -0.29, 0.29, 0.37, 0.29);
    } else if (p.hero === 3) {
      for (let i = -2; i <= 2; i++)
        ball(
          g,
          i % 2 ? 0x1d9357 : 0x85c942,
          i * 0.2,
          2.2 - 0.04 * i * i,
          0.22,
          0.21,
          0.47,
          0.21,
        ).rotation.z = -i * 0.56;
      mesh(g, gem, lining, 0, 2.15, 0.5, 0.27, 0.44, 0.25);
    } else if (p.hero === 4) {
      const halo = ring(g, lining, 0, 2.32, -0.08, 0.96, 0.075);
      halo.rotation.x = -1.31;
      for (const side of [-1, 1])
        mesh(g, gem, lining, side * 0.88, 2.34, 0, 0.2, 0.52, 0.2);
    } else {
      box(g, 0x773623, 0, 1.13, -0.71, 1.05, 0.69, 0.52);
      for (const side of [-1, 1]) {
        ball(g, side > 0 ? 0x9aec34 : 0x44dbef, side * 0.34, 1.44, -0.8, 0.44);
        cyl(g, gold, side * 0.34, 1.71, -0.8, 0.22, 0.18);
      }
    }
    ball(g, fur, 0, 1.72, 0, 1.42, 1.18, 1.32);
    ball(g, cream, 0, 1.55, 0.45, 1.06, 0.61, 0.83);
    ball(g, iron, 0, 1.67, 0.81, 0.24);
    for (let k of [-1, 1]) {
      box(joint(k * 0.23, 0.55, 0, k), iron, 0, -0.25, 0, 0.32, 0.55, 0.45);
      if (p.hero === 1) {
        ball(g, fur, k * 0.49, 2.12, 0, 0.52);
        ball(g, 0x384669, k * 0.6, 1.21, 0, 0.7, 0.68, 0.77);
        cyl(g, gold, k * 0.6, 1.34, 0, 0.73, 0.12);
      } else if (p.hero === 4) {
        cyl(g, fur, k * 0.45, 2.37, 0, 0.63, 1.26, 0.04, 4).rotation.z =
          -k * 0.23;
        cyl(g, gold, k * 0.48, 2.5, 0, 0.41, 0.15, 0.8, 4).rotation.z =
          -k * 0.23;
        mesh(g, gem, gold, 0, 2.15, 0.55, 0.29, 0.39, 0.18);
        ball(g, "#77efff", k * 0.33, 1.85, 0.56, 0.23, 0.22, 0.2);
      } else if (p.hero === 5) {
        ball(g, iron, k * 0.55, 2.15, 0, 0.53);
        ball(g, cream, k * 0.55, 2.15, 0.15, 0.33);
        ball(g, iron, k * 0.37, 1.81, 0.45, 0.68, 0.39, 0.29);
        ball(g, gold, k * 0.3, 2.21, 0.36, 0.61, 0.56, 0.34);
        ball(g, 0x257582, k * 0.3, 2.24, 0.44, 0.49, 0.45, 0.32);
        ball(g, "#c5ffff", k * 0.3 - 0.07, 2.33, 0.56, 0.12);
      } else if (p.hero === 3) {
        cyl(g, gold, k * 0.49, 2.39, 0, 0.19, 1.1, 0.6).rotation.z = -k * 0.49;
        cyl(g, gold, k * 0.76, 2.78, 0, 0.12, 0.53, 0.44).rotation.z = k * 0.15;
        ball(g, fur, k * 0.62, 1.94, 0, 0.6, 0.38, 0.32);
      } else {
        cyl(g, fur, k * 0.43, 2.2, 0, 0.58, 0.88, 0, 4).rotation.z = -k * 0.21;
        cyl(g, iron, k * 0.47, 2.4, 0, 0.32, 0.46, 0, 4).rotation.z = -k * 0.21;
      }
      if (p.hero === 2) ball(g, gold, k * 0.31, 1.85, 0.47, 0.52, 0.6, 0.39);
      ball(
        g,
        0x211925,
        k * 0.33,
        1.85,
        p.hero === 2 ? 0.64 : 0.51,
        0.18,
        0.23,
        0.16,
      );
      const arm = joint(k * 0.49, 1.15, 0, -k);
      arm.userData.arm = true;
      ball(arm, wood, 0, -0.15, 0.16, 0.38, 0.56, 0.4);
      if (!p.hero)
        box(
          gear,
          gold,
          0.69,
          0.99,
          0.39 + k * 0.43,
          0.1,
          0.13,
          0.98,
        ).rotation.y = k * 0.58;
    }
    if (p.hero === 1) {
      box(g, 0x344776, -0.55, 0.96, 0.52, 0.79, 1, 0.23);
      box(g, gold, -0.55, 0.96, 0.65, 0.2, 0.8, 0.07);
      cyl(gear, wood, 0.69, 1, 0.55, 0.14, 1.24);
      box(gear, stone, 0.69, 1.54, 0.55, 0.48, 0.56, 1);
    }
    if (p.hero) return;
    ball(g, 0xe7671d, 0.15, 0.65, -0.94, 0.62, 0.59, 1.34).rotation.x = 0.4;
    ball(g, cream, 0.16, 0.9, -1.46, 0.48, 0.49, 0.63);
  }
  // Broad silhouettes read from above, with a shared dark face and luminous eyes.
  function bossModel(g, lane) {
    const pale = mapId === 7 && lane === 0;
    const body = [
      0x99142c,
      0x53455c,
      0x498acb,
      0x007c81,
      0x1558ac,
      0x442042,
      0x864321,
      pale ? 0xa7a8eb : 0x361b6c,
    ][mapId];
    const light = [
      "#ff7249",
      "#ffab33",
      "#9affff",
      "#77ffcb",
      "#fff594",
      "#ff5621",
      "#fbff9f",
      "#efaaff",
    ][mapId];
    const trim = [
      gold,
      0xd84912,
      0xbceeff,
      0x21d6ae,
      gold,
      0xdc390f,
      0xffb621,
      pale ? 0x451583 : 0xb6a0ff,
    ][mapId];
    const spike = (x, y, z, w, h, tilt = 0, c = trim) => {
      const m = cyl(g, c, x, y, z, w, h, 0, 5);
      m.rotation.z = tilt;
      return m;
    };
    const jewel = (x, y, z, w, h, c = light) =>
      mesh(g, gem, c, x, y, z, w, h, w);
    ball(g, body, 0, 0.8, -0.16, 1.6, 1.55, 1.54);
    ball(g, 0x1a122c, 0, 0.95, 0.42, 1.23, 1.04, 0.92);
    jewel(0, 1.42, 0.58, 0.24, 0.35);
    if (mapId === 0) {
      cyl(g, body, 0, 0.66, -0.53, 1.86, 1.18, 0.6).rotation.x = 0.45;
      cyl(g, gold, 0, 1.42, 0, 1.46, 0.29, 1.12);
      cyl(g, 0x961537, 0, 1.57, 0, 1.17, 0.27);
      for (let i = 0; i < 7; i++) {
        const a = (i * 2 * Math.PI) / 7,
          x = 0.65 * Math.sin(a),
          z = 0.65 * Math.cos(a);
        spike(x, 1.79, z, 0.41, i ? 0.64 : 0.89, -x * 0.4);
        jewel(x * 1.17, 1.5, z * 1.17, 0.17, 0.25, i ? "#ffeda0" : "#ff3052");
      }
    }
    if (mapId === 2 || mapId === 6) {
      ball(g, body, 0, 0.74, 0.9, 0.72, 0.56, 0.69);
      ball(g, iron, 0, 0.85, 1.17, 0.39, 0.28, 0.24);
    }
    if (mapId === 3) {
      ring(g, light, 0, 1.89, 0, 0.79, 0.065);
      jewel(0, 1.89, 0, 0.66, 0.85, 0xffdb80);
    }
    if (mapId === 4 || mapId === 5) g.userData.wings = [];
    if (mapId === 7) {
      ring(g, light, 0, 1.88, -0.36, 1.04, 0.045);
      jewel(0, 1.99, -0.43, 0.42, 0.91);
    }
    for (const k of [-1, 1]) {
      box(g, light, 0.26 * k, 1.08, 0.831, 0.31, 0.14, 0.09).rotation.z =
        k * 0.31;
      ball(g, iron, 0.4 * k, 0.23, 0.14, 0.53);
      switch (mapId) {
        case 0:
          ball(g, gold, k * 0.82, 0.85, 0, 0.65, 0.62, 0.8);
          ball(g, iron, k * 0.89, 0.56, 0.44, 0.61);
          jewel(k * 0.92, 0.79, 0.68, 0.19, 0.26);
          break;
        case 1:
          ball(g, body, k * 0.91, 1, -0.29, 1.09, 1.1, 1.14);
          box(g, trim, k * 1.05, 0.75, 0.33, 0.88, 0.81, 0.68);
          ball(g, body, k * 1.05, 0.64, 0.62, 1.12, 1.14, 1.05);
          for (let j = 0; j < 3; j++) {
            jewel(
              k * (0.38 + j * 0.39),
              1.51,
              -0.31,
              0.49,
              j === 1 ? 1.64 : 1,
              j === 1 ? trim : light,
            ).rotation.z = -k * 0.41;
            box(g, light, k * (0.85 + j * 0.2), 0.86, 1.04, 0.085, 0.36, 0.09);
          }
          break;
        case 2:
          for (let j = 0; j < 4; j++)
            spike(
              k * (0.51 + j * 0.13),
              1.42 - j * 0.2,
              -0.27 - j * 0.05,
              0.55,
              1.26,
              -k * (0.34 + j * 0.49),
              j % 2 ? 0x60ccff : trim,
            );
          spike(k * 0.46, 0.65, 0.87, 0.2, 0.53, Math.PI, cream);
          ball(g, trim, 0.64 * k, 0.33, 0.69, 0.56, 0.49, 0.74);
          break;
        case 3:
          for (let j = 0; j < 3; j++) {
            const arm = group(g, k * 0.39, 0.48, 0);
            arm.rotation.y = k * (j * 0.96 + 0.57);
            ball(arm, j === 1 ? trim : body, 0, 0, 0.56, 0.42, 0.55, 1.32);
            ball(arm, trim, 0, 0.17, 1.13, 0.42, 0.7, 0.45);
            ball(arm, light, 0, 0.49, 1.1, 0.28);
          }
          spike(k * 0.49, 1.54, 0, 0.36, 0.74, -k * 0.4, gold);
          break;
        case 4:
        case 5: {
          const fire = mapId === 5;
          const wing = group(g, k * 0.5, 1, -0.06);
          g.userData.wings.push(wing);
          for (let j = 0; j < 4; j++) {
            const feather = mesh(
              wing,
              gem,
              j === 0 ? trim : j === 2 ? light : body,
              k * (0.77 - j * 0.088),
              0.2 - j * 0.055,
              0.14 - j * 0.31,
              1.95 - j * 0.26,
              0.48,
              0.6,
            );
            feather.rotation.y = k * (fire ? 0.57 : 0.32);
          }
          spike(
            k * 0.45,
            1.61,
            -0.06,
            0.43,
            fire ? 1.25 : 0.8,
            -k * 0.45,
          ).rotation.x = -0.62;
          if (fire)
            jewel(k * 0.76, 2, -0.34, 0.29, 0.66).rotation.z = -k * 0.31;
          else if (k === 1) spike(0, 0.9, 1, 0.41, 0.57).rotation.x = 1.88;
          break;
        }
        case 6:
          for (let j = 0; j < 3; j++)
            ball(
              g,
              j === 1 ? 0x419b56 : 0x106144,
              k * 0.62,
              0.54 + j * 0.29,
              -0.43 + j * 0.19,
              0.76,
            );
          cyl(g, trim, k * 0.83, 1.73, 0, 0.21, 1.66, 0.55).rotation.z =
            -k * 0.8;
          for (let j = 0; j < 3; j++) {
            const x = k * (0.59 + j * 0.35),
              y = 1.89 + j * 0.21;
            spike(x, y, 0, 0.21, 0.92, -k * 0.13);
            jewel(x, y + 0.4, 0, 0.15, 0.3);
          }
          break;
        case 7:
          for (let j = 0; j < 5; j++) {
            const a = j * 0.58 - 0.78;
            ball(
              g,
              trim,
              k * (0.66 + 0.51 * Math.cos(a)),
              1.4 + 0.81 * Math.sin(a),
              0.07,
              0.6 - j * 0.082,
            );
          }
          jewel(k * 0.99, 0.49, 0.64, 0.45, 0.93);
          break;
      }
    }
  }
  function enemy(g, e) {
    let c = [
        0x8433b8, 0xe74753, 0x4d3579, 0x752060, 0xe39027, 0x25ac76, 0x7aceeb,
        0xc34156, 0x626078, 0xb05e0f, 0xc04b19, 0x972669,
      ][e.type],
      h = [1, 0.81, 1.38, 2.05, 0.95, 1.08, 0.92, 0.94, 1.32, 1.1, 1.16, 1.1][
        e.type
      ];
    if (e.elite) {
      const tint = variants[e.elite].color;
      ring(g, tint, 0, 0.15, 0, 1.04, 0.105);
      if (e.elite === 2)
        g.userData.guardRing = ring(g, tint, 0, 0.8, 0, 0.87, 0.08);
      if (e.marked) {
        const badge = (g.userData.huntBadge = group(g));
        mesh(badge, gem, "#522740", 0, 2.64, 0, 1, 1.4, 1);
        mesh(badge, gem, "#ffdf59", 0, 2.71, 0.16, 0.84, 1.22, 0.89);
        ring(badge, "#ffdf59", 0, 0.16, 0, 1.26, 0.08);
      }
      h *= 1.14;
    }
    g.scale.setScalar(h);
    if (e.type === 3) return bossModel(g, e.lane);
    if (e.type === CHARGER) {
      // A low, broad silhouette with two sweeping ivory tusks.
      ball(g, 0x833127, 0, 0.58, -0.08, 1.58, 1.1, 1.72);
      ball(g, iron, 0, 0.92, 0.31, 1.32, 0.87, 1.16);
      box(g, 0x442032, 0, 0.84, 0.83, 1, 0.31, 0.26);
      box(g, gold, 0, 1.06, 0.59, 0.19, 0.6, 0.85).rotation.x = -0.3;
      for (const side of [-1, 1]) {
        box(
          g,
          RUSH_COLOR,
          side * 0.29,
          0.84,
          0.98,
          0.31,
          0.11,
          0.06,
        ).rotation.z = side * 0.21;
        cyl(g, cream, side * 0.58, 0.79, 0.99, 0.35, 1.13, 0.04, 6).rotation.x =
          0.98;
        ball(g, c, side * 0.65, 0.74, -0.15, 0.71, 0.94, 1.06);
        for (const z of [-0.46, 0.43]) {
          const foot = ball(g, iron, side * 0.42, 0.22, z, 0.48);
          foot.userData = { side: side * Math.sign(z), rest: z };
          (g.userData.feet ??= []).push(foot);
        }
        box(g, RUSH_COLOR, side * 0.67, 1.15, -0.12, 0.13, 0.14, 0.53);
      }
      return;
    }
    if (e.type === HEXER) {
      // Floating hood and a hollow diamond staff.
      cyl(g, c, 0, 0.66, 0, 1.48, 1.11, 0.52, 7);
      cyl(g, 0x452356, 0, 0.24, 0, 1.54, 0.26, 0.91, 7);
      ball(g, c, 0, 1.37, 0, 1.21, 1.21, 1.06);
      ball(g, 0x251635, 0, 1.32, 0.31, 0.9, 0.85, 0.62);
      mesh(g, gem, HEX_COLOR, 0, 1.4, 0.64, 0.49, 0.24, 0.19);
      mesh(g, gem, gold, 0, 0.89, 0.59, 0.33, 0.42, 0.19);
      const wand = (g.userData.wand = group(g, -0.8, 0.96, 0));
      cyl(wand, gold, 0, 0, 0, 0.105, 1.47);
      for (const side of [-1, 1]) {
        ball(g, 0x50234c, side * 0.69, 0.94, 0.06, 0.42);
        for (const sign of [-1, 1])
          box(
            wand,
            HEX_COLOR,
            side * 0.18,
            0.91 + sign * 0.18,
            0,
            0.11,
            0.59,
            0.12,
          ).rotation.z = sign * side * 0.78;
      }
      return;
    }
    if (e.type === HERALD) {
      cyl(g, wood, -0.61, 1.27, 0, 0.12, 2.54);
      const flag = (g.userData.flag = group(g, -0.61, 2.01, 0));
      box(flag, 0xb8272b, -0.42, 0, 0, 0.86, 0.84, 0.1);
      box(flag, gold, -0.42, 0.42, 0, 1, 0.12, 0.16);
      mesh(flag, gem, "#ffe675", -0.42, 0, 0, 0.44, 0.63, 0.26);
      for (const side of [-1, 1])
        mesh(flag, gem, gold, -0.42 + side * 0.21, -0.4, 0, 0.42, 0.57, 0.11);
    }
    ball(g, c, 0, 0.69, 0, 1.15, 1.19, 1.03);
    ball(g, 0x23172e, 0, 0.78, 0.31, 0.96, 0.76, 0.69);
    for (let k of [-1, 1]) {
      box(g, "#ffda48", k * 0.2, 0.85, 0.619, 0.23, 0.13, 0.07).rotation.z =
        k * 0.3;
      cyl(
        g,
        e.type > 1 ? gold : cream,
        k * 0.38,
        1.19,
        0,
        0.32,
        0.62,
        0,
        4,
      ).rotation.z = -k * 0.53;
      const hand = ball(g, c, k * 0.51, 0.53, 0.25, 0.39);
      hand.userData.side = k;
      (g.userData.hands ??= []).push(hand);
      if (e.type !== 6) {
        const foot = ball(g, iron, k * 0.25, 0.18, 0, 0.4, 0.36, 0.55);
        foot.userData = { side: k, rest: 0 };
        (g.userData.feet ??= []).push(foot);
      }
    }
    if (e.type === 7) {
      g.userData.wings = [];
      for (const k of [-1, 1]) {
        const wing = group(g, 0.35 * k, 1, -0.15);
        g.userData.wings.push(wing);
        box(wing, c, 0.61 * k, 0, 0, 1.33, 0.16, 0.68).rotation.y = -k * 0.42;
        box(wing, iron, 1.23 * k, 0, -0.31, 0.71, 0.1, 0.33).rotation.y =
          k * 0.62;
      }
    }
    if (e.type === 5) {
      cyl(g, wood, 0.64, 1, 0.14, 0.11, 1.44);
      ball(g, "#83ffae", 0.64, 1.8, 0.14, 0.41);
    }
    if (e.type === 6) ring(g, "#aadeff", 0, 0.26, 0, 0.69, 0.1);
    if (e.type === 4) ball(g, 0xf97435, 0, 1.13, -0.44, 0.79);
    if (e.type === 8)
      cyl(g, dark, 0, 1.39, 0.4, 0.55, 1.55, 0.72).rotation.x = 1.12;
    if (e.type === 2) {
      // The two bright shoulder plates and shield disappear on the first
      // tower hit or wall strike. The bare Brute keeps its normal horns.
      const shell = (g.userData.shell = group(g));
      for (const side of [-1, 1]) {
        box(
          shell,
          0x2753ac,
          side * 0.64,
          0.8,
          0.04,
          0.54,
          0.72,
          0.82,
        ).rotation.z = -side * 0.26;
        box(
          shell,
          "#96efff",
          side * 0.7,
          1.14,
          0.05,
          0.44,
          0.095,
          0.76,
        ).rotation.z = -side * 0.26;
      }
      cyl(shell, 0x204585, 0, 1.31, 0, 1.24, 0.48, 0.82, 6);
      cyl(shell, "#9bebff", 0, 1.58, 0, 1.08, 0.12, 1, 6);
      cyl(shell, 0x2866bf, 0, 1.66, 0, 0.85, 0.12, 1, 6);
      mesh(shell, gem, "#f1ffff", 0, 1.74, 0, 0.42, 0.26, 0.61);
    }
    if (e.type === 8) {
      box(g, iron, 0, 1.21, 0, 1.08, 0.28, 0.97);
      cyl(g, gold, 0, 1.5, 0, 0.44, 0.66, 0);
    }
  }

  function skeleton(g, glow) {
    box(g, iron, 0, 0, 0, 0.35, 0.49, 0.29);
    box(g, cream, 0, 0.4, 0, 0.6, 0.48, 0.47);
    box(g, cream, 0, 0.14, 0, 0.34, 0.14, 0.32);
    for (const side of [-1, 1]) {
      box(g, glow, side * 0.14, 0.43, 0.245, 0.13, 0.12, 0.04);
      box(g, cream, side * 0.26, 0, 0.03, 0.13, 0.38, 0.16).rotation.x = -0.56;
      box(g, cream, side * 0.13, -0.39, 0, 0.13, 0.32, 0.14);
    }
    box(g, gold, 0, -0.19, 0, 0.45, 0.08, 0.36);
    ring(g, glow, 0, -0.52, 0, 0.36, 0.025);
  }
  function specialDefense(g, b) {
    const k = b.type,
      accent = towers[k].tint;
    const glow = "#" + accent.toString(16);
    cyl(g, iron, 0, 0.15, 0, 1.84, 0.27, 1, 10);
    cyl(g, stone, 0, 0.3, 0, 1.67, 0.14, 1, 10);
    ring(g, glow, 0, 0.38, 0, 0.78, 0.065);
    for (let j = 1; j < b.level; j++) {
      box(g, gold, (j - b.level / 2) * 0.3, 0.28, 0.83, 0.19, 0.18, 0.09);
    }

    if (k === 21 || k === 25) {
      cyl(g, 0x393651, 0, 0.89, 0, 1, 1.13, 0.68, 6);
      cyl(g, gold, 0, 1.44, 0, 1, 0.14, 1, 6);
      mesh(g, gem, glow, 0, 1.94, 0, 0.77, 1, 0.77);
      for (const side of [-1, 1]) {
        box(g, stone, side * 0.61, 1, 0, 0.32, 1.3, 0.43);
        cyl(g, gold, side * 0.61, 1.88, 0, 0.41, 0.63, 0, 5);
      }
      if (k === 25) {
        const king = group(g, 0, 2.31, 0);
        skeleton(king, glow);
        ring(king, gold, 0, 0.77, 0, 0.42, 0.09);
        ring(king, glow, 0, 0.04, 0, 0.86, 0.04);
      }
      return;
    }
    if (k === 22) {
      box(g, stone, 0, 1, 0, 1.26, 1.2, 1.04);
      box(g, iron, 0, 1.74, 0, 0.85, 0.69, 0.78);
      mesh(g, gem, glow, 0, 1, 0.57, 0.41, 0.72, 0.28);
      for (const side of [-1, 1]) {
        box(g, stone, side * 0.86, 1.04, 0.12, 0.51, 1.34, 0.94).rotation.z =
          side * 0.14;
        box(g, gold, side * 0.87, 0.8, 0.14, 0.6, 0.17, 1);
        box(g, glow, side * 0.18, 1.82, 0.4, 0.25, 0.13, 0.09);
      }
      return;
    }
    if (k === 23 || k === 24) {
      box(g, stone, 0, 0.74, 0, 0.83, 0.87, 0.48);
      box(g, glow, 0, 0.79, 0.25, 0.17, 0.58, 0.05);
      const pet = (g.userData.pet = group(g, 0, 1.92, 0));
      if (k === 24) skeleton(pet, "#32cfff");
      else {
        ball(pet, glow, 0, 0, 0, 0.67, 0.85, 0.67);
        mesh(pet, gem, gold, 0, -0.42, 0, 0.36, 0.57, 0.36);
        pet.userData.wings = [-1, 1].map((side) => {
          const wing = group(pet, side * 0.25, 0, 0);
          mesh(wing, gem, "#aaffff", side * 0.33, 0.08, 0, 0.86, 0.25, 0.41);
          return wing;
        });
      }
      return;
    }
    if (k >= 26) {
      const height = k === 29 ? 0.53 : k === 30 ? 1.67 : 1;
      cyl(g, iron, 0, 0.39 + height / 2, 0, 1.19, height, 0.96);
      for (const y of [0.47, 0.29 + height]) cyl(g, gold, 0, y, 0, 1.24, 0.13);
      if (k === 29) {
        cyl(g, glow, 0, 0.41 + height, 0, 1.07, 0.1);
        for (const side of [-1, 1])
          ball(g, glow, side * 0.48, 0.94, side * 0.23, 0.29);
      } else if (k === 28) {
        for (const side of [-1, 1]) {
          cyl(g, wood, side * 0.38, 1.68, 0, 0.45, 0.89);
          cyl(g, glow, side * 0.38, 2.16, 0, 0.32, 0.42, 0);
        }
      } else if (k === 30) {
        for (let j = 0; j < 4; j++) {
          const pipe = group(g);
          pipe.rotation.y = (Math.PI * j) / 2;
          box(pipe, gold, 0, 1.57, 0.65, 0.28, 1.64, 0.24);
          box(pipe, glow, 0, 1.56, 0.78, 0.13, 1.12, 0.07);
        }
        mesh(g, gem, glow, 0, 2.51, 0, 1, 1.42, 1);
        ring(g, gold, 0, 2.46, 0, 0.75, 0.07);
      } else {
        ball(g, glow, 0, 1.66, 0, 1, 1.1, 1);
        cyl(g, iron, 0, 2.17, 0, 0.44, 0.42);
        cyl(g, gold, 0, 2.39, 0, 0.53, 0.14);
        if (k === 26)
          cyl(g, wood, 0, 1.63, 0.69, 0.47, 0.84).rotation.x = Math.PI / 2;
        else
          for (const side of [-1, 1])
            cyl(g, glow, side * 0.61, 1.55, 0, 0.25, 0.73);
      }
      return;
    }
    if (k === 13) {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          cyl(
            g,
            j === 0 ? gold : cream,
            i * 0.42,
            0.69,
            j * 0.42,
            0.31,
            0.68,
            0,
            4,
          );
        }
    } else if (k === 14) {
      cyl(g, wood, 0, 0.94, 0, 0.46, 1.26);
      cyl(g, gold, 0, 1.25, 0, 0.54, 0.18);
      cyl(g, wood, 0, 1.57, 0, 1.18, 0.36, 1.28);
      cyl(g, cream, 0, 1.77, 0, 1.2, 0.07);
      const bird = (g.userData.pet = group(g, 0, 2.15, 0));
      bird.userData.wings = [];
      ball(bird, 0xa04625, 0, 0, 0, 0.58, 0.56, 1.15);
      ball(bird, cream, 0, 0.2, 0.38, 0.52);
      cyl(bird, gold, 0, 0.17, 0.69, 0.27, 0.35, 0, 4).rotation.x = Math.PI / 2;
      for (const side of [-1, 1]) {
        const wing = group(bird, side * 0.18, 0.08, 0);
        bird.userData.wings.push(wing);
        mesh(
          wing,
          gem,
          accent,
          side * 0.57,
          0,
          0,
          1.48,
          0.25,
          0.94,
        ).rotation.y = side * 0.24;
        for (let j = 0; j < 3; j++)
          box(
            wing,
            0x773321,
            side * (0.5 + 0.25 * j),
            0,
            -0.32 - j * 0.06,
            0.22,
            0.09,
            0.55,
          ).rotation.y = side * 0.1;
      }
    } else if (k === 15) {
      cyl(g, wood, 0, 1, 0, 0.21, 1.6);
      box(g, wood, 0, 1.32, 0, 1.8, 0.18, 0.19);
      ball(g, 0xeab255, 0, 1.84, 0, 0.87);
      cyl(g, 0x872933, 0, 1.65, 0, 0.9, 0.18);
      cyl(g, 0xe04b32, 0, 2.23, 0, 1.15, 0.32, 0.45);
      for (const side of [-1, 1]) {
        box(g, iron, side * 0.15, 1.94, 0.36, 0.13, 0.12, 0.08);
        box(g, accent, side * 0.72, 1.05, 0, 0.31, 0.65, 0.28).rotation.z =
          -side * 0.2;
      }
    } else if (k === 16) {
      box(g, wood, 0, 0.61, 0, 1.53, 0.47, 1.8);
      for (const side of [-1, 1]) {
        box(g, gold, side * 0.57, 1.03, 0, 0.21, 1.06, 0.33);
        for (const j of [-1, 1])
          cyl(
            g,
            iron,
            side * 0.79,
            0.59,
            j * 0.53,
            0.66,
            0.23,
            1,
            8,
          ).rotation.z = Math.PI / 2;
      }
      const thrower = (g.userData.thrower = group(g, 0, 1.41, 0));
      box(thrower, wood, 0, 0, 0, 0.4, 2.18, 0.38).rotation.x = -0.64;
      cyl(thrower, gold, 0, 0.75, -0.57, 0.68, 0.35, 1.5);
      ball(thrower, accent, 0, 1.08, -0.58, 0.79);
    } else if (k === 17) {
      ball(g, 0x241044, 0, 1.05, 0, 1.3);
      const vortex = (g.userData.rotor = group(g, 0, 1.05, 0));
      ring(vortex, glow, 0, 0, 0, 1.07, 0.11).rotation.x += 0.5;
      ring(vortex, "#ecbdff", 0, 0, 0, 0.91, 0.065).rotation.x -= 0.5;
      for (let i = 0; i < 4; i++)
        mesh(
          vortex,
          gem,
          accent,
          Math.cos((i * Math.PI) / 2) * 0.94,
          0.09,
          Math.sin((i * Math.PI) / 2) * 0.94,
          0.29,
          0.57,
          0.29,
        );
    } else if (k === 18) {
      cyl(g, dark, 0, 0.96, 0, 1.31, 1.19, 0.65, 5);
      cyl(g, gold, 0, 1.48, 0, 1.18, 0.17);
      mesh(g, gem, accent, 0, 2.28, 0, 1.12, 1.82, 1.12);
      ring(g, "#ffe4ff", 0, 2.24, 0, 0.74, 0.065).rotation.x += 0.48;
      for (const side of [-1, 1])
        mesh(g, gem, 0xa85bff, side * 0.62, 2, 0, 0.47, 0.95, 0.47);
    } else if (k === 19) {
      cyl(g, 0x355439, 0, 0.48, 0, 1.55, 0.32);
      for (let i = 0; i < 7; i++) {
        const leaf = group(g);
        leaf.rotation.y = (2 * Math.PI * i) / 7;
        mesh(
          leaf,
          gem,
          i % 2 ? accent : 0x3ca95a,
          0.5,
          0.83,
          0,
          0.49,
          1.44,
          0.74,
        ).rotation.z = -0.64;
        cyl(leaf, cream, 0.56, 1.11, 0, 0.18, 0.66, 0, 4);
      }
      ball(g, 0xe95381, 0, 1.12, 0, 0.68);
    } else if (k === 20) {
      cyl(g, wood, 0, 0.92, 0, 1.17, 1.18, 0.48, 6);
      for (const side of [-1, 1]) {
        box(g, 0x268475, side * 0.54, 1.19, 0, 0.31, 1.39, 0.33).rotation.z =
          -side * 0.46;
        ball(g, accent, side * 0.86, 1.79, 0, 0.38);
      }
      const spirit = (g.userData.pet = group(g, 0, 2.02, 0));
      mesh(spirit, gem, 0x1bbea2, 0, 0, 0, 1.27, 1.7, 1.24);
      ball(spirit, accent, 0, 0.3, 0, 1);
      box(spirit, 0x143445, 0, 0.35, 0.4, 0.76, 0.3, 0.12);
      for (const side of [-1, 1]) {
        box(spirit, "#eaffd9", side * 0.17, 0.35, 0.48, 0.13, 0.13, 0.08);
        mesh(spirit, gem, gold, side * 0.63, 0, 0, 0.46, 0.9, 0.83);
      }
      ring(spirit, "#ffdf74", 0, 0.95, 0, 0.54, 0.14);
    }
  }
  function build(g, b) {
    // Rank bands persist after the short upgrade animation ends.
    if (b.level >= 2) {
      const low = [13, 19, 29].includes(b.type);
      const rim = b.level === 5 ? 0xffc947 : 0xbfcfe1;
      // Front-facing rank studs, then a fluted parapet on veteran towers.
      const enamel = [0x70b4e5, 0xff7324, 0x2edadf, 0xdf71ff][b.branch || 0];
      for (let j = 0; j < b.level; j++) {
        const a = (j - (b.level - 1) / 2) * 0.39;
        mesh(
          g,
          gem,
          rim,
          Math.sin(a) * 1.04,
          0.33,
          Math.cos(a) * 1.04,
          0.29,
          0.31,
          0.29,
        );
      }
      if (b.level >= 3 && !low) {
        for (let j = 0; j < 6; j++) {
          const a = (Math.PI / 3) * j + Math.PI / 6;
          const x = Math.sin(a),
            z = Math.cos(a),
            h = 0.57 + 0.22 * (b.level - 3);
          box(
            g,
            iron,
            0.85 * x,
            h / 2 + 0.17,
            0.85 * z,
            0.27,
            h,
            0.24,
          ).rotation.y = a;
          box(
            g,
            rim,
            0.85 * x,
            h + 0.17,
            0.85 * z,
            0.32,
            0.12,
            0.27,
          ).rotation.y = a;
          mesh(
            g,
            gem,
            enamel,
            0.98 * x,
            h * 0.58 + 0.17,
            0.98 * z,
            0.22,
            h * 0.7,
            0.22,
          );
        }
      }
      cyl(g, iron, 0, 0.13, 0, 2.12, 0.15, 0.92, 8);
      ring(g, rim, 0, 0.22, 0, 1.03, 0.086);
      if (b.level >= 4) {
        for (const side of [-1, 1]) {
          const x = side * 0.75;
          box(g, rim, x, low ? 0.23 : 0.57, -0.51, 0.23, low ? 0.24 : 1, 0.27);
          if (b.level === 5)
            mesh(
              g,
              gem,
              "#fff0ae",
              x,
              low ? 0.41 : 1.22,
              -0.51,
              0.37,
              0.48,
              0.37,
            );
        }
      }
    }
    // Make the path legible from above, even when neighboring towers share a model.
    if (b.branch === 1) {
      for (const side of [-1, 1]) {
        const x = side * 0.87;
        const spike = mesh(g, gem, "#ff994e", x, 0.62, 0, 0.36, 0.92, 0.39);
        spike.rotation.z = -side * 0.4;
      }
    } else if (b.branch === 2) {
      ring(g, "#63d7df", 0, 0.25, 0, 1.02, 0.055);
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2;
        mesh(
          g,
          gem,
          "#b6ffff",
          Math.sin(a),
          0.32,
          Math.cos(a),
          0.23,
          0.43,
          0.23,
        );
      }
    } else if (b.branch === 3) {
      const color =
        towers[b.type].tint ??
        [
          0xffb347, 0xff6230, 0x48caff, 0xa4eba8, 0x77bcff, 0xffc555, 0xffbf86,
          0xd682ff, 0xff6133, 0x975cff, 0x75ffc7, 0x55ee94, 0x7bf1ff,
        ][b.type];
      ring(g, gold, 0, 0.41, 0, 0.97, 0.05);
      for (let j = 0; j < 3; j++) {
        const angle = (j * Math.PI * 2) / 3;
        const x = Math.sin(angle) * 0.94,
          z = Math.cos(angle) * 0.94;
        cyl(g, gold, x, 0.6, z, 0.16, 0.48, 1, 5);
        mesh(g, gem, color, x, 0.99, z, 0.32, 0.6, 0.32);
      }
    }
    if (b.type >= 13) return specialDefense(g, b);
    let c = [
      0xf6b531,
      0xeb4419,
      0x37cdff,
      wood,
      gold,
      stone,
      wood,
      0xb37af4,
      0xff5636,
      0x8057ff,
      0x6dffc4,
      0x4ee577,
      0x56cefa,
    ][b.type];
    if ([3, 6].includes(b.type)) {
      for (let i = -1; i <= 1; i++) {
        box(g, wood, i * 0.55, 0.59, 0, 0.53, 1.2, 0.7);
        cyl(g, stone, i * 0.55, 1.48, 0, 0.7, 0.61, 0, 4);
      }
      box(g, iron, 0, 0.75, 0, 1.88, 0.33, 0.81);
    } else {
      cyl(g, dark, 0, 0.17, 0, 1.76, 0.35);
      cyl(g, stone, 0, 0.68, 0, 1.43, 1, 0.76);
      cyl(g, iron, 0, 1.21, 0, 1.68, 0.36);
      cyl(g, gold, 0, 1.42, 0, 1.56, 0.11);
      const crown = (g.userData.crown = group(g));
      mesh(crown, gem, c, 0, 1.97, 0, 1.18, 1.49, 1.18);
      if ([0, 4].includes(b.type))
        for (let k of [-1, 1])
          box(crown, wood, k * 0.5, 1.69, 0.22, 0.93, 0.23, 0.24).rotation.y =
            k * 0.57;
      if ([1, 8].includes(b.type))
        cyl(crown, iron, 0, 1.86, 0.51, 0.78, 1.22, 1.15).rotation.x = 1.19;
      if ([2, 9, 12].includes(b.type))
        ring(crown, "#cfffff", 0, 1.9, 0, 0.85, 0.09);
    }
    if (b.type === 5) {
      const rotor = group(g, 0, 1.85, 0);
      g.userData.rotor = rotor;
      for (const a of [0, Math.PI / 2])
        box(rotor, cream, 0, 0, 0, 2.91, 0.16, 0.31).rotation.y = a;
    }
    if (b.type === 6) box(g, gold, 0, 1, 0, 2, 0.13, 0.93);
    if (b.type === 11)
      for (const k of [-1, 1]) ball(g, 0x4ed688, k * 0.5, 1.86, 0, 0.68);
    for (let i = 1; i < b.level; i++)
      cyl(g, gold, 0, 0.31 + i * 0.25, 0, 1.62, 0.11);
  }

  const weather = new T.BufferGeometry();
  const dust = Float32Array.from({ length: 450 }, (_, i) =>
    i % 3 === 1
      ? rand() * 8
      : (rand() - 0.5) * (i % 3 === 0 ? W * 2 : D * 2 - 2),
  );
  weather.setAttribute("position", new T.BufferAttribute(dust, 3));
  const motes = new T.Points(
    weather,
    new T.PointsMaterial({
      size: mapId === 2 ? 0.11 : 0.072,
      color: [
        0xffcf68, 0xc791ff, 0xffffff, 0x87fffc, 0xe8faff, 0xff7047, 0xffec75,
        0xdc98ff,
      ][mapId],
      transparent: true,
      opacity: 0.82,
    }),
  );
  scene.add(motes);
  const models = new Map(),
    dying = [],
    particles = battleFX(scene);
  const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let settings,
    shakeEffect,
    lastShake = -Infinity,
    bannerTimer;
  const banner = document.createElement("div");
  banner.className = "arrival";
  banner.setAttribute("role", "status");
  banner.hidden = true;
  labels.append(banner);
  function preferences() {
    settings = motionOptions(
      localStorage.emberMotion,
      systemMotion.matches,
      localStorage.emberShake !== "off",
    );
    labels.classList.toggle("quiet", settings.reduced);
    if (!settings.shake) shakeEffect?.cancel();
    particles.configure(settings.reduced, +localStorage.graphics === 1);
  }
  systemMotion.addEventListener("change", preferences);
  preferences();
  function shake(force) {
    const now = performance.now();
    if (!settings.shake || now - lastShake < 240 || document.hidden) return;
    lastShake = now;
    shakeEffect?.cancel();
    shakeEffect = canvas.animate(
      [
        { transform: "translate(0,0)" },
        { transform: "translate(" + force + "px,-2px)" },
        { transform: "translate(" + -force * 0.8 + "px,1px)" },
        { transform: "translate(1px,0)" },
        { transform: "none" },
      ],
      { duration: 160 },
    );
  }
  function encounter(o, m, time) {
    const change = bossTransition(m.stage, o.stage);
    m.stage = o.stage;
    if (!change) return;
    const first = change === "arrival";
    m.arrived = first ? time : m.arrived;
    particles.emit(
      change,
      {
        x: o.x,
        z: o.z,
        r: 3,
        color: [
          0xffbf67, 0xc98bff, 0x78f4ff, 0x41ffe9, 0xc8daff, 0xff633e, 0xfcdf58,
          0xd992ff,
        ][mapId],
      },
      time,
    );
    const side = ward
      ? (biome.sites.find(
          (site) => site.point === biome.goals[o.route ?? o.lane],
        )?.name ?? "Crystal") + " · "
      : "";
    return {
      change,
      title: side + (first ? "Boss incoming" : "Phase " + o.stage),
    };
  }
  function announce(notices) {
    const simultaneous =
      notices.length > 1 && notices.every((n) => n.change === "arrival");
    const title = simultaneous
      ? "Both bosses incoming"
      : notices.map((n) => n.title).join(" / ");
    banner.innerHTML = `<span>${title}</span><strong>${biome.boss}</strong>`;
    // Restart the entrance even when another phase began less than two seconds ago.
    banner.hidden = false;
    for (const animation of banner.getAnimations()) animation.currentTime = 0;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      banner.hidden = true;
    }, 1850);
    sound(notices[0].change);
    shake(3);
  }
  const lastReaction = new Map();
  function fx(f, s) {
    f = {
      ...f,
      y: f.upper ? bridgeHeight(biome, f.x, f.z) : floorHeight(biome, f.x, f.z),
      ty:
        f.tx == null
          ? 0
          : f.targetUpper
            ? bridgeHeight(biome, f.tx, f.tz)
            : floorHeight(biome, f.tx, f.tz),
    };
    const cue = combatCue(f, s),
      time = performance.now();
    const { source, kind } = cue,
      m = models.get(source);
    if (m) {
      if (kind === "ultimate") m.cast = time;
      else m.fired = time;
    }
    if (kind !== "damage") sound(kind, { ...cue, x: f.x, z: f.z });
    if (f.num) {
      const reaction = reactions.get(f.color);
      const announceCombo =
        reaction && time - (lastReaction.get(f.color) ?? -Infinity) > 740;
      if (announceCombo) {
        lastReaction.set(f.color, time);
        particles.emit("reaction", { ...f, r: 1.42 }, time);
      }
      if (kind === "critical") particles.emit(kind, f, time);
      if (labels.childElementCount >= (settings.reduced ? 10 : 28)) return;
      const at = new T.Vector3(f.x, 1.72 + f.y, f.z).project(camera);
      const el = document.createElement("b");
      el.style.cssText =
        "color:#" +
        f.color.toString(16).padStart(6, "0") +
        ";left:" +
        (at.x + 1) * 50 +
        "%;top:" +
        (1 - at.y) * 50 +
        "%";
      if (kind === "critical") el.className = "criticalHit";
      el.textContent = announceCombo ? reaction + "  ·  " + f.num : f.num;
      if (announceCombo) el.className = "reaction";
      labels.append(el);
      el.onanimationend = () => el.remove();
      return;
    }
    if (kind === "ultimate" || kind === "impact")
      shake(kind === "impact" ? 2 : 2.5);
    // A Warden swing supplies a targeting line and a sweep in the same tick.
    if (kind === "sweep" && f.tx != null && s.phase === "Battle") return;
    const angle =
      f.tx != null
        ? Math.atan2(f.tx - f.x, f.tz - f.z)
        : (s.players.find((p) => "p" + p.id === source)?.angle ?? 0);
    particles.emit(kind, f, time, angle, cue.tower >= 0);
  }
  let warned = false;
  function clearCombat() {
    warned = false;
    lastReaction.clear();
    particles.clear();
    for (const m of models.values()) scene.remove(m.g);
    models.clear();
    for (const m of dying) scene.remove(m.g);
    dying.length = 0;
    clearTimeout(bannerTimer);
    banner.hidden = true;
    labels.replaceChildren(banner);
    shakeEffect?.cancel();
  }
  function strike(body, o, attack, cast, currentTime) {
    const grip = body.userData.grip;
    const windup = Math.sin(attack * Math.PI);
    const lift = cast * 1.15;
    const flutter = settings.reduced ? 0 : Math.sin(currentTime * 0.009 + o.id);
    body.userData.mantle.rotation.set(
      0.38 +
        (o.moving && !settings.reduced ? 0.55 : 0) +
        flutter * 0.09 +
        cast * 0.34,
      flutter * 0.12,
      windup * 0.22,
    );
    const pose = [
      [-0.65 * attack, 0.32 * windup, 0.23 * attack],
      [0.78 * windup, -1.85 * attack + 0.7 * windup, -0.67 * windup],
      [0.87 * attack, -0.2 * attack, -0.42 * windup],
      [-0.32 * attack, 0.4 * attack, 0.65 * windup],
      [0.69 * attack, -0.33 * windup, 0.45 * windup],
      [-1.3 * attack + 0.86 * windup, 0.34 * attack, -0.26 * windup],
    ][o.hero];
    grip.rotation.set(pose[0] - lift, pose[1], pose[2] - lift * 0.36);
    for (const joint of body.userData.joints) {
      const stride =
        o.moving && !settings.reduced
          ? 0.67 * joint.userData.sign * Math.sin(currentTime * 0.016)
          : 0;
      if (!joint.userData.arm) {
        joint.rotation.x = stride;
        continue;
      }
      const right = joint.userData.sign === -1;
      joint.rotation.x =
        stride * (1 - attack) + (right ? pose[0] : -0.7 * windup) - lift;
      joint.rotation.y = right ? pose[1] : 0;
      joint.rotation.z = right ? pose[2] - lift * 0.36 : lift * 0.45;
    }
    body.rotation.y +=
      o.hero === 1 ? -0.68 * attack + 0.38 * windup : 0.19 * windup;
    body.position.y += cast * 0.21;
  }
  let guide = group(scene),
    preview,
    previewType,
    blind = ring(guide, "#ff886a", 0, 0.12, 0, CATAPULT_MIN_RANGE, 0.035),
    range = ring(guide, "#fcf5aa", 0, 0.1, 0, 1, 0.009);
  const trails = routeView(biome, scene, shapes, materials);
  let routeFocus = ALL;
  // One dynamic batch marks ground coverage. Amber Xs indicate terrain
  // shadow, while a mint strip traces every targetable part of the road.
  const samples = [];
  const coveragePaths = biome.diversion
    ? [...paths, biome.diversion.spur]
    : paths;
  for (const [lane, path] of coveragePaths.entries())
    for (let j = 1; j < path.length; j++) {
      const [x, z] = path[j - 1],
        dx = path[j][0] - x,
        dz = path[j][1] - z;
      const len = Math.hypot(dx, dz),
        n = Math.ceil(len / 0.54);
      for (let k = 0.5; k < n; k++)
        samples.push({
          lane,
          x: x + (dx * k) / n,
          z: z + (dz * k) / n,
          angle: Math.atan2(dx, dz),
          len: len / n,
        });
    }
  const overlayMat = new T.MeshBasicMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    opacity: 0.88,
  });
  materials.set("coverage", overlayMat);
  const overlay = new T.InstancedMesh(cube, overlayMat, 2 * samples.length);
  const mark = new T.Object3D(),
    tint = new T.Color();
  overlay.renderOrder = 5;
  overlay.frustumCulled = false;
  overlay.count = 0;
  scene.add(overlay);
  function showCoverage(target, k, r, heading) {
    overlay.count = 0;
    if (k === 3) return;
    for (const p of samples) {
      const dx = p.x - target.x,
        dz = p.z - target.z,
        d = Math.hypot(dx, dz);
      if (
        d >= r ||
        ((isTrap(k) || isBarrier(k) || k === 5) &&
          separateLevels(biome, target, p)) ||
        (k === 16 && d < CATAPULT_MIN_RANGE) ||
        (k === 4 && Math.cos(Math.atan2(dx, dz) - heading) <= BALLISTA_CONE_COS)
      )
        continue;
      const blocked = directFire(k) && !clearShot(biome, target, p);
      mark.position.set(p.x, roadHeight(biome, p) + 0.18, p.z);
      mark.scale.set(
        blocked ? 0.088 : 0.2,
        0.024,
        blocked ? 0.42 : p.len * 0.78,
      );
      tint.setHex(blocked ? 0xff5236 : 0x50ffda);
      for (let i = 0; i <= (blocked ? 1 : 0); i++) {
        mark.rotation.y = p.angle + (blocked ? (i ? -0.78 : 0.78) : 0);
        mark.updateMatrix();
        overlay.setMatrixAt(overlay.count, mark.matrix);
        overlay.setColorAt(overlay.count++, tint);
      }
    }
    overlay.instanceMatrix.needsUpdate = true;
    if (overlay.instanceColor) overlay.instanceColor.needsUpdate = true;
  }
  const practice = biome.dummy ?? dummy;
  const targetDummy = group(scene, practice.x, 0, practice.z);
  cyl(targetDummy, wood, 0, 0.6, 0, 0.28, 1.2);
  for (let j = 0; j < 3; j++)
    cyl(
      targetDummy,
      j === 1 ? cream : 0xbd3829,
      0,
      1.15 + j * 0.04,
      0.03 * j,
      1.2 - j * 0.4,
      0.18,
      1,
      16,
    ).rotation.x = 0.57;
  const shore = biome.outline.filter(([, z]) => z > 3);
  const [west, east] = coast(biome, 3);
  const flood = new T.ShapeGeometry(
    new T.Shape(
      [[west, 3], ...shore, [east, 3]].map(([x, z]) => new T.Vector2(x, -z)),
    ),
  );
  shapes.set("flood", flood);
  const tide = mesh(scene, flood, 0x30bed0, 0, 0.077, 0, 1, 1, 1);
  tide.rotation.x = -Math.PI / 2;
  tide.material = tide.material.clone();
  tide.material.transparent = true;
  tide.material.opacity = 0.52;
  const marks = [],
    arc = group(guide);
  for (let k of [-1, 1]) {
    const beam = group(arc);
    beam.rotation.y = k * Math.acos(BALLISTA_CONE_COS);
    box(beam, "#ffe592", 0, 0.14, 0.5, 0.012, 0.04, 1);
  }
  const huntLine = ring(scene, "#ffd668", 0, 0.115, 0, huntRadius, 0.016);
  const lockOn = group(scene);
  ring(lockOn, "#191d39", 0, 0.18, 0, 1, 0.16);
  ring(lockOn, "#64fff6", 0, 0.19, 0, 0.96, 0.09);
  for (let i = 0; i < 4; i++) {
    const corner = group(lockOn);
    corner.rotation.y = (i * Math.PI) / 2;
    box(corner, "#fff4a2", 0, 0.2, 1, 0.11, 0.06, 0.34);
  }
  // Keep the outline fixed at the simulation radius. The four jewels count
  // down even with reduced motion enabled, or when a peer joins mid-cast.
  const fieldModels = new Map();
  function fieldModel(p) {
    const c = fields[p.hero].color,
      r = fieldRadius(p),
      dark = 0x29304d;
    const g = group(scene),
      icon = group(g, 0, 1.8, 0);
    ring(g, c, 0, 0.17, 0, r, 0.012);
    const ticks = Array.from({ length: 4 }, (_, i) =>
      mesh(
        g,
        gem,
        c,
        Math.sin((i * Math.PI) / 2) * r,
        0.32,
        Math.cos((i * Math.PI) / 2) * r,
        0.45,
        0.75,
        0.45,
      ),
    );
    const wings = [];
    switch (p.hero) {
      case 0:
        mesh(icon, gem, 0xc87831, 0, 0, 0, 0.64, 0.6, 1.55);
        ball(icon, "#fff3d1", 0, 0.12, 0.46, 0.53);
        mesh(icon, gem, c, 0, 0, 0.79, 0.25, 0.18, 0.48);
        for (const sign of [-1, 1]) {
          const wing = group(icon, sign * 0.11, 0, 0);
          wings.push(wing);
          mesh(wing, gem, 0xbd6925, 0.62 * sign, 0, -0.08, 1.56, 0.37, 0.99);
          mesh(wing, gem, c, 1.1 * sign, 0.1, -0.25, 1.18, 0.22, 0.58);
        }
        break;
      case 1:
        cyl(icon, 0xb67534, 0, -0.64, 0, 0.13, 2.7);
        box(icon, 0xeeb657, 0, 0.54, 0, 1.64, 0.12, 0.12);
        box(icon, 0x24549f, 0, -0.09, 0, 1.31, 1.16, 0.11);
        mesh(icon, gem, c, 0, -0.1, 0.09, 0.75, 1, 0.25);
        break;
      case 2:
        mesh(icon, gem, 0x673bad, 0, 0, 0, 1.1, 1.6, 1.1);
        for (const sign of [-1, 1])
          ring(icon, c, 0, 0, 0, 1, 0.075).rotation.x += sign * 0.72;
        break;
      case 3:
        for (const sign of [-1, 1]) {
          cyl(icon, c, 0, sign * 0.32, 0, 0.83, 0.65, 0.05).rotation.x =
            sign > 0 ? Math.PI : 0;
          cyl(icon, 0xd59948, 0, sign * 0.72, 0, 1.1, 0.15);
        }
        break;
      case 4:
        cyl(icon, c, 0, 0, 0, 0.8, 1);
        for (const sign of [-1, 1]) {
          cyl(icon, dark, 0, 0.59 * sign, 0, 1.18, 0.32, 0.4).rotation.x =
            sign < 0 ? Math.PI : 0;
          box(icon, dark, 0.31 * sign, 0, 0.24, 0.08, 1, 0.09);
        }
        break;
      case 5:
        for (let i = 0; i < 6; i++) {
          const petal = group(icon);
          petal.rotation.y = (i * Math.PI) / 3;
          mesh(petal, gem, c, 0, 0, 0.56, 0.66, 0.4, 1.2).rotation.x = -0.4;
        }
        ball(icon, "#ffca4d", 0, 0.22, 0, 0.78);
        break;
    }
    return { g, icon, ticks, wings };
  }
  function drawFields(s, time) {
    for (const model of fieldModels.values()) model.g.visible = false;
    for (const p of s.players) {
      if (!p.field) continue;
      const key = p.slot + ":" + p.hero + ":" + fieldRadius(p);
      if (!fieldModels.has(key)) fieldModels.set(key, fieldModel(p));
      const { g, icon, ticks, wings } = fieldModels.get(key);
      g.visible = true;
      g.position.set(
        p.field.x,
        floorHeight(biome, p.field.x, p.field.z),
        p.field.z,
      );
      ticks.forEach((tick, i) => (tick.visible = p.field.remaining > i));
      const t = settings.reduced ? 0 : time / 1000;
      if (p.hero !== 1) icon.position.y = 2 + 0.14 * Math.sin(4 * t);
      if (p.hero === 2) icon.rotation.y = t * 2;
      wings.forEach(
        (wing, i) =>
          (wing.rotation.z = (i ? 1 : -1) * (0.32 + 0.48 * Math.sin(12 * t))),
      );
    }
  }
  function drawThreat(m, o, s) {
    const { g } = m;
    if (o.type === CHARGER) {
      if (!m.rush) {
        m.rush = group(g);
        m.clock = ring(m.rush, RUSH_COLOR, 0, 0.19, 0, 1, 0.075);
        for (const z of [1.8, 2.4])
          for (const side of [-1, 1])
            box(
              m.rush,
              RUSH_COLOR,
              side * 0.36,
              0.17,
              z,
              0.99,
              0.06,
              0.19,
            ).rotation.y = side * 0.63;
      }
      m.rush.visible = !!(o.rushing || o.windup);
      m.rush.rotation.y = o.angle;
      m.clock.scale.setScalar(1.17 + (o.windup || 0) / WINDUP);
      return;
    }
    const target = s.builds.find((b) => b.id === o.hexTarget);
    if (target) {
      if (!m.tether) m.tether = box(g, HEX_COLOR, 0, 0.6, 0, 0.095, 0.095, 1);
      const dx = target.x - o.x,
        dz = target.z - o.z;
      m.tether.position.set(dx / 2, 0.6, dz / 2);
      m.tether.rotation.y = Math.atan2(dx, dz);
      m.tether.scale.z = Math.hypot(dx, dz);
    }
    if (m.tether) m.tether.visible = !!target;
  }

  // Index casts once per frame. Several Hexers can point at the same
  // tower, so show the ring timer for the one that will finish first.
  const hexCasts = new Map();
  function drawHex(m, b, s) {
    const cast = hexCasts.get(b.id);
    if (cast || b.hex) {
      if (!m.hex) {
        m.hex = group(m.g);
        ring(m.hex, HEX_COLOR, 0, 0.17, 0, HEX_RADIUS, 0.044);
        m.protection = ring(
          m.hex,
          CLEANSE_COLOR,
          0,
          0.18,
          0,
          HEX_RADIUS,
          0.067,
        );
        m.timer = ring(m.hex, "#fff5d9", 0, 0.19, 0, 1, 0.035);
        m.lock = group(m.hex, 0, 3.48, 0);
        for (const side of [-1, 1])
          box(m.lock, HEX_COLOR, 0, 0, 0, 1.24, 0.24, 0.26).rotation.z =
            (side * Math.PI) / 4;
        m.lock.rotation.x = -0.93;
      }
      m.protection.visible = guarded(s, b);
      m.lock.visible = !!b.hex;
      m.timer.scale.setScalar(
        0.88 +
          (HEX_RADIUS - 0.88) *
            (cast ? cast.windup / HEX_CAST : b.hex / HEX_DURATION),
      );
    }
    if (m.hex) m.hex.visible = !!(cast || b.hex);
  }
  const rune = group(scene);
  ring(rune, "#ff862e", 0, 0.18, 0, 1.45, 0.094);
  ring(rune, "#ffe38b", 0, 0.19, 0, 1.12, 0.033);
  const sigil = group(rune);
  for (let i = 0; i < 4; i++) {
    const spoke = group(sigil);
    spoke.rotation.y = i * Math.PI * 0.5;
    mesh(spoke, gem, "#ff983d", 0, 0.23, 1.42, 0.45, 0.21, 0.85);
  }
  const countdown = ring(rune, "#ff493c", 0, 0.3, 0, 1, 0.12);
  const signal = group(rune, 0, 1.67, 0);
  signal.rotation.x = -0.9273;
  box(signal, "#512132", 0, 0, 0, 1.04, 1.04, 0.12).rotation.z = Math.PI / 4;
  box(signal, "#ffdf87", 0, 0.15, 0.1, 0.16, 0.49, 0.09);
  box(signal, "#ffdf87", 0, -0.26, 0.1, 0.17, 0.17, 0.09);
  let gateKey = "",
    gatePlan,
    seal;
  function draw(s, id, type, point, selected, online, heading, relocating) {
    renderer.info.reset();
    if (width !== innerWidth || height !== innerHeight) resize();
    let time = performance.now(),
      active = new Set(),
      me = s.players.find((p) => p.id === id);
    if (
      !+localStorage.graphics &&
      width * height * renderer.getPixelRatio() ** 2 > 850000
    ) {
      slowFrames =
        time - previousFrame > 35
          ? slowFrames + 1
          : Math.max(0, slowFrames - 1);
      if (slowFrames > 60) {
        pixelLimit = Math.max(
          720000,
          Math.floor(width * height * renderer.getPixelRatio() ** 2 * 0.7),
        );
        resize();
        slowFrames = 0;
      }
    }
    const dt = Math.min(0.12, Math.max(0.001, (time - previousFrame) / 1000));
    previousFrame = time;
    drawFields(s, time);
    for (const update of motion) update(settings.reduced ? 0 : time, s);
    const nextGateKey = [
      s.wave,
      s.players.length,
      s.night?.stage,
      s.night?.seed,
      s.mode,
      !!s.campaign,
      s.roll,
    ].join("/");
    if (nextGateKey !== gateKey) {
      gateKey = nextGateKey;
      gatePlan = forecast(s);
      seal = siegeRune(s);
    }
    updateWorks?.(s, time, settings.reduced);
    updateDiversion?.(s, gatePlan, dt, settings.reduced);
    const invoker = seal && s.enemies.find((e) => e.rune);
    rune.visible =
      !!seal &&
      (s.phase === "Build" ||
        (s.phase === "Battle" && (s.left >= siegeSlot || !!invoker)));
    if (rune.visible) {
      rune.position.set(seal.x, roadHeight(biome, seal), seal.z);
      signal.visible = type < 0 && !selected && !invoker?.channel;
      sigil.rotation.y = settings.reduced ? 0 : time * 0.001;
      countdown.visible = !!invoker?.channel;
      if (countdown.visible)
        countdown.scale.setScalar(0.3 + (1.2 * invoker.channel) / siegeTime);
    }
    trails(
      gatePlan,
      routeFocus,
      s.phase === "Build" && type < 0 && !selected,
      time,
      settings.reduced,
    );
    if (!settings.reduced) {
      for (let i = 1; i < dust.length; i += 3) {
        const wind = mapId === 2 || mapId === 6 || mapId === 4;
        const drift =
          mapId === 7
            ? Math.cos(time * 0.0017 + i)
            : mapId === 3
              ? 0.18
              : mapId === 5
                ? 1.7
                : wind
                  ? -1.45
                  : 0.74;
        dust[i] = (dust[i] + 8 + dt * drift * (1 + (i % 5) * 0.13)) % 8;
        dust[i - 1] =
          ((dust[i - 1] + W + dt * (mapId === 4 ? 4.8 : wind ? 1.14 : 0.26)) %
            (W * 2)) -
          W;
      }
      weather.attributes.position.needsUpdate = true;
      motes.position.z = Math.sin(time * 0.0008) * 0.56;
    }
    const hunt = huntTarget(s);
    huntLine.visible = !!hunt && !s.hunt;
    if (huntLine.visible)
      huntLine.position.set(hunt.goal.x, 0.115, hunt.goal.z);
    targetDummy.visible = s.phase === "Build";
    tide.visible = mapId === 3 && s.time % 14 > 7;
    // A boss volley sets several markers at once. Announce the closest one once.
    const hazards = s.marks.filter((a) => a.kind !== 2 && a.warning > 0);
    if (hazards.length && !warned && me) {
      const distance = (m) => Math.hypot(m.x - me.x, m.z - me.z);
      const near = hazards.reduce((a, b) =>
        distance(a) < distance(b) ? a : b,
      );
      sound(isBoon(near.kind) ? "boon" : "warning", { x: near.x, z: near.z });
    }
    warned = hazards.length > 0;
    for (const m of marks) m.visible = false;
    s.marks.forEach((a, i) => {
      if (!marks[i]) {
        const m = (marks[i] = group(scene));
        const zone = group(m);
        const boon = isBoon(encounters[mapId].kind);
        ring(zone, encounters[mapId].color, 0, 0.14, 0, 1, 0.073);
        if (mapId === 2)
          ring(zone, "#69ffbf", 0, 0.16, 0, SAFE_EYE / FROST_RADIUS, 0.14);
        if (boon || mapId === 2) {
          const r = boon ? 0.63 : 0.24;
          for (const k of [-1, 1]) {
            box(zone, "#84ffcc", k * r, 0.21, 0, r * 0.39, 0.04, r * 0.12);
            box(zone, "#84ffcc", k * r, 0.21, 0, r * 0.12, 0.04, r * 0.39);
          }
        }
        m.userData = {
          zone,
          red: ring(m, "#ff4433", 0, 0.13, 0, 1, 0.08),
          timer: ring(m, "#ffe383", 0, 0.18, 0, 0.96, 0.04),
          ping: mesh(m, gem, "#fff277", 0, 1.35, 0, 0.36, 0.74, 0.36),
          volley: ring(m, "#db81ff", 0, 0.15, 0, 1, 0.11),
          inner: ring(m, "#f4c2ff", 0, 0.15, 0, 0.85, 0.04),
        };
      }
      const m = marks[i];
      m.visible = true;
      m.position.set(a.x, floorHeight(biome, a.x, a.z), a.z);
      m.scale.set(a.r, 1, a.r);
      const { zone, red, timer, ping, volley, inner } = m.userData;
      zone.visible = a.kind >= CHALLENGE;
      red.visible = a.kind < 2;
      volley.visible = inner.visible = a.kind === 3;
      ping.visible =
        a.kind === 2 &&
        !s.players.some(
          (p) => p.slot === a.slot && p.field?.x === a.x && p.field.z === a.z,
        );
      const end = a.kind === FROST ? SAFE_EYE / a.r : 0.09;
      timer.scale.setScalar(
        a.kind === 2
          ? 0.81 + 0.11 * Math.sin(time * 0.01)
          : end + ((0.92 - end) * a.warning) / castDuration(a.kind),
      );
    });
    heroPosition = followTarget(
      heroPosition,
      me,
      dt,
      online && !settings.reduced && zoom > 1 && !scouting,
    );
    if (zoom > 1 && !scouting) positionCamera();
    crystal.rotation.y = time * 0.001;
    crystal.position.y = 2.55 + 0.16 * Math.sin(time * 0.003);
    portals.forEach((m, i) => {
      const on = gatePlan.gates[i].count > 0;
      const build = s.phase === "Build";
      const active = on && (build || (s.phase === "Battle" && s.left > 0));
      const target = active ? (build ? 0.66 : 1) : 0;
      m.open = settings.reduced
        ? target
        : m.open + (target - m.open) * (1 - Math.exp(-dt * 7));
      const pulse = settings.reduced
        ? 0
        : Math.max(0, 1 - (time - m.last) / 380);
      m.portal.visible = m.pool.visible = m.open > 0.015;
      m.portal.scale.set(0.18 + 0.82 * m.open, 0.54 + 0.46 * m.open, 1);
      m.iris.rotation.z = settings.reduced ? 0 : time * 0.0018;
      m.pool.scale.setScalar(0.74 + m.open * 0.26 + pulse * 0.62);
      m.iris.scale.setScalar(0.9 + 0.16 * pulse);
      m.doors.forEach((leaf, j) => {
        leaf.position.x = (j ? 1 : -1) * (0.72 + 1.42 * m.open);
        leaf.rotation.y = (j ? 1 : -1) * m.open * 0.66;
      });
    });
    hexCasts.clear();
    for (const e of s.enemies)
      if (e.hexTarget) {
        const other = hexCasts.get(e.hexTarget);
        if (!other || e.windup < other.windup) hexCasts.set(e.hexTarget, e);
      }
    if (span) {
      const below = (p) =>
        inCut(biome, p.x, p.z, 0.1) && Math.abs(p.z - biome.bridge.z) < 4.3;
      const reveal =
        s.players.some((p) => !p.deck && below(p)) ||
        s.drops.some((d) => !d.deck && below(d)) ||
        s.enemies.some((e) => below(e) && roadHeight(biome, e) <= 0) ||
        s.builds.some(below) ||
        (type >= 0 && below(point));
      span.material.opacity = reveal ? 0.21 : 1;
      span.material.depthWrite = !reveal;
    }
    const notices = [];
    for (let list of [s.players, s.enemies, s.builds, s.drops])
      for (let o of list) {
        let player = list === s.players,
          mob = list === s.enemies,
          tower = list === s.builds,
          coin = list === s.drops;
        let key = (player ? "p" : "o") + o.id;
        active.add(key);
        let m = models.get(key);
        const upgraded =
          tower && m && (m.level < o.level || m.branch !== o.branch);
        if (
          m &&
          (m.level !== o.level ||
            m.branch !== o.branch ||
            m.element !== o.element ||
            m.kind !== listKind(o))
        ) {
          scene.remove(m.g);
          m = null;
        }
        if (!m) {
          let g = group(scene, o.x, 0, o.z),
            body = group(g);
          shadow(g, coin ? 0.57 : mob ? 1.24 : 1.82);
          if (player) {
            hero(body, o);
            bakeTrim(body, "hero" + o.hero, shapes, materials);
            ring(
              g,
              id === o.id ? "#fff4a0" : "#98ddff",
              0,
              0.1,
              0,
              0.98,
              0.085,
            );
          }
          if (mob) {
            enemy(body, o);
            for (let i = 0; i < 3; i++) {
              const [x, z] = paths[i][0];
              if (Math.hypot(o.x - x, o.z - z) < 1.6) portals[i].last = time;
            }
          }
          if (tower) {
            build(body, o);
            bakeTrim(
              body,
              ["keep", o.type, o.branch || 0, o.level].join("-"),
              shapes,
              materials,
            );
            if (o.element) {
              const tint = o.element === 1 ? "#ff8146" : "#69e9ff";
              ring(g, tint, 0, 0.17, 0, 1.07, 0.085);
              mesh(g, gem, tint, 0, 2.62, 0, 0.39, 0.56, 0.39);
            }
            if (body.userData.pet) g.add(body.userData.pet);
          }
          if (!coin)
            body.traverse((v) => {
              if (v.isMesh) v.receiveShadow = true;
            });
          if (coin)
            cyl(body, "#ffcf38", 0, 0.55, 0, 0.54, 0.14).rotation.x =
              Math.PI / 2;
          let bar = group(
            g,
            0,
            player
              ? [3.65, 4.5, 4.25, 4.15, 4.25, 4.3][o.hero]
              : tower
                ? 2.91
                : 1.9 * body.scale.x,
            0,
          );
          bar.rotation.x = -0.93;
          box(bar, iron, 0, 0, 0, 1.5, 0.21, 0.03);
          let fill = box(
            bar,
            player ? "#93ff82" : tower ? "#75eaff" : "#ff464d",
            0,
            0,
            0.03,
            1.4,
            0.12,
            0.03,
          );
          m = {
            g,
            body,
            bar,
            fill,
            level: o.level,
            branch: o.branch,
            element: o.element,
            kind: listKind(o),
            mob,
            type: o.type,
            side: o.id % 2 ? 1 : -1,
            upgradeAt: upgraded ? time : -Infinity,
            hp: o.hp,
            fired: -Infinity,
            cast: -Infinity,
            hurt: -Infinity,
            arrived: -Infinity,
          };
          if (mob && o.type === HERALD)
            m.banner = ring(g, "#ffcc4c", 0, 0.09, 0, BANNER_RANGE, 0.012);
          if (mob && o.type === 3)
            m.opening = ring(g, "#82ffdf", 0, 0.11, 0, 1, 0.12);
          if (ward && mob && o.type === 3) {
            ring(
              g,
              o.lane === 0 ? "#ffcb65" : "#69edff",
              0,
              0.1,
              0,
              1.32,
              0.08,
            );
            if (mapId === 7) {
              const guard = (m.guard = group(g, 0, 1.8, 0));
              for (const tilt of [-0.75, 0.75])
                ring(guard, "#c4a0ff", 0, 0, 0, 2.2, 0.04).rotation.x += tilt;
              for (let i = 0; i < 5; i++) {
                const spire = group(guard);
                spire.rotation.y = (i * 2 * Math.PI) / 5;
                mesh(spire, gem, "#f0c4ff", 0, 0, 2.1, 0.37, 1.05, 0.4);
              }
            }
          }
          if (upgraded)
            particles.emit(
              "upgrade",
              {
                x: o.x,
                z: o.z,
                color: [0xffdf91, 0xff9c58, 0x60eeff, 0xffdf63][o.branch || 0],
                r: 1.55,
              },
              time,
            );
          models.set(key, m);
        }
        const { g, body, bar, fill } = m;
        if (mob && (o.type === HEXER || o.type === CHARGER))
          drawThreat(m, o, s);
        if (tower) drawHex(m, o, s);
        if (mob && o.type === 3) {
          const notice = encounter(o, m, time);
          if (notice) notices.push(notice);
        }
        if (mob) {
          const marked = o.markedByFalcon || o.markUntil > s.time;
          if (marked && !m.falcon)
            m.falcon = mesh(
              g,
              gem,
              fields[0].color,
              0,
              2.85,
              0,
              0.54,
              0.92,
              0.54,
            );
          if (m.falcon) m.falcon.visible = marked;
          if (o.acid > 0 && !m.acid)
            m.acid = ring(g, "#a9ff3d", 0, 0.13, 0, 0.83, 0.05);
          if (o.oil > 0 && !m.oil)
            m.oil = ring(g, "#d799ff", 0, 0.15, 0, 1.01, 0.055);
          if (m.acid) m.acid.visible = o.acid > 0;
          if (m.oil) m.oil.visible = o.oil > 0;
        }
        if (mob && o.hp < m.hp) m.hurt = time;
        m.hp = o.hp;
        const action = settings.reduced
          ? 0
          : Math.max(0, 1 - (time - m.fired) / (player ? 275 : 230));
        if (body.userData.huntBadge) body.userData.huntBadge.visible = !s.hunt;
        if (body.userData.guardRing)
          body.userData.guardRing.visible = !o.broken;
        if (body.userData.shell) body.userData.shell.visible = !!o.plated;
        if (m.banner) m.banner.visible = !(o.stun > 0);
        if (m.opening) {
          if (m.guard) {
            m.guard.visible = !!o.shielded;
            m.guard.rotation.y = time * 0.0014;
          }
          m.opening.visible = !o.shielded && o.exposed > 0;
          m.opening.scale.setScalar(1.65 + 0.09 * Math.sin(time * 0.012));
        }
        g.visible = true;
        body.rotation.z = o.dead ? Math.PI / 2 : 0;
        const blend =
          online ||
          player ||
          Math.hypot(o.x - g.position.x, o.z - g.position.z) > 8
            ? 1
            : 1 - Math.exp(-dt * 42);
        const travel = mob
          ? Math.hypot(o.x - g.position.x, o.z - g.position.z) * blend
          : 0;
        g.position.x += (o.x - g.position.x) * blend;
        g.position.z += (o.z - g.position.z) * blend;
        const { x: gx, z: gz } = g.position;
        g.position.y = mob
          ? roadHeight(biome, o, gx, gz)
          : deckHeight(biome, o) || floorHeight(biome, gx, gz);
        if (!mob) body.rotation.y = coin ? time * 0.004 : o.angle;
        body.position.y =
          !settings.reduced && o.moving
            ? 0.13 * Math.abs(Math.sin(time * 0.011 + o.id))
            : 0;
        if (player) {
          if (o.hero === 4) {
            const units = (m.units ??= []);
            while (units.length < (o.legion?.length || 0)) {
              const u = group(g);
              skeleton(u, "#71eeff");
              units.push(u);
            }
            for (const [i, u] of units.entries()) {
              const dest = o.legion?.[i];
              u.visible = !!dest;
              if (!dest) continue;
              const x = dest.x - g.position.x,
                z = dest.z - g.position.z;
              const dx = x - u.position.x,
                dz = z - u.position.z;
              const delta = Math.hypot(dx, dz);
              if (delta > 0.04) u.rotation.y = Math.atan2(dx, dz);
              const ease = delta > 2 || settings.reduced ? 1 : 0.55;
              u.position.x += dx * ease;
              u.position.z += dz * ease;
              u.position.y =
                0.64 +
                (settings.reduced ? 0 : 0.1 * Math.sin(time * 0.014 + i));
            }
          }
          const cast = settings.reduced
            ? 0
            : Math.max(0, 1 - (time - m.cast) / 510);
          strike(body, o, action, cast, time);
          body.rotation.x =
            !settings.reduced && dashing(o)
              ? Math.PI * 10 * (dashLength(o) - o.dash)
              : -0.12 * action;
          if (o.dead) body.position.y = 0.1;
        }
        if (tower) {
          body.scale.y = o.delay > 0 ? Math.max(0.1, 1 - o.delay / 1.5) : 1;
          const surge = settings.reduced
            ? 0
            : Math.max(0, 1 - (time - m.upgradeAt) / 610);
          body.scale.y *=
            1 + 0.055 * (o.level - 1) + 0.29 * surge * Math.sin(surge * 8);
          body.position.y += surge * 0.36 * Math.sin(surge * Math.PI);
          bar.position.y = 2.91 + 0.12 * (o.level - 1);
          const kick = Math.sin(action * Math.PI) * action;
          const { crown, thrower } = body.userData;
          if (crown) {
            crown.position.y = kick * 0.34;
            crown.position.z = -kick * 0.42;
            crown.rotation.y = [0, 1, 4, 8].includes(o.type) ? 0 : kick * 1.8;
          } else if (thrower) thrower.rotation.x = kick * 1.88;
          else if (o.type === 13) body.scale.y *= 1 + kick * 0.85;
          else if (!o.delay) body.scale.y *= 1 + kick * 0.2;
          const pet = body.userData.pet;
          if (pet && o.pet) {
            const dx = o.pet.x - o.x - pet.position.x,
              dz = o.pet.z - o.z - pet.position.z;
            if (Math.hypot(dx, dz) > 0.06) pet.rotation.y = Math.atan2(dx, dz);
            pet.position.x += dx * 0.5;
            pet.position.z += dz * 0.5;
            pet.visible = o.delay <= 0;
            const flying = !!pet.userData.wings;
            pet.position.y =
              (flying
                ? 2.26
                : Math.hypot(o.pet.x - o.x, o.pet.z - o.z) < 0.5
                  ? 2.12
                  : 1.13) +
              0.13 * Math.sin(time * 0.006 + o.id);
            pet.userData.wings?.forEach(
              (w, j) =>
                (w.rotation.z = (j ? 1 : -1) * 0.7 * Math.sin(time * 0.023)),
            );
          }
          if (body.userData.rotor)
            body.userData.rotor.rotation.y = time * 0.007 - action * 2.7;
        }
        if (mob) {
          const hit = settings.reduced
            ? 0
            : Math.max(0, 1 - (time - m.hurt) / 180);
          const entry = settings.reduced
            ? 0
            : Math.max(0, 1 - (time - m.arrived) / 560);
          body.rotation.x = -0.38 * hit;
          body.rotation.z = hit * 0.22 * (o.id % 2 ? 1 : -1);
          body.position.y += hit * 0.21 + entry * entry * 3.4;
          walk(m, o, dt, time, travel, settings.reduced);
          if (o.stun > 0) body.rotation.z += 0.15;
        }
        if (mob && body.userData.wings) {
          body.userData.wings.forEach(
            (wing, i) =>
              (wing.rotation.z =
                (i ? 1 : -1) *
                (settings.reduced ? 0.24 : Math.sin(time * 0.013 + o.id)) *
                0.63),
          );
          if (o.type === 7) {
            body.position.y += 1.22;
            bar.position.y = 3.17;
          }
        }
        if (mob && o.type === HEXER) bar.position.y = 3;
        bar.visible = player || o.hp < o.max;
        let ratio = coin ? 1 : o.hp / o.max;
        fill.scale.x = 1.4 * ratio;
        fill.position.x = -0.7 * (1 - ratio);
      }
    if (notices.length) announce(notices);
    for (let [key, m] of models)
      if (!active.has(key)) {
        if (m.mob && !settings.reduced && dying.length < 14) {
          m.bar.visible = false;
          if (m.tether) m.tether.visible = false;
          if (m.rush) m.rush.visible = false;
          m.death = time;
          particles.emit(
            "scatter",
            {
              x: m.g.position.x,
              z: m.g.position.z,
              y: m.g.position.y,
              color: m.type === 3 ? 0xffbf52 : 0xca9aff,
              r: m.type === 3 ? 2.4 : 1,
            },
            time,
          );
          m.x = m.g.position.x;
          m.z = m.g.position.z;
          m.height = m.body.position.y;
          m.yaw = m.body.rotation.y;
          if (m.banner) m.banner.visible = false;
          if (m.guard) m.guard.visible = false;
          if (m.opening) m.opening.visible = false;
          dying.push(m);
        } else scene.remove(m.g);
        models.delete(key);
      }
    for (let i = dying.length - 1; i >= 0; i--) {
      const m = dying[i],
        t = (time - m.death) / (m.type === 3 ? 720 : m.type === 2 ? 520 : 420);
      if (t >= 1 || settings.reduced) {
        scene.remove(m.g);
        dying.splice(i, 1);
      } else {
        fall(m, t);
      }
    }
    particles.draw(time);
    const marked =
      selected?.target && s.enemies.find((e) => e.id === selected.target);
    lockOn.visible = !!marked;
    if (marked) {
      lockOn.position.set(marked.x, roadHeight(biome, marked), marked.z);
      lockOn.rotation.y = time * 0.001;
      lockOn.scale.setScalar(marked.type === 3 ? 1.65 : 1);
    }
    guide.visible = type >= 0 || !!selected;
    overlay.visible = guide.visible && s.phase === "Build";
    if (guide.visible) {
      let target = type >= 0 ? point : selected;
      if (bridgePad(biome, target)) target = { ...target, deck: true };
      guide.position.set(
        target.x,
        deckHeight(biome, target) || floorHeight(biome, target.x, target.z),
        target.z,
      );
      const moving = relocating && s.builds.find((b) => b.id === relocating);
      const radius = rangeOf(
        type >= 0 ? { ...moving, type, x: target.x, z: target.z } : selected,
        biome,
      );
      range.scale.setScalar(radius);
      const inspected = type >= 0 ? type : selected.type;
      blind.visible = inspected === 16;
      arc.visible = inspected === 4;
      arc.scale.setScalar(radius);
      arc.rotation.y =
        type >= 0 ? heading : (selected.heading ?? selected.angle);
      if (overlay.visible)
        showCoverage(target, inspected, radius, arc.rotation.y);
      range.material.color.set(
        type >= 0 &&
          !spot(
            relocating
              ? { ...s, builds: s.builds.filter((b) => b.id !== relocating) }
              : s,
            point,
          )
          ? 0xff3939
          : 0xfff6ae,
      );
      if (type !== previewType) {
        if (preview) guide.remove(preview);
        preview = group(guide);
        previewType = type;
        if (type >= 0) build(preview, { type, level: 1 });
      }
      if (preview) preview.rotation.y = heading;
    }
    // Reuse stationary scenery at any zoom. While moving, render in a single pass.
    const moving =
      camera.position.x !== lastCameraX || camera.position.z !== lastCameraZ;
    lastCameraX = camera.position.x;
    lastCameraZ = camera.position.z;
    if (moving || !cacheValid)
      cullScenery(
        camera.position.x,
        camera.position.z - 39,
        frame,
        zoom === 1 || renderer.shadowMap.needsUpdate,
      );
    if (zoom === 1 || !moving) {
      if (!cacheValid) {
        camera.layers.set(1);
        scene.background = new T.Color(0x5e98ac);
        renderer.setRenderTarget(scenery);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        cacheValid = true;
      }
      camera.layers.set(0);
      scene.background = scenery.texture;
    } else {
      cacheValid = false;
      camera.layers.enableAll();
      scene.background = new T.Color(0x5e98ac);
    }
    renderer.render(scene, camera);
  }
  function listKind(o) {
    return o.slot !== undefined
      ? "hero" + o.slot + "-" + o.hero
      : o.type !== undefined && o.level === undefined
        ? "foe" + o.type + (o.elite ? "-" + o.elite + "-" + !!o.marked : "")
        : (o.type ?? "gold");
  }
  return {
    draw,
    trace(focus) {
      routeFocus = focus;
    },
    canvas,
    frame: () => ({
      ...frame,
      x: camera.position.x,
      z: camera.position.z - 39,
      following: scouting === null,
    }),
    pan(x, z) {
      if (zoom === 1) return;
      scouting = clampCamera(frame, x, z);
      positionCamera();
    },
    follow() {
      scouting = null;
      positionCamera();
    },
    mapId,
    quality,
    preferences,
    clearCombat,
    renderStats: () => ({
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    }),
    effectStats: () => ({
      ...particles.stats(),
      dying: dying.length,
      reduced: settings.reduced,
      shake: settings.shake,
    }),
    dispose() {
      systemMotion.removeEventListener("change", preferences);
      clearCombat();
      particles.dispose();
      scene.traverse((m) => {
        if (m.isInstancedMesh) m.dispose();
      });
      for (const m of materials.values()) m.dispose();
      for (const g of [cube, rock, gem, ...shapes.values()]) g.dispose();
      weather.dispose();
      motes.material.dispose();
      tide.material.dispose();
      surface.dispose();
      scenery.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      labels.remove();
    },
    pick,
    fx,
    zoom: (v) => {
      if (v === zoom) return;
      zoom = v;
      if (v === 1) scouting = null;
      resize();
    },
  };
}
