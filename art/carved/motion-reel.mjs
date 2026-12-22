// Actual game rigs, driven on the same attack clocks at one third speed.
// Draw labels separately so none of this staging ships in the game.
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
export async function reel(page, rows, army, rulers) {
  const out = "scratch/identity/poses";
  mkdirSync(out, { recursive: true });
  const towers = rows.flat().filter((a) => a[0] === "tower");
  const pick = (items, ids) => ids.map((k) => items.find((a) => a[1] === k));
  const sheets = [
    [
      "The six heroes",
      rows.map((r) => r[0]),
      ["arrow", "sweep", "lightning", "spirit", "beam", "lob"],
    ],
    [
      "Wind up and release",
      pick(towers, [4, 13, 15, 11, 7, 30]),
      ["pierce", "spikes", "pierce", "heal", "lightning", "lob"],
    ],
    ["On the march", pick(army, [1, 2, 4, 7, 9, 11]), []],
    ["At the gates", [army[0], ...pick(army, [5, 6, 8, 10]), army[3]], []],
    ["The rulers", rulers, []],
  ];
  await page.evaluate(async () => {
    const { studio, camera, renderer, T, view } = window.stage;
    const { attackPlan, pose } = await import("./contact.js");
    const { strike, recoil, walk, enemyPose } = await import("./motion.js");
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext("2d");
    const elevation = 0.54,
      sin = Math.sin(elevation),
      cos = Math.cos(elevation);
    renderer.setSize(1200, 800);
    camera.position.set(0, 24 * sin, 24 * cos);
    camera.lookAt(0, 0, 0);
    Object.assign(camera, { left: -8.25, right: 8.25, bottom: -5.5, top: 5.5 });
    camera.updateProjectionMatrix();
    let rulersOnStage = false;
    let cast = [],
      title;
    window.arrange = ([heading, items, kinds]) => {
      for (const m of cast) studio.remove(m.root);
      title = heading;
      rulersOnStage = items.length === 9;
      cast = items.map(([kind, k, label], i) => {
        const root = new T.Group(),
          body = new T.Group();
        root.add(body);
        const unit = { type: k, hero: k, level: 1, id: i + 1, angle: -0.65 };
        if (kind === "hero") view.hero(body, unit);
        if (kind === "tower") view.build(body, unit);
        if (kind === "enemy") view.enemy(body, unit);
        if (kind === "bare") {
          view.enemy(body, unit);
          body.userData.shell.visible = false;
        }
        if (kind === "boss") {
          view.boss(body, Math.min(k, 7), k === 7 ? 0 : 1);
          unit.type = 3;
          unit.angle = k === 0 ? -1.07 : -0.41;
        }
        const baseline = rulersOnStage
          ? [112, 111, 122, 120, 134, 130, 130, 132, 132][i]
          : 229;
        body.rotation.y = unit.angle;
        root.scale.setScalar(
          rulersOnStage
            ? [0, 1, 4].includes(k)
              ? 0.36
              : 0.412
            : kind === "hero"
              ? 0.81
              : kind === "enemy" || kind === "bare"
                ? k === 8 || k === 10 || k === 5 || k === 2 || k === 9
                  ? 0.689
                  : 0.88
                : 0.91,
        );
        root.position.set(
          ((i % 3) - 1) * 5.25,
          0,
          (rulersOnStage
            ? ((91 + baseline + 215 * Math.floor(i / 3) - 400) * 11) / 800
            : i < 3
              ? -1.15
              : 3.36) / sin,
        );
        studio.add(root);
        return {
          root,
          body,
          unit,
          label,
          baseline,
          kind,
          side: 1,
          plan: attackPlan(kinds[i] ?? "hurt", 6, kinds[i] ? undefined : k),
        };
      });
    };
    window.take = (frame) => {
      const time = (frame * 1000) / (rulersOnStage ? 48 : 72);
      for (const [i, m] of cast.entries()) {
        const { unit, body, kind, plan } = m;
        body.position.y = 0;
        body.rotation.set(0, unit.angle, 0);
        const age = ((time + 464 - (i % 3) * 44) % 560) - 100;
        const motion = pose(
          kind === "enemy" || kind === "bare" ? null : plan,
          age,
          false,
        );
        if (kind === "hero") strike(body, unit, motion, 0, time, false);
        if (kind === "tower") recoil(body, unit, motion, time, age, plan);
        if (kind === "enemy" || kind === "bare" || kind === "boss") {
          if (unit.type === 7) body.position.y = 0.46;
          const progress = Math.min(1, time / 1160);
          if (unit.type === 11) unit.windup = 2.4 * (1 - progress);
          walk(m, unit, 1 / 72, time, rulersOnStage ? 0 : 0.046, false);
          const warning = rulersOnStage
            ? Math.max(0, (unit.id === 6 ? 2.2 : 1.7) - time / 1000)
            : 0;
          enemyPose(
            m,
            unit,
            rulersOnStage ? pose(null) : motion,
            warning,
            time,
            false,
            unit.type === 8 ? progress : 0,
          );
          body.userData.wings?.forEach(
            (wing, j) =>
              (wing.rotation.z = (j ? 1 : -1) * 0.6 * Math.sin(time * 0.013)),
          );
        }
      }
      renderer.render(studio, camera);
      ctx.fillStyle = "#112c30";
      ctx.fillRect(0, 0, 1200, 800);
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffe1af";
      ctx.font = "38px Georgia";
      ctx.fillText(title, 43, 57);
      ctx.textAlign = "right";
      ctx.font = "bold 17px Arial";
      ctx.fillStyle = "#e7b47c";
      ctx.fillText(
        "EMBERWATCH    ◆    THE CARVED KINGDOM    /    " +
          (rulersOnStage ? "½ SPEED" : "⅓ SPEED"),
        1156,
        50,
      );
      for (const [i, m] of cast.entries()) {
        const x = 600 + ((i % 3) - 1) * 382,
          y = rulersOnStage ? 91 + 215 * Math.floor(i / 3) : i < 3 ? 91 : 419;
        ctx.fillStyle = "#ecd5ab";
        ctx.beginPath();
        ctx.roundRect(x - 182, y, 364, rulersOnStage ? 202 : 311, 11);
        ctx.fill();
        ctx.fillStyle = "#583a2730";
        ctx.beginPath();
        ctx.ellipse(
          x,
          y + m.baseline,
          rulersOnStage ? 52 : 73,
          rulersOnStage ? 11 : 19,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.fillStyle = "#402c21";
        ctx.font = "bold 22px Arial";
        ctx.textAlign = "center";
        ctx.fillText(m.label, x, y + (rulersOnStage ? 188 : 289));
      }
      ctx.shadowColor = "#29182052";
      ctx.shadowOffsetY = 6;
      ctx.shadowBlur = 7;
      ctx.drawImage(renderer.domElement, 0, 0);
      ctx.shadowColor = "transparent";
      ctx.font = "16px Arial";
      ctx.fillStyle = "#e5ca98";
      ctx.fillText(
        "Movement study     /     Game models on a studio stage",
        600,
        774,
      );
      return canvas.toDataURL("image/jpeg", 0.95);
    };
  });
  let n = 0;
  for (const sheet of sheets) {
    await page.evaluate((sheet) => arrange(sheet), sheet);
    for (let i = 0; i < (sheet[1].length === 9 ? 132 : 84); i++) {
      const uri = await page.evaluate((i) => take(i), i);
      writeFileSync(
        out + "/" + String(n++).padStart(3, "0") + ".jpg",
        Buffer.from(uri.split(",")[1], "base64"),
      );
    }
  }
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-framerate",
    "24",
    "-i",
    out + "/%03d.jpg",
    "-frames:v",
    String(n),
    "-c:v",
    "libx264",
    "-threads",
    "3",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-crf",
    "17",
    "art/carved/review/Movement.mp4",
  ]);
}
