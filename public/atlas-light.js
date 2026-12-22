import * as T from "./three.module.js";
import { finishBoard } from "./carved.js";

// Sky, direct light, key strength, horizontal displacement and elevation.
// The orthographic projection stays fixed so every route still registers.
const light = {
  4: [0xffecda, 0xffda9c, 2.58, -59, 80],
  5: [0xb2dcff, 0xffe4ab, 2.49, 63, 96],
  6: [0xe8beff, 0xffb879, 2.12, -77, 95],
  7: [0xffd0b5, 0xffcc77, 2.98, -86, 85],
  8: [0xb5f9ed, 0xfff2bc, 2.28, 32, 95],
  9: [0xc7e9ff, 0xffddc3, 2.57, 52, 112],
  10: [0xa8d3ff, 0xffd9a6, 2.35, -68, 91],
  11: [0xd8bbed, 0xffab6f, 2.16, 82, 77],
  12: [0x8696df, 0xabcfff, 1.61, -67, 100],
  13: [0xb3d1ee, 0xffc392, 2.47, -72, 80],
  14: [0xc1eae5, 0xffe5ab, 2.44, -51, 90],
  15: [0xbbdeff, 0xe3f5ff, 2.28, 52, 98],
  16: [0xdbcffd, 0xffd28c, 2.39, 68, 85],
  17: [0xf7cdcc, 0xffe4a6, 2.53, -59, 99],
  18: [0x9c8fec, 0xffc490, 1.16, -78, 81],
};
export function setLight(id, sky, sun) {
  const [ambient, tint, level, x, y] = light[id];
  sky.color.setHex(ambient);
  sky.groundColor.setHex(0xa57a78);
  sky.intensity = id === 18 ? 0.85 : 1.59;
  sun.color.setHex(tint);
  sun.position.set(x, y, 39);
  sun.intensity = level;
}

// Shallow ripples in the blue lacquer. Reuse the game's wood finish on land.
export function varnish(material, animate) {
  finishBoard(material, "wood", false);
  const finish = material.onBeforeCompile,
    clock = { value: 0 };
  animate((t) => (clock.value = t));
  material.customProgramCacheKey = () => "atlas-varnish";
  material.onBeforeCompile = (shader) => {
    finish(shader);
    shader.uniforms.tideClock = clock;
    shader.fragmentShader =
      "uniform float tideClock;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
     #include <color_fragment>
     vec2 field=boardPoint.xz;
     float falloff=dot(field/vec2(75.,54.),field/vec2(75.,54.));
     float dab=sin(field.x*.23+cos(field.y*.37))*sin(.29*field.y+.1*field.x);
     // Cool stain in recesses, patches of sunlight on the raised relief.
     float patchLight = smoothstep(-.8,.85,sin(field.x*.106+field.y*.078)+.51*dab);
     diffuseColor.rgb*=mix(vec3(.72,.83,.97),vec3(1.16,1.1,1.),patchLight);
     diffuseColor.rgb*=clamp(1.12-.33*falloff+.085*dab,.41,1.12);
     if(boardPoint.y < -5.0) diffuseColor.rgb*=vec3(.39,.41,.47);
     if(boardPoint.y<.82 && boardPoint.y>-.09 && diffuseColor.b>diffuseColor.r*2.3 && diffuseColor.b>diffuseColor.g*.84) {
       float n=field.y*1.55+.68*sin(field.x*.71+field.y*.57+tideClock)+tideClock*1.15;
       float glint=sin(n+.28*sin(n+field.x*.4))*sin(.42*field.x+.65*field.y-tideClock*.78);
       diffuseColor.rgb*=.82+.23*glint+.22*dab;
       diffuseColor.rgb+=vec3(.08,.25,.24)*smoothstep(.86,1.,glint)*.66;
     }
   `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
       if(boardPoint.y > .35) {
         vec3 eye = normalize(vViewPosition);
         float rim = 1.-clamp(dot(eye, normal),0.,1.);
         float sheen = max(0.,dot(normal,normalize(vec3(-.35,.58,.74))));
         outgoingLight += vec3(1.,.83,.54)*(.065*rim*rim+.18*pow(sheen,24.));
       }
       #include <opaque_fragment>
      `,
    );
  };
}

// Instanced soft contact marks and pools of light. One transparent batch
// per finish, independent of the number of lanterns and small buildings.
export function washes(materials, mesh, shape) {
  const plane = shape("wash", () =>
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  );
  function pass(key, tint, additive) {
    const mat = new T.MeshBasicMaterial({
      color: tint,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
    });
    mat.forceSinglePass = true;
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec2 washUV;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nwashUV=uv*2.-1.;",
        );
      shader.fragmentShader =
        "varying vec2 washUV;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
     #include <color_fragment>
     float r=length(washUV);
     diffuseColor.a*=${additive ? "pow(max(0.,1.-r),2.5)*.89" : "(1.-smoothstep(.18,1.,r))*.59"};
    `,
        );
    };
    materials.set(key, mat);
    const batch = mat.clone();
    batch.color.setHex(0xffffff);
    batch.onBeforeCompile = mat.onBeforeCompile;
    batch.customProgramCacheKey = mat.customProgramCacheKey;
    materials.set("actor-" + mat.uuid, batch);
    return (g, x, y, z, w, d = w) => mesh(g, plane, key, x, y, z, w, 1, d);
  }
  return {
    pass,
    shade: pass("shade", 0x261125, false),
    glow: pass("glow", 0xff8726, true),
    shine: pass("shine", 0x38caff, true),
  };
}
