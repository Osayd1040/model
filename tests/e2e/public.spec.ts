import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
const lookups = {
  cities: [
    { id: "jeddah", name: "جدة" },
    { id: "riyadh", name: "الرياض" },
  ],
  specialties: [{ id: "acting", name: "تمثيل" }],
  tags: [{ id: "voice", name: "أداء صوتي", kind: "skill" }],
};
const talent = {
  id: "test-isolated",
  name: "اسم اختبار طويل للتحقق من العرض على الجوال",
  bio: "بيانات اصطناعية لا تُنشر في الإنتاج.",
  cityId: "jeddah",
  gender: "female",
  age: 24,
  heightCm: 170,
  weightKg: 60,
  specialties: ["acting"],
  tags: ["voice"],
  assets: [{ id: "test-image", position: 0 }],
};
const pixel =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="600"><rect width="480" height="600" fill="#444b40"/><text x="240" y="300" text-anchor="middle" fill="#f4f1e9" font-size="28">TEST FIXTURE</text></svg>',
  );
test.beforeEach(async ({ page }) => {
  await page.route("**/api/lookups", (r) => r.fulfill({ json: lookups }));
  await page.route("**/api/talents?*", (r) =>
    r.fulfill({ json: { items: [talent], count: 1, nextCursor: null } }),
  );
  await page.route("**/api/talents/test-isolated", (r) =>
    r.fulfill({ json: talent }),
  );
  await page.route("**/api/media/**", (r) =>
    r.fulfill({
      contentType: "image/svg+xml",
      body: decodeURIComponent(pixel.split(",")[1]),
    }),
  );
});
for (const width of [360, 390, 768, 1280])
  test(`RTL directory and profile at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/explore");
    await expect(
      page.getByRole("heading", { name: "دليل المواهب", exact: true }),
    ).toBeVisible();
    await expect(page.getByText(talent.name)).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await expect(page.getByRole("navigation")).toBeVisible();
    await page.getByText("فلاتر إضافية", { exact: true }).click();
    await page
      .getByRole("combobox", { name: "الجنس", exact: true })
      .selectOption("female");
    await page
      .getByRole("combobox", { name: "الفئة العمرية", exact: true })
      .selectOption("child");
    await expect(page).toHaveURL(/gender=female/);
    await expect(page).toHaveURL(/age=child/);
    await page.getByLabel("الاسم المهني").fill("موهبة");
    await expect(page).toHaveURL(/q=/);
    await page.getByText(talent.name).click();
    await expect(
      page.getByRole("heading", { name: talent.name }),
    ).toBeVisible();
    await page.getByRole("button", { name: "تكبير الصورة 1" }).click();
    await expect(page.locator("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog")).not.toBeVisible();
    await expect(
      page.getByRole("button", { name: "تكبير الصورة 1" }),
    ).toBeFocused();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    mkdirSync("../work/screenshots", { recursive: true });
    await page.getByRole("heading", { level: 1 }).click();
    await page.screenshot({
      path: `../work/screenshots/profile-${width}.png`,
      fullPage: true,
    });
    await page.goto("/explore");
    await expect(page.getByText(talent.name)).toBeVisible();
    await page.getByRole("heading", { level: 1 }).click();
    await page.screenshot({
      path: `../work/screenshots/directory-${width}.png`,
      fullPage: true,
    });
  });
test("network error is separate from empty results", async ({ page }) => {
  await page.route("**/api/talents?*", (r) =>
    r.fulfill({ status: 500, json: { error: "تعذر الاتصال بقاعدة الاختبار" } }),
  );
  await page.goto("/explore");
  await expect(
    page.getByRole("heading", { name: "تعذر تحميل الدليل" }),
  ).toBeVisible();
  await expect(page.getByText("لا توجد ملفات تطابق البحث")).toHaveCount(0);
  await page.route("**/api/talents?*", (r) =>
    r.fulfill({ json: { items: [], count: 0, nextCursor: null } }),
  );
  await page
    .getByRole("button", { name: "إعادة المحاولة", exact: true })
    .click();
  await expect(page.getByText("لم تُنشر ملفات في الدليل بعد")).toBeVisible();
});
test("legacy bad id never opens another profile and auth is explicit", async ({
  page,
}) => {
  await page.route("**/api/talents/unknown", (r) =>
    r.fulfill({ status: 404, json: { error: "الملف غير موجود أو غير منشور" } }),
  );
  await page.goto("/profile.html?id=unknown");
  await expect(page).toHaveURL("/talent/unknown");
  await expect(page.getByText("الملف غير موجود أو غير منشور")).toBeVisible();
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "الحسابات قيد التجهيز" }),
  ).toBeVisible();
});
test("public data treated as text, no HTML execution", async ({ page }) => {
  await page.route("**/api/talents?*", (r) =>
    r.fulfill({
      json: {
        items: [{ ...talent, name: "<img src=x onerror=alert(1)>" }],
        count: 1,
        nextCursor: null,
      },
    }),
  );
  await page.goto("/explore");
  await expect(page.getByText("<img src=x onerror=alert(1)>")).toBeVisible();
  expect(await page.locator('img[src="x"]').count()).toBe(0);
});
