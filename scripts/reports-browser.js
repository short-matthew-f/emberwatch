// Entirely local exercise of consent, submission, restart and admin dashboard.
import { simulate } from "./party.js";
import { startReport } from "../public/playtest.js";
import { chromium } from "playwright";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";

const dir = mkdtempSync(join(tmpdir(), "emberwatch-"));
const env = {
  ...process.env,
  HOST: "127.0.0.1",
  REPORT_TOKEN: randomBytes(32).toString("hex"),
  REPORT_DB: join(dir, "test.sqlite"),
};
let server, dashboard, browser;
async function start() {
  server = spawn(process.execPath, ["server.js"], {
    env: { ...env, PORT: "0" },
  });
  env.PORT = String(parseInt((await once(server.stdout, "data"))[0]));
  const url = "http://127.0.0.1:" + env.PORT;
  for (let i = 0; i < 50; i++) {
    if ((await (await fetch(url + "/api/reporting")).json()).available)
      return url;
    await delay(100);
  }
  throw Error("Local reports unavailable");
}
try {
  const url = await start();
  browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 840 },
  });
  const errors = [],
    reports = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().endsWith("/api/solo-report")) reports.push(r.postDataJSON());
  });
  await page.addInitScript(() => {
    localStorage.emberGuide = "off";
    localStorage.ranger = "PrivateName";
  });
  await page.goto(url);
  const box = page.locator("#shareReports");
  await page.click("#settings");
  await box.waitFor();
  assert.equal(await box.isChecked(), false);
  await page.click("#return");
  async function play() {
    await page.click("#solo");
    await page.click("#enter");
    await page.waitForSelector("#ready");
    await page.keyboard.press("1");
    await page.mouse.click(640, 420);
    await page.keyboard.press("1");
    await page.mouse.click(640, 420);
    await page.keyboard.press("Escape");
    await page.keyboard.press("g");
    await page.waitForSelector("#ready", { state: "hidden" });
    await page.waitForTimeout(1500);
    await page.keyboard.press("Escape");
    await page.waitForSelector("#exit");
  }
  await play();
  await page.click("#exit");
  assert.equal(reports.length, 0);
  await page.click("#settings");
  await box.check();
  await page.screenshot({ path: join(dir, "options.png") });
  await page.click("#return");
  await play();
  await box.uncheck();
  await page.click("#exit");
  assert.equal(reports.length, 0);
  await page.click("#settings");
  await box.check();
  await page.click("#return");
  await play();
  const saved = page.waitForResponse(
    (r) => r.url().endsWith("/api/solo-report"),
    { timeout: 10000 },
  );
  await page.click("#exit");
  assert.equal((await saved).status(), 204);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].towers[0].canceled, 1);
  assert.equal(reports[0].towers[0].failed, 1);
  assert.ok(!readFileSync(env.REPORT_DB).includes("PrivateName"));
  server.kill();
  await once(server, "exit");
  const restarted = await start();
  let simulated;
  simulate([0], 0, 0, 1867, {
    onBuild(s) {
      if (s.wave === 1) startReport(s, (report) => (simulated = report));
    },
  });
  assert.equal(simulated.result, "victory");
  assert.equal(simulated.waves.length, 8);
  const submitted = await fetch(restarted + "/api/solo-report", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Playtest": "opted-in" },
    body: JSON.stringify(simulated),
  });
  assert.equal(submitted.status, 204);
  dashboard = spawn(
    process.execPath,
    ["scripts/reports.js", "dashboard", "--local"],
    { env },
  );
  const local = String((await once(dashboard.stdout, "data"))[0]).match(
    /http:\/\/\S+/,
  )[0];
  await page.goto(local);
  await page.waitForSelector("table");
  assert.match(await page.textContent("body"), /Longbow/);
  assert.equal(await page.locator(".cards b").first().textContent(), "2");
  assert.equal(await page.locator(".pace").count(), 8);
  await page.screenshot({ path: join(dir, "dashboard.png"), fullPage: true });
  await page.selectOption('[name="source"]', "online");
  await page.click("button");
  await page.waitForSelector("h2:has-text('No matching reports')");
  assert.deepEqual(errors, []);
  console.log(
    "Consent, withdrawal, local submission, persistence and dashboard filters passed",
    dir,
  );
} finally {
  server?.kill();
  dashboard?.kill();
  await browser?.close();
}
