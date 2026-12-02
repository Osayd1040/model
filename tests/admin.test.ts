import { it, expect } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SqlDatabase, FileMedia } from "../api/storage";
import { createAuth } from "../api/auth";
import { app, type Bindings } from "../api/index";
import type { AdminOverview } from "../src/admin-data";

it("isolates administrative statistics, counts real records and filters review cards", async () => {
  const dir = mkdtempSync(join(tmpdir(), "saifi-admin-"));
  const DB = new SqlDatabase(join(dir, "app.sqlite"));
  try {
    DB.migrate();
    await createAuth(DB.sqlite, {
      origin: "https://test.invalid",
      secret: "isolated-admin-test-secret-at-least-32-characters",
      production: true,
    }).migrate();
    const stamp = Date.now();
    const env: Bindings = {
      DB,
      MEDIA: new FileMedia(join(dir, "media")),
      APP_ORIGIN: "https://test.invalid",
      EMAIL_READY: true,
      AUTH: {
        api: {
          getSession: async ({ headers }: { headers: Headers }) => {
            const id = headers.get("Authorization");
            return id ? { user: { id, emailVerified: true } } : null;
          },
        },
      } as unknown as Bindings["AUTH"],
    };
    const req = (url: string, user?: string) =>
      app.request(
        `https://test.invalid/api/private/admin/${url}`,
        { headers: user ? { Authorization: user } : {} },
        env,
      );
    for (const [id, verified, age] of [
      ["admin", 1, 0],
      ["recent", 1, 2],
      ["month", 0, 14],
      ["older", 1, 40],
    ] as const) {
      DB.sqlite
        .prepare("INSERT INTO users(id,created_at) VALUES(?,?)")
        .run(id, stamp);
      DB.sqlite
        .prepare(
          "INSERT INTO auth_user(id,name,email,emailVerified,createdAt,updatedAt) VALUES(?,?,?,?,?,?)",
        )
        .run(
          id,
          id,
          `${id}@example.invalid`,
          verified,
          stamp - age * 86400000,
          stamp,
        );
    }
    DB.sqlite
      .prepare("INSERT INTO admin_roles(user_id,granted_at) VALUES('admin',?)")
      .run(stamp);
    expect((await req("overview")).status).toBe(401);
    expect((await req("overview", "recent")).status).toBe(403);
    const empty = (await (
      await req("overview", "admin")
    ).json()) as AdminOverview;
    expect(empty.profiles.total).toBe(0);
    expect(empty.photos.total).toBe(0);
    expect(empty.topModels).toEqual([]);
    expect(empty.accounts).toEqual({
      total: 4,
      models: 3,
      administrators: 1,
      verifiedModels: 2,
      unverifiedModels: 1,
      new7Days: 1,
      new30Days: 2,
    });
    const insert = DB.sqlite.prepare(
      "INSERT INTO talent_profiles(id,owner_id,name,search_name,city_id,gender,created_at,updated_at) VALUES(?,?,?,?,'jeddah','male',?,?)",
    );
    for (const id of ["recent", "month", "older"])
      insert.run(id, id, id, id, stamp, stamp);
    DB.sqlite
      .prepare(
        "INSERT INTO portfolio_assets(id,profile_id,object_prefix,position,approved,bytes,created_at) VALUES('image','recent','isolated/image',0,1,12000,?)",
      )
      .run(stamp);
    DB.sqlite.exec(
      "UPDATE talent_profiles SET status='published',availability='available',view_count=14,avatar_asset_id='image' WHERE id='recent'; UPDATE talent_profiles SET status='pending',availability='available',view_count=50 WHERE id='month'; UPDATE talent_profiles SET status='published',availability='busy',view_count=3 WHERE id='older'",
    );
    const result = await req("overview", "admin");
    expect(result.headers.get("Cache-Control")).toBe("no-store");
    const stats = (await result.json()) as AdminOverview;
    expect(stats.profiles).toEqual({
      total: 3,
      published: 2,
      pending: 1,
      draft: 0,
      rejected: 0,
      available: 1,
      busy: 1,
      views: 67,
    });
    expect(stats.photos).toEqual({
      total: 1,
      approved: 1,
      unapproved: 0,
      bytes: 12000,
    });
    expect(stats.topModels.map((x) => x.id)).toEqual(["recent", "older"]);
    expect((await req("profiles?status=invalid", "admin")).status).toBe(400);
    const cards = (await (
      await req("profiles?status=published", "admin")
    ).json()) as {
      items: {
        id: string;
        cityName: string;
        photoCount: number;
        thumbnailId: string | null;
      }[];
    };
    expect(cards.items).toHaveLength(2);
    expect(cards.items.find((x) => x.id === "recent")).toMatchObject({
      cityName: "جدة",
      photoCount: 1,
      thumbnailId: "image",
    });
    expect(cards.items.find((x) => x.id === "older")).toMatchObject({
      photoCount: 0,
      thumbnailId: null,
    });
    expect((await req("profiles", "recent")).status).toBe(403);
  } finally {
    DB.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
