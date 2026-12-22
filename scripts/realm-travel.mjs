// Accelerated local UI check. Only advances the existing game and picks
// legal actions. The production client exposes no debug commands.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => {
  console.log(e.stack);
  errors.push(e.message);
});
const url = process.env.URL ?? "http://127.0.0.1:3000/";
const journey = process.env.STORY ? "story" : "long";
const play = `
window.savedTurn=()=>[s.realm.turn,player.cards.length];
window.drive=()=>{
 const map=()=>s.board??maps[s.map];
 const goals=()=>map().sites.slice();
 const put=b=>{
  const count=v=>s.builds.filter(t=>distance(t,v.point)<12).length;
  const v=goals().sort((a,b)=>count(a)-count(b))[0];
  for(let j=0;j<50;j++){
    const a=j*Math.PI/4+.19,r=3+2*Math.floor(j/8);
    const q={x:v.point.x+r*Math.sin(a),z:v.point.z+r*Math.cos(a),heading:a-Math.PI,type:b?.type??hero.kit[0],id:b?.id};
    if(!placementBlock(s,q))return road.action({op:b?"return":"place",...q});
  }
 };
 for(let i=0;i<60;i++)road.step({});
 for(const b of [...s.hand])put(b);
 for(let j=0;j<14;j++)if(put())break;
 for(let lv=1;lv<5;lv++)for(const b of s.builds){
  if(b.level===lv)road.action({op:"upgrade",id:b.id});
 }
 if(id==="hill")road.action({op:"operate"});
 const current=s.map;
 ready();
 let i=0,guard=false;
 const draw=()=>view.draw(s,player.id,-1,point,null,false,0);
 while(s.phase==="Battle"&&i++<5000){
   if(!guard && s.enemies.some(e=>e.roadGuard)){draw();guard=true}
   for(const b of [...s.hand])put(b);
   const focus=s.enemies.find(e=>e.type===3||e.rune||e.attackingSite)??s.enemies.find(e=>distance(goals()[0].point,e)<16);
   const aim=focus??goals()[0].point;
   const d=distance(aim,player);
   if(player.skill<=0&&s.enemies.some(e=>distance(player,e)<8))road.action({op:"burst"});
   road.step({x:d>2?aim.x-player.x:0,z:d>2?aim.z-player.z:0,auto:true,fire:true});
 }
 if(i>=5000)throw Error("Stalled wave");
 afterStep(current,"Battle");hud();
 if(guard)draw();
 return {id,guard,phase:s.phase,turn:s.realm.turn,cards:player.cards?.length,relics:s.realm.relics};
};
`;
try {
  await page.route("**/ferry-play.js", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()) + "\n" + play,
    });
  });
  await page.goto(url + "realm.html?kind=" + journey + "&hero=0&seed=305");
  await page.click("#start");
  let shown = false;
  for (let act = 0; act < (process.env.STORY ? 1 : 5); act++) {
    await page.waitForFunction(() => !!window.drive);
    for (let i = 0; i < 10; i++) {
      if (await page.isVisible("#draft")) await page.click("[data-pick]");
      const result = await page.evaluate(() => window.drive());
      console.log(
        result.id,
        result.turn,
        result.phase,
        result.cards,
        result.guard,
      );
      shown ||= result.guard;
      if (act === 1 && i === 0) {
        await page.reload();
        await page.waitForFunction(() => !!window.drive);
        assert.deepEqual(await page.evaluate(() => window.savedTurn()), [
          result.turn,
          result.cards,
        ]);
      }
      if (result.phase === "Defeat") throw Error("Defeat");
      if (result.phase === "Victory") {
        if (journey === "story") assert.equal(result.turn, 6);
        await page.waitForSelector("dialog.won[open]");
        await page.waitForTimeout(1150);
        assert.equal(await page.locator("#movementHelp").isVisible(), false);
        if (process.env.SHOTS)
          await page.screenshot({
            path: process.env.SHOTS + "/" + journey + act + ".png",
          });
        if (journey === "story") {
          const button = page.locator("#equipDrop");
          if (await button.isVisible()) await button.click();
          assert.match(await page.innerText(".prize"), /Equipped/);
          const gear = await page.evaluate(
            () => JSON.parse(localStorage["emberwatch.2.main.emberHero0"]).gear[0],
          );
          assert.equal(gear.boss, true);
        } else if (act < 4) {
          assert.equal(await page.locator("[data-vote]").count(), 3);
          assert.doesNotMatch(await page.innerText(".prize"), /None yet/);
          assert(
            await page
              .locator("[data-vote]")
              .last()
              .evaluate(
                (el) => el.getBoundingClientRect().bottom <= innerHeight,
              ),
          );
        }
        if (journey === "long") {
          assert.equal(result.cards, 2 * (act + 1));
          if (act) assert(result.relics.length);
        }
        if (act < 4) {
          await Promise.all([
            page.waitForEvent("framenavigated"),
            page.click("[data-vote='0']"),
          ]);
          await page.waitForLoadState("domcontentloaded");
        }
        break;
      }
    }
  }
  if (journey === "long") {
    assert(shown, "Rendered a shielded enemy and cleared its model");
    const run = await page.evaluate(() => [
      JSON.parse(localStorage["emberwatch.2.main.nightJournal"]).best,
      localStorage["emberwatch.2.main.emberHero0"],
    ]);
    assert.equal(run[0], 5);
    assert(!run[1]);
  } else {
    const [marks, xp] = await page.evaluate(() => [
      JSON.parse(localStorage["emberwatch.2.main.emberRoads"]),
      JSON.parse(localStorage["emberwatch.2.main.emberHero0"]).xp,
    ]);
    assert.equal(marks.keep, 1);
    assert.equal(xp, 195);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
