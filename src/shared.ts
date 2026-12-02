import { z } from "zod";
export { ageGroups, ageLabels } from "./catalog.ts";
export function ageAt(birth: string, now = new Date()) {
  const d = new Date(birth + "T00:00:00Z");
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  if (
    now.getUTCMonth() < d.getUTCMonth() ||
    (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())
  )
    age--;
  return age;
}
export function normalize(s: string) {
  return s
    .normalize("NFKC")
    .trim()
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[\u064B-\u065F\u0670ـ]/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase();
}
// Conservative moderation: links, handles, email, international/Arabic digits and obfuscated digit words.
export function hasContact(s: string) {
  return /(?:https?|www\.|\.com\b|\.net\b|\.sa\b|wa\.me|instagram|tiktok|واتس|انست|تيك.?توك|تواصل|هاتف|جوال|بريد|@|[٠-٩۰-۹0-9]{3}|(?:[٠-٩۰-۹0-9][\s().+-]*){6}|(?:صفر|واحد|اثن[اي]ن|ثلاثة|اربعة|خمسة|ستة|سبعة|ثمانية|تسعة)(?:\s+(?:صفر|واحد|اثن[اي]ن|ثلاثة|اربعة|خمسة|ستة|سبعة|ثمانية|تسعة)){3})/iu.test(
    s,
  );
}
const publicText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((s) => !hasContact(s), "ضع معلومات التواصل في القسم الخاص فقط")
    .refine((s) => !/[<>]/.test(s), "أدخل نصًا دون HTML");
const optionalNumber = (min: number, max: number) =>
  z.number().min(min).max(max).nullable();
export const profileInput = z
  .object({
    name: publicText(80).pipe(z.string().min(2)),
    bio: publicText(1200),
    cityId: z.string().regex(/^[a-z-]{2,40}$/),
    gender: z.enum(["male", "female"]),
    birthDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(
        (s) =>
          !isNaN(Date.parse(s)) &&
          new Date(s).toISOString().slice(0, 10) === s &&
          ageAt(s) >= 0 &&
          ageAt(s) <= 120,
        "تاريخ الميلاد غير صالح",
      ),
    heightCm: optionalNumber(30, 250),
    weightKg: optionalNumber(2, 350),
    specialties: z
      .array(z.string().regex(/^[a-z-]{2,40}$/))
      .min(1)
      .max(8),
    tags: z.array(z.string().regex(/^[a-z-]{2,40}$/)).max(12),
    version: z.number().int().min(0),
  })
  .strict();
export const contactInput = z
  .object({
    phone: z.string().max(30),
    whatsapp: z.string().max(30),
    email: z.union([z.literal(""), z.email()]),
    instagram: z.string().max(150),
    tiktok: z.string().max(150),
    other: z.string().max(300),
  })
  .strict();
export type ProfileInput = z.infer<typeof profileInput>;
export type ContactInput = z.infer<typeof contactInput>;
export const profileStatuses: Record<string, string> = {
  draft: "مسودة",
  pending: "قيد المراجعة",
  published: "منشور",
  rejected: "يحتاج تعديلًا",
};
export interface Talent {
  id: string;
  name: string;
  bio: string;
  cityId: string;
  gender: "male" | "female";
  age: number;
  heightCm: number | null;
  weightKg: number | null;
  availability?: "available" | "busy";
  avatarAssetId?: string | null;
  specialties: string[];
  tags: string[];
  assets: { id: string; position: number }[];
}
export interface Lookups {
  cities: { id: string; name: string }[];
  specialties: { id: string; name: string }[];
  tags: { id: string; name: string; kind: string }[];
}
