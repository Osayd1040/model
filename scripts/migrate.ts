import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import { normalize, profileInput, contactInput } from "../src/shared.ts";
// Input is an operator's secured export, never a public endpoint or name-based join.
const raw = z.object({
  id: z.string(),
  ownerId: z.string(),
  full_name: z.string(),
  bio: z.string().default(""),
  city: z.string(),
  gender: z.enum(["male", "female"]),
  birth_date: z.string(),
  height: z.number().nullable().default(null),
  weight: z.number().nullable().default(null),
  specialties: z.array(z.string()),
  tags: z.array(z.string()).default([]),
  contacts: contactInput,
  images: z
    .array(
      z.object({
        id: z.string(),
        localPath: z.string(),
        sha256: z.string().regex(/^[a-f0-9]{64}$/),
      }),
    )
    .max(12),
});
const proof = z.record(
  z.string(),
  z.object({
    clerkUserId: z.string().regex(/^user_/),
    verified: z.literal(true),
    evidenceRef: z.string().min(5),
  }),
);
const cityAliases: Record<string, string> = {
  jeddah: "jeddah",
  جدة: "jeddah",
  riyadh: "riyadh",
  الرياض: "riyadh",
  dammam: "dammam",
  الدمام: "dammam",
  makkah: "makkah",
  مكة: "makkah",
  "مكة المكرمة": "makkah",
  madinah: "madinah",
  "المدينة المنورة": "madinah",
  khobar: "khobar",
  الخبر: "khobar",
  taif: "taif",
  الطائف: "taif",
  abha: "abha",
  ابها: "abha",
};
const quote = (value: string | number | null) =>
  value === null
    ? "NULL"
    : typeof value === "number"
      ? String(value)
      : `'${value.replace(/'/g, "''")}'`;
export function convert(input: unknown, ownership: unknown) {
  const records = z.array(raw).parse(input),
    owners = proof.parse(ownership);
  const pending: string[] = [],
    sql: string[] = [],
    media: unknown[] = [];
  let ready = 0;
  const seen = new Set<string>(),
    subjects = new Set<string>();
  for (const r of records) {
    if (seen.has(r.id)) throw new Error("duplicate legacy id");
    seen.add(r.id);
    const owner = owners[r.ownerId];
    if (!owner) {
      pending.push(r.id);
      continue;
    }
    if (subjects.has(owner.clerkUserId))
      throw new Error(
        "multiple legacy profiles mapped to one subject; resolve explicitly",
      );
    subjects.add(owner.clerkUserId);
    const city = cityAliases[normalize(r.city)];
    if (!city) throw new Error(`unmapped city on legacy id ${r.id}`);
    const p = profileInput.parse({
      name: r.full_name,
      bio: r.bio,
      cityId: city,
      gender: r.gender,
      birthDate: r.birth_date,
      heightCm: r.height,
      weightKg: r.weight,
      specialties: r.specialties,
      tags: r.tags,
      version: 0,
    });
    const id = `legacy-${r.id}`,
      stamp = Date.now();
    sql.push(
      `INSERT INTO users(id,created_at) VALUES(${quote(owner.clerkUserId)},${stamp}) ON CONFLICT(id) DO NOTHING;`,
      `INSERT INTO talent_profiles(id,owner_id,legacy_id,name,search_name,bio,city_id,gender,status,height_cm,weight_kg,created_at,updated_at,version) VALUES(${[id, owner.clerkUserId, r.id, p.name, normalize(p.name), p.bio, city, p.gender, "draft", p.heightCm, p.weightKg, stamp, stamp, 1].map(quote).join(",")}) ON CONFLICT(legacy_id) DO NOTHING;`,
      `INSERT INTO talent_private(profile_id,birth_date) VALUES(${quote(id)},${quote(p.birthDate)}) ON CONFLICT(profile_id) DO NOTHING;`,
      `INSERT INTO talent_contacts(profile_id,phone,whatsapp,email,instagram,tiktok,other) VALUES(${[id, ...(["phone", "whatsapp", "email", "instagram", "tiktok", "other"] as const).map((k) => r.contacts[k])].map(quote).join(",")}) ON CONFLICT(profile_id) DO NOTHING;`,
    );
    for (const sp of p.specialties)
      sql.push(
        `INSERT INTO talent_specialties(profile_id,specialty_id) VALUES(${quote(id)},${quote(sp)}) ON CONFLICT DO NOTHING;`,
      );
    for (const tag of p.tags)
      sql.push(
        `INSERT INTO talent_tags(profile_id,tag_id) VALUES(${quote(id)},${quote(tag)}) ON CONFLICT DO NOTHING;`,
      );
    media.push(
      ...r.images.map((image, position) => ({
        ...image,
        profileId: id,
        position,
      })),
    );
    ready++;
  }
  return {
    sql: sql.join("\n"),
    media,
    report: {
      source: records.length,
      ready,
      unverified: pending.length,
      images: media.length,
      pendingIds: pending,
    },
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const [inputPath, proofPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !proofPath) {
    console.error(
      "Usage: node --experimental-strip-types scripts/migrate.ts private-export.json verified-ownership.json [private-exports/import.sql]",
    );
    process.exitCode = 1;
  } else {
    const result = convert(
      JSON.parse(readFileSync(inputPath, "utf8")),
      JSON.parse(readFileSync(proofPath, "utf8")),
    );
    console.log(JSON.stringify({ ...result.report, pendingIds: undefined }));
    if (outputPath) {
      const out = resolve(outputPath);
      if (
        !out.includes(
          `${process.platform === "win32" ? "\\" : "/"}private-exports${process.platform === "win32" ? "\\" : "/"}`,
        )
      )
        throw new Error("output must be in ignored private-exports directory");
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, result.sql, { mode: 0o600 });
      writeFileSync(
        out + ".media.json",
        JSON.stringify(result.media, null, 2),
        { mode: 0o600 },
      );
    }
  }
}
