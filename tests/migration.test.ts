import { describe, expect, it } from "vitest";
import { convert } from "../scripts/migrate";
const row = {
  id: "old-1",
  ownerId: "old-owner",
  full_name: "موهبة اختبار",
  bio: "سجل اصطناعي",
  city: " Jeddah ",
  gender: "female",
  birth_date: "2001-01-01",
  height: 172,
  weight: 60,
  specialties: ["acting"],
  tags: [],
  contacts: {
    phone: "0500000000",
    whatsapp: "",
    email: "private@example.test",
    instagram: "",
    tiktok: "",
    other: "",
  },
  images: [],
};
describe("migration safety", () => {
  it("does not infer ownership from matching names", () => {
    const r = convert([row], {});
    expect(r.report.ready).toBe(0);
    expect(r.sql).toBe("");
  });
  it("maps canonical city and stages drafts with idempotent SQL", () => {
    const r = convert([row], {
      "old-owner": {
        clerkUserId: "user_verified",
        verified: true,
        evidenceRef: "verification-ticket",
      },
    });
    expect(r.sql).toContain("'jeddah'");
    expect(r.sql).toContain("'draft'");
    expect(r.sql).toContain("ON CONFLICT(legacy_id) DO NOTHING");
    expect(r.report.ready).toBe(1);
  });
  it("rejects missing age/gender and unverified claims", () => {
    expect(() => convert([{ ...row, gender: undefined }], {})).toThrow();
    expect(() =>
      convert([row], {
        "old-owner": {
          clerkUserId: "user_bad",
          verified: false,
          evidenceRef: "bad",
        },
      }),
    ).toThrow();
  });
  it("rejects duplicate ownership and contact in public text", () => {
    const owners = {
      "old-owner": {
        clerkUserId: "user_verified",
        verified: true,
        evidenceRef: "verification-ticket",
      },
    };
    expect(() => convert([row, { ...row, id: "old-2" }], owners)).toThrow();
    expect(() =>
      convert([{ ...row, bio: "اتصل 0501234567" }], owners),
    ).toThrow();
  });
});
