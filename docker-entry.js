// A newly mounted Fly Volume is root-owned. Prepare only the reports
// directory, then drop privileges before loading any networking code.
import { mkdirSync, chownSync } from "node:fs";
if (process.getuid() === 0) {
  if (process.env.REPORT_DB === "/data/reports/matches.sqlite") {
    mkdirSync("/data/reports", { mode: 0o700, recursive: true });
    chownSync("/data/reports", 1000, 1000);
  }
  process.setgroups([]);
  process.setgid("node");
  process.setuid("node");
}
await import("./server.js");
