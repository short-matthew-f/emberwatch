// Test the actual wave plan and renderer. Only this harness controls the clock.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 760 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.stack.slice(0, 400));
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 240));
  });
  await page.route("**/ferry-play.js", async (route) => {
    const response = await route.fetch(),
      src = await response.text();
    await route.fulfill({
      response,
      body:
        src.slice(0, src.lastIndexOf("requestAnimationFrame(frame);")) +
        `
 // Use normal player purchases around the crystals so the undefended
 // approach cannot end the trial before the scheduled exit.
 for(const site of maps[s.map].sites){
   let placed=0;
   for(let i=0; i<40&&placed<(id==="glass"&&s.wave===7 ? 5:7);i++){
     const a=i*2.4, r=3+Math.floor(i/8)*2;
     const q={x:site.point.x+Math.sin(a)*r,z:site.point.z+Math.cos(a)*r,heading:a-Math.PI,type:hero.kit[0]};
     if (!placementBlock(s,q)&&!act(s,player,{op:"place",...q}))placed++;
   }
 }
 window.sceneCheck=(offset,zoom)=>{
   if(offset!==null && s.phase==="Build")ready();
   const exit=(s.round?.plan??maps[s.map].plan(s.wave,s)).eruption;
   if(offset!==null){
    while(s.phase==="Battle" && s.time<exit.at+offset-.001)step();
    if(zoom){focus(zoom);view.pan(exit.x,exit.z);}
   }
   view.draw(s,1,-1,point,null,false,0);
   hud();
   return [s.phase,s.wave,s.enemies.filter(e=>e.emerged).length,document.querySelector(".burrowTag")?.textContent];
 };
 sceneCheck(null);`,
    });
  });
  for (const id of ["glass", "palace"])
    for (const wave of [5, 7]) {
      if (process.env.WAVE && +process.env.WAVE !== wave) continue;
      await page.emulateMedia({
        reducedMotion: wave === 7 ? "reduce" : "no-preference",
      });
      await page.goto(
        (process.env.URL || "http://localhost:3000/") +
          "ferry.html?map=" +
          id +
          "&hero=0&wave=" +
          wave,
      );
      await page.waitForFunction(() => window.sceneCheck !== undefined);
      const draw = async (t, z) =>
        page.evaluate(([t, z]) => window.sceneCheck(t, z), [t, z]);
      const snap = async (name) => {
        if (process.env.SHOTS)
          await page.screenshot({
            path: process.env.SHOTS + "/" + id + wave + "-" + name + ".jpg",
            quality: 93,
          });
      };
      assert.deepEqual(errors, []);
      const start = await draw(null);
      console.log(id, start);
      assert.equal(start[1], wave);
      assert.match(start[3], /\+[46]$/);
      await snap("build");
      await page.keyboard.press("g");
      const warning = await draw(-7.95);
      assert.match(warning[3], /8s$/);
      await snap("rumble");
      assert.equal((await draw(-0.35))[2], 0);
      await snap("crack");
      const impact = await draw(0.15);
      assert.equal(impact[2], 1);
      assert.equal(impact[3], undefined);
      await snap("impact");
      await draw(0.45, 2.3);
      await snap("burst");
      const pack = await draw(1.65);
      assert.equal(pack[2], id === "palace" && wave === 5 ? 4 : 6);
      await snap("column");
      const end = await draw(5.2, 1);
      assert.equal(end[0], "Battle");
      assert.deepEqual(errors, []);
      console.log(id, wave, pack[2], "OK");
    }
} finally {
  await browser.close();
}
