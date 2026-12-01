import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync, brotliCompressSync, constants } from "node:zlib";
for (const name of readdirSync("dist/assets"))
  if (/\.(js|css|svg)$/.test(name)) {
    const file = join("dist/assets", name),
      bytes = readFileSync(file);
    writeFileSync(file + ".gz", gzipSync(bytes, { level: 9 }));
    writeFileSync(
      file + ".br",
      brotliCompressSync(bytes, {
        params: { [constants.BROTLI_PARAM_QUALITY]: 9 },
      }),
    );
  }
