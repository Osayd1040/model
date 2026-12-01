import Database from "better-sqlite3";
import {
  mkdir,
  open,
  readFile,
  writeFile,
  copyFile,
  readdir,
  rm,
  lstat,
} from "node:fs/promises";
import { resolve, join, dirname, relative } from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

export async function backup(source, destination) {
  source = resolve(source);
  destination = resolve(destination);
  if (!relative(source, destination).startsWith(".."))
    throw new Error("Backup must be outside the live data directory");
  await mkdir(destination, { recursive: false, mode: 0o700 });
  const lockPath = join(source, ".backup-lock");
  const lock = await open(lockPath, "wx", 0o600);
  let database;
  try {
    database = new Database(join(source, "saifi.sqlite"), {
      readonly: true,
      fileMustExist: true,
    });
    await database.backup(join(destination, "saifi.sqlite"));
    const snapshot = new Database(join(destination, "saifi.sqlite"), {
      readonly: true,
    });
    try {
      if (
        snapshot.pragma("integrity_check", { simple: true }) !== "ok" ||
        snapshot.pragma("foreign_key_check").length
      )
        throw new Error("Invalid snapshot database");
      for (const { object_prefix } of snapshot
        .prepare("SELECT object_prefix FROM portfolio_assets")
        .all()) {
        for (const variant of ["card", "profile", "zoom"]) {
          const key = `${object_prefix}/${variant}.jpg`;
          if (!/^[\w-]+\/[\w-]+\/(card|profile|zoom)\.jpg$/.test(key))
            throw new Error("Invalid stored media key");
          const target = join(destination, "media", key);
          await mkdir(dirname(target), { recursive: true, mode: 0o700 });
          await copyFile(join(source, "media", key), target);
        }
      }
    } finally {
      snapshot.close();
    }
    await copyFile(
      join(source, "auth-secret"),
      join(destination, "auth-secret"),
    );
    const files = {};
    async function scan(dir) {
      for (const file of await readdir(dir, { withFileTypes: true })) {
        if (
          dir === destination &&
          !["saifi.sqlite", "auth-secret", "media"].includes(file.name)
        )
          continue;
        const path = join(dir, file.name);
        if ((await lstat(path)).isSymbolicLink())
          throw new Error("Symlink rejected");
        if (file.isDirectory()) await scan(path);
        else
          files[relative(destination, path).replaceAll("\\", "/")] = createHash(
            "sha256",
          )
            .update(await readFile(path))
            .digest("hex");
      }
    }
    await scan(destination);
    await writeFile(
      join(destination, "manifest.json"),
      JSON.stringify(
        { format: 1, createdAt: new Date().toISOString(), files },
        null,
        2,
      ),
      { mode: 0o600 },
    );
    return { files: Object.keys(files).length };
  } finally {
    database?.close();
    await lock.close();
    await rm(lockPath, { force: true });
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const [source, destination] = process.argv.slice(2);
  if (!source || !destination)
    throw new Error(
      "Usage: node scripts/backup.mjs DATA_DIR NEW_BACKUP_DIRECTORY",
    );
  console.log(await backup(source, destination));
}
