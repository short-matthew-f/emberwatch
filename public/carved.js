// Rigid modules from the workshop. Decode once per battlefield and reuse
// the geometry for every miniature, including all four hooves.
import * as T from "./three.module.js";
import { pieces } from "./carved-pieces.js";

const restAngle = -1.58,
  raisedAngle = -2.09,
  strikeAngle = 0.245;

export function miniatures(shapes, materials) {
  function part(g, name, x = 0, y = 0, z = 0) {
    const key = "carved-" + name;
    if (!shapes.has(key)) {
      const bytes = Uint8Array.from(atob(pieces[name]), (v) => v.charCodeAt(0));
      const view = new DataView(bytes.buffer);
      const positions = new Float32Array((bytes.length / 21) * 9);
      const colors = new Float32Array(positions.length);
      for (let i = 0, j = 0; i < bytes.length; i += 21) {
        for (let k = 0; k < 9; k++, j++) {
          positions[j] = view.getInt16(i + 3 + k * 2, true) / 4096;
          colors[j] = (bytes[i + (k % 3)] / 255) ** 2.2;
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
      geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
      geometry.computeVertexNormals();
      shapes.set(key, geometry);
    }
    if (!materials.has("paint"))
      materials.set(
        "paint",
        new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
      );
    const result = new T.Mesh(shapes.get(key), materials.get("paint"));
    result.position.set(x, y, z);
    g.add(result);
    return result;
  }
  return {
    hammer(g) {
      part(g, "stand");
      const arm = (g.userData.hammer = part(g, "arm", 0, 1.02, -0.27));
      arm.rotation.x = restAngle;
    },
    ram(g) {
      part(g, "ram");
      g.userData.ramHead = part(g, "head", 0, 0.94, 0.345);
      g.userData.feet = [];
      for (const side of [-1, 1])
        for (const rest of [-0.666, 0.35]) {
          const foot = part(g, "foot", side * 0.331, 0.22, rest);
          foot.userData = { side: side * Math.sign(rest), rest };
          g.userData.feet.push(foot);
        }
    },
  };
}

const smooth = (t) => t * t * (3 - 2 * t);
export function windHammer(model, wind, now, reduced) {
  const arm = model.body.userData.hammer;
  if (reduced) {
    arm.rotation.x = restAngle;
    model.hammerYaw = model.body.rotation.y;
    model.swingStart = undefined;
    return;
  }
  if (wind) {
    // Finish contact as the server resolves its 450ms telegraph.
    const left = Math.max(0, Math.min(0.45, wind.warning));
    model.swingStart ??= model.hammerYaw ?? model.body.rotation.y;
    const turn = model.body.rotation.y - model.swingStart;
    model.body.rotation.y =
      model.swingStart +
      Math.atan2(Math.sin(turn), Math.cos(turn)) *
        smooth(Math.min(1, (0.45 - left) / 0.24));
    arm.rotation.x =
      left > 0.21
        ? restAngle + (raisedAngle - restAngle) * smooth((0.45 - left) / 0.24)
        : left > 0.135
          ? raisedAngle
          : raisedAngle +
            (strikeAngle - raisedAngle) * ((0.135 - left) / 0.135) ** 2;
  } else {
    model.swingStart = undefined;
    model.hammerYaw = model.body.rotation.y;
    const t = Math.max(0, now - (model.contactAt ?? -Infinity));
    arm.rotation.x =
      t >= 520
        ? restAngle
        : t < 135
          ? strikeAngle - 0.11 * Math.sin((Math.PI * t) / 135)
          : strikeAngle + (restAngle - strikeAngle) * smooth((t - 135) / 385);
  }
}

// Finish only the static, cached board. Grain is evaluated in tabletop
// coordinates, so moving the camera never causes the pattern to slide.
export function finishBoard(material, kind, sunlight = true) {
  material.customProgramCacheKey = () => "carved-" + kind;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 boardPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      boardPoint=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    `,
      );
    const grain =
      kind === "felt"
        ? `
      vec2 cell=floor(p*32.);
      vec3 flecks=fract(vec3(cell.xyx)*.1031);
      flecks+=dot(flecks,flecks.yzx+33.33);
      float fuzz=fract((flecks.x+flecks.y)*flecks.z);
      float mottling=sin(.6*p.x+sin(.84*p.y))*cos(.8*p.y+sin(.9*p.x));
      float wash=sin(.19*p.x-.24*p.y+.63*sin(.34*p.x))*cos(.13*p.y+.22*p.x);
      diffuseColor.rgb*=.89+.19*fuzz+.084*mottling+.089*wash;
    `
        : `
      float bend=sin(.38*p.x+.5*p.y)+.33*sin(.86*p.x-p.y);
      float line=p.y*8.+2.1*bend+.23*sin(p.x*.8+p.y*2.)+.08*sin(10.*p.y+.7*p.x);
      float pores=sin(2.21*line+sin(.9*p.x+line*.3));
      float cuts=sin(line+sin(line*.37)*1.5);
      diffuseColor.rgb*=.97+.04*cuts+.06*sin(line*.47)-.16*pow(max(0.,cuts),9.)+.032*pores;
    `;
    shader.fragmentShader =
      "varying vec3 boardPoint;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nvec2 p=boardPoint.xz+boardPoint.y*vec2(.1,1.);\n" +
          grain +
          // The atlas applies its own moving glaze after this pass.
          (!sunlight ? "" : `
            vec2 uvBoard = p / vec2(64.,46.);
            float field = sin(p.x*.122 + p.y*.104 + .46*sin(p.y*.38));
            diffuseColor.rgb *= mix(vec3(.77,.85,1.),vec3(1.16,1.105,.96),.5+.5*field);
            diffuseColor.rgb *= clamp(1.09-.235*dot(uvBoard,uvBoard),.52,1.09);
          `),
      );
  };
}
