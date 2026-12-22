import { rosette } from "./marquetry.js";
import { stronghold } from "./strongholds.js";
import { weatherFinish, prizeBurst } from "./tabletop.js";
import { woodcuts } from "./woodcuts.js";
import { carvings } from "./figures.js";
import { toyShop } from "./toy-shop.js";
import { miniatures, windHammer } from "./carved.js";
import {
  directional,
  inArc,
  partner,
  onBeam,
  arcReach,
  arcCos,
  summons,
  rallyRange,
  impactDelay,
} from "./emplacements.js";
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
import { attackPlan, pose, health } from "./contact.js";
import {
  walk,
  fall,
  strike,
  recoil,
  enemyPose,
  ramPose,
  bracePose,
} from "./motion.js";
import {
  coast,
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
import { battleScars } from "./scars.js";
import {
  reactions,
  combatCue,
  motionOptions,
  bossTransition,
} from "./combat.js";
import * as T from "./three.module.js";
import { graphicsBudget } from "./graphics.js";
import { batchActors } from "./instances.js";
import { batchScenery, sceneryCache } from "./scenery.js";
import { cameraFrame, clampCamera, followTarget, zoomAt } from "./camera.js";
import { battlefields as maps, heroes } from "./campaign.js";
import {
  huntTarget,
  objectiveFor,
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
export function createView(root, boardId = 0, sound = () => {}, buildBoard, trialId) {
  let biome = maps[boardId];
  const mapId = biome.theme ?? boardId,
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

  let budget,
    previousFrame = 0;
  // Keep queued impacts and in-flight projectiles on one continuous clock
  // when the player changes pace. GPU timing still uses real milliseconds.
  let rate = 1,
    offset = 0;
  const animationTime = (now) => now * rate + offset;
  function setSpeed(value) {
    offset += performance.now() * (rate - value);
    rate = value;
  }
  const canvas = renderer.domElement;
  root.prepend(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-24, 24, 15, -15, 0.1, 180);
  scene.background = new T.Color(0x5e98ac);
  const scenery = sceneryCache(renderer, scene, camera);
  scene.fog = new T.FogExp2(0x83b5cd, 0.003);
  let width,
    height,
    frame,
    scouting = null,
    heroPosition = { x: 0, z: 0 },
    zoom = 1,
    transition = null;
  function positionCamera() {
    const target = scouting ?? heroPosition;
    const center = clampCamera(frame, target.x, target.z);
    camera.position.x = center.x + frame.offsetX;
    camera.position.z = frame.eyeZ + center.z;
    camera.updateMatrixWorld();
  }
  function resize() {
    const resized = width !== innerWidth || height !== innerHeight;
    width = innerWidth;
    height = innerHeight;
    frame = cameraFrame(
      width,
      height,
      zoom,
      biome,
      !!root.querySelector("#hud"),
      !!buildBoard,
    );
    if (resized) root.style.setProperty("--tray-width", frame.trayWidth + "px");
    camera.position.y = frame.eyeY;
    camera.rotation.x = -Math.atan2(frame.eyeY, frame.eyeZ);
    Object.assign(camera, {
      left: -frame.halfWidth,
      right: frame.halfWidth,
      top: frame.halfHeight,
      bottom: -frame.halfHeight,
    });
    // The orthographic eye is 65 units from board center. Tall overviews
    // show tabletop past that plane in both directions. Extend the clipping
    // range without moving the eye or changing the picking transform.
    if (buildBoard) {
      const depth = frame.halfDepth * frame.eyeZ / 65 + 16;
      camera.near = Math.min(0.1, 65 - depth);
      camera.far = Math.max(180, 65 + depth);
    }
    camera.updateProjectionMatrix();
    positionCamera();
    // Cap GPU work and render target memory on high-DPI and 4K displays.
    const ratio = Math.sqrt(budget.pixels / (width * height));
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
    if (resized) renderer.setSize(width, height);
    scenery.resize(frame, zoom);
  }
  function quality() {
    budget = graphicsBudget(
      +localStorage.graphics || 0,
      innerWidth * innerHeight * Math.min(devicePixelRatio, 1.6) ** 2,
    );
    resize();
  }
  quality();
  function pick(x, z) {
    // In a tall overview the ground below the HUD can be behind the
    // camera. Invert the orthographic frame even there so aim stays finite.
    return pickBuildSite(
      biome,
      new T.Vector3(
        camera.position.x + ((2 * x) / width - 1) * frame.halfWidth,
        0,
        camera.position.z - frame.eyeZ + ((2 * z) / height - 1) * frame.halfDepth,
      ),
      frame.slope,
    );
  }
  const sun = new T.DirectionalLight(0xffecd0, 2.36);
  sun.position.set(-18, 32, 12);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  sun.castShadow = true;
  const shadowSize = trialId && width < 1600 ? 1280 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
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
      far: buildBoard ? 300 : 175,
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
  // All boards use the same turned edges and clear road inlay. Leave the
  // architectural landmarks, crossings and sightline blockers region-specific.
  const [felt, road, stain, roofPaint, finial] = [
    [0x738245, 0xefaf67, 0x713821, 0x1a5850, 0xb92f1f],
    [0x524662, 0xc09376, 0x452434, 0x402651, 0xb580ed],
    [0x9bbccc, 0x53739a, 0x433642, 0x224d73, 0xd5f4ff],
    [0x337b76, 0xd8b994, 0x502e23, 0x11666c, 0xffa64d],
    [0x768e9f, 0xf2d498, 0x614433, 0x344f91, 0xffb83e],
    [0x573342, 0xd67c50, 0x361929, 0x432237, 0xea4c1f],
    [0x929447, 0xeeac60, 0x6f371e, 0x954327, 0xedd24a],
    [0x464972, 0xbcaadd, 0x2b1d3d, 0x322469, 0x65d9e9],
  ][mapId];
  root.classList.add("carved");
  const grain = (m, kind = "wood") => {
    m.userData.finish = kind;
    return m;
  };
  const walnut = 0x713821,
    maple = 0xe3a457,
    lacquer = 0x15504d;
  const leaf = (g, x, y, z) => {
    for (const a of [-0.72, 0, 0.72]) {
      const bud = mesh(
        g,
        gem,
        maple,
        x + Math.sin(a) * 0.163,
        y + Math.cos(a) * 0.163,
        z,
        0.136,
        0.38,
        0.078,
      );
      bud.rotation.z = -a;
    }
  };
  const toys = miniatures(shapes, materials);
  function pine(x, y, z, h) {
    let g = group(world, x, y, z);
    if (mapId === 0) {
      const c = choose([0x10463e, 0x20564b, 0xac3d1b, 0x183f3e, 0x9a431e]);
      cyl(g, walnut, 0, h * 0.19, 0, 0.22 * h, 0.38 * h, 1, 10);
      cyl(g, 0xa4552c, 0, h * 0.07, 0, 0.34 * h, 0.12 * h, 0.85, 10);
      for (let i = 0; i < 3; i++) {
        const w = h * (0.62 - 0.089 * i);
        cyl(
          g,
          palette(c, 0.64),
          0,
          h * (0.245 + 0.204 * i),
          0,
          w,
          0.059 * h,
          1.04,
          12,
        );
        grain(
          cyl(
            g,
            palette(c, 1 + i * 0.18),
            0,
            h * (0.443 + 0.204 * i),
            0,
            w * 1.045,
            0.35 * h,
            i === 2 ? 0.05 : 0.29,
            12,
          ),
        );
      }
      return;
    }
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
  const portals = [];
  let span = null;
  // One instance batch per shared geometry/material. Combat resets clear
  // only the figures and leave the permanent moving pieces attached.
  const liveBatch = batchActors(scene, materials);
  const movingScenery = group(liveBatch.root);
  const custom = buildBoard?.({
    live: movingScenery,
    camera,
    build,
    shake,
    T,
    scene,
    group,
    box,
    cyl,
    ball,
    mesh,
    gem,
    ring,
    grain,
    shapes,
    materials,
    rand,
    batchScenery,
  });
  // Fog is applied in different color spaces on the canvas and on a cached
  // render target. Keep the painted board consistent through a transition.
  if (custom?.backdropKey) scene.fog = null;
  if (!custom) {
    const reach = Math.max(W * 2 + 100, 200);
    for (let i = -15; i <= 15; i++) {
      grain(
        box(
          world,
          palette(stain, choose([0.86, 0.97, 1.04])),
          0,
          -3.28,
          i * 7,
          reach,
          0.53,
          6.97,
        ),
      );
    }
    const fort = stronghold(
      { group, mesh, cyl, ball, box, gem, scene, sun, motion, grain, live: movingScenery },
      world, biome, mapId, stain, roofPaint, finial,
    );
    fort.yard();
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
    const slab = new T.ExtrudeGeometry(groundShape, {
      depth: 1,
      bevelEnabled: false,
    });
    shapes.set("island", slab);
    {
      for (const [y, h, color] of [
        [-2.98, 1.26, 0x562813],
        [-1.72, 0.12, maple],
        [-1.6, 1.39, stain],
        [-0.21, 0.166, 0xf2af54],
      ]) {
        grain(mesh(world, slab, color, 0, y, 0, 1, 1, h)).rotation.x =
          -Math.PI / 2;
      }
      grain(
        mesh(world, slab, felt, 0, -0.05, 0, 1, 1, 0.05),
        "felt",
      ).rotation.x = -Math.PI / 2;
    }
    const rim = [
      0x596473, 0x4c3857, 0x6f9fbc, 0x426362, 0xb9a68d, 0x432937, 0x896341,
      0x34325c,
    ][mapId];
    fort.wall();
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
      if (mapId === 0) {
        fort.garden(mass, a, b, x, z);
        continue;
      }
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
      for (const angle of [-0.78, 0.78])
        box(
          mass,
          0x665345,
          0,
          1.62,
          0,
          Math.min(1.9, a * 0.73, b * 0.73),
          0.04,
          0.18,
        ).rotation.y = angle;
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
    // Stone steps, the pass below the bridge and castle rooms all use the same
    // placement coordinates as the simulation. No imported meshes or textures.
    for (const [x, z] of biome.perches) {
      const top = group(world, x, 0, z);
      const base = mapId === 4 ? 0x9e7450 : mapId === 3 ? 0x346564 : 0x514456;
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
          Math.abs(x) < b.pad - 0.5 ? deck : world,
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
        for (const i of [0, 1])
          for (const k of [-1, 1]) {
            const chevron = box(
              world,
              0x19546a,
              side * (b.span + 0.78 + i * 0.55),
              0.116,
              b.z + k * 0.28,
              0.175,
              0.047,
              0.72,
            );
            chevron.rotation.y = side * k * 0.65;
          }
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
          box(
            hall,
            "#ffc475",
            k * 2.1,
            0.119,
            j,
            0.35,
            0.035,
            0.35,
          ).rotation.y = Math.PI / 4;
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

    const paved = new Set(), waymarks = [];
    const markColor = [0xaf642f, 0xffba63, 0xc3e5fc, 0xb76634, 0xbd762f, 0xffd263, 0xa54f23, 0x66569e][mapId];
    // The road lies flush with the ground. Keep the decagonal footprint and
    // both paving heights without submitting the sides and underside of each tile.
    const paving = new T.CircleGeometry(0.5, 10, Math.PI / 2).rotateX(
      -Math.PI / 2,
    );
    shapes.set("paving", paving);
    for (const [route, path] of paths.entries()) {
      for (let i = 1; i < path.length; i++) {
        const edge = path[i - 1].join(",") + ";" + path[i].join(",");
        if (wide && paved.has(edge)) continue;
        paved.add(edge);
        // Emberfall's shared last stretch is paved once, below the dirt junction.
        if (mapId === 0 && route < 3 && i === path.length - 1) continue;
        let [x, z] = path[i - 1],
          [a, b] = path[i],
          l = Math.hypot(a - x, b - z),
          g = group(world, x, 0, z);
        g.rotation.y = Math.atan2(a - x, b - z);
        for (let j = 0; j < l; j += expansive ? 0.8 : 0.49) {
          const roadX = x + ((a - x) * j) / l,
            roadZ = z + ((b - z) * j) / l;
          if (
            inCut(biome, roadX, roadZ, 1.4) ||
            bridgeHeight(biome, roadX, roadZ) > 0
          )
            continue;
          if (
            mapId === 3 &&
            roadX > -6 &&
            roadX < 4 &&
            roadZ > -6.6 &&
            roadZ < 4.6
          )
            continue;
          grain(mesh(g, paving, stain, 0, 0.026, j, 3.54, 0.02, 3.54));
          grain(mesh(g, paving, road, 0, 0.04, j, 3.32, 0.02, 3.32));
          // Stamp the inlay in road space. Shared lanes only get one set.
          if (
            (l > 2.4 && (j < 0.7 || l - j < 0.7)) ||
            Math.hypot(roadX - core.x, roadZ - core.z) < 4 ||
            Math.hypot(roadX - path[0][0], roadZ - path[0][1]) < 4 ||
            waymarks.some(([u, v]) => Math.hypot(roadX - u, roadZ - v) < 6)
          ) continue;
          waymarks.push([roadX, roadZ]);
          // Pairs of inlaid rivets flank each waypoint.
          for (const side of [-1, 1])
            for (const end of [-1, 1])
              cyl(g, markColor, side * 1.41, 0.071, j + end * 0.61, 0.21, 0.053, 0.75, 6);
          for (const side of [-1, 1]) {
            box(g, markColor, side * 0.31, 0.067, j, 0.21, 0.031, 1.01).rotation.y = -side * 0.72;
            box(g, markColor, side * 1.41, 0.067, j, 0.12, 0.032, 0.78);
          }
        }
      }
      if (biome.entrances[biome.gateForRoute[route]].routes[0] !== route)
        continue;
      let [x, z] = path[0],
        g = group(movingScenery, x, 0.1, z);
      g.rotation.y = Math.atan2(path[1][0] - x, path[1][1] - z);
      {
        fort.entrance(x, z, g.rotation.y);
        const portal = group(g),
          iris = group(portal),
          pool = group(movingScenery, x, 0.08, z);
        box(portal, 0x32192a, 0, 1.13, -0.15, 2.72, 2.45, 0.33);
        ring(pool, "#ffd582", 0, 0, 0, 1.57, 0.045);
        const doors = [-1, 1].map((side) => {
          const door = group(g, side * 0.72, 0, 0.46);
          box(door, 0x934625, 0, 1.17, 0, 1.39, 2.42, 0.28);
          for (const y of [0.28, 1.94])
            box(door, maple, 0, y, 0.16, 1.38, 0.12, 0.095);
          leaf(door, 0, 1, 0.16);
          return door;
        });
        portals.push({ portal, iris, pool, doors, open: 0, last: -Infinity });
      }
    }
    if (mapId === 0) {
      const court = group(world, core.x, 0, core.z);
      const slate = 0x773a1a,
        edging = 0xe3b75e;
      const length = core.z - paths[1].at(-2)[1] - 2.5;
      for (let j = 0; j < 6; j++) {
        const z = -2.5 - ((j + 0.5) * length) / 6;
        for (const k of [-1, 1]) {
          box(
            court,
            j % 2 ? 0xe8aa61 : 0xefaf67,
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
          j % 2 ? 0xc87938 : 0xb5692e,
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
      const orbit = group(movingScenery, 0, 2, 2);
      mesh(orbit, gem, 0x8d7bed, 0, 0, 0, 2.45, 3.6, 2.45);
      ring(orbit, "#b0fcff", 0, 0, 0, 1.85, 0.045).rotation.x += 0.58;
      motion.push((time) => {
        orbit.rotation.y = time * 0.0007;
        orbit.position.y = 2.1 + Math.sin(time * 0.0015) * 0.32;
      });
    }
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
    const halo = group(movingScenery, pad.x, 0.15, pad.z);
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
  if (!custom?.objectives) {
    const baseY = custom ? floorHeight(biome, core.x, core.z) : 0;
    const altar = group(world, core.x, baseY, core.z);
    shadow(altar, 4);
    rosette({ group, box, cyl }, altar, 0, 0.08, 0, 2.74);
    for (let i = 0; i < 4; i++)
      cyl(
        altar,
        [walnut, maple, roofPaint, gold][i],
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
      const star = group(movingScenery, x, 2.55, z);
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
    const crystal = group(movingScenery, core.x, baseY + 2.5, core.z);
    mesh(crystal, gem, 0x1ce7ff, 0, 0, 0, 1.94, 3.35, 1.94);
    ring(crystal, "#edffff", 0, 0, 0, 1.08).rotation.x += 0.25;
    motion.push((time) => {
      crystal.rotation.y = time * 0.001;
      crystal.position.y = baseY + 2.55 + 0.16 * Math.sin(time * 0.003);
    });
    scene.add(new T.PointLight(0x02eaff, 23, 6));
    scene.children.at(-1).position.set(core.x, baseY + 1.6, core.z);
  }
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
  const cull = custom
    ? (...args) => {
        cullScenery(...args);
        custom.cull(...args);
      }
    : cullScenery;
  const chisel = {
    cut: woodcuts(T, shapes, materials),
    box,
    ball,
    cyl,
    group,
    ring,
    gem: (g, ...args) => mesh(g, gem, ...args),
  };
  const { hero, invader, boss } = carvings(chisel);
  function enemy(g, e) {
    let h = [1, 0.81, 1.38, 2.05, 0.95, 1.08, 0.92, 0.94, 1.32, 1.1, 1.16, 1.1][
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
    if (e.type === 3) return boss(g, mapId, e.lane);
    if (e.type === CHARGER) return toys.ram(g);
    return invader(g, e.type);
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
  const makeDefense = toyShop(chisel);
  function build(g, b) {
    // Rank bands persist after the short upgrade animation ends.
    if (b.level >= 2) {
      const low = [13, 19, 29].includes(b.type);
      const rim = b.level === 5 ? 0xffc947 : 0xbfcfe1;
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
    if (b.type === 5) return toys.hammer(g);
    if (b.type === 6) {
      // The brace pivots at the feet. Bright caps keep the three stakes
      // visible from above, even when the shield faces down the road.
      box(g, walnut, 0, 0.17, 0, 2.14, 0.34, 1.02);
      box(g, maple, 0, 0.29, 0, 2.16, 0.07, 1.05);
      for (const i of [-1, 0, 1]) {
        const x = i * 0.65,
          h = i ? 1.24 : 1.55;
        box(g, lacquer, x, h / 2 + 0.16, 0, 0.61, h, 0.73);
        box(g, maple, x, h + 0.12, 0, 0.64, 0.16, 0.78);
        cyl(g, 0xc4762d, x, h + 0.35, 0, 0.84, 0.38, 0.28, 4).rotation.y =
          Math.PI / 4;
        for (const side of [-1, 1]) {
          const d = i ? 0.2 : 0.43;
          box(
            g,
            0xffdc89,
            x,
            i ? 0.99 : 1.13,
            0.38 * side,
            d,
            d,
            0.055,
          ).rotation.z = Math.PI / 4;
        }
      }
      box(g, 0x93512a, 0, 0.57, 0, 2.04, 0.22, 0.86);
      return;
    }
    if (b.type === 3) {
      // retired wall in old saves
      for (const side of [-1, 0, 1])
        box(g, wood, side * 0.55, 0.65, 0, 0.53, 1.3, 0.76);
      box(g, iron, 0, 0.8, 0, 1.83, 0.33, 0.86);
      return;
    }
    makeDefense(
      g,
      b,
      heroes.findIndex((h) => h.kit.includes(b.type)),
    );
  }

  const weather = new T.BufferGeometry();
  const dust = Float32Array.from({ length: 450 }, (_, i) =>
    i % 3 === 1
      ? rand() * 8
      : (rand() - 0.5) * (i % 3 === 0 ? W * 2 : D * 2 - 2),
  );
  weather.setAttribute("position", new T.BufferAttribute(dust, 3));
  const climate = trialId || ["keep", "mines", "pass", "citadel", "temple", "crown", "vale", "bastion"][mapId];
  const finish = weatherFinish(climate, W, D);
  const burst = trialId && prizeBurst(movingScenery, group, mesh, gem);
  const motes = new T.Points(weather, finish);
  scene.add(motes);
  const figures = group(liveBatch.root);
  const models = new Map(),
    dying = [],
    scars = battleScars(scene, biome),
    particles = battleFX(scene);
  const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let settings,
    localHero,
    lastPhase,
    lastWave,
    shakeEffect,
    lastCritical = -Infinity,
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
        { transform: `translate(${force}px,${-force * 0.72}px)` },
        { transform: `translate(${-force * 0.8}px,${force * 0.4}px)` },
        { transform: `translate(${force * 0.3}px,0)` },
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
  // A snapshot can contain several ticks. Pair each shot with the splash,
  // damage numbers and follow-through immediately after it in the FX stream.
  const pending = [],
    areas = [];
  // Radius attacks share one event. Only test actors that actually lost
  // health or disappeared during this frame, including secondary victims.
  function areaContact(m) {
    const { x, z } = m.g.position;
    for (let i = areas.length - 1; i >= 0; i--) {
      const a = areas[i];
      if (Math.hypot(x - a.x, z - a.z) <= a.r + 0.18)
        return { at: a.at, angle: Math.atan2(x - a.x, z - a.z) };
    }
  }
  let shot;
  function schedule(at, kind, f, cue) {
    if (pending.length < 160) pending.push({ at, kind, f, cue });
  }
  function flush(time) {
    shot = null;
    let kept = 0;
    for (const entry of pending) {
      const { at, kind, f, cue } = entry;
      if (time < at && !settings.reduced) pending[kept++] = entry;
      else if (time - at < 400) {
        if (f.follow && f.tx == null) {
          f.x = f.follow.x;
          f.z = f.follow.z;
          f.y = f.follow.y;
          f.follow = null;
        }
        // Keep the original release timestamp even when this frame is late.
        present(kind, f, cue, settings.reduced ? time : at);
      }
    }
    pending.length = kept;
  }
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
      time = animationTime(performance.now());
    const { source, kind } = cue,
      m = models.get(f.attacker ? "o" + f.attacker : source);
    f.defenseType = cue.tower;
    const line = f.tx != null;
    f.angle = line
      ? Math.atan2(f.tx - f.x, f.tz - f.z)
      : (s.players.find((p) => "p" + p.id === source)?.angle ?? 0);
    if (kind === "ram" || kind === "brace" || kind === "hammer") {
      // The server already finished the wind-up. Present contact immediately,
      // even if another attack was queued in this snapshot.
      shot = null;
      const b = s.builds.find((v) => Math.hypot(v.x - f.x, v.z - f.z) < 0.04);
      const defender = b && models.get("o" + b.id);
      if (kind === "hammer") {
        if (defender) defender.contactAt = time;
        areas.push({ x: f.x, z: f.z, r: f.r, at: time });
        f.angle = b?.angle ?? 0;
      } else if (m) {
        const dx = f.x - m.g.position.x,
          dz = f.z - m.g.position.z;
        const angle = Math.atan2(dx, dz);
        const collision = { time, angle, blocked: kind === "brace" };
        m.collision = collision;
        if (defender) defender.collision = collision;
        // Put chips at the meeting point of the horns and shield.
        f.x -= dx * 0.36;
        f.z -= dz * 0.36;
        f.angle = angle;
      }
      present(kind, f, cue, time);
      return;
    }
    const sweep = kind === "sweep" && cue.hero === 1;
    if (sweep && !line && shot?.sweep && source === shot.source) {
      shot.f.r = f.r;
      shot.radius = f.r;
      areas.push({ x: f.x, z: f.z, r: f.r, at: shot.at });
      return;
    }
    if (settings.reduced && sweep && line && s.phase === "Battle") return;
    if (!settings.reduced) {
      if (!line && m && cue.tower >= 0 && !f.num) {
        const plan = attackPlan(kind, 0);
        m.fired = time;
        m.plan = plan;
        const at = time + plan.wind;
        areas.push({ x: f.x, z: f.z, r: f.r, at });
        shot = null;
        schedule(at, kind, f, cue);
        return;
      }
      if (!line && shot) {
        const primary = shot.f.tx === f.x && shot.f.tz === f.z;
        const origin = shot.sweep ? shot.f : null;
        const nearby =
          shot.radius &&
          Math.hypot(
            f.x - (origin?.x ?? shot.f.tx),
            f.z - (origin?.z ?? shot.f.tz),
          ) <=
            shot.radius + 0.05;
        if (
          (primary &&
            (f.num ||
              kind === "blast" ||
              (kind === "hurt" && f.attacker === shot.f.attacker) ||
              kind === "exposed" ||
              kind === "impact" ||
              shot.f.flask)) ||
          (nearby && f.num)
        ) {
          if (!f.num && (kind === "blast" || shot.f.flask)) {
            shot.radius = f.r;
            areas.push({ x: f.x, z: f.z, r: f.r, at: shot.at });
          }
          if (primary) {
            f.follow = shot.target?.g.position;
            if (kind === "critical" && shot.target?.contact) {
              shot.target.contact.critical = true;
              f.local = shot.source === localHero;
            }
          }
          schedule(shot.at, kind, f, cue);
          return;
        }
      }
      if ((line && (m || f.targetId)) || (m && kind === "hurt")) {
        const target = f.targetId ? models.get("o" + f.targetId) : undefined;
        const plan = attackPlan(
          kind,
          line ? Math.hypot(f.tx - f.x, f.tz - f.z) : 0,
          m?.mob ? m.type : undefined,
        );
        if (m) {
          // A rally point can own several soldiers. Only animate the one
          // nearest the attack origin, including in compressed snapshots.
          if (m.squad && line) {
            let distance = 1.4,
              actor;
            for (const member of m.squad) {
              if (!member.visible) continue;
              const d = Math.hypot(
                member.position.x + m.g.position.x - f.x,
                member.position.z + m.g.position.z - f.z,
              );
              if (d < distance) {
                actor = member;
                distance = d;
              }
            }
            if (actor)
              Object.assign(actor.userData, { plan, at: time, aim: f.angle });
          }
          m.fired = time;
          m.plan = plan;
          if (m.tower && m.type === 7)
            particles.emit(
              "charge",
              {
                x: f.x,
                z: f.z,
                y: f.y,
                angle: f.angle,
                height: m.body.scale.y,
                wind: plan.wind,
                arc: true,
              },
              time,
            );
        }
        const at = time + plan.contact;
        if (!line) {
          schedule(at, kind, f, cue);
          return;
        }
        shot = { f, at, source, sweep, target };
        if (target?.mob) {
          target.contact = { at, angle: f.angle };
          f.follow = target.g.position;
          const impact = { x: f.tx, z: f.tz, y: f.ty, follow: f.follow };
          if (target.body.userData.shell?.visible || target.type === 3)
            schedule(at, "armor", impact, cue);
          else if (
            sweep ||
            cue.hero === 5 ||
            kind === "arrow" ||
            kind === "bolt" ||
            kind === "pierce"
          )
            schedule(
              at,
              sweep ? "crush" : cue.hero === 5 ? "shatter" : "thud",
              impact,
              cue,
            );
        }
        f.flask = cue.hero === 5;
        schedule(time + plan.wind, kind, f, cue);
        return;
      }
    }
    if (m && kind === "ultimate") m.cast = time;
    present(kind, f, cue, time);
  }
  function present(kind, f, cue, time) {
    if (kind !== "damage")
      sound(cue.tower === 11 && kind === "heal" ? "bell" : kind, {
        ...cue,
        close: zoom > 1.3 && cue.source === localHero,
        x: f.x,
        z: f.z,
      });
    if (kind === "crush" || kind === "shatter" || kind === "thud") {
      if (kind === "crush") particles.emit("clash", f, time);
      return;
    }
    if (f.num) {
      const reaction = reactions.get(f.color);
      const announceCombo =
        reaction && time - (lastReaction.get(f.color) ?? -Infinity) > 740;
      if (announceCombo) {
        lastReaction.set(f.color, time);
        particles.emit("reaction", { ...f, r: 1.42 }, time);
      }
      if (kind === "critical") {
        particles.emit(kind, f, time);
        if (f.local && time - lastCritical > 800) {
          lastCritical = time;
          shake(Math.min(1.9, 0.85 + f.num / 130));
        }
      }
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
    if (kind === "ram" || kind === "brace") shake(2.7);
    if (kind === "hammer") shake(1.7);
    if (kind === "ultimate" || kind === "impact")
      shake(kind === "impact" ? 2 : 2.5);
    if (kind === "blast" || kind === "impact" || kind === "meteor")
      scars.stamp(f.x, f.z, f.y, Math.min(1.85, 0.7 + f.r * 0.34), true, time);
    particles.emit(kind, f, time, f.angle, cue.tower >= 0);
  }
  let warned = false;
  function clearCombat() {
    warned = false;
    lastWave = lastPhase = undefined;
    lastShake = lastCritical = -Infinity;
    scars.clear();
    pending.length = 0;
    areas.length = 0;
    shot = null;
    lastReaction.clear();
    particles.clear();
    figures.clear();
    models.clear();
    dying.length = 0;
    clearTimeout(bannerTimer);
    banner.hidden = true;
    labels.replaceChildren(banner);
    shakeEffect?.cancel();
  }
  let guide = group(scene),
    preview,
    previewType,
    blind = ring(guide, "#ff886a", 0, 0.12, 0, CATAPULT_MIN_RANGE, 0.035),
    range = ring(guide, "#fcf5aa", 0, 0.1, 0, 1, 0.009);
  const footprint = custom && ring(guide, "#85ffd1", 0, 0.43, 0, 1.18, 0.16);
  if (footprint) {
    footprint.renderOrder = 20;
    Object.assign(footprint.material, {
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
  }
  let arrows = (custom ? [] : biome.entrances).map(({ routes }) => {
    const path = paths[routes[0]];
    let [x, z] = path[0],
      g = group(movingScenery, x, 0, z);
    g.rotation.y = Math.atan2(path[1][0] - x, path[1][1] - z);
    for (let i = 0; i < 3; i++)
      for (let k of [-1, 1])
        box(
          g,
          "#ffebac",
          k * 0.27,
          0.14,
          2 + i * 0.88,
          0.73,
          0.06,
          0.18,
        ).rotation.y = k * 0.6;
    return g;
  });
  const forkGuides = wide
    ? [paths[1], paths[3]].map((path) => {
        const [x, z] = path[1],
          [a, b] = path[2],
          fork = group(movingScenery, x, 0, z);
        fork.rotation.y = Math.atan2(a - x, b - z);
        for (let i = 0; i < 3; i++)
          for (const k of [-1, 1])
            box(
              fork,
              "#ffef93",
              k * 0.31,
              0.13,
              2 + i,
              0.83,
              0.06,
              0.21,
            ).rotation.y = k * 0.56;
        return fork;
      })
    : [];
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
  function showCoverage(target, k, r, heading, link) {
    overlay.count = 0;
    if (k === 3) return;
    for (const p of samples) {
      if (biome.open && !biome.open.includes(p.lane)) continue;
      const dx = p.x - target.x,
        dz = p.z - target.z,
        d = Math.hypot(dx, dz);
      if (
        (d >= r && k !== 9) ||
        (k === 9 && !(link ? onBeam(target, link, p, arcReach) : d < 2)) ||
        ((isTrap(k) || isBarrier(k) || k === 5) &&
          separateLevels(biome, target, p)) ||
        (k === 16 && d < CATAPULT_MIN_RANGE) ||
        (directional(k) && !inArc(k, heading, dx, dz))
      )
        continue;
      // A thinner violet strip shows the single-target reach of each
      // Obelisk. Mint remains the full crossing, shared with simulation.
      const fringe = k === 9 && link && !onBeam(target, link, p);
      const blocked = directFire(k) && !clearShot(biome, target, p);
      mark.position.set(p.x, roadHeight(biome, p) + 0.18, p.z);
      mark.scale.set(
        blocked ? 0.088 : fringe ? 0.11 : 0.2,
        0.024,
        blocked ? 0.42 : p.len * 0.78,
      );
      tint.setHex(blocked ? 0xff5236 : fringe ? 0xc884ff : 0x50ffda);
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
  const targetDummy = group(movingScenery, practice.x, 0, practice.z);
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
    arcs = new Map();
  const fillMat = new T.MeshBasicMaterial({
    color: 0xffdc7d,
    opacity: 0.18,
    transparent: true,
    depthWrite: false,
  });
  materials.set("aim", fillMat);
  for (const k of [1, 4, 15, 28]) {
    const arc = group(guide);
    arcs.set(k, arc);
    if (k === 15) {
      const blade = new T.Mesh(cube, fillMat);
      blade.position.set(0, 0.14, 0.5);
      blade.scale.set(2.7, 0.02, 1);
      arc.add(blade);
      for (const side of [-1, 1])
        box(arc, "#ffe592", 1.35 * side, 0.16, 0.5, 0.052, 0.04, 1);
      continue;
    }
    const spread = Math.acos(arcCos(k));
    const sector = new T.RingGeometry(
      0.06,
      1,
      48,
      1,
      -Math.PI / 2 - spread,
      spread * 2,
    );
    shapes.set("aim" + k, sector);
    const cone = new T.Mesh(sector, fillMat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.y = 0.098;
    arc.add(cone);
    for (const side of [-1, 1]) {
      box(
        arc,
        "#fff6c9",
        side * 0.045,
        0.16,
        0.78,
        0.022,
        0.02,
        0.16,
      ).rotation.y = -side * 0.66;
      const beam = group(arc);
      beam.rotation.y = side * spread;
      box(beam, "#ffe592", 0, 0.14, 0.5, 0.012, 0.04, 1);
    }
  }
  const rally = group(guide);
  ring(rally, "#68e7ff", 0, 0.16, 0, rallyRange, 0.02);
  const flag = group(rally);
  box(flag, gold, 0, 0.85, 0, 0.09, 1.6, 0.09);
  box(flag, "#65f6ff", 0.36, 1.37, 0, 0.7, 0.47, 0.08);
  const tether = box(guide, "#dd9fff", 0, 0.55, 0, 0.16, 0.12, 1);
  function connect(beam, a, b) {
    beam.visible = !!b;
    if (!b) return;
    const dx = b.x - a.x,
      dz = b.z - a.z;
    beam.position.set(dx / 2, 0.55, dz / 2);
    beam.rotation.y = Math.atan2(dx, dz);
    beam.scale.z = Math.hypot(dx, dz);
  }
  function soldiers(m, g, o, time) {
    const units = (m.squad ??= []);
    while (units.length < (o.troops?.length || 0)) {
      const u = group(g);
      if (o.type === 23) {
        box(u, 0x43345b, 0, 0, 0, 0.56, 0.48, 1.05);
        box(u, 0x8255a6, 0, 0.22, 0.54, 0.55, 0.52, 0.5);
        const paws = [];
        const tail = box(u, 0x8255a6, 0, 0.24, -0.66, 0.18, 0.19, 0.72);
        tail.rotation.x = 0.61;
        for (const side of [-1, 1]) {
          cyl(u, iron, side * 0.17, 0.57, 0.51, 0.23, 0.33, 0, 4);
          box(u, "#98faff", side * 0.15, 0.28, 0.8, 0.09, 0.07, 0.04);
          for (const z of [-0.29, 0.29])
            paws.push([
              box(u, iron, side * 0.17, -0.35, z, 0.14, 0.43, 0.18),
              side * Math.sign(z),
            ]);
        }
        u.userData.move = (gait, load, hit) => {
          for (const [leg, side] of paws) leg.rotation.x = side * gait * 0.74;
          tail.rotation.y = 0.46 * gait;
          u.rotation.x = 0.32 * load - 0.33 * hit;
        };
      } else if (o.type === 22) {
        const arms = [];
        box(u, stone, 0, 0.17, 0, 0.93, 0.96, 0.75);
        box(u, iron, 0, 0.83, 0, 0.7, 0.55, 0.6);
        for (const side of [-1, 1]) {
          const shoulder = group(u, side * 0.64, 0.61, 0.13);
          arms.push(shoulder);
          box(shoulder, stone, 0, -0.48, 0, 0.42, 1.1, 0.68);
          box(shoulder, iron, 0, -0.92, 0, 0.61, 0.46, 0.79);
          box(shoulder, "#83f7ff", 0, -0.92, 0.4, 0.28, 0.12, 0.05);
          box(u, "#83f7ff", side * 0.14, 0.85, 0.31, 0.18, 0.09, 0.05);
          box(u, iron, side * 0.23, -0.47, 0, 0.34, 0.48, 0.46);
        }
        u.userData.move = (gait, load, hit) => {
          u.rotation.x = -0.26 * load + 0.4 * hit;
          arms.forEach(
            (arm, j) =>
              (arm.rotation.x =
                (j ? 1 : -1) * 0.36 * gait - 2.38 * load - 1.09 * hit),
          );
        };
      } else {
        const archer = o.type === 21,
          ghost = o.type === 25;
        skeleton(u, ghost ? "#ff86ff" : "#80eaff");
        const weapon = group(u, 0.34, 0.08, 0.26);
        if (archer) {
          for (const sign of [-1, 1])
            box(
              weapon,
              gold,
              0,
              0.27 * sign,
              0.06,
              0.11,
              0.64,
              0.11,
            ).rotation.x = -sign * 0.52;
          box(weapon, cream, 0, 0, -0.14, 0.04, 1.06, 0.04);
          weapon.rotation.z = 0.39;
        } else if (ghost) {
          mesh(weapon, gem, 0xcb78ff, 0, 0.39, 0, 0.32, 0.93, 0.39);
          box(u, 0x683496, 0, 0.17, -0.21, 0.61, 0.91, 0.21);
        } else {
          box(weapon, 0x615397, 0, 0, 0, 0.47, 0.58, 0.13);
          box(weapon, cream, -0.63, 0.29, 0, 0.11, 0.93, 0.13);
        }
        u.userData.move = (gait, load, hit) => {
          weapon.position.z = 0.26 + 0.23 * load - 0.15 * hit;
          weapon.rotation.x = archer ? 0 : -1.11 * load + 1.26 * hit;
          u.rotation.z = 0.14 * gait;
        };
      }
      units.push(u);
    }
    for (const [i, u] of units.entries()) {
      const v = o.troops?.[i];
      u.visible = !!v && v.hp > 0;
      if (!u.visible) continue;
      const dx = v.x - o.x - u.position.x,
        dz = v.z - o.z - u.position.z;
      const gap = Math.hypot(dx, dz);
      const { plan, at, aim, move } = u.userData;
      const { load, strike: hit } = pose(plan, time - at, settings.reduced);
      if (plan && time - at < plan.end) u.rotation.y = aim;
      else if (gap > 0.03) u.rotation.y = Math.atan2(dx, dz);
      const gait = settings.reduced
        ? 0
        : Math.min(1, gap * 6) * Math.sin(time * 0.025 + i);
      move(gait, load, hit);
      const t = gap > 2 || settings.reduced ? 1 : 0.55;
      u.position.x += dx * t;
      u.position.z += dz * t;
      u.position.y =
        (o.type === 22 ? 0.76 : 0.59) +
        (settings.reduced
          ? 0
          : Math.min(0.1, gap) * Math.sin(time * 0.025 + i)) +
        floorHeight(biome, v.x, v.z) -
        floorHeight(biome, o.x, o.z);
    }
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
  let lastShadowKey, lastBackdrop;
  function draw(s, id, type, point, selected, online, heading, relocating, pointer) {
    renderer.info.reset();
    const now = performance.now(),
      time = animationTime(now),
      active = new Set(),
      me = s.players.find((p) => p.id === id);
    const dt = Math.min(0.12, Math.max(0.001, ((now - previousFrame) * rate) / 1000));
    const resized = width !== innerWidth || height !== innerHeight;
    const adjust = !resized && previousFrame && budget.sample(now - previousFrame);
    previousFrame = now;
    if (transition) {
      const { from, to, start } = transition;
      zoom = settings.reduced ? to : zoomAt(from, to, now - start);
      if (zoom === to) transition = null;
      if (zoom === 1 && !transition) scouting = null;
    }
    // Remember a position snapshot. A local hero may be mutated by the next tick.
    const target = followTarget(
      heroPosition, me, dt, !settings.reduced && zoom > 1 && !scouting,
    );
    heroPosition = { x: target.x, z: target.z, id: target.id, dead: target.dead };
    if (resized) quality();
    else if (adjust || transition || frame.zoom !== zoom) resize();
    else if (zoom > 1 && !scouting) positionCamera();

    // Reproject only an unanchored cursor. Both the HUD and the ghost use
    // this exact sample. Click-and-drag anchors remain fixed on the board.
    if (pointer) point = pick(pointer.x, pointer.y);
    const allowed = type >= 0 && spot(s, point, relocating);
    if (custom) {
      if (biome !== (s.board ?? maps[s.map])) {
        biome = s.board ?? maps[s.map];
        renderer.shadowMap.needsUpdate = true;
        scenery.resize(frame, zoom);
      }
      custom.update(s, biome, settings.reduced);
      footprint.visible = type >= 0;
      footprint.material.color.setHex(allowed ? 0x85ffd1 : 0xff5646);
      if (custom.clearSites?.(s.builds, allowed ? point : null)) {
        renderer.shadowMap.needsUpdate = true;
        scenery.resize(frame, zoom);
      }
    }
    if (
      s.wave < lastWave ||
      ((lastPhase === "Victory" || lastPhase === "Defeat") &&
        (s.phase === "Build" || s.phase === "Battle"))
    )
      clearCombat();
    const fought = lastPhase === "Battle";
    lastPhase = s.phase;
    lastWave = s.wave;
    localHero = "p" + id;
    flush(time);
    drawFields(s, time);
    for (const update of motion) update(settings.reduced ? 0 : time, s);
    const nextGateKey = [
      s.wave,
      s.players.length,
      s.night?.stage,
      s.night?.seed,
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
    for (const [index, arrow] of forkGuides.entries())
      arrow.visible = s.phase === "Build" && gatePlan.routes[index ? 3 : 1] > 0;
    motes.visible = !settings.reduced;
    finish.uniforms.clock.value = time * 0.001;
    finish.uniforms.scale.value =
      ((trialId ? 1 : 0.44) * renderer.domElement.width) / (2 * frame.halfWidth);
    if (burst) burst(s, biome, time, settings.reduced);
    const hunt = huntTarget(s);
    huntLine.visible = !!hunt && !s.hunt;
    if (huntLine.visible)
      huntLine.position.set(hunt.goal.x, 0.115, hunt.goal.z);
    targetDummy.visible = s.phase === "Build";
    tide.visible = mapId === 3 && s.time % 14 > 7;
    // A boss volley sets several markers at once. Announce the closest one once.
    const hazards = s.marks.filter(
      (a) => a.kind !== 2 && a.kind < 10 && a.warning > 0,
    );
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
      zone.visible = a.kind >= CHALLENGE && a.kind < 10;
      red.visible = a.kind < 2;
      volley.visible = a.kind === 3 || a.kind >= 10;
      inner.visible = volley.visible && a.kind !== 12;
      ping.visible =
        a.kind === 2 &&
        !s.players.some(
          (p) => p.slot === a.slot && p.field?.x === a.x && p.field.z === a.z,
        );
      if (a.kind >= 12) {
        const tint =
          a.kind === 13 ? "#bcff57" : a.kind === 14 ? "#ff7e31" : "#ffda81";
        if (!materials.has(tint))
          materials.set(tint, new T.MeshBasicMaterial({ color: tint }));
        volley.material = materials.get(tint);
      } else volley.material = materials.get("#db81ff");
      const end = a.kind === FROST ? SAFE_EYE / a.r : 0.09;
      timer.scale.setScalar(
        a.kind === 2
          ? 0.81 + 0.11 * Math.sin(time * 0.01)
          : end +
              ((0.92 - end) * a.warning) /
                (a.kind === 10
                  ? 0.85
                  : a.kind === 11
                    ? 4
                    : a.kind === 12
                      ? (impactDelay[
                          s.builds.find((b) => b.id === a.source)?.type
                        ] ?? 0.8)
                      : a.kind === 13
                        ? 1.4
                        : a.kind === 14
                          ? 2.4
                          : castDuration(a.kind)),
      );
    });
    portals.forEach((m, i) => {
      const on = biome.entrances[i].routes.some((r) => gatePlan.routes[r]);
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
      arrows[i].visible = on && build;
      arrows[i].position.y =
        0.16 + (settings.reduced ? 0 : 0.09 * Math.sin(time * 0.005));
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
          m.g.removeFromParent();
          m = null;
        }
        if (!m) {
          let g = group(figures, o.x, 0, o.z),
            body = group(g);
          shadow(g, coin ? 0.57 : mob ? 1.24 : 1.82);
          if (player) {
            body.rotation.order = "YXZ";
            hero(body, o);
            if (id === o.id) {
              ring(g, "#172139", 0, 0.115, 0, 1.36, 0.24);
              ring(g, "#fff1a2", 0, 0.13, 0, 1.29, 0.12);
            }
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
            custom?.equip?.(body, o);
            for (let i = 0; i < portals.length; i++) {
              const [x, z] = biome.entrances[i].start;
              if (Math.hypot(o.x - x, o.z - z) < 1.6) portals[i].last = time;
            }
          }
          if (tower) {
            build(body, o);
            // Brass inlays read along the front rim even while the turret turns.
            if (o.level > 1)
              for (let i = 0; i < o.level; i++) {
                const a = (i - (o.level - 1) / 2) * 0.33;
                mesh(
                  g,
                  gem,
                  o.level === 5 ? "#91fffc" : "#ffdc72",
                  1.03 * Math.sin(a),
                  0.35,
                  1.03 * Math.cos(a),
                  0.29,
                  0.41,
                  0.29,
                );
              }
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
              ? o.hero >= 2
                ? 3.75
                : 2.92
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
            tower,
            type: o.type,
            side: o.id % 2 ? 1 : -1,
            upgradeAt: upgraded ? time : -Infinity,
            hp: o.hp,
            shownHp: o.hp,
            fired: -Infinity,
            cast: -Infinity,
            hurt: -Infinity,
            arrived: -Infinity,
          };
          if (mob && o.roadGuard) {
            const shield = (m.roadGuard = group(g, 0, 1.65, 0));
            for (const side of [-1, 1]) {
              const wing = box(
                shield,
                "#ffcb53",
                side * 0.27,
                0.07,
                0,
                0.68,
                0.2,
                0.32,
              );
              wing.rotation.z = side * 0.52;
            }
            mesh(shield, gem, "#fff4c6", 0, 0.34, 0, 0.38, 0.63, 0.41);
          }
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
            {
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
          const marked =
            o.markedByFalcon || o.markUntil > s.time || o.focusUntil > s.time;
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
          if (o.stun > 0 && !m.freeze)
            m.freeze = ring(g, "#82edff", 0, 0.25, 0, 0.95, 0.09);
          if (m.freeze) m.freeze.visible = o.stun > 0;
          if (o.freight && !m.cart) {
            m.cart = group(g);
            box(m.cart, "#87502f", 0, 0.48, 0, 1.4, 0.63, 1.6);
            for (const side of [-1, 1])
              for (const end of [-1, 1])
                cyl(
                  m.cart,
                  "#484556",
                  side * 0.73,
                  0.31,
                  end * 0.53,
                  0.28,
                  0.31,
                  0.18,
                  8,
                ).rotation.z = Math.PI / 2;
          }
          if (m.cart) m.cart.visible = !!o.freight;
          if (o.acid > 0 && !m.acid)
            m.acid = ring(g, "#a9ff3d", 0, 0.13, 0, 0.83, 0.05);
          if (o.oil > 0 && !m.oil)
            m.oil = ring(g, "#d799ff", 0, 0.15, 0, 1.01, 0.055);
          if (o.hp < m.hp) m.contact ??= areaContact(m);
          if (m.contact) {
            if (o.acid > 0 && !m.acid.visible) m.acidAt = m.contact.at;
            if (o.oil > 0 && !m.oil.visible) m.oilAt = m.contact.at;
            if (!o.plated && body.userData.shell?.visible)
              m.plateAt = m.contact.at;
          }
          if (m.acid)
            m.acid.visible =
              o.acid > 0 && (settings.reduced || time >= (m.acidAt ?? 0));
          if (m.oil)
            m.oil.visible =
              o.oil > 0 && (settings.reduced || time >= (m.oilAt ?? 0));
        }
        if (mob) health(m, o.hp, time, settings.reduced);
        // The Trebuchet and Meteor telegraph before damage. Drive their
        // throwing arms from the shared warning clock in solo and co-op.
        if (tower && (o.type === 8 || o.type === 16)) {
          const pending = s.marks.find(
            (v) => v.kind === 12 && v.source === o.id,
          );
          if (m.payload) m.payload.visible = false;
          if (pending) {
            const duration = impactDelay[o.type] * 1000;
            m.fired = time - (duration - pending.warning * 1000);
            m.plan ??= {
              wind: duration - 320,
              follow: duration - 240,
              end: duration + 90,
            };
            if (
              !settings.reduced &&
              pending.warning <= 0.28 &&
              pending.warning > 0
            ) {
              const meteor = o.type === 8;
              const shot = (m.payload ??= ball(
                g,
                meteor ? "#ff7430" : 0x48394d,
                0,
                0,
                0,
                meteor ? 1.1 : 0.8,
              ));
              const t = 1 - pending.warning / 0.28;
              const height =
                floorHeight(biome, pending.x, pending.z) -
                floorHeight(biome, o.x, o.z);
              shot.position.set(
                (pending.x - o.x) * t,
                (meteor ? 2.45 : 3.32) * (1 - t) +
                  4 * t * (1 - t) * (meteor ? 5.3 : 3.7) +
                  t * (height + 0.3),
                (pending.z - o.z) * t,
              );
              shot.visible = true;
            }
          }
        }
        if (mob) custom?.animate?.(body, o);
        const motionPose = pose(m.plan, time - m.fired, settings.reduced);
        if (body.userData.huntBadge) body.userData.huntBadge.visible = !s.hunt;
        if (body.userData.guardRing)
          body.userData.guardRing.visible = !o.broken;
        if (body.userData.shell)
          body.userData.shell.visible =
            !!o.plated || (!settings.reduced && time < m.plateAt);
        if (m.roadGuard) {
          m.roadGuard.visible = !!o.roadGuard;
          m.roadGuard.position.y =
            2.12 +
            (settings.reduced ? 0 : 0.11 * Math.sin(time * 0.005 + o.id));
        }
        if (m.banner) m.banner.visible = !(o.stun > 0);
        if (m.opening) {
          if (m.guard) {
            m.guard.visible = !!(o.shielded || o.towerGuard);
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
        const travel = mob || player
          ? Math.hypot(o.x - g.position.x, o.z - g.position.z) * blend
          : 0;
        g.position.x += (o.x - g.position.x) * blend;
        g.position.z += (o.z - g.position.z) * blend;
        const { x: gx, z: gz } = g.position;
        g.position.y = mob
          ? roadHeight(biome, o, gx, gz)
          : (tower && biome.roof?.(o.x, o.z)) ||
            deckHeight(biome, o) ||
            floorHeight(biome, gx, gz);
        if (!mob)
          body.rotation.y = coin
            ? time * 0.004
            : tower && directional(o.type) && selected?.id === o.id
              ? selected.angle
              : o.angle;
        body.position.y =
          !settings.reduced && o.moving
            ? 0.13 * Math.abs(Math.sin(time * 0.011 + o.id))
            : 0;
        if (player) {
          if ((o.hero === 1 || o.hero === 3) && !m.aura)
            m.aura = ring(
              g,
              o.hero === 1 ? "#97bdff" : "#69ffd5",
              0,
              0.11,
              0,
              5,
              0.035,
            );
          if (m.aura)
            m.aura.visible =
              !o.dead && s.phase === "Battle" && (o.hero === 1 || o.hero === 3);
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
          // Use distance for both foot contacts and the visible stride.
          // Ignore warps, knockbacks and the dash, which has its own effect.
          const walking = o.moving && !o.dead && !o.ride && !dashing(o) && travel < 1.25;
          const phase = m.walkPhase ?? 0;
          m.walkPhase = walking ? phase + travel * 2.26 : phase;
          if (o === me && zoom > 1.3 && walking &&
              Math.floor(phase / Math.PI) !== Math.floor(m.walkPhase / Math.PI)) {
            sound("footstep", { source: "p" + id, hero: o.hero });
          }
          if (walking && !settings.reduced) body.position.y = 0.115 * Math.abs(Math.sin(m.walkPhase));
          strike(body, o, motionPose, cast, time, settings.reduced, m.walkPhase);
          if(!settings.reduced&&!o.moving&&!o.dead&&!cast&&!motionPose.load&&!motionPose.strike){
            const t=time*.001+o.id,rig=body.userData;
            const breath=Math.sin(t*(1.7+o.hero*.17));
            // Each figure waits differently, keeping the feet on the base.
            if(rig.head){
              rig.head.rotation.x+=.045*breath;
              rig.head.rotation.y+=Math.sin(t*1.4)*[.39,.09,.51,.16,.18,.28][o.hero];
            }
            if(o.hero===0&&rig.tail)rig.tail.rotation.y+=breath*.38;
            if(o.hero===1&&rig.shield)rig.shield.rotation.y+=.14*breath;
            if(o.hero===2&&rig.mantle)rig.mantle.forEach((v,i)=>v.rotation.z+=(i?1:-1)*(.14+.11*breath));
            if(o.hero===3)rig.cape.rotation.x+=.17*breath;
            if(o.hero===4)rig.grip.rotation.z-=.27+.19*breath;
            if(o.hero===5)rig.grip.rotation.x-=.25+.25*breath;
          }
          if (!settings.reduced && dashing(o)) {
            // Lean in the hero's forward direction, then plant both feet.
            const progress = Math.max(0, (dashLength(o) - o.dash) / 0.2);
            const drive = Math.sin(Math.PI * progress);
            body.rotation.x = 0.32 * drive;
            body.position.y = -0.08 * drive;
          }
          if (s.salute != null) {
            // Brace, then raise the bow, hammer, staff, blossom, sceptre or flask.
            const u = Math.min(1, Math.max(0, (s.salute - 0.32) * 3.8));
            const rise = u * u * (3 - 2 * u),
              rig = body.userData;
            const pitch = [-0.65, -0.62, -0.75, -0.42, -0.56, -1.42][o.hero] * rise;
            body.rotation.y *= 1 - rise;
            body.rotation.x = 0.16 * Math.sin(u * Math.PI * 2) - 0.08 * rise;
            body.position.y = 0;
            rig.grip.rotation.set(
              pitch,
              0,
              [-0.58, -0.78, -0.48, -0.68, -0.25, 0.26][o.hero] * rise,
            );
            rig.grip.position.y = 1.15 + 0.26 * rise;
            for (const joint of rig.joints)
              if (joint.userData.arm) {
                if (joint.userData.sign === -1) {
                  joint.position.y = rig.grip.position.y;
                  joint.rotation.copy(rig.grip.rotation);
                } else
                  joint.rotation.set(
                    -[0.4, 0.28, 1.2, 1.55, 1.1, 0.18][o.hero] * rise,
                    0,
                    0.4 * rise,
                  );
              }
            if (rig.head) rig.head.rotation.x = -0.28 * rise;
            if (rig.bottle) rig.bottle.visible = true;
          }
          if (o.dead) body.position.y = 0.1;
        }
        if (tower) {
          // Attach chipped masonry to the base so it stays on the visible
          // side when the turret turns. Repairs clear the lean and chips.
          const wear = isTrap(o.type)
            ? 0
            : Math.max(0, 1 - (1.6 * o.hp) / o.max);
          body.rotation.z = m.side * wear * 0.19;
          if (wear && !m.fracture) {
            const damage = (m.fracture = group(g));
            for (const side of [-1, 1]) {
              const chip = box(
                damage,
                "#281e28",
                side * 0.37,
                0.56,
                0.73,
                0.15,
                0.92,
                0.27,
              );
              chip.rotation.z = side * 0.53;
              mesh(
                damage,
                gem,
                "#ff7534",
                side * 0.6,
                0.28,
                0.8,
                0.24,
                0.33,
                0.24,
              );
            }
          }
          if (m.fracture) m.fracture.visible = wear > 0;
          body.scale.y = o.delay > 0 ? Math.max(0.1, 1 - o.delay / 1.5) : 1;
          const surge = settings.reduced
            ? 0
            : Math.max(0, 1 - (time - m.upgradeAt) / 610);
          body.scale.y *=
            1 + 0.055 * (o.level - 1) + 0.29 * surge * Math.sin(surge * 8);
          body.position.y += surge * 0.36 * Math.sin(surge * Math.PI);
          // Keep the health bar against the near edge of the foundation.
          // The moving crown can otherwise cover it or point at another tower.
          if (body.userData.drive) bar.position.set(0, 0.48, 1.57);
          else bar.position.y = 2.91 + 0.12 * (o.level - 1);
          recoil(
            body,
            o,
            motionPose,
            settings.reduced ? 0 : time,
            settings.reduced ? 0 : time - m.fired,
            m.plan,
          );
          if (m.collision) bracePose(m, time, settings.reduced);
          if (o.type === 9) {
            const line = (m.beam ??= box(
              g,
              "#c58aff",
              0,
              0.55,
              0,
              0.09,
              0.09,
              1,
            ));
            connect(line, o, !o.hex && partner(s.builds, o, rangeOf(o, biome)));
          }
          if (summons(o.type)) soldiers(m, g, o, time);
          if (body.userData.hammer) {
            const wind = s.marks.find(
              (v) => v.kind === 12 && v.source === o.id,
            );
            windHammer(m, wind, time, settings.reduced);
          }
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
              (settings.reduced ? 0 : 0.13 * Math.sin(time * 0.006 + o.id));
            pet.userData.wings?.forEach(
              (w, j) =>
                (w.rotation.z =
                  (j ? 1 : -1) *
                  (settings.reduced ? 0.11 : 0.7 * Math.sin(time * 0.023))),
            );
          }
        }
        if (mob) {
          const entry = settings.reduced
            ? 0
            : Math.max(0, 1 - (time - m.arrived) / 560);
          body.rotation.x = 0;
          body.position.y += entry * entry * 3.4;
          const lastStep = Math.floor(m.stride / Math.PI);
          walk(m, o, dt, time, travel, settings.reduced);
          let warning = 0;
          if (o.type === 3 && !settings.reduced) {
            warning =
              s.marks.find((mark) => mark.source === o.id)?.warning ?? 0;
            if (m.weight > 0.45 && lastStep < Math.floor(m.stride / Math.PI))
              sound("tread", { x: gx, z: gz });
          }
          enemyPose(
            m,
            o,
            motionPose,
            warning,
            time,
            settings.reduced,
            o.channel > 0 ? 1 - o.channel / siegeTime : 0,
          );
          if (o.type === CHARGER) {
            ramPose(m, o, time, settings.reduced);
            // Trigger from travel even with reduced motion. Stop when
            // interrupted instead of playing a fixed-length gallop.
            if (o.rushing && travel > 0 && travel < 2)
              m.hoofTravel = (m.hoofTravel ?? 0) + travel;
            if (o.rushing && m.hoofTravel >= 0.73) {
              m.hoofTravel %= 0.73;
              sound("hoof", { x: gx, z: gz });
              if (!settings.reduced)
                particles.emit(
                  "hoof",
                  {
                    x: gx - 0.65 * Math.sin(o.angle),
                    z: gz - 0.65 * Math.cos(o.angle),
                    y: g.position.y,
                    color: 0xffd39a,
                  },
                  time,
                  o.angle,
                );
            }
          }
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
            // Fan out in flight. Converge at the target so contact stays exact.
            const site = objectiveFor(s, o);
            const spread = Math.min(
              1,
              Math.max(0, (Math.hypot(o.x - site.x, o.z - site.z) - 1.65) / 8),
            );
            const flank = ((o.id * 7) % 5) - 2,
              tier = o.id % 3;
            body.position.x = flank * 0.83 * spread;
            body.position.z = (tier - 1) * 0.64 * spread;
            body.position.y += 1.22 + tier * 0.53 * spread;
            bar.position.set(body.position.x, body.position.y + 1.95, body.position.z);
          }
        }
        if (mob && o.type === HEXER) bar.position.y = 3;
        const visibleHp = mob ? Math.min(o.max, m.shownHp) : o.hp;
        bar.visible = player || visibleHp < o.max;
        let ratio = coin ? 1 : visibleHp / o.max;
        fill.scale.x = 1.4 * ratio;
        fill.position.x = -0.7 * (1 - ratio);
        // Enlarge the pieces as the camera pulls back. Combat distances,
        // picking and the footprints of buildings stay in world units.
        if (!custom && player && o.id === id) g.scale.setScalar(1.16);
        if (custom && (player || mob || tower))
          g.scale.setScalar(1 + Math.min(player ? 0.95 : mob ? 0.7 : 0.32,
            Math.max(0, (frame.halfWidth - 28) / 48)));
        if (mob && o.elite) g.scale.setScalar((custom ? g.scale.x : 1) * 1.14);
        custom?.position?.(s,o,m,body,g,bar);
        if (s.salute != null) {
          bar.visible = false;
          if (player) {
            const flourish = Math.sin(s.salute * Math.PI);
            g.scale.setScalar((custom ? g.scale.x : 1.16) * (1 + 0.55 * flourish));
            if (!m.saluted && s.salute > 0.45) {
              m.saluted = true;
              particles.emit(
                "scatter",
                { x: gx, z: gz, y: g.position.y + 0.3, r: 1.8, color: 0xffd05f },
                time,
              );
            }
          }
        }
      }
    if (notices.length) announce(notices);
    for (let [key, m] of models)
      if (!active.has(key)) {
        if (m.tower && fought && !isTrap(m.type)) {
          const { x, y, z } = m.g.position;
          scars.stamp(x, z, y, 1.36, false, time);
          if (!settings.reduced)
            particles.emit(
              "scatter",
              { x, y, z, r: 1.15, color: 0xc59c72 },
              time,
            );
        }
        if (m.mob && !settings.reduced && dying.length < 14) {
          if (m.tether) m.tether.visible = false;
          if (m.rush) m.rush.visible = false;
          m.contact ??= areaContact(m);
          m.death = Math.max(time, m.contact?.at ?? time);
          m.collapse =
            m.death + (m.type === 3 ? 95 : m.contact?.critical ? 74 : 42);
          m.direction = m.contact?.angle ?? m.direction;
          particles.emit(
            "scatter",
            {
              x: m.g.position.x,
              z: m.g.position.z,
              y: m.g.position.y,
              color: m.type === 3 ? 0xffbf52 : 0xca9aff,
              r: m.type === 3 ? 2.4 : 1,
            },
            m.death,
          );
          m.x = m.g.position.x;
          m.z = m.g.position.z;
          m.height = m.body.position.y;
          m.yaw = m.body.rotation.y;
          m.pitch = m.body.rotation.x;
          m.roll = m.body.rotation.z;
          if (m.roadGuard) m.roadGuard.visible = false;
          if (m.banner) m.banner.visible = false;
          if (m.guard) m.guard.visible = false;
          if (m.opening) m.opening.visible = false;
          dying.push(m);
        } else m.g.removeFromParent();
        models.delete(key);
      }
    areas.length = 0;
    for (let i = dying.length - 1; i >= 0; i--) {
      const m = dying[i],
        t =
          (time - m.collapse) / (m.type === 3 ? 720 : m.type === 2 ? 520 : 420);
      if (time >= m.death) m.bar.visible = false;
      if (t >= 0.64 && !m.landed && (m.type === 3 || m.type === 2)) {
        m.landed = true;
        const boss = m.type === 3;
        const { x, y, z } = m.g.position;
        scars.stamp(x, z, y, boss ? 2.35 : 1, false, time);
        if (t < 1 && !settings.reduced) {
          sound(boss ? "crush" : "tread", { x, z });
          if (boss) shake(3.4);
        }
      }
      if (t >= 1 || settings.reduced) {
        m.g.removeFromParent();
        dying.splice(i, 1);
      } else {
        if (t >= 0) {
          fall(m, t);
        }
      }
    }
    particles.draw(time, scars.marks);
    const marked =
      selected?.target && s.enemies.find((e) => e.id === selected.target);
    lockOn.visible = !!marked;
    if (marked) {
      lockOn.position.set(marked.x, roadHeight(biome, marked), marked.z);
      lockOn.rotation.y = time * 0.001;
      lockOn.scale.setScalar(marked.type === 3 ? 1.65 : 1);
    }
    guide.visible = type >= 0 || !!selected;
    overlay.visible =
      guide.visible && (s.phase === "Build" || s.scrambleUntil > s.time);
    if (guide.visible) {
      let target = type >= 0 ? point : selected;
      if (bridgePad(biome, target)) target = { ...target, deck: true };
      guide.position.set(
        target.x,
        biome.roof?.(target.x, target.z) ||
          deckHeight(biome, target) ||
          floorHeight(biome, target.x, target.z),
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
      const yaw = type >= 0 ? heading : (selected.heading ?? selected.angle);
      for (const [k, arc] of arcs) {
        arc.visible = k === inspected;
        arc.scale.set(k === 15 ? 1 : radius, 1, radius);
        arc.rotation.y = yaw;
      }
      const link =
        inspected === 9 &&
        partner(
          s.builds,
          type >= 0 ? { ...target, owner: id, id: relocating } : selected,
          radius,
        );
      connect(tether, target, link);
      rally.visible = type < 0 && summons(inspected);
      const post = (rally.visible && selected.rally) || target;
      flag.position.set(post.x - target.x, 0.1, post.z - target.z);
      range.position.x = post.x - target.x;
      range.position.z = post.z - target.z;
      if (overlay.visible) showCoverage(post, inspected, radius, yaw, link);
      range.material.color.set(type >= 0 && !allowed ? 0xff3939 : 0xfff6ae);
      if (type !== previewType) {
        if (preview) guide.remove(preview);
        preview = group(guide);
        previewType = type;
        if (type >= 0) build(preview, { type, level: 1 });
      }
      if (preview) preview.rotation.y = heading;
    }
    liveBatch.sync(camera);
    let direct = false;
    if (custom?.backdropKey) {
      const background = custom.backdropKey();
      direct = zoom !== 1 || background === null;
      if (!direct && background !== lastBackdrop) scenery.resize(frame, zoom);
      lastBackdrop = background;
      const key = custom.shadowKey();
      if (key !== lastShadowKey) renderer.shadowMap.needsUpdate = true;
      lastShadowKey = key;
    }
    scenery.prepare(cull, frame, direct || !!transition);
    renderer.render(scene, camera);
    return point;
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
    canvas,
    frame: () => ({
      ...frame,
      x: camera.position.x,
      z: camera.position.z - frame.eyeZ,
      following: scouting === null,
    }),
    pan(x, z) {
      if ((transition?.to ?? zoom) === 1) return;
      // A Scout jump can start on the same frame as the zoom. Keep its
      // destination and clamp against each intermediate frame as it opens.
      scouting = { x, z };
      positionCamera();
    },
    follow() {
      scouting = null;
      positionCamera();
    },
    mapId: boardId,
    setSpeed,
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
      scars: scars.marks.length,
      reduced: settings.reduced,
      shake: settings.shake,
    }),
    dispose() {
      systemMotion.removeEventListener("change", preferences);
      clearCombat();
      particles.dispose();
      scars.dispose();
      scene.traverse((m) => {
        if (m.isInstancedMesh) m.dispose();
      });
      for (const m of materials.values()) m.dispose();
      for (const g of [cube, rock, gem, ...shapes.values()]) g.dispose();
      weather.dispose();
      motes.material.dispose();
      tide.material.dispose();
      custom?.dispose?.();
      scenery.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      labels.remove();
    },
    pick,
    fx,
    zoom(v, animate = false) {
      if (v === (transition?.to ?? zoom)) return;
      if (animate && !settings.reduced && v !== zoom) {
        transition = { from: zoom, to: v, start: performance.now() };
        return;
      }
      transition = null;
      zoom = v;
      if (v === 1) scouting = null;
      resize();
    },
  };
}
