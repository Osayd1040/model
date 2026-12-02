import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SqlDatabase, FileMedia } from "../api/storage";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import sharp from "sharp";
import { convert } from "../scripts/migrate";
import { jpegDimensions } from "../api/jpeg";
import { app, type Bindings } from "../api/index";
import { ageAt, hasContact, normalize, profileInput } from "../src/shared";
let env: Bindings;
const temp = mkdtempSync(join(tmpdir(), "saifi-security-"));
const payload = {
  name: "موهبة تجريبية",
  bio: "بيانات اختبار معزولة",
  cityId: "jeddah",
  gender: "male",
  birthDate: "2000-06-10",
  heightCm: 180,
  weightKg: 74,
  specialties: ["model"],
  tags: ["voice"],
  version: 0,
};
async function req(
  path: string,
  user?: string,
  method = "GET",
  body?: unknown,
) {
  return app.request(
    `https://test.invalid/api${path}`,
    {
      method,
      headers: {
        Origin: "https://test.invalid",
        ...(user ? { Authorization: `Bearer test-${user}` } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    },
    env,
  );
}
beforeAll(async () => {
  env = {
    DB: new SqlDatabase(join(temp, "app.sqlite")),
    MEDIA: new FileMedia(join(temp, "media")),
    APP_ORIGIN: "https://test.invalid",
    EMAIL_READY: true,
    AUTH: {
      api: {
        getSession: async ({ headers }: { headers: Headers }) => {
          const id = /^Bearer test-(A|B|C|D|E|admin)$/.exec(
            headers.get("Authorization") ?? "",
          )?.[1];
          return id ? { user: { id, emailVerified: true } } : null;
        },
      },
      handler: async () => new Response(null, { status: 404 }),
    } as unknown as Bindings["AUTH"],
  };
  env.DB.migrate();
});
afterAll(async () => {
  env.DB.close();
  rmSync(temp, { recursive: true, force: true });
});
describe("validation and boundaries", () => {
  it("rejects EXIF-bearing JPEGs and fake image bytes", async () => {
    const image = sharp({
      create: { width: 60, height: 80, channels: 3, background: "#444444" },
    });
    const metadata = await image.clone().withMetadata().jpeg().toBuffer();
    const clean = await image.clone().jpeg().toBuffer();
    expect(jpegDimensions(metadata)).toBeNull();
    expect(jpegDimensions(clean)).toEqual({ width: 60, height: 80 });
    expect(
      jpegDimensions(new TextEncoder().encode('<svg onload="alert(1)"/>')),
    ).toBeNull();
  });
  it.each([12, 13, 17, 18, 34, 35, 59, 60])(
    "computes age at birthday %i",
    (age) => {
      const now = new Date("2026-06-10T00:00:00Z");
      expect(ageAt(`${2026 - age}-06-10`, now)).toBe(age);
      expect(ageAt(`${2026 - age}-06-11`, now)).toBe(age - 1);
    },
  );
  it("normalizes city/name spelling without guessing gender", () => {
    expect(normalize("  أَحمد   علي ")).toBe("احمد علي");
    expect(
      profileInput.safeParse({ ...payload, gender: undefined }).success,
    ).toBe(false);
  });
  it.each([
    "0501234567",
    "٠٥٠ ١٢٣ ٤٥٦٧",
    "a@example.com",
    "https://example.com",
    "@myhandle",
    "<img src=x onerror=alert(1)>",
  ])("blocks public contact or markup %s", (value) => {
    expect(profileInput.safeParse({ ...payload, bio: value }).success).toBe(
      false,
    );
  });
  it("rejects impossible dates, role injection, invalid sizes", () => {
    for (const bad of [
      { birthDate: "2025-02-30" },
      { role: "admin" },
      { heightCm: 900 },
    ])
      expect(profileInput.safeParse({ ...payload, ...bad }).success).toBe(
        false,
      );
    expect(hasContact("ممثل وأداء صوتي")).toBe(false);
  });
});
describe("real local SQLite authorization, session identity isolated", () => {
  it("rehearses migration twice into isolated SQLite without duplicating rows", async () => {
    const r = convert(
      [
        {
          id: "rehearsal",
          ownerId: "source-owner",
          full_name: "اختبار انتقال",
          bio: "سجل اصطناعي",
          city: "Riyadh",
          gender: "female",
          birth_date: "1990-01-01",
          specialties: ["acting"],
          contacts: {
            phone: "",
            whatsapp: "",
            email: "",
            instagram: "",
            tiktok: "",
            other: "",
          },
          images: [],
        },
      ],
      {
        "source-owner": {
          userId: "user_migration",
          verified: true,
          evidenceRef: "isolated-test-proof",
        },
      },
    );
    for (let i = 0; i < 2; i++)
      for (const q of r.sql.split("\n")) await env.DB.prepare(q).run();
    expect(
      await env.DB.prepare(
        "SELECT COUNT(*) n FROM talent_profiles WHERE legacy_id='rehearsal'",
      )
        .first<{ n: number }>()
        .then((r) => r?.n),
    ).toBe(1);
    expect(
      await env.DB.prepare(
        "SELECT status FROM talent_profiles WHERE legacy_id='rehearsal'",
      )
        .first<{ status: string }>()
        .then((r) => r?.status),
    ).toBe("draft");
  });
  it("requires authentication for every private route", async () => {
    expect((await req("/private/profile")).status).toBe(401);
    expect((await req("/private/admin/profiles", "A")).status).toBe(403);
  });
  it("supports five isolated owner profiles and repeated saves", async () => {
    for (const user of ["A", "B", "C", "D", "E"]) {
      const create = await req("/private/profile", user, "PUT", payload);
      expect(create.status, await create.clone().text()).toBe(200);
      await req("/private/contacts", user, "PUT", {
        phone: "0551234567",
        whatsapp: "0551234567",
        email: `${user}@private.test`,
        instagram: "private-handle",
        tiktok: "private",
        other: "",
      });
      const read = (await (await req("/private/profile", user)).json()) as {
        profile: { id: string; version: number; heightCm: number };
        contacts: { email: string };
      };
      expect(read.contacts.email).toBe(`${user}@private.test`);
      expect(
        (await req("/private/contacts", user, "PUT", read.contacts)).status,
      ).toBe(200);
      expect(read.profile.heightCm).toBe(180);
      expect(
        (
          await req("/private/profile", user, "PUT", {
            ...payload,
            version: read.profile.version,
          })
        ).status,
      ).toBe(200);
    }
  });
  it("does not expose drafts or fallback to first profile", async () => {
    const list = (await (await req("/talents")).json()) as { items: unknown[] };
    expect(list.items).toHaveLength(0);
    expect((await req("/talents/unknown")).status).toBe(404);
  });
  it("prevents stale writes and client role escalation", async () => {
    expect((await req("/private/profile", "A", "PUT", payload)).status).toBe(
      409,
    );
    expect(
      (await req("/private/profile", "A", "PUT", { ...payload, role: "admin" }))
        .status,
    ).toBe(400);
    expect((await req("/private/admin/audit", "A")).status).toBe(403);
  });
  it("public DTO never includes private columns even for admin", async () => {
    await req("/private/me", "admin");
    await env.DB.prepare(
      "INSERT INTO admin_roles(user_id,granted_at) VALUES(?,?)",
    )
      .bind("admin", Date.now())
      .run();
    await env.DB.prepare("UPDATE talent_profiles SET status='published'").run();
    for (const identity of [undefined, "A", "admin"]) {
      const response = await req(
        "/talents?city=jeddah&gender=male&age=young&specialty=model&tag=voice",
        identity,
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      const text = await response.text();
      expect(text).not.toMatch(
        /phone|whatsapp|email|instagram|birth_date|birthDate|ownerId|private-handle/,
      );
      expect(JSON.parse(text).items).toHaveLength(5);
    }
  });
  it("has stable cursor pagination and rejects malformed cursor", async () => {
    const a = (await (await req("/talents?limit=2")).json()) as {
      items: { id: string }[];
      nextCursor: string;
    };
    const b = (await (
      await req(`/talents?limit=2&cursor=${encodeURIComponent(a.nextCursor)}`)
    ).json()) as typeof a;
    expect(a.items.some((x) => b.items.some((y) => x.id === y.id))).toBe(false);
    expect((await req("/talents?cursor=garbage")).status).toBe(400);
  });
  it("admin can review contacts, ordinary user cannot", async () => {
    const owned = (await (await req("/private/profile", "A")).json()) as {
      profile: { id: string };
    };
    expect(
      (await req(`/private/admin/profiles/${owned.profile.id}`, "B")).status,
    ).toBe(403);
    const review = await req(
      `/private/admin/profiles/${owned.profile.id}`,
      "admin",
    );
    expect(review.status).toBe(200);
    expect(await review.text()).toContain("A@private.test");
    expect(
      (await req("/private/assets/nonexistent", "B", "DELETE")).status,
    ).toBe(404);
    expect(
      (await req("/private/assets/order", "B", "PUT", ["foreign-id"])).status,
    ).toBe(400);
  });
  it("publication requires reviewed photographs", async () => {
    const p = (await (await req("/private/profile", "A")).json()) as {
      profile: { id: string; version: number };
    };
    env.DB.sqlite
      .prepare("UPDATE talent_profiles SET status='pending' WHERE id=?")
      .run(p.profile.id);
    expect(
      (
        await req(
          `/private/admin/profiles/${p.profile.id}/review`,
          "admin",
          "POST",
          {
            status: "published",
            version: p.profile.version,
            reviewedAssets: [],
          },
        )
      ).status,
    ).toBe(400);
  });
  it("unpublished assets are inaccessible, no public cache", async () => {
    const response = await req("/media/private-image/card");
    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
  it("database failure is a distinct redacted 500", async () => {
    const broken = {
      ...env,
      DB: {
        prepare: () => {
          throw new Error("secret-database-detail");
        },
      } as unknown as SqlDatabase,
    };
    const response = await app.request(
      "https://test.invalid/api/talents",
      {},
      broken,
    );
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret-database-detail");
  });
  it("uploads safely, deduplicates, enforces ownership and unpublishes immediately", async () => {
    const jpeg = await sharp({
      create: { width: 60, height: 80, channels: 3, background: "#555555" },
    })
      .jpeg()
      .toBuffer();
    const upload = () => {
      const form = new FormData();
      for (const v of ["card", "profile", "zoom"])
        form.set(
          v,
          new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" }),
          `${v}.jpg`,
        );
      return app.request(
        "https://test.invalid/api/private/assets",
        {
          method: "POST",
          headers: {
            Origin: "https://test.invalid",
            Authorization: "Bearer test-A",
          },
          body: form,
        },
        env,
      );
    };
    const one = await upload();
    expect(one.status, await one.clone().text()).toBe(201);
    const asset = (await one.json()) as { id: string };
    const two = await upload();
    expect(two.status).toBe(200);
    expect(((await two.json()) as { id: string }).id).toBe(asset.id);
    expect((await req(`/media/${asset.id}/card`)).status).toBe(404);
    expect((await req(`/private/assets/${asset.id}/card`, "B")).status).toBe(
      404,
    );
    expect(
      (await req(`/private/assets/${asset.id}`, "B", "DELETE")).status,
    ).toBe(404);
    const p = (await (await req("/private/profile", "A")).json()) as {
      profile: { id: string; version: number };
    };
    expect((await req("/private/submit", "A", "POST")).status).toBe(200);
    p.profile.version += 1;
    expect(
      (
        await req(
          `/private/admin/profiles/${p.profile.id}/review`,
          "admin",
          "POST",
          {
            status: "published",
            version: p.profile.version,
            reviewedAssets: [asset.id],
          },
        )
      ).status,
    ).toBe(200);
    const publicImage = await req(`/media/${asset.id}/card`);
    expect(publicImage.status).toBe(200);
    expect(publicImage.headers.get("Content-Type")).toBe("image/jpeg");
    expect(publicImage.headers.get("Cross-Origin-Resource-Policy")).toBe(
      "cross-origin",
    );
    expect(publicImage.headers.get("Cache-Control")).toBe("no-store");
    expect(
      (
        await req(
          `/private/admin/profiles/${p.profile.id}/review`,
          "admin",
          "POST",
          {
            status: "published",
            version: p.profile.version + 1,
            reviewedAssets: [asset.id],
          },
        )
      ).status,
    ).toBe(409);
    expect((await req("/private/submit", "A", "POST")).status).toBe(409);
    expect(
      (await req("/private/profile", "admin", "PUT", payload)).status,
    ).toBe(403);
    expect(
      (await req("/private/avatar", "B", "PUT", { assetId: asset.id })).status,
    ).toBe(404);
    expect(
      (await req("/private/avatar", "A", "PUT", { assetId: asset.id })).status,
    ).toBe(200);
    expect(
      (
        await req("/private/availability", "A", "PUT", {
          availability: "available",
        })
      ).status,
    ).toBe(200);
    const saved = (await (await req("/private/profile", "A")).json()) as {
      profile: {
        status: string;
        availability: string;
        avatarAssetId: string;
        viewCount: number;
        name: string;
      };
    };
    expect(saved.profile).toMatchObject({
      status: "published",
      availability: "available",
      avatarAssetId: asset.id,
      name: payload.name,
    });
    const publicProfile = (await (
      await req(`/talents/${p.profile.id}`)
    ).json()) as Record<string, unknown>;
    expect(publicProfile).toMatchObject({
      availability: "available",
      avatarAssetId: asset.id,
    });
    expect(publicProfile).not.toHaveProperty("viewCount");
    const visit = await req(
      `/talents/${p.profile.id}/visit`,
      undefined,
      "POST",
    );
    expect(visit.status).toBe(200);
    const cookie = visit.headers.get("set-cookie")!.split(";")[0];
    await app.request(
      `https://test.invalid/api/talents/${p.profile.id}/visit`,
      {
        method: "POST",
        headers: { Origin: "https://test.invalid", Cookie: cookie },
      },
      env,
    );
    await req(`/talents/${p.profile.id}/visit`, "A", "POST");
    await req(`/talents/${p.profile.id}/visit`, "admin", "POST");
    const measured = (await (
      await req("/private/profile", "A")
    ).json()) as typeof saved;
    expect(measured.profile.viewCount).toBe(1);
    expect(measured.profile.name).toBe(payload.name);
    expect(
      (
        await req("/private/profile", "A", "PUT", {
          ...payload,
          version: p.profile.version + 1,
        })
      ).status,
    ).toBe(200);
    expect((await req(`/media/${asset.id}/card`)).status).toBe(404);
    expect(
      (await req(`/private/assets/${asset.id}`, "A", "DELETE")).status,
    ).toBe(200);
    expect((await req(`/media/${asset.id}/card`)).status).toBe(404); // Bytes are retained briefly for consistent backups.
  });
});
