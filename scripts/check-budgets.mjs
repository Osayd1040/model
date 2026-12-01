import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
const html = readFileSync("dist/index.html", "utf8");
const js = [...html.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map(
  (m) => m[1],
);
const css = [...html.matchAll(/<link[^>]+href="([^"]+\.css)"/g)].map(
  (m) => m[1],
);
const compressed = (paths) =>
  paths.reduce(
    (bytes, path) =>
      bytes +
      gzipSync(readFileSync(join("dist", path.replace(/^\//, "")))).length,
    0,
  );
const fonts = readdirSync("dist/assets")
  .filter((f) => f.endsWith(".woff2"))
  .reduce((n, f) => n + statSync(join("dist/assets", f)).size, 0);
const result = {
  entryJsGzip: compressed(js),
  entryCssGzip: compressed(css),
  arabicFontWoff2Bytes: fonts,
  editorialImageBytes: statSync("dist/images/studio-camera.webp").size,
};
if (
  !js.length ||
  result.entryJsGzip > 110 * 1024 ||
  result.entryCssGzip > 8 * 1024 ||
  fonts > 32 * 1024 ||
  result.editorialImageBytes > 40 * 1024
)
  throw new Error(
    "Frontend performance budget exceeded: " + JSON.stringify(result),
  );
if (
  readdirSync("dist").some((name) =>
    ["tests", "legacy", "private-exports", ".env"].includes(name),
  )
)
  throw new Error("Private/test source must not ship in dist");
console.log("Frontend budgets passed: " + JSON.stringify(result));
