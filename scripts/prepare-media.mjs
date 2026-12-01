import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
const [manifestPath, outputRoot] = process.argv.slice(2);
if (!manifestPath || !outputRoot)
  throw new Error(
    "Usage: node scripts/prepare-media.mjs private-exports/import.sql.media.json private-exports/media",
  );
const root = resolve(outputRoot);
if (!root.includes("private-exports"))
  throw new Error("Use ignored private-exports directory");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const output = [];
for (const item of manifest) {
  if (!/^[\w-]+$/.test(item.id) || !/^[\w-]+$/.test(item.profileId))
    throw new Error("unsafe identifier");
  const source = readFileSync(item.localPath);
  if (createHash("sha256").update(source).digest("hex") !== item.sha256)
    throw new Error("source checksum mismatch");
  const metadata = await sharp(source, {
    limitInputPixels: 24_000_000,
  }).metadata();
  if (!["jpeg", "png", "webp"].includes(metadata.format))
    throw new Error("unsupported image");
  const prefix = `${item.profileId}/${item.id}`,
    folder = join(root, item.profileId, item.id);
  mkdirSync(folder, { recursive: true });
  let bytes = 0;
  for (const [variant, width] of [
    ["card", 480],
    ["profile", 1280],
    ["zoom", 2000],
  ]) {
    const path = join(folder, `${variant}.jpg`);
    const buffer = await sharp(source, { limitInputPixels: 24_000_000 })
      .rotate()
      .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: variant === "card" ? 77 : 83 })
      .toBuffer();
    writeFileSync(path, buffer);
    bytes += buffer.length;
    output.push({
      key: `${prefix}/${variant}.jpg`,
      path,
      sha256: createHash("sha256").update(buffer).digest("hex"),
    });
  }
  item.objectPrefix = prefix;
  item.bytes = bytes;
}
writeFileSync(
  join(root, "upload-manifest.json"),
  JSON.stringify(output, null, 2),
);
writeFileSync(
  join(root, "asset-records.json"),
  JSON.stringify(
    manifest.map(({ id, profileId, position, objectPrefix, bytes }) => ({
      id,
      profileId,
      position,
      objectPrefix,
      bytes,
      approved: false,
    })),
    null,
    2,
  ),
);
console.log(
  JSON.stringify({
    images: manifest.length,
    variants: output.length,
    status: "prepared locally; nothing uploaded",
  }),
);
