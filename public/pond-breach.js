import { dam, impact, lake, rupture } from "./pond.js";
import { changeAt } from "./shift.js";

const { sin, cos, PI } = Math;
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const oak = 0x5d311e,
  honey = 0xda8233,
  iron = 0x382731,
  foam = "#f1fff5",
  turquoise = "#6be4de";

// Keep the carved village visible through the retreating rim. The contour
// collapses toward the outlet, exposing the far shore first.
function reservoir({ T, scene, shapes, materials }) {
  const geo = new T.PlaneGeometry(72, 50).rotateX(-PI / 2);
  const uniforms = { time: { value: 0 }, loss: { value: 0 } };
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 p;
 void main(){
   p=position.xz;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `varying vec2 p;
 uniform float time,loss;
 void main(){
   vec2 u=p/vec2(35.,24.);
   float island=length((p+vec2(4.,1.))/vec2(7.,6.));
   float rim=length(u);
   float drain=length((u-vec2(.845,.525)*loss));
   float distanceToEdge=1.-loss-drain;
   float rip=sin(atan(u.y-.525,u.x-.845)*19.+time*2.)*.016;
   distanceToEdge+=loss*(1.-loss)*rip*5.;
   float ripple=.004*sin(p.x*1.6+p.y+time*3.)+.006*sin(p.x*.82-p.y*2.-time*2.);
   float coast=min(min(distanceToEdge,1.-rim),island-1.)+ripple;
   if(coast<0.)discard;
   float flow=length(p-vec2(34.,17.));
   float streak=sin(p.y*2.95+.45*sin(.9*p.x+time)+time+loss*flow*.42);
   float glint=smoothstep(.95,1.,streak)*smoothstep(.6,.95,sin(p.x*.67+p.y*.27+time*.55)*cos(p.y*.39-time*.6));
   float band=.04*sin(.32*p.x+.72*p.y+time)+.02*streak;
   vec3 color=mix(vec3(.025,.31,.42),vec3(.091,.69,.69),clamp(.9-coast*2.+band,0.,1.));
   color+=glint*.43+band*.42;
   float race=sin(flow*1.83+time*12.+sin(p.y)*.8);
   color+=vec3(.31,.42,.40)*smoothstep(.85,1.,race)*min(1.,loss*6.)*smoothstep(.1,.9,cos(p.x+p.y));
   color+=vec3(.37,.34,.23)*(1.-smoothstep(.005,.022,coast));
   color+=vec3(.14,.13,.08)*(1.-smoothstep(.001,.007,abs(coast-.053)));
   gl_FragColor=vec4(color,1.);
 }`,
  });
  shapes.set("reservoir", geo);
  materials.set("reservoir", mat);
  const water = new T.Mesh(geo, mat);
  water.position.set(lake.x, 0.39, 0);
  scene.add(water);
  return (clock, loss) => {
    water.visible = loss < 1;
    uniforms.time.value = clock;
    uniforms.loss.value = loss;
  };
}

// A single deforming surface runs under the airborne spray. Each cross
// section crests as the surge reaches it, then subsides to the creek.
function spillway({ T, scene, shapes, materials }) {
  const rows = 75,
    cols = 19;
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(rows * cols * 3), 3);
  const rgb = new T.BufferAttribute(new Float32Array(rows * cols * 3), 3);
  const indices = [];
  for (let j = 1; j < rows; j++)
    for (let i = 1; i < cols; i++) {
      const n = j * cols + i;
      indices.push(n - cols - 1, n - 1, n, n, n - cols, n - cols - 1);
    }
  geo.setIndex(indices);
  geo.setAttribute("position", pos);
  geo.setAttribute("color", rgb);
  shapes.set("spillway", geo);
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  materials.set("spillway", mat);
  const surface = new T.Mesh(geo, mat);
  surface.frustumCulled = false;
  surface.position.set(dam.x, 0, dam.z);
  surface.rotation.y = Math.atan2(0.6, 0.8);
  scene.add(surface);
  const deep = new T.Color(0x14677e),
    blue = new T.Color(0x25b6c2),
    white = new T.Color(0xd7ffef),
    color = new T.Color();
  return (visible, t, head, fall) => {
    surface.visible = visible;
    if (!visible) return;
    for (let j = 0; j < rows; j++) {
      const z = -4 + j * 0.46,
        phase = z * 1.32 - t * 13;
      const width =
        (5.4 +
          0.61 * sin(phase * 0.51) +
          1.1 * Math.exp(-((head - z) ** 2) / 17)) *
          (1 - fall) +
        fall * 3.14;
      for (let i = 0; i < cols; i++) {
        const u = (2 * i) / (cols - 1) - 1,
          edge = 1 - u * u;
        const noise =
          sin(phase + u * 8) * 0.28 + 0.17 * cos(1.71 * phase + u * 5);
        const d = head - z - u * u * 2 + noise;
        const peak = Math.exp(-((d - 1.5) ** 2) / 5);
        const crest =
          (1.5 + noise + peak * 4.3 + 3 * Math.exp((-z * z) / 35)) *
          Math.sqrt(edge);
        const h = clamp(d * 0.86) * clamp((z + 4) * 0.48) * (1 - fall);
        const k = j * cols + i;
        pos.setXYZ(
          k,
          u * width + 0.28 * sin(phase * 0.41),
          0.53 + h * crest,
          Math.min(z, head - u * u * 2),
        );
        color
          .copy(deep)
          .lerp(blue, 0.15 + 0.83 * edge)
          .lerp(
            white,
            clamp(
              peak * 0.92 + 0.68 * noise + 0.3 * sin(u * 14 + phase * 0.29),
            ),
          );
        rgb.setXYZ(k, color.r, color.g, color.b);
      }
    }
    pos.needsUpdate = rgb.needsUpdate = true;
  };
}

export function breach(tools) {
  const { live, group, box, ball, cyl, ring, shake } = tools;
  const water = reservoir(tools);
  const crossing = group(live);
  for (let x = -40; x <= 32; x++) {
    if (x > -15 && x < 0) continue;
    box(crossing, x % 2 ? honey : 0xbb5f2a, x, 0.49, -1, 0.93, 0.26, 2.95);
    if (x % 6 === 0)
      for (const d of [-1, 1])
        cyl(crossing, oak, x, 0.71, -1 + d * 1.45, 0.39, 1.54);
  }
  const roofs = group(live);
  for (const [x, z] of [
    [-23, 3],
    [-17, 13],
    [13, 3],
    [-4, 17],
  ]) {
    for (const d of [-1, 1])
      box(roofs, 0x7d5341, x + d * 0.76, 0.12, z, 2.04, 0.25, 3.37).rotation.z =
        -d * 0.61;
  }
  const g = group(live, dam.x, 0, dam.z);
  g.rotation.y = Math.atan2(0.6, 0.8);
  // Local +Z goes directly through the center of the downstream bridge.
  const pool = group(g);
  for (let j = 0; j < 13; j++) {
    const z = -j * 0.8;
    box(
      pool,
      j % 3 ? "#188991" : "#248f95",
      0,
      0.31,
      z,
      15 + j * 0.22,
      0.1,
      0.89,
    );
  }
  const chunks = [];
  function timber(piece, id, delay, bridge = false) {
    chunks.push({
      piece,
      id,
      delay,
      bridge,
      origin: piece.position.clone(),
      rest: piece.rotation.clone(),
    });
  }
  for (const d of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      box(
        g,
        j % 2 ? 0xa1896c : 0x856c57,
        d * 9.6,
        j * 1.27 + 0.63,
        0,
        2.89 - 0.14 * j,
        1.23,
        3.68,
      ).rotation.y = j % 2 ? 0.06 : 0;
    }
    box(g, 0xe4bb83, d * 9.6, 6.44, 0, 3.02, 0.57, 4.09);
    for (let k = 0; k < 5; k++)
      box(
        g,
        k % 2 ? honey : 0xa4501d,
        d * 7.55,
        0.91 + k * 1.14,
        0,
        3.16,
        1.1,
        1.48,
      );
    box(g, oak, d * 7.14, 3.2, 1, 1.26, 6.42, 1.35);
    box(g, oak, d * 7.14, 2.11, 2.38, 1.08, 4.52, 1.12).rotation.x = -0.68;
    for (const y of [1.36, 3.61, 5.7])
      ball(g, 0xffc048, d * 7.14, y, 1.78, 0.66);
  }
  for (let i = -1; i <= 1; i++) {
    for (let j = 0; j < 5; j++) {
      const id = (i + 1) * 5 + j;
      const plank = box(
        g,
        j % 2 ? honey : 0xb45e22,
        i * 4,
        0.92 + j * 1.14,
        0,
        3.99,
        1.09,
        1.35,
      );
      timber(plank, id, Math.abs(i) * 0.25 + (4 - j) * 0.036);
    }
  }
  for (const d of [-1, 1]) {
    const post = group(g, d * 2, 3.17, 1.18);
    box(post, oak, 0, 0, 0, 1.15, 6.65, 1.34);
    for (const y of [-2.36, 0.1, 2.45]) {
      box(post, iron, 0, y, 0, 1.26, 0.57, 1.48);
      ball(post, 0xffc441, 0, y, 0.78, 0.68);
    }
    timber(post, 17 + d, 0.075);
    const strut = box(g, oak, d * 2, 2.07, 2.91, 1.09, 5.45, 1.12);
    strut.rotation.x = -0.77;
    timber(strut, 20 + d, 0.03);
  }
  for (let i = -7; i <= 7; i++) {
    const tile = group(g, i, 0.72, 14);
    box(tile, i % 2 ? honey : 0xba662a, 0, 0, 0, 0.96, 0.53, 4.35);
    for (const d of [-1, 1]) {
      box(tile, oak, 0, 0.86, 2 * d, 1, 0.28, 0.26);
      if (i % 3 === 0) cyl(tile, oak, 0, 0.17, d * 2, 0.41, 2.24);
    }
    timber(tile, i + 33, impact - rupture + Math.abs(i) * 0.042, true);
  }
  const leaks = group(g);
  const beads = Array.from({ length: 66 }, (_, i) =>
    ball(leaks, i % 3 ? foam : turquoise, 0, 0, 0, 1),
  );
  const torrent = group(g);
  const surface = spillway(tools);
  const spray = Array.from({ length: 320 }, (_, i) =>
    ball(
      torrent,
      [foam, foam, turquoise, "#c6fff3", "#4abdcf"][i % 5],
      0,
      0,
      0,
      1,
    ),
  );
  // Sample separate axes so the crest does not emit synchronized strings.
  let seed = 6331;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const arcs = spray.map((_, i) => ({
    x: rand() * 2 - 1,
    v: rand() * 2 - 1,
    height: rand(),
    delay: rand(),
    size: rand(),
    kind: i % 5,
  }));
  const ripples = [0, 14].map((z) => ring(g, "#b4fff6", 0, 0.78, z, 1, 0.036));
  let previous = -10;
  return (s, map, reduced) => {
    const breaking = s.wave === 4 && s.phase === "Battle" && !reduced;
    const t = breaking ? s.time - rupture : map.stage ? 10 : -10;
    const clock = reduced ? 0 : s.time;
    const loss = smooth(t / (changeAt - rupture));
    water(clock, loss);
    pool.visible = loss < 1;
    pool.scale.x = 1 - loss * 0.72;
    pool.scale.z = 1 + loss * 0.32;
    crossing.visible = !map.stage;
    if (breaking)
      for (const plank of crossing.children) {
        const p = smooth((loss - (plank.position.x + 40) * 0.007) * 2.5);
        plank.scale.y =
          plank.geometry === crossing.children[0].geometry
            ? 0.26 * (1 - p)
            : 1.54 * (1 - p);
        plank.visible = p < 0.99;
        plank.rotation.z = p * Math.sin(plank.position.x) * 0.63;
        plank.rotation.y = p * Math.cos(plank.position.x) * 0.37;
      }
    roofs.visible = !map.stage && s.wave >= 3 && loss < 0.5;
    roofs.position.y = 0.8 + loss * 2;
    if (breaking) {
      for (const [when, power] of [
        [-1.42, 2],
        [-0.62, 3],
        [0, 9],
        [impact - rupture, 6],
      ])
        if (previous < when - 1e-7 && t >= when - 1e-7) shake(power);
    }
    previous = t;
    const stress = smooth((t + 3.1) / 3.1);
    for (const { piece, id, delay, bridge, origin, rest } of chunks) {
      const age = t - delay;
      piece.visible = age < 1.78;
      if (!piece.visible) continue;
      piece.rotation.copy(rest);
      piece.position.copy(origin);
      if (age < 0) {
        if (!bridge) {
          piece.position.z +=
            stress *
            (1.38 - 0.14 * Math.abs(origin.x) + 0.09 * sin(t * 39 + id));
          piece.rotation.x += stress * (0.09 * sin(t * 26 + id) + 0.12);
        }
        continue;
      }
      const lateral = (origin.x * 1.31 + sin(id * 73) * 8.9) * age;
      piece.position.x += lateral;
      piece.position.z +=
        (bridge ? 0 : 1.08) +
        (bridge ? 7 : 11) * age * (1 + 0.33 * cos(id * 7));
      piece.position.y +=
        (bridge ? 16 : 21) * age * (1 + 0.29 * cos(id * 41)) - 16.8 * age * age;
      piece.rotation.x += age * (3 + sin(id * 47) * 3);
      piece.rotation.z += age * 4 * cos(id);
      piece.rotation.y += age * 2.7 * sin(id);
      piece.visible = piece.position.y > -0.25;
    }
    leaks.visible = !reduced && !map.stage && t < 0.16;
    if (leaks.visible)
      beads.forEach((m, i) => {
        const j = i % 6,
          p = (i / 66 + clock * 1.65) % 1;
        m.visible = j < Math.min(6, s.wave + Math.floor(stress * 4));
        const a = j * 2.4;
        m.position.set(
          4.8 * sin(a + 0.7) + p * cos(a),
          0.55 + (1 - p) * (2.6 + sin(a) + p * (2 + stress * 12)),
          1.24 + stress + p * (3 + stress * 8),
        );
        m.scale.setScalar((0.32 + 0.53 * stress) * (1 - p * 0.47));
      });
    for (const [i, m] of ripples.entries()) {
      const age = t - i * (impact - rupture);
      m.visible = age >= 0 && age < 0.65;
      m.scale.setScalar(1 + Math.max(0, age) * 23);
    }
    torrent.visible = t >= -1e-7 && t < 5;
    const head = 14 * t,
      fall = smooth((t - 2.35) / 2.65);
    surface(torrent.visible, t, head, fall);
    if (!torrent.visible) return;
    spray.forEach((m, i) => {
      const { x, v, height, delay, size, kind } = arcs[i];
      const source = kind === 1 || kind === 2 ? 14 : 0;
      const age = t - source / 14;
      const crest = kind === 4;
      const cycle = 0.61 + 0.64 * height;
      const run = age - delay * 0.21;
      m.visible = run > 0;
      if (!m.visible) return;
      const p = (run / cycle) % 1;
      const force = 1 - smooth(age / 1.87);
      const h = (crest ? 3 : 2.4) + (crest ? 4 : 4 + 11 * force) * height;
      const z = crest ? head - 3 * delay : source + p * (6 + 8 * delay);
      const y = crest ? 3.5 + h * sin(PI * p) : 1 + (1 - p) * (2 + 4 * p * h);
      const r =
        (0.52 + size * 1.59) *
        (1 - fall) *
        (1 - p * 0.52) *
        (crest ? 1.12 : 0.91);
      m.position.set(
        crest ? x * 6 : 4 * x + v * (4 + 10 * force) * p,
        0.48 + (1 - fall) * y,
        z,
      );
      m.scale.set(r, r * (1.51 - p * 0.6), r * 1.26);
      m.visible = z < 30;
    });
  };
}
