import Database from "better-sqlite3";
import { readFile, lstat, mkdir, copyFile, access } from "node:fs/promises";
import { resolve, join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

export async function restore(source, destination) {
  source = resolve(source);
  destination = resolve(destination);
  try {
    await access(destination);
    throw new Error(
      "Restore destination must not exist; never overwrite live data",
    );
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const manifest = JSON.parse(
    await readFile(join(source, "manifest.json"), "utf8"),
  );
  if (
    manifest.format !== 1 ||
    !manifest.files?.["saifi.sqlite"] ||
    !manifest.files?.["auth-secret"]
  )
    throw new Error("Invalid manifest");
  for (const [name, hash] of Object.entries(manifest.files)) {
    if (
      !/^(saifi\.sqlite|auth-secret|media\/[\w-]+\/[\w-]+\/(card|profile|zoom)\.jpg)$/.test(
        name,
      ) ||
      !/^[a-f0-9]{64}$/.test(hash)
    )
      throw new Error("Unsafe manifest path");
    // Reject symlink ancestors as well as symlink files.
    let parent = source;
    for (const part of name.split("/")) {
      parent = join(parent, part);
      if ((await lstat(parent)).isSymbolicLink())
        throw new Error("Symlink rejected");
    }
    if (
      createHash("sha256")
        .update(await readFile(join(source, name)))
        .digest("hex") !== hash
    )
      throw new Error(`Checksum mismatch: ${name}`);
  }
  const snapshot = new Database(join(source, "saifi.sqlite"), {
    readonly: true,
    fileMustExist: true,
  });
  try {
    if (
      snapshot.pragma("integrity_check", { simple: true }) !== "ok" ||
      snapshot.pragma("foreign_key_check").length
    )
      throw new Error("Database integrity check failed");
    for (const { object_prefix } of snapshot
      .prepare("SELECT object_prefix FROM portfolio_assets")
      .all())
      for (const v of ["card", "profile", "zoom"])
        if (!manifest.files[`media/${object_prefix}/${v}.jpg`])
          throw new Error("Referenced image absent");
  } finally {
    snapshot.close();
  }
  await mkdir(destination, { mode: 0o700 });
  for (const name of Object.keys(manifest.files)) {
    const target = join(destination, name);
    await mkdir(dirname(target), { recursive: true, mode: 0o700 });
    await copyFile(join(source, name), target);
  }
  return { files: Object.keys(manifest.files).length };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const [source, destination] = process.argv.slice(2);
  if (!source || !destination)
    throw new Error(
      "Usage: node scripts/restore.mjs BACKUP_DIRECTORY NEW_DATA_DIRECTORY",
    );
  console.log(await restore(source, destination));
}
