import { timingSafeEqual } from "node:crypto";
import { Worker } from "node:worker_threads";

export function reporting({ REPORT_DB: path, REPORT_TOKEN: key }) {
  let active = false,
    worker,
    serial = 0;
  const pending = new Map();
  if (path && /^[a-f0-9]{64}$/.test(key)) {
    worker = new Worker(new URL("./report-store.js", import.meta.url), {
      workerData: path,
    });
    worker.on("message", ({ ready, id, status, body }) => {
      if (ready) {
        active = true;
        return;
      }
      pending.get(id)?.(status ?? 200, body);
      pending.delete(id);
    });
    worker.on("error", () =>
      console.error(
        "Match reports unavailable. Check the database path and permissions.",
      ),
    );
    worker.on("exit", () => {
      active = false;
      for (const reply of pending.values()) reply(503);
      pending.clear();
    });
  } else if (path || key)
    console.warn(
      "Match reports disabled. Set REPORT_DB and a 64-character hex REPORT_TOKEN.",
    );
  function submit(data, reply = () => {}) {
    if (!active || pending.size >= 32) return reply(503);
    const id = ++serial;
    pending.set(id, reply);
    worker.postMessage({ id, ...data });
  }
  // A global limit avoids tracking IPs or issuing player identifiers.
  let allowance = 60,
    reset = 0;
  async function handle(req, res) {
    const url = new URL(req.url, "http://localhost");
    const reply = (code, body) => {
      res.writeHead(code, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(body === undefined ? undefined : JSON.stringify(body));
    };
    if (url.pathname === "/api/reporting" && req.method === "GET")
      return reply(200, { available: active });
    if (!active) return reply(503);
    if (url.pathname === "/api/reports" && req.method === "GET") {
      const auth = Buffer.from(req.headers.authorization || "");
      const expected = Buffer.from("Bearer " + key);
      if (auth.length !== expected.length || !timingSafeEqual(auth, expected))
        return reply(401);
      return submit({ filters: Object.fromEntries(url.searchParams) }, reply);
    }
    if (url.pathname !== "/api/solo-report" || req.method !== "POST")
      return reply(404);
    if (
      req.headers["content-type"] !== "application/json" ||
      req.headers["x-playtest"] !== "opted-in" ||
      (req.headers["sec-fetch-site"] &&
        req.headers["sec-fetch-site"] !== "same-origin")
    )
      return reply(403);
    if (Date.now() >= reset) {
      reset = Date.now() + 60000;
      allowance = 60;
    }
    if (--allowance < 0) return reply(429);
    const parts = [];
    let size = 0;
    for await (const chunk of req) {
      if ((size += chunk.length) > 16384) return reply(413);
      parts.push(chunk);
    }
    const match = JSON.parse(Buffer.concat(parts).toString());
    submit({ match, source: "solo" }, reply);
  }
  return {
    available: () => active,
    save: (match) =>
      submit({ match, source: "online" }, (status) => {
        if (status !== 204) console.warn("Match report skipped", status);
      }),
    handle: (req, res) =>
      handle(req, res).catch(() => {
        if (!res.headersSent) res.writeHead(400).end();
      }),
  };
}
