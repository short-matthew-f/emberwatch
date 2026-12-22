// Launch a local, isolated Playwright page with a Warden save. No live
// account, network join or production debug hooks. Replay at server tick rate.
import { chromium } from "playwright";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fresh, join, act } from "../../public/game.js";
import { checkpoint } from "../../public/recovery.js";
import assert from "node:assert/strict";
const dir = "art/carved/review";
const s = fresh(0, 0, [], 0);
join(s, 1, "Warden", { hero: 1 });
s.wave = 5;
const p = s.players[0];
p.x = -1.15;
p.z = 4.85;
assert(
  !act(s, p, { op: "place", type: 6, x: -4.75, z: 3, heading: -Math.PI / 2 }),
);
assert(!act(s, p, { op: "place", x: -2.55, z: 0.78, type: 5, heading: 0 }));
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME ||
    process.env.HOME +
      "/.cache/ms-playwright/chromium-1155/chrome-linux/chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.error(m.text().slice(-700));
    }
  });
  await page.addInitScript((save) => {
    localStorage.emberSoloRun = save;
    localStorage.emberGuide = "off";
    localStorage.graphics = "2";
    localStorage.emberMusic = "off";
  }, checkpoint(s));
  await page.route("**/app.js*", (r) => {
    const src =
      readFileSync("public/app.js", "utf8").replace(
        "  requestAnimationFrame(loop);",
        "  if(!window.manual)requestAnimationFrame(loop);",
      ) +
      `
window.table=async()=>{
 window.manual=true;
 const sim=await import('./game.js');
 const order=sim.forecast(s).gates.flatMap(g=>g.queue).find(v=>v.type===10);
 if(!order)throw Error("Expected a charger");
 const begin=performance.now();
 let frameTime=begin;
 Object.defineProperty(performance,'now',{value:()=>frameTime});
 last=begin;acc=0;setZoom(1);
 window.paintFrame=()=>{loop(frameTime);};
 window.closeup=()=>{setZoom(9);loop(frameTime)};
 window.charge=()=>{
  window.cues=[];
  const play=voices.play;
  voices.play=(kind,event={},listener)=>{
    const {x,z,id}=me();
    cues.push([frameTime-begin,kind,event,{id,x,z}]);
    play(kind,event,listener);
  };
  sim.act(s,me(),{op:'ready'});
  s.left=order.slot;s.next=0;
  tick(s,{},.05);
  const ram=s.enemies[0];
  if(ram.type!==10)throw Error("Wrong troop");
  Object.assign(ram,{x:-10,z:-2.59555,index:24,route:0,lane:0,offset:0,angle:.4,committed:false,windup:0,rushing:false});
  s.next=10;
  window.stepFrame=()=>{
    frameTime+=50;
    loop(frameTime);
    return [s.phase,ram.hp,ram.z,ram.windup,ram.stun,s.builds[1]?.damage,s.builds[0]?.hp];
  }
 };
 loop(frameTime);
};`;
    return r.fulfill({ body: src, contentType: "text/javascript" });
  });
  await page.goto(process.env.URL || "http://127.0.0.1:3145/");
  await page.click("#resumeSolo");
  await page.waitForSelector("#ready");
  await page.evaluate(() => window.table());
  await page.waitForTimeout(500);
  await page.evaluate(() => window.paintFrame());
  await page.screenshot({ path: dir + "/Emberfall.png", timeout: 90000 });
  await page.evaluate(() => window.closeup());
  await page.screenshot({ path: dir + "/Warhammer.png", timeout: 90000 });
  await page.evaluate(() => window.charge());
  mkdirSync("scratch/carved/frames", { recursive: true });
  let hit = false;
  for (let i = 0; i < 114; i++) {
    const info = await page.evaluate(() => window.stepFrame());
    if (i % 5 === 0) console.log(i, info);
    if (info[5] > 0) hit = true;
    if (i === 55) assert.equal(info[6], 850);
    await page.screenshot({
      type: "jpeg",
      quality: 92,
      path: "scratch/carved/frames/" + String(i).padStart(3, "0") + ".jpg",
      timeout: 90000,
    });
  }
  assert(hit);
  const cues = await page.evaluate(() => window.cues);
  const times = ["gallop", "brace", "hammer"].map(
    (k) => cues.find((v) => v[1] === k)?.[0],
  );
  console.log("Release, block, slam", times);
  assert(times[0] < times[1] && times[1] < times[2]);
  writeFileSync("scratch/carved/audio.json", JSON.stringify(cues));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.paintFrame());
  await page.screenshot({ path: dir + "/Mobile.png" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
