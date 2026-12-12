// Keep compression off the simulation thread, including during a cold start.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
mkdirSync("gz", { recursive: true });
for (const dir of ["public", "node_modules/three/build"]) {
  const files =
    dir === "public"
      ? readdirSync(dir).filter((f) => /\.(js|html|css)$/.test(f))
      : ["three.core.js", "three.module.js"];
  for (const file of files)
    writeFileSync(
      "gz/" + file + ".gz",
      gzipSync(readFileSync(dir + "/" + file), { level: 9 }),
    );
}
