// Run independently seeded local processes. The server, profile storage
// and telemetry are never involved. Keep JSONL for inspecting individual losses.
import { availableParallelism } from "node:os";
import { closeSync, mkdirSync, mkdtempSync, openSync } from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const formations = process.argv[2] === "formations";
const towers = process.argv[2] === "towers";
const workers = Number(
  process.argv[formations || towers ? 3 : 2] ??
    Math.min(8, availableParallelism()),
);
assert(
  Number.isInteger(workers) && workers >= 1 && workers <= 32,
  "Choose 1 to 32 workers",
);
mkdirSync("scratch", { recursive: true });
const folder = mkdtempSync("scratch/journey-");
console.log("Raw results in " + folder);
async function run(script, args, out) {
  const fd = out ? openSync(out, "w") : undefined;
  const child = spawn(
    process.execPath,
    ["scripts/late-upgrades/" + script + ".mjs", ...args],
    { stdio: ["ignore", fd ?? "inherit", "inherit"] },
  );
  if (out) closeSync(fd);
  const [code] = await once(child, "exit");
  assert.equal(code, 0, script + " " + args.join(" "));
}
const files = [];
const suites = towers
  ? ["standard", "starters", "tactical", "aimed"]
  : formations
    ? ["formations", "middle", "intercept", "adaptive", "screen"]
    : ["campaign", "solo", "friends", "arrival", "replay", "probe", "moonrift"];
for (const suite of suites) {
  for (const plan of towers || formations || suite === "moonrift"
    ? ["game"]
    : ["current", "game"]) {
    console.log("Running " + suite + " / " + plan);
    await Promise.all(
      Array.from({ length: workers }, (_, i) => {
        const file = folder + "/" + plan + "-" + suite + "-" + i + ".jsonl";
        files.push(file);
        return run("journey", [plan, suite, i, workers], file);
      }),
    );
  }
}
if (towers) await run("tower-summary", files);
else if (formations) await run("formation-summary", files);
else {
  await run("compare", files);
  await run("gear", [], "playtests/journey-gear.csv");
}
