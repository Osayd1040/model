import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { bodyLimit } from "hono/body-limit";
import { createClerkClient } from "@clerk/backend";
import { drizzle } from "drizzle-orm/d1";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import * as s from "./schema";
import {
  ageGroups,
  normalize,
  profileInput,
  contactInput,
} from "../src/shared";
import { jpegDimensions } from "./jpeg";
import { cleanup } from "./cleanup";
export type Bindings = {
  DB: D1Database;
  MEDIA: R2Bucket;
  APP_ORIGIN: string;
  CLERK_SECRET_KEY: string;
  CLERK_JWT_KEY?: string;
};
type Identity = { id: string; admin: boolean };
type Env = {
  Bindings: Bindings;
  Variables: { identity: Identity; requestId: string };
};
const app = new Hono<Env>();
app.use("*", secureHeaders({ crossOriginResourcePolicy: "cross-origin" }));
app.use("*", async (c, next) => {
  c.set("requestId", crypto.randomUUID());
  c.header("X-Request-ID", c.get("requestId"));
  c.header("Cache-Control", "no-store");
  await next();
});
app.use(
  "/api/*",
  cors({
    origin: (origin, c) => (origin === c.env.APP_ORIGIN ? origin : ""),
    allowMethods: ["GET", "PUT", "POST", "DELETE", "OPTIONS"],
    allowHeaders: ["Authorization", "Content-Type"],
    exposeHeaders: ["Retry-After", "X-Request-ID"],
  }),
);
app.use(
  "/api/*",
  bodyLimit({
    maxSize: 4_500_000,
    onError: (c) => c.json({ error: "حجم الطلب يتجاوز الحد المسموح" }, 413),
  }),
);
app.onError((error, c) => {
  if (error instanceof SyntaxError)
    return c.json({ error: "صيغة الطلب غير صالحة" }, 400);
  console.error(
    JSON.stringify({ requestId: c.get("requestId"), kind: error.name }),
  );
  return c.json(
    { error: "تعذر إكمال الطلب. حاول مجددًا.", requestId: c.get("requestId") },
    500,
  );
});
app.notFound((c) => c.json({ error: "المورد غير موجود" }, 404));
const db = (c: { env: Bindings }) => drizzle(c.env.DB);
const now = () => Date.now();
const fail = (message: string) => ({ error: message });
app.get("/api/health", async (c) => {
  await c.env.DB.prepare("SELECT 1").first();
  return c.json({ status: "ok" });
});
app.get("/api/lookups", async (c) => {
  const d = db(c);
  const [cities, specialties, tags] = await Promise.all([
    d.select().from(s.cities),
    d.select().from(s.specialties),
    d.select().from(s.tags),
  ]);
  return c.json({ cities, specialties, tags });
});
const ageSQL = `(CAST(strftime('%Y','now') AS INTEGER) - CAST(substr(v.birth_date,1,4) AS INTEGER) - (strftime('%m-%d','now') < substr(v.birth_date,6,5)))`;
const publicColumns = `p.id,p.name,p.bio,p.city_id AS cityId,p.gender,p.height_cm AS heightCm,p.weight_kg AS weightKg,${ageSQL} AS age`;
interface Row {
  id: string;
  name: string;
  bio: string;
  cityId: string;
  gender: string;
  age: number;
  heightCm: number | null;
  weightKg: number | null;
  createdAt?: number;
}
async function decorate(env: Bindings, rows: Row[]) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => "?").join(",");
  const [a, sp, tags] = await env.DB.batch<Record<string, string | number>>([
    env.DB.prepare(
      `SELECT id, profile_id, position FROM portfolio_assets WHERE approved=1 AND profile_id IN (${placeholders}) ORDER BY position,id`,
    ).bind(...ids),
    env.DB.prepare(
      `SELECT profile_id,specialty_id FROM talent_specialties WHERE profile_id IN (${placeholders})`,
    ).bind(...ids),
    env.DB.prepare(
      `SELECT profile_id,tag_id FROM talent_tags WHERE profile_id IN (${placeholders})`,
    ).bind(...ids),
  ]);
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    bio: r.bio,
    cityId: r.cityId,
    gender: r.gender,
    age: r.age,
    heightCm: r.heightCm,
    weightKg: r.weightKg,
    assets: a.results
      .filter((x) => x.profile_id === r.id)
      .map((x) => ({ id: x.id, position: x.position })),
    specialties: sp.results
      .filter((x) => x.profile_id === r.id)
      .map((x) => x.specialty_id),
    tags: tags.results
      .filter((x) => x.profile_id === r.id)
      .map((x) => x.tag_id),
  }));
}
const filterSchema = z.object({
  q: z.string().max(24).optional(),
  city: z.string().max(40).optional(),
  specialty: z.string().max(40).optional(),
  gender: z.enum(["male", "female"]).optional(),
  age: z.enum(["child", "teen", "young", "adult", "senior"]).optional(),
  tag: z.string().max(40).optional(),
  cursor: z.string().max(300).optional(),
  limit: z.coerce.number().int().min(1).max(24).default(12),
});
app.get("/api/talents", async (c) => {
  const parsed = filterSchema.safeParse(c.req.query());
  if (!parsed.success) return c.json(fail("الفلاتر غير صالحة"), 400);
  const f = parsed.data;
  const clauses = ["p.status='published'"];
  const values: (string | number)[] = [];
  if (f.q) {
    const q = normalize(f.q);
    clauses.push("p.search_name >= ? AND p.search_name < ?");
    values.push(q, q + "\uffff");
  }
  for (const [key, column] of [
    ["city", "city_id"],
    ["gender", "gender"],
  ] as const)
    if (f[key]) {
      clauses.push(`p.${column}=?`);
      values.push(f[key]!);
    }
  if (f.specialty) {
    clauses.push(
      "EXISTS (SELECT 1 FROM talent_specialties t WHERE t.profile_id=p.id AND t.specialty_id=?)",
    );
    values.push(f.specialty);
  }
  if (f.tag) {
    clauses.push(
      "EXISTS (SELECT 1 FROM talent_tags t WHERE t.profile_id=p.id AND t.tag_id=?)",
    );
    values.push(f.tag);
  }
  if (f.age) {
    clauses.push(`${ageSQL} BETWEEN ? AND ?`);
    values.push(...ageGroups[f.age]);
  }
  let cursor: { time: number; id: string } | undefined;
  if (f.cursor) {
    try {
      cursor = z
        .object({
          time: z.number().int().nonnegative(),
          id: z.string().max(100),
        })
        .parse(JSON.parse(atob(f.cursor)));
    } catch {
      return c.json(fail("مؤشر الصفحة غير صالح"), 400);
    }
  }
  if (cursor) {
    clauses.push("(p.created_at < ? OR (p.created_at = ? AND p.id < ?))");
    values.push(cursor.time, cursor.time, cursor.id);
  }
  const result = await c.env.DB.prepare(
    `SELECT ${publicColumns},p.created_at AS createdAt FROM talent_profiles p JOIN talent_private v ON v.profile_id=p.id WHERE ${clauses.join(" AND ")} ORDER BY p.created_at DESC,p.id DESC LIMIT ?`,
  )
    .bind(...values, f.limit + 1)
    .all<Row>();
  const rows = result.results.slice(0, f.limit);
  const last = rows.at(-1);
  return c.json({
    items: await decorate(c.env, rows),
    count: rows.length,
    nextCursor:
      result.results.length > f.limit && last
        ? btoa(JSON.stringify({ time: last.createdAt, id: last.id }))
        : null,
  });
});
app.get("/api/talents/:id", async (c) => {
  const row = await c.env.DB.prepare(
    `SELECT ${publicColumns} FROM talent_profiles p JOIN talent_private v ON v.profile_id=p.id WHERE (p.id=? OR p.legacy_id=?) AND p.status='published'`,
  )
    .bind(c.req.param("id"), c.req.param("id"))
    .first<Row>();
  return row
    ? c.json((await decorate(c.env, [row]))[0])
    : c.json(fail("الملف غير موجود أو غير منشور"), 404);
});
// Every private operation re-verifies session via official SDK and reads admin role from D1.
app.use("/api/private/*", async (c, next) => {
  if (!c.env.CLERK_SECRET_KEY)
    return c.json(fail("خدمة الحسابات غير مهيأة بعد"), 503);
  const clerk = createClerkClient({
    secretKey: c.env.CLERK_SECRET_KEY,
    jwtKey: c.env.CLERK_JWT_KEY,
  });
  const state = await clerk.authenticateRequest(c.req.raw, {
    authorizedParties: [c.env.APP_ORIGIN],
  });
  const auth = state.toAuth();
  if (!auth?.userId) return c.json(fail("سجل الدخول للمتابعة"), 401);
  const d = db(c);
  await d
    .insert(s.users)
    .values({ id: auth.userId, createdAt: now() })
    .onConflictDoNothing();
  const role = await d
    .select()
    .from(s.adminRoles)
    .where(eq(s.adminRoles.userId, auth.userId))
    .get();
  c.set("identity", { id: auth.userId, admin: !!role });
  await next();
});
async function own(c: { env: Bindings; get: (key: "identity") => Identity }) {
  return db(c)
    .select()
    .from(s.profiles)
    .where(eq(s.profiles.ownerId, c.get("identity").id))
    .get();
}
app.get("/api/private/me", (c) => c.json(c.get("identity")));
app.get("/api/private/profile", async (c) => {
  const p = await own(c);
  if (!p) return c.json({ profile: null });
  const d = db(c);
  const [v, contacts, specialties, tags, assets] = await Promise.all([
    d
      .select()
      .from(s.privateDetails)
      .where(eq(s.privateDetails.profileId, p.id))
      .get(),
    d
      .select({
        phone: s.contacts.phone,
        whatsapp: s.contacts.whatsapp,
        email: s.contacts.email,
        instagram: s.contacts.instagram,
        tiktok: s.contacts.tiktok,
        other: s.contacts.other,
      })
      .from(s.contacts)
      .where(eq(s.contacts.profileId, p.id))
      .get(),
    d
      .select()
      .from(s.profileSpecialties)
      .where(eq(s.profileSpecialties.profileId, p.id)),
    d.select().from(s.profileTags).where(eq(s.profileTags.profileId, p.id)),
    d
      .select({
        id: s.assets.id,
        position: s.assets.position,
        approved: s.assets.approved,
      })
      .from(s.assets)
      .where(eq(s.assets.profileId, p.id)),
  ]);
  return c.json({
    profile: {
      ...p,
      birthDate: v?.birthDate,
      specialties: specialties.map((x) => x.specialtyId),
      tags: tags.map((x) => x.tagId),
    },
    contacts,
    assets,
  });
});
app.put("/api/private/profile", async (c) => {
  const input = profileInput.safeParse(await c.req.json());
  if (!input.success)
    return c.json(
      {
        error: "راجع الحقول المطلوبة",
        fields: input.error.flatten().fieldErrors,
      },
      400,
    );
  const f = input.data;
  const d = db(c);
  const existing = await own(c);
  if (existing && existing.version !== f.version)
    return c.json(fail("تغير الملف في نافذة أخرى. أعد تحميله قبل الحفظ."), 409);
  const [city, specialties, tags] = await Promise.all([
    d.select().from(s.cities).where(eq(s.cities.id, f.cityId)).get(),
    d.select().from(s.specialties),
    d.select().from(s.tags),
  ]);
  if (
    !city ||
    f.specialties.some((id) => !specialties.some((x) => x.id === id)) ||
    f.tags.some((id) => !tags.some((x) => x.id === id))
  )
    return c.json(fail("اختر مدينة وتخصصات ومهارات معتمدة"), 400);
  const id = existing?.id ?? crypto.randomUUID();
  const stamp = now();
  // A guard row and all dependent changes run in one atomic D1 batch.
  // Unique owner prevents duplicate profiles on retries; optimistic lock checked atomically.
  const guard = existing
    ? c.env.DB.prepare(
        "INSERT INTO mutation_guard(ok) SELECT CASE WHEN version=? THEN 1 ELSE 0 END FROM talent_profiles WHERE id=?",
      ).bind(f.version, id)
    : c.env.DB.prepare("INSERT INTO mutation_guard(ok) VALUES(1)");
  const changes = {
    name: f.name,
    searchName: normalize(f.name),
    bio: f.bio,
    cityId: f.cityId,
    gender: f.gender,
    heightCm: f.heightCm,
    weightKg: f.weightKg,
    status: "draft" as const,
    updatedAt: stamp,
    version: (existing?.version ?? 0) + 1,
  };
  // Drizzle statements compiled into prepared D1 batch, retaining one transaction with guard.
  const statements = [
    existing
      ? d.update(s.profiles).set(changes).where(eq(s.profiles.id, id))
      : d.insert(s.profiles).values({
          id,
          ownerId: c.get("identity").id,
          createdAt: stamp,
          ...changes,
        }),
    d
      .insert(s.privateDetails)
      .values({ profileId: id, birthDate: f.birthDate })
      .onConflictDoUpdate({
        target: s.privateDetails.profileId,
        set: { birthDate: f.birthDate },
      }),
    d
      .delete(s.profileSpecialties)
      .where(eq(s.profileSpecialties.profileId, id)),
    d.delete(s.profileTags).where(eq(s.profileTags.profileId, id)),
  ];
  const compiled = statements.map((st) => {
    const q = st.toSQL();
    return c.env.DB.prepare(q.sql).bind(...q.params);
  });
  compiled.push(
    ...[...new Set(f.specialties)].map((sp) =>
      c.env.DB.prepare(
        "INSERT INTO talent_specialties(profile_id,specialty_id) VALUES(?,?)",
      ).bind(id, sp),
    ),
    ...[...new Set(f.tags)].map((tag) =>
      c.env.DB.prepare(
        "INSERT INTO talent_tags(profile_id,tag_id) VALUES(?,?)",
      ).bind(id, tag),
    ),
  );
  try {
    await c.env.DB.batch([
      guard,
      ...compiled,
      c.env.DB.prepare("DELETE FROM mutation_guard"),
    ]);
  } catch {
    return c.json(
      fail("تعذر الحفظ أو تغير الملف. احتفظ بمدخلاتك وأعد تحميل الملف."),
      409,
    );
  }
  return c.json({ id, version: changes.version });
});
app.put("/api/private/contacts", async (c) => {
  const p = await own(c);
  if (!p) return c.json(fail("أنشئ ملفك أولًا"), 404);
  const parsed = contactInput.safeParse(await c.req.json());
  if (!parsed.success) return c.json(fail("بيانات التواصل غير صالحة"), 400);
  await db(c)
    .insert(s.contacts)
    .values({ profileId: p.id, ...parsed.data })
    .onConflictDoUpdate({ target: s.contacts.profileId, set: parsed.data });
  return c.json({ saved: true });
});
app.post("/api/private/submit", async (c) => {
  const p = await own(c);
  if (!p) return c.json(fail("أنشئ ملفك أولًا"), 404);
  await db(c)
    .update(s.profiles)
    .set({ status: "pending", updatedAt: now(), version: p.version + 1 })
    .where(eq(s.profiles.id, p.id));
  return c.json({ submitted: true });
});
app.post("/api/private/assets", async (c) => {
  const p = await own(c);
  if (!p) return c.json(fail("أنشئ ملفك أولًا"), 404);
  const form = await c.req.formData();
  const variants = ["card", "profile", "zoom"] as const;
  const maxima = { card: 480, profile: 1280, zoom: 2000 };
  const files: { variant: string; bytes: ArrayBuffer }[] = [];
  for (const variant of variants) {
    const file = form.get(variant);
    if (!file || typeof file === "string" || file.size > 1_500_000)
      return c.json(fail("ارفع ثلاث نسخ JPEG مناسبة دون بيانات وصفية"), 400);
    const bytes = await file.arrayBuffer();
    const dims = jpegDimensions(new Uint8Array(bytes));
    if (
      !dims ||
      dims.width < 30 ||
      dims.height < 30 ||
      Math.max(dims.width, dims.height) > maxima[variant]
    )
      return c.json(
        fail("نوع الصورة أو أبعادها أو بياناتها الوصفية غير مقبولة"),
        400,
      );
    files.push({ variant, bytes });
  }
  const digest = await crypto.subtle.digest("SHA-256", files[0].bytes);
  const id = `${p.id}-${Array.from(new Uint8Array(digest))
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("")}`;
  const existingAsset = await db(c)
    .select({ id: s.assets.id })
    .from(s.assets)
    .where(eq(s.assets.id, id))
    .get();
  if (existingAsset) return c.json({ id, approved: false });
  const count = await c.env.DB.prepare(
    "SELECT COUNT(*) AS n FROM portfolio_assets WHERE profile_id=?",
  )
    .bind(p.id)
    .first<{ n: number }>();
  if ((count?.n ?? 0) >= 12) return c.json(fail("الحد الأقصى 12 صورة"), 400);
  const prefix = `${p.id}/${id}-${crypto.randomUUID()}`,
    stamp = now();
  const written: string[] = [];
  try {
    for (const file of files) {
      const key = `${prefix}/${file.variant}.jpg`;
      await c.env.MEDIA.put(key, file.bytes, {
        httpMetadata: { contentType: "image/jpeg" },
        customMetadata: { uploadedAt: String(stamp) },
      });
      written.push(key);
    }
    const inserted = await db(c)
      .insert(s.assets)
      .values({
        id,
        profileId: p.id,
        objectPrefix: prefix,
        position: stamp,
        bytes: files.reduce((n, f) => n + f.bytes.byteLength, 0),
        createdAt: stamp,
      })
      .onConflictDoNothing()
      .returning({ id: s.assets.id });
    if (!inserted.length) await c.env.MEDIA.delete(written);
  } catch (error) {
    await Promise.all(written.map((key) => c.env.MEDIA.delete(key)));
    throw error;
  }
  return c.json({ id, approved: false }, 201);
});
app.delete("/api/private/assets/:id", async (c) => {
  const p = await own(c);
  const a = await db(c)
    .select()
    .from(s.assets)
    .where(eq(s.assets.id, c.req.param("id")))
    .get();
  if (!p || !a || a.profileId !== p.id)
    return c.json(fail("الصورة غير موجودة"), 404);
  await db(c).delete(s.assets).where(eq(s.assets.id, a.id));
  await c.env.MEDIA.delete(
    ["card", "profile", "zoom"].map((v) => `${a.objectPrefix}/${v}.jpg`),
  );
  return c.json({ deleted: true });
});
app.put("/api/private/assets/order", async (c) => {
  const p = await own(c);
  if (!p) return c.json(fail("الملف غير موجود"), 404);
  const parsed = z
    .array(z.string())
    .max(12)
    .safeParse(await c.req.json());
  if (!parsed.success) return c.json(fail("ترتيب غير صالح"), 400);
  const assets = await db(c)
    .select()
    .from(s.assets)
    .where(eq(s.assets.profileId, p.id));
  const ids = parsed.data;
  if (
    ids.length !== assets.length ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !assets.some((a) => a.id === id))
  )
    return c.json(fail("قائمة الصور غير صالحة"), 400);
  if (ids.length)
    await c.env.DB.batch(
      ids.map((id, i) =>
        c.env.DB.prepare(
          "UPDATE portfolio_assets SET position=? WHERE id=? AND profile_id=?",
        ).bind(i, id, p.id),
      ),
    );
  return c.json({ saved: true });
});
app.get("/api/media/:id/:variant", async (c) => {
  const variant = c.req.param("variant");
  if (!["card", "profile", "zoom"].includes(variant)) return c.notFound();
  const a = await c.env.DB.prepare(
    "SELECT a.object_prefix FROM portfolio_assets a JOIN talent_profiles p ON p.id=a.profile_id WHERE a.id=? AND a.approved=1 AND p.status='published'",
  )
    .bind(c.req.param("id"))
    .first<{ object_prefix: string }>();
  if (!a) return c.notFound();
  const object = await c.env.MEDIA.get(`${a.object_prefix}/${variant}.jpg`);
  if (!object) return c.notFound();
  c.header("Content-Type", "image/jpeg");
  c.header("X-Content-Type-Options", "nosniff");
  return c.body(object.body);
});
app.get("/api/private/assets/:id/:variant", async (c) => {
  const p = await own(c);
  const a = await db(c)
    .select()
    .from(s.assets)
    .where(eq(s.assets.id, c.req.param("id")))
    .get();
  if (!a || (!c.get("identity").admin && a.profileId !== p?.id))
    return c.notFound();
  const variant = c.req.param("variant");
  if (!["card", "profile", "zoom"].includes(variant)) return c.notFound();
  const object = await c.env.MEDIA.get(`${a.objectPrefix}/${variant}.jpg`);
  if (!object) return c.notFound();
  c.header("Content-Type", "image/jpeg");
  return c.body(object.body);
});
app.use("/api/private/admin/*", async (c, next) => {
  if (!c.get("identity").admin) return c.json(fail("غير مصرح"), 403);
  await next();
});
app.get("/api/private/admin/profiles", async (c) => {
  let cursor = { time: Number.MAX_SAFE_INTEGER, id: "\uffff" };
  if (c.req.query("before")) {
    try {
      cursor = z
        .object({
          time: z.number().int().nonnegative(),
          id: z.string().max(200),
        })
        .parse(JSON.parse(atob(c.req.query("before")!)));
    } catch {
      return c.json(fail("مؤشر الصفحة غير صالح"), 400);
    }
  }
  const rows = await c.env.DB.prepare(
    "SELECT id,name,status,updated_at AS updatedAt FROM talent_profiles WHERE updated_at < ? OR (updated_at=? AND id < ?) ORDER BY updated_at DESC,id DESC LIMIT 25",
  )
    .bind(cursor.time, cursor.time, cursor.id)
    .all<{ id: string; name: string; status: string; updatedAt: number }>();
  const items = rows.results.slice(0, 24),
    last = items.at(-1);
  return c.json({
    items,
    nextCursor:
      rows.results.length > 24 && last
        ? btoa(JSON.stringify({ time: last.updatedAt, id: last.id }))
        : null,
  });
});
app.get("/api/private/admin/profiles/:id", async (c) => {
  const id = c.req.param("id"),
    d = db(c);
  const [profile, contacts, assets] = await Promise.all([
    d.select().from(s.profiles).where(eq(s.profiles.id, id)).get(),
    d.select().from(s.contacts).where(eq(s.contacts.profileId, id)).get(),
    d
      .select({ id: s.assets.id, approved: s.assets.approved })
      .from(s.assets)
      .where(eq(s.assets.profileId, id)),
  ]);
  if (!profile) return c.notFound();
  await d.insert(s.audit).values({
    id: crypto.randomUUID(),
    actorId: c.get("identity").id,
    profileId: id,
    action: "review_private",
    createdAt: now(),
  });
  return c.json({ profile, contacts, assets });
});
app.post("/api/private/admin/profiles/:id/review", async (c) => {
  const parsed = z
    .object({
      status: z.enum(["published", "rejected", "draft"]),
      version: z.number().int(),
      reviewedAssets: z.array(z.string()).max(12),
    })
    .strict()
    .safeParse(await c.req.json());
  if (!parsed.success) return c.json(fail("قرار غير صالح"), 400);
  const id = c.req.param("id"),
    f = parsed.data,
    d = db(c);
  const p = await d
    .select()
    .from(s.profiles)
    .where(eq(s.profiles.id, id))
    .get();
  if (!p) return c.notFound();
  const assets = await d
    .select()
    .from(s.assets)
    .where(eq(s.assets.profileId, id));
  if (
    f.status === "published" &&
    (assets.length === 0 ||
      assets.some((a) => !f.reviewedAssets.includes(a.id)))
  )
    return c.json(
      fail("راجع كل صورة للتواصل المكتوب والخصوصية والموافقة قبل النشر"),
      400,
    );
  const guard = c.env.DB.prepare(
    "INSERT INTO mutation_guard(ok) SELECT CASE WHEN version=? THEN 1 ELSE 0 END FROM talent_profiles WHERE id=?",
  ).bind(f.version, id);
  try {
    await c.env.DB.batch([
      guard,
      c.env.DB.prepare(
        "UPDATE talent_profiles SET status=?,version=version+1,updated_at=? WHERE id=?",
      ).bind(f.status, now(), id),
      c.env.DB.prepare(
        "UPDATE portfolio_assets SET approved=? WHERE profile_id=?",
      ).bind(f.status === "published" ? 1 : 0, id),
      c.env.DB.prepare(
        "INSERT INTO admin_audit(id,actor_id,action,profile_id,created_at) VALUES(?,?,?,?,?)",
      ).bind(
        crypto.randomUUID(),
        c.get("identity").id,
        `publication_${f.status}`,
        id,
        now(),
      ),
      c.env.DB.prepare("DELETE FROM mutation_guard"),
    ]);
  } catch {
    return c.json(fail("تغير الملف أثناء المراجعة. أعد تحميله."), 409);
  }
  return c.json({ saved: true });
});
app.get("/api/private/admin/audit", async (c) => {
  const rows = await db(c)
    .select()
    .from(s.audit)
    .orderBy(sql`${s.audit.createdAt} desc`)
    .limit(50);
  return c.json({ items: rows });
});
export { app };
export default {
  fetch: app.fetch,
  scheduled: (
    _event: ScheduledController,
    env: Bindings,
    ctx: ExecutionContext,
  ) => {
    ctx.waitUntil(cleanup(env));
  },
};
