import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
const [manifestPath, bucket, mode] = process.argv.slice(2);
if (!manifestPath || !bucket || !/^[a-z0-9-]+$/.test(bucket))
  throw new Error(
    "Usage: node scripts/upload-media.mjs private-exports/media/upload-manifest.json bucket [--apply]",
  );
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
for (const item of manifest) {
  if (!/^[\w/-]+\.jpg$/.test(item.key)) throw new Error("invalid object key");
  const bytes = readFileSync(item.path);
  if (createHash("sha256").update(bytes).digest("hex") !== item.sha256)
    throw new Error("checksum mismatch");
  if (mode === "--apply") {
    const result = spawnSync(
      process.execPath,
      [
        resolve("node_modules/wrangler/bin/wrangler.js"),
        "r2",
        "object",
        "put",
        `${bucket}/${item.key}`,
        "--file",
        item.path,
        "--content-type",
        "image/jpeg",
        "--remote",
      ],
      { stdio: "inherit" },
    );
    if (result.status !== 0)
      throw new Error("upload stopped; rerun safely with unchanged manifest");
  }
}
console.log(
  JSON.stringify({
    objects: manifest.length,
    mode:
      mode === "--apply"
        ? "uploaded; reconcile D1 before publish"
        : "dry run; no upload",
  }),
);
