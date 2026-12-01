import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
const [assetPath, objectListPath, outPath] = process.argv.slice(2);
if (!assetPath || !objectListPath || !outPath)
  throw new Error(
    "Usage: node scripts/reconcile-media.mjs private-exports/media/asset-records.json private-exports/r2-verified-object-keys.json private-exports/assets.sql",
  );
const out = resolve(outPath);
if (!dirname(out).split(/[\\/]/).includes("private-exports"))
  throw new Error("private output only");
const assets = JSON.parse(readFileSync(assetPath, "utf8"));
const keys = new Set(JSON.parse(readFileSync(objectListPath, "utf8")));
const quote = (s) => `'${String(s).replace(/'/g, "''")}'`;
const sql = [];
for (const a of assets) {
  for (const v of ["card", "profile", "zoom"])
    if (!keys.has(`${a.objectPrefix}/${v}.jpg`))
      throw new Error("R2 object verification incomplete; no SQL emitted");
  sql.push(
    `INSERT INTO portfolio_assets(id,profile_id,object_prefix,position,approved,bytes,created_at) VALUES(${[a.id, a.profileId, a.objectPrefix].map(quote).join(",")},${Number(a.position)},0,${Number(a.bytes)},${Date.now()}) ON CONFLICT(id) DO NOTHING;`,
  );
}
writeFileSync(out, sql.join("\n"), { mode: 0o600 });
console.log(
  JSON.stringify({
    profiles: new Set(assets.map((a) => a.profileId)).size,
    assets: assets.length,
    verifiedVariants: assets.length * 3,
    publication: "all private until review",
  }),
);
