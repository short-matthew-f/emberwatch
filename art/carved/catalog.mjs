// Local proof sheets. Read the same constructors and lenses used for play.
// No runtime debug routes, player storage or live server are required.
import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { heroes, maps } from "../../public/campaign.js";
import { towers } from "../../public/game.js";
import { enemies } from "../../public/tactics.js";
import { chapters } from "../../public/progression.js";
const dir = "art/carved/review";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME ||
    process.env.HOME +
      "/.cache/ms-playwright/chromium-1155/chrome-linux/chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(-600));
  });
  await p.route("**/*", (r) => {
    const name = new URL(r.request().url()).pathname.slice(1);
    if (!name)
      return r.fulfill({
        contentType: "text/html",
        body: '<body style="margin:0"><div id="game"></div></body>',
      });
    if (!/^[\w.-]+\.js$/.test(name)) return r.abort();
    const folder = name.startsWith("three.")
      ? "node_modules/three/build/"
      : name === "GLTFExporter.js"
        ? "node_modules/three/examples/jsm/exporters/"
        : "public/";
    let src = readFileSync(folder + name, "utf8");
    if (name === "view.js")
      src = src.replace(
        "    draw,\n    canvas,",
        "    draw,\n    canvas,\n    T,build,hero,enemy,boss,",
      );
    if (name === "GLTFExporter.js")
      src = src.replace("from 'three';", "from './three.module.js';");
    return r.fulfill({ contentType: "text/javascript", body: src });
  });
  await p.goto("http://art.local/");
  const rows = heroes.map((h, k) => [
    ["hero", k, h.name],
    ...h.kit.map((t) => ["tower", t, towers[t].name]),
  ]);
  const army = [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => [
    "enemy",
    k,
    enemies[k][0],
  ]);
  army.splice(3, 0, ["bare", 2, "Brute · exposed"]);
  const rulers = chapters.flatMap((id) =>
    id === 7
      ? [
          ["boss", 7, "Moonrift · pale"],
          ["boss", 8, "Moonrift · dark"],
        ]
      : [["boss", id, maps[id].boss]],
  );
  const pieces = [...rows.flat(), ...army, ...rulers];
  const write = (file, uri) =>
    writeFileSync(file, Buffer.from(uri.split(",")[1], "base64"));
  await p.evaluate(async () => {
    const { createView } = await import("./view.js");
    localStorage.graphics = "2";
    const root = document.getElementById("game");
    const view = createView(root),
      { T } = view;
    const renderer = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(256, 256);
    const studio = new T.Scene(),
      camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    const sun = new T.DirectionalLight(0xfff0d2, 2.05),
      rim = new T.DirectionalLight(0xb5e4ff, 1.55);
    sun.position.set(-4, 8, 5);
    rim.position.set(3, 4, -5);
    studio.add(sun, rim, new T.HemisphereLight(0xfff8fa, 0xc4bad6, 1.56));
    const workshop = new T.Scene();
    window.stage = { studio, camera, renderer, T, view, workshop };
    const bounds = new T.Box3(),
      v = new T.Vector3();
    function project(g, alt) {
      g.updateMatrixWorld(true);
      const target = new T.Vector3(0, 1, 0);
      camera.position.set(5, alt ? 14.91 : 7.3, 10).add(target);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      bounds.makeEmpty();
      g.traverseVisible((o) => {
        if (!o.isMesh) return;
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++)
          bounds.expandByPoint(
            v
              .fromBufferAttribute(pos, i)
              .applyMatrix4(o.matrixWorld)
              .applyMatrix4(camera.matrixWorldInverse),
          );
      });
      const mid = bounds.getCenter(new T.Vector3()),
        size = bounds.getSize(new T.Vector3());
      const r = 0.565 * Math.max(size.x, size.y);
      if (!Number.isFinite(r) || r < 0.25 || r > 12)
        throw Error("Unexpected bounds for " + g.name);
      Object.assign(camera, {
        left: mid.x - r,
        right: mid.x + r,
        bottom: mid.y - r,
        top: mid.y + r,
      });
      camera.updateProjectionMatrix();
      renderer.render(studio, camera);
      return { uri: renderer.domElement.toDataURL(), size: 2 * r };
    }
    window.model = ([kind, k, name], i, level = 1) => {
      let bank = view;
      if (kind === "boss" && k > 0) bank = createView(root, Math.min(k, 7));
      const g = new T.Group();
      g.name = name;
      if (kind === "tower")
        bank.build(g, { type: k, level, branch: level >= 3 ? 3 : 0 });
      else if (kind === "hero") bank.hero(g, { hero: k, level: 1, slot: 0 });
      else
        bank.enemy(g, {
          type: kind === "boss" ? 3 : k,
          lane: k === 7 ? 0 : 1,
          plated: kind === "enemy" && k === 2,
        });
      if (g.userData.shell) g.userData.shell.visible = kind !== "bare";
      if (g.userData.cape) g.userData.cape.rotation.x = 0.42;
      studio.add(g);
      const still = project(g, false),
        small = project(g, true);
      studio.remove(g);
      if (level === 1) {
        g.position.set((i % 6) * 10, 0, Math.floor(i / 6) * 10);
        workshop.add(g);
      }
      if (bank !== view) bank.dispose();
      return [still.uri, small.uri, small.size];
    };
    window.exportSet = async () => {
      const { GLTFExporter } = await import("./GLTFExporter.js");
      const paints = new Map();
      workshop.traverse((o) => {
        // Runtime metadata points to other meshes. Keep pivots as named nodes.
        for (const [key, val] of Object.entries(o.userData))
          if (val?.isObject3D && !val.name) val.name = key;
        o.userData = {};
        if (!o.isMesh) return;
        const old = o.material;
        if (!paints.has(old))
          paints.set(
            old,
            new T.MeshStandardMaterial({
              color: old.color,
              vertexColors: old.vertexColors,
              roughness: 0.63,
              side: T.DoubleSide,
            }),
          );
        o.material = paints.get(old);
      });
      const bytes = await new GLTFExporter().parseAsync(workshop, {
        binary: true,
        trs: true,
      });
      return await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.readAsDataURL(new Blob([bytes]));
      });
    };
    window.showMap = async (id) => {
      const { fresh, join } = await import("./game.js");
      const s = fresh(id, 0, Array(8).fill(7), 0);
      join(s, 1, "Warden", { hero: 1 });
      s.phase = "Victory";
      s.wave = 8;
      const game = createView(root, id);
      game.draw(s, 1, -1, { x: -100, z: -100 }, null, false, 0, null);
      const shot = game.canvas.toDataURL("image/jpeg", 0.94);
      game.dispose();
      return shot;
    };
  });
  if (process.argv.includes("--portraits")) {
    const { stageHeroes } = await import("./portraits.mjs");
    await p.evaluate(
      stageHeroes,
      heroes.map((h) => h.name),
    );
    write(
      "art/carved/models/Portraits.glb",
      await p.evaluate(() => exportSet()),
    );
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--motion")) {
    const { reel } = await import("./motion-reel.mjs");
    await reel(p, rows, army, rulers);
    assert.deepEqual(errors, []);
  } else {
    const gallery = [];
    for (const [i, piece] of pieces.entries()) {
      const [uri, small, size] = await p.evaluate(
        ([piece, i]) => model(piece, i),
        [piece, i],
      );
      gallery.push({ name: piece[2], uri, small, size });
      if (piece[0] === "tower")
        await p.evaluate((piece) => model(piece, 0, 5), piece);
    }
    console.log("Rendered", gallery.length, "pieces");
    {
      write(
        "art/carved/models/Kingdom.glb",
        await p.evaluate(() => exportSet()),
      );
      console.log("Exported the model collection");
    }
    const plans = [];
    for (const id of chapters) {
      const uri = await p.evaluate((id) => showMap(id), id);
      plans.push({ name: maps[id].name, uri });
      write(dir + "/Board-" + id + ".jpg", uri);
      console.log("Rendered", maps[id].name);
    }
    await p.evaluate(
      ({ gallery, plans }) => {
        document.body.innerHTML = `<style>
 body{background:#132d30;color:#f5e6c6;font-family:Arial;-webkit-print-color-adjust:exact}
 *{box-sizing:border-box}
 section{width:1280px;height:1120px;padding:42px 52px;background:radial-gradient(ellipse at top,#244949,#10272c 90%);break-after:page}
 header{display:flex;align-items:baseline;justify-content:space-between;padding-bottom:16px;border-bottom:2px solid #a67943;margin-bottom:21px}
 h1{font:normal 39px Georgia;margin:0}small{font:bold 14px Arial;letter-spacing:3px;color:#eac385}
 article{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}
 figure{margin:0;background:#efe1c0;border-radius:7px;text-align:center;color:#271d16;position:relative;height:147px;overflow:hidden}
 figure:first-child, .hero{background:#deb16b}
 img{height:120px;filter:drop-shadow(2px 4px 2px #3b241d40)}
 figcaption{font-weight:600;font-size:14px}
 .tiny{position:absolute;bottom:28px;right:6px;filter:none}
 #army figure{background:#f0d4ae}
 h2{font:25px Georgia;color:#f5d598;margin:24px 0 15px}
 #army .bosses{grid-template-columns:repeat(3,1fr)}
 #army .bosses figure{height:180px;background:#cfb495}
 #army .bosses img{height:150px}
 #maps article{grid-template-columns:repeat(3,1fr);gap:16px}
 #maps figure{height:auto;background:#0c2227;color:#fff0cc;padding-bottom:12px}
 #maps aside{padding:28px 25px;border:1px solid #986f41;border-radius:7px;letter-spacing:.1px;font:17px/1.5 Arial;color:#efdebb} #maps aside b{font:26px Georgia;color:#efbd7d;display:block;margin-bottom:15px}
 #maps img{width:100%;height:auto;filter:none;margin-bottom:6px}
 @page{size:1280px 1120px;margin:0}
 </style>`;
        function card({ name, uri, small, size }, i, isHero = false) {
          const width = Math.round(size * 13);
          return (
            '<figure class="' +
            (isHero && i % 6 === 0 ? "hero" : "") +
            '"><img src="' +
            uri +
            '">' +
            (small
              ? '<img class="tiny" style="height:' +
                width +
                'px" src="' +
                small +
                '">'
              : "") +
            "<figcaption>" +
            name +
            "</figcaption></figure>"
          );
        }
        function sheet(id, title, subtitle, contents) {
          document.body.insertAdjacentHTML(
            "beforeend",
            '<section id="' +
              id +
              '"><header><h1>' +
              title +
              "</h1><small>EMBERWATCH &nbsp; ◆ &nbsp; " +
              subtitle +
              "</small></header>" +
              contents +
              "</section>",
          );
        }
        const grid = (items) =>
          "<article>" +
          items.map((a, i) => card(a, i, true)).join("") +
          "</article>";
        sheet(
          "kits",
          "The Carved Kingdom",
          "HEROES AND DEFENSES  ·  INSETS AT BOARD SCALE",
          grid(gallery.slice(0, 36)),
        );
        sheet(
          "army",
          "Across the gates",
          "THE OPPOSITION",
          "<h2>Field units</h2>" +
            grid(gallery.slice(36, 48)) +
            '<h2>Bosses</h2><article class="bosses">' +
            gallery
              .slice(48)
              .map((a) => card({ ...a, small: null }))
              .join("") +
            "</article>",
        );
        if (plans.length)
          sheet(
            "maps",
            "The eight boards",
            "CAMPAIGN",
            grid(plans).replace(
              "</article>",
              "<aside><b>Reading the board</b>Trace the pale roads inward from the gates. Look for raised crossings, narrow approaches and separate crystals. Each plate shows the full board without the interface.</aside></article>",
            ),
          );
        return Promise.all(Array.from(document.images, (x) => x.decode()));
      },
      { gallery, plans },
    );
    for (const id of ["kits", "army", "maps"])
      await p.locator("#" + id).screenshot({ path: dir + "/" + id + ".png" });
    await p.pdf({
      path: "docs/Emberwatch-Carved-Kingdom.pdf",
      preferCSSPageSize: true,
      printBackground: true,
    });
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}
