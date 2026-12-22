import { clasp } from "./marquetry.js";
import * as T from "./three.module.js";

// One static point buffer for the whole board. Drifting paper, floating
// cinders and snow share the same shader and need no frame-by-frame uploads.
export function weatherFinish(id, width, depth) {
  const snow = ["thaw", "hearths", "pass", "temple"].includes(id);
  const leaf = id === "keep" || id === "vale";
  const paper = ["market", "fair", "dye", "harvest", "glass", "hill"].includes(
    id,
  );
  const ember = ["kiln", "shore", "roundhouse", "crown"].includes(id);
  const pigments = {
    keep: [0xd44a1b, 0xffcb52],
    vale: [0xf68821, 0xffec76],
    mines: [0xbe77ff, 0xffe0af],
    bastion: [0x9677ff, 0x6efaff],
    temple: [0xffe18a, 0xfffefa],
    harvest: [0xff9128, 0xffdf74],
    glass: [0xaaff89, 0xff9fca],
    hill: [0xff6d28, 0xfec65b],
    market: [0xffdb78, 0xff8353],
    fair: [0xff6a94, 0xffe06c],
    dye: [0xcc9fff, 0xff96bc],
    palace: [0xffb648, 0xffeda7],
    light: [0x8be7ff, 0x9dffda],
  };
  const [a, b] =
    pigments[id] ?? (ember ? [0xff782f, 0xffe58f] : [0x93eaff, 0xffffec]);
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      clock: { value: 0 },
      extent: { value: new T.Vector2(width, depth) },
      scale: { value: 1 },
      hue: { value: new T.Color(a) },
      tip: { value: new T.Color(b) },
      fall: { value: snow ? -2.6 : leaf ? -1.27 : paper ? -1.65 : ember ? 2.3 : 0.55 },
    },
    defines: leaf ? { LEAF: 1 } : paper ? { PAPER: 1 } : snow ? { SNOW: 1 } : {},
    vertexShader: `
      uniform float clock, scale, fall;
      uniform vec2 extent;
      varying float seed, fade;
      void main(){
        seed=fract(position.y*2.134+position.z*.71);
        float t=clock*(.6+seed*.67);
        vec3 p=position;
        float life=fract((p.y+fall*t)/8.);
        fade=smoothstep(.0,.22,life)*(1.-smoothstep(.72,1.,life));
        p.y=life*10.;
        p.x=mod(p.x+extent.x+t*1.36,2.*extent.x)-extent.x;
        p.z+=sin(t*1.6+seed*50.)*1.46;
        gl_PointSize=clamp((.45+.55*seed)*scale,2.,15.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float clock;
      uniform vec3 hue, tip;
      varying float seed, fade;
      void main(){
        vec2 q=2.*gl_PointCoord-1.;
        float a=clock*(.7+seed)+seed*31.;
        float r=length(q);
        float opacity;
        #ifdef LEAF
          vec2 uv=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
          uv.y*=1.55+.52*sin(a*2.);
          float edge=length(uv)+.095*cos(6.*atan(uv.y,uv.x+.0001));
          opacity=1.-smoothstep(.57,.8,edge);
          opacity*=.65+.35*smoothstep(.0,.12,abs(uv.y));
        #elif defined(PAPER)
          vec2 uv=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
          opacity=1.-smoothstep(.62,.95,abs(uv.x)+abs(uv.y)*(1.6+sin(a*1.7)*.46));
        #elif defined(SNOW)
          opacity=1.-smoothstep(.04,.68,r);
        #else
          float star=abs(q.x*q.y);
          opacity=(1.-smoothstep(.01,.06,star))*(1.-smoothstep(.06,.92,r));
          opacity+=.26*(1.-smoothstep(.1,1.,r));
        #endif
        gl_FragColor=vec4(mix(hue,tip,seed),opacity*fade*.86);
        #include <colorspace_fragment>
      }`,
  });
}

// Pooled chips launch from the actual play, even when the hero is elsewhere.
export function prizeBurst(parent, group, mesh, gem) {
  const crown = group(parent);
  const sparks = Array.from({ length: 18 }, (_, i) =>
    mesh(
      crown,
      gem,
      i % 3 === 0 ? "#ffb337" : i % 3 === 1 ? "#fff9ce" : "#66ffea",
      0,
      0,
      0,
      1,
      1,
      1,
    ),
  );
  let event, start;
  return (s, board, clock, reduced) => {
    const next = s.watch?.reward;
    if (event !== next) {
      event = next;
      start = clock;
      if (event)
        crown.position.set(
          event.x,
          board.surface?.(event.x, event.z) ?? 0,
          event.z,
        );
    }
    const t = (clock - start) / 930;
    crown.visible =
      !!event && !reduced && s.phase === "Battle" && t >= 0 && t < 1;
    if (!crown.visible) return;
    sparks.forEach((spark, i) => {
      const angle = 2.4 * i;
      const r = (3.5 + (i % 6)) * t;
      spark.position.set(
        r * Math.cos(angle),
        0.5 + (19 + (i % 7)) * t - 19 * t * t,
        r * Math.sin(angle),
      );
      spark.rotation.z = angle + t * 5;
      const size = (1 - t) * 0.79;
      spark.scale.set(size, 2.8 * size, size);
    });
  };
}

// The river boards have their own dimensions. Inlay only the rim so that
// all of the original terrain remains available for placement.
export function riverTrim(g, { group, box, cyl, ball }, w, d, inset, enamel) {
  const gold = 0xf9b547;
  for (const sign of [-1, 1]) {
    box(g, enamel, 0, inset, d * sign, w * 2, 0.56, 0.88);
    box(g, enamel, w * sign, inset, 0, 0.88, 0.56, d * 2);
    for (const edge of [-0.43, 0.43]) {
      box(g, gold, 0, inset + 0.3, d * sign + edge, w * 2, 0.16, 0.14);
      box(g, gold, w * sign + edge, inset + 0.3, 0, 0.14, 0.16, d * 2);
    }
    for (const side of [-1, 1]) {
      const detail = group(g, w * sign, inset + 0.29, d * side);
      clasp({ group, box, cyl, ball }, detail, 0, 0, 0, 1.04);
      for (let j = 0; j < 3; j++) {
        const length = 2.38 + 1.4 * j;
        box(
          detail,
          gold,
          -sign * length,
          0.13,
          0,
          0.94,
          0.24,
          0.94,
        ).rotation.y = 0.785;
        box(
          detail,
          gold,
          0,
          0.13,
          -side * length,
          0.94,
          0.24,
          0.94,
        ).rotation.y = 0.785;
      }
    }
  }
}
export function dormer(g, box, y, pigment) {
  const oak = 0x613827;
  box(g, oak, -0.56, y, 1.14, 1.26, 1.19, 1.34);
  for (const side of [-1, 1]) {
    box(g, "#ffdf89", -0.56 + side * 0.24, y, 1.84, 0.35, 0.74, 0.1);
    for (const front of [false, true])
      box(
        g,
        front ? 0xffbe60 : pigment,
        -0.56 + side * 0.4,
        y + 0.68,
        front ? 1.99 : 1.17,
        1.05,
        0.22,
        front ? 0.13 : 1.61,
      ).rotation.z = -side * 0.59;
  }
}
