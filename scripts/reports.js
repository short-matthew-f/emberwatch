// Admin CLI. The reader key never enters the game, URLs, logs, or git.
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const folder = join(homedir(), ".config", "emberwatch");
const file = join(folder, "reports.key");
const [command, ...args] = process.argv.slice(2);
function fail(message) {
  console.error(message);
  process.exit(1);
}
if (command === "setup" && !process.env.REPORT_TOKEN && !existsSync(file)) {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  writeFileSync(file, randomBytes(32).toString("hex") + "\n", {
    mode: 0o600,
    flag: "wx",
  });
}
const key =
  process.env.REPORT_TOKEN ||
  (existsSync(file) && readFileSync(file, "utf8").trim());
if (!key || !/^[a-f0-9]{64}$/.test(key))
  fail("Run npm run reports:setup or supply REPORT_TOKEN via the environment.");
if (command === "setup") {
  if (!process.env.REPORT_TOKEN)
    console.log("Private reader key stored at", file);
  if (args.includes("--fly")) {
    const result = spawnSync(
      "fly",
      ["secrets", "import", "--app", "emberwatch", "--stage"],
      {
        input: "REPORT_TOKEN=" + key + "\n",
        stdio: ["pipe", "inherit", "inherit"],
      },
    );
    if (result.status !== 0)
      fail(
        "Could not stage the reader key. Check the Fly CLI and your Fly login.",
      );
    console.log("Key staged for your next Emberwatch deploy.");
  }
} else if (command === "local") {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  process.env.REPORT_TOKEN = key;
  process.env.REPORT_DB = join(folder, "local.sqlite");
  process.env.HOST = "127.0.0.1";
  await import("../server.js");
} else if (command === "read" || command === "dashboard") {
  const local = args.includes("--local");
  const url = new URL(
    "/api/reports",
    local
      ? "http://127.0.0.1:" + (process.env.PORT || 3000)
      : "https://emberwatch.fly.dev",
  );
  for (const arg of args) {
    if (arg === "--local") continue;
    if (
      !/^(days|map|mode|game|source|party|personal|build)=[a-z0-9]+$/.test(arg)
    )
      fail("Use filters such as days=7 source=online map=0.");
    const [name, value] = arg.split("=");
    url.searchParams.set(name, value);
  }
  async function load(filters) {
    const target = new URL(url);
    for (const [name, value] of filters)
      if (
        /^(days|map|mode|game|source|party|personal|build)$/.test(name) &&
        /^[a-z0-9]+$/.test(value)
      )
        target.searchParams.set(name, value);
    const response = await fetch(target, {
      redirect: "error",
      headers: { Authorization: "Bearer " + key },
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok)
      throw Error(
        "Reports unavailable (HTTP " +
          response.status +
          "). Check the deployment and reader key.",
      );
    return response.json();
  }
  if (command === "dashboard") {
    const { serveDashboard } = await import("./report-dashboard.js");
    serveDashboard(load, local);
  } else {
    try {
      console.log(JSON.stringify(await load([]), null, 2));
    } catch (e) {
      fail(e.message);
    }
  }
} else fail("Choose setup, local, read or dashboard.");
