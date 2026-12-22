import http from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { pipeline } from "node:stream";
import { readFile, stat } from "node:fs/promises";
import { WebSocketServer } from "ws";
import { clock } from "./public/net.js";
import { roadConnection, stepRoads } from "./road-room.js";
import { reporting } from "./reports.js";
const reports = reporting(process.env);
const files = {
  "three.module.js": "three/build/three.module.js",
  "three.core.js": "three/build/three.core.js",
};
for (const [name, weight] of [
  ["cinzel", 900],
  ["cinzel", 700],
  ["nunito-sans", 700],
])
  files[name + weight + ".woff2"] =
    "@fontsource/" +
    name +
    "/files/" +
    name +
    "-latin-" +
    weight +
    "-normal.woff2";
const compressed = existsSync(new URL("./gz/index.html.gz", import.meta.url));
// Music players request byte ranges when resuming or seeking within a song.
function serveAudio(req, res, url, size) {
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Content-Type", "audio/mpeg");
  let start = 0,
    end = size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if (req.method === "GET" && range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else start = Math.max(0, size - Number(range[2]));
    if (start > end) {
      res.writeHead(416, { "Content-Range": "bytes */" + size });
      return res.end();
    }
    res.statusCode = 206;
    res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  res.setHeader("Content-Length", end - start + 1);
  if (req.method === "HEAD") return res.end();
  pipeline(createReadStream(url, { start, end }), res, () => {});
}
const server = http.createServer(async (req, res) => {
  if (req.url.startsWith("/api/")) return reports.handle(req, res);
  if (req.url === "/healthz") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("ok");
    return;
  }
  const file = req.url.split("?")[0].slice(1) || "index.html";
  try {
    if (!/^[\w.-]+$/.test(file)) throw Error();
    const acceptsGzip =
      compressed &&
      /\.(js|css|html)$/.test(file) &&
      /\bgzip\b(?!\s*;\s*q=0(?:\.0*)?(?:,|$))/.test(
        req.headers["accept-encoding"] || "",
      );
    // A local edit can outlive a precompressed build. Never mix an old
    // browser simulation with the current server or save format.
    const source = new URL(
      Object.hasOwn(files, file)
        ? "node_modules/" + files[file]
        : "public/" + file,
      import.meta.url,
    );
    const packed =
      acceptsGzip && new URL("gz/" + file + ".gz", import.meta.url);
    const [raw, cached] = await Promise.all([
      stat(source),
      packed && stat(packed).catch(() => null),
    ]);
    const gzip = cached && cached.mtimeMs >= raw.mtimeMs;
    const url = gzip ? packed : source;
    const info = gzip ? cached : raw;
    const etag = '"' + info.mtimeMs + "-" + info.size + '"';
    res.setHeader("Vary", "Accept-Encoding");
    res.setHeader("Cache-Control", "public, no-cache");
    res.setHeader("ETag", etag);
    if (req.headers["if-none-match"] === etag) {
      res.writeHead(304);
      res.end();
      return;
    }
    if (file.endsWith(".mp3")) return serveAudio(req, res, url, info.size);
    const data = await readFile(url);
    if (gzip) res.setHeader("Content-Encoding", "gzip");
    res.writeHead(200, {
      "Content-Length": data.length,
      "Content-Type":
        {
          js: "text/javascript",
          css: "text/css",
          html: "text/html",
          png: "image/png",
          webp: "image/webp",
          woff2: "font/woff2",
          svg: "image/svg+xml",
        }[file.split(".").pop()] || "application/octet-stream",
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
// Only War Table parties can create rooms.
const ws = new WebSocketServer({ server, path: "/road", maxPayload: 1024 });
ws.on("connection", roadConnection);
const advance = clock(performance.now());
let sequence = 0;
function simulate() {
  const now = performance.now();
  const { steps, wait } = advance(now);
  setTimeout(simulate, wait);
  if (!steps) return;
  sequence += steps;
  stepRoads(steps, now, sequence);
}
simulate();
server.listen(process.env.PORT || 3000, process.env.HOST || "0.0.0.0", () =>
  console.log(server.address().port),
);
