import Database from "better-sqlite3";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import {
  mkdir,
  readFile,
  writeFile,
  rename,
  rm,
  readdir,
  stat,
} from "node:fs/promises";
import { resolve, dirname, relative } from "node:path";
import { drizzle } from "drizzle-orm/better-sqlite3";

export class Statement {
  constructor(
    readonly sqlite: Database.Database,
    readonly sql: string,
    readonly args: unknown[] = [],
  ) {}
  bind(...args: unknown[]) {
    return new Statement(this.sqlite, this.sql, args);
  }
  execute<T = Record<string, unknown>>() {
    const stmt = this.sqlite.prepare(this.sql);
    const results = stmt.reader ? (stmt.all(...this.args) as T[]) : [];
    const info = stmt.reader ? null : stmt.run(...this.args);
    return {
      results,
      success: true,
      meta: {
        changes: info?.changes ?? 0,
        last_row_id: Number(info?.lastInsertRowid ?? 0),
      },
    };
  }
  async all<T = Record<string, unknown>>() {
    return this.execute<T>();
  }
  async first<T = Record<string, unknown>>() {
    return this.execute<T>().results[0] ?? null;
  }
  async run() {
    return this.execute();
  }
}

export class SqlDatabase {
  readonly sqlite: Database.Database;
  readonly orm: ReturnType<typeof drizzle>;
  constructor(file: string) {
    mkdirSync(dirname(resolve(file)), { recursive: true });
    this.sqlite = new Database(file);
    this.sqlite.pragma("journal_mode = WAL");
    this.sqlite.pragma("foreign_keys = ON");
    this.sqlite.pragma("busy_timeout = 5000");
    this.sqlite.pragma("cache_size = -8192");
    this.sqlite.pragma("synchronous = FULL");
    this.orm = drizzle(this.sqlite);
  }
  prepare(sql: string) {
    return new Statement(this.sqlite, sql);
  }
  async batch<T = Record<string, unknown>>(statements: Statement[]) {
    return this.sqlite.transaction(() =>
      statements.map((s) => s.execute<T>()),
    )();
  }
  migrate(directory = "migrations") {
    this.sqlite.exec(
      "CREATE TABLE IF NOT EXISTS app_migrations(name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)",
    );
    for (const name of readdirSync(directory)
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      if (
        this.sqlite
          .prepare("SELECT 1 FROM app_migrations WHERE name=?")
          .get(name)
      )
        continue;
      this.sqlite.transaction(() => {
        this.sqlite.exec(readFileSync(resolve(directory, name), "utf8"));
        this.sqlite
          .prepare("INSERT INTO app_migrations VALUES(?,?)")
          .run(name, Date.now());
      })();
    }
  }
  close() {
    this.sqlite.close();
  }
}

export class FileMedia {
  constructor(readonly root: string) {
    mkdirSync(root, { recursive: true });
  }
  path(key: string) {
    if (!/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\/(card|profile|zoom)\.jpg$/.test(key))
      throw new Error("Invalid media key");
    const path = resolve(this.root, key);
    if (relative(resolve(this.root), path).startsWith(".."))
      throw new Error("Invalid media path");
    return path;
  }
  async put(key: string, bytes: ArrayBuffer | Uint8Array, _options?: unknown) {
    void _options;
    const target = this.path(key);
    await mkdir(dirname(target), { recursive: true });
    const temp = target + "." + crypto.randomUUID() + ".tmp";
    await writeFile(temp, new Uint8Array(bytes));
    await rename(temp, target);
  }
  async get(key: string) {
    try {
      const bytes = await readFile(this.path(key));
      return { body: new Uint8Array(bytes) };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }
  async delete(keys: string | string[]) {
    for (const key of [keys].flat()) await rm(this.path(key), { force: true });
  }
  async list(options: { limit?: number; cursor?: string } = {}) {
    // Directory traversal is bounded by profile/upload directory count; image bytes are never read.
    const keys: string[] = [];
    for (const profile of await readdir(this.root, { withFileTypes: true })) {
      if (!profile.isDirectory()) continue;
      for (const upload of await readdir(resolve(this.root, profile.name), {
        withFileTypes: true,
      })) {
        if (!upload.isDirectory()) continue;
        for (const variant of ["card", "profile", "zoom"])
          keys.push(`${profile.name}/${upload.name}/${variant}.jpg`);
      }
    }
    keys.sort();
    const remaining = keys.filter((k) => !options.cursor || k > options.cursor);
    const page = remaining.slice(0, options.limit ?? 50);
    const objects = [];
    for (const key of page) {
      try {
        objects.push({ key, uploaded: (await stat(this.path(key))).mtime });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    }
    return {
      objects,
      truncated: remaining.length > page.length,
      cursor: page.at(-1) ?? "",
    };
  }
}
