import { expect, test } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
const lookups = {
  cities: [
    { id: "jeddah", name: "جدة" },
    { id: "riyadh", name: "الرياض" },
  ],
  specialties: [{ id: "model", name: "مودل" }],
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
  specialties: ["model"],
  tags: ["voice"],
  assets: [{ id: "test-image", position: 0 }],
};
test.beforeEach(async ({ page }) => {
  await page.route("**/api/auth/get-session", (r) => r.fulfill({ json: null }));
  await page.route("**/api/lookups", (r) => r.fulfill({ json: lookups }));
  await page.route("**/api/talents?*", (r) =>
    r.fulfill({ json: { items: [talent], count: 1, nextCursor: null } }),
  );
  await page.route("**/api/talents/test-isolated", (r) =>
    r.fulfill({ json: talent }),
  );
  await page.route("**/api/media/**", (r) =>
    r.fulfill({
      contentType: "image/jpeg",
      body: readFileSync("tests/fixtures/portrait-0.jpg"),
    }),
  );
});
for (const width of [360, 390, 768, 1280])
  test(`RTL directory and profile at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/explore");
    await expect(
      page.getByRole("heading", { name: "دليل المودلز", exact: true }),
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
    page.getByRole("heading", { name: "تسجيل الدخول" }),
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
test("theme defaults to light, persists and tolerates invalid preferences", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "تفعيل الوضع الداكن" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "تفعيل الوضع الفاتح" }).click();
  await page.evaluate(() => {
    localStorage.setItem("saifi-theme", "undefined");
    localStorage.setItem("models_app_user", "undefined");
  });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("account recovery explains missing links and respects actual retry-after", async ({
  page,
}) => {
  await page.route("**/api/auth/sign-in/email", (r) =>
    r.fulfill({
      status: 429,
      headers: { "Retry-After": "3600" },
      json: { code: "TOO_MANY_REQUESTS", message: "Too many requests" },
    }),
  );
  await page.goto("/account");
  await page.getByLabel("البريد الإلكتروني").fill("isolated@example.invalid");
  await page.getByLabel(/كلمة المرور/).fill("IsolatedPassword789!");
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(/359\d|3600/);
  await expect(
    page.getByRole("button", { name: "دخول", exact: true }),
  ).toBeDisabled();
  for (const width of [390, 1280])
    for (const theme of ["light", "dark"]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate((t) => {
        localStorage.setItem("saifi-theme", t);
        document.documentElement.dataset.theme = t;
      }, theme);
      for (const route of [
        "/account",
        "/account/sign-up",
        "/account/reset-password",
      ]) {
        await page.goto(route);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        if (route.endsWith("reset-password"))
          await expect(page.getByRole("alert")).toContainText(
            "رابط الاستعادة مفقود",
          );
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: `../work/screenshots/v3-account-${route.split("/").at(-1)}-${theme}-${width}.png`,
          fullPage: true,
        });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
      }
    }
});
for (const width of [360, 390, 768, 1280])
  for (const theme of ["light", "dark"] as const)
    test(`design preview ${theme} ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.addInitScript(
        (t) => localStorage.setItem("saifi-theme", t),
        theme,
      );
      const names = [
        "نموذج عرض — مودل",
        "نموذج عرض — مودل ٢",
        "نموذج عرض — مودل ٣",
        "نموذج عرض — مودل ٤",
        "نموذج عرض — مودل ٥",
        "نموذج عرض — مودل ٦",
      ];
      const items = names.map((name, i) => ({
        ...talent,
        id: `preview-${i}`,
        name,
        assets: [{ id: `preview-photo-${i}`, position: 0 }],
      }));
      await page.route("**/api/talents?*", (r) =>
        r.fulfill({ json: { items, count: items.length, nextCursor: null } }),
      );
      await page.route("**/api/media/preview-photo-*/*", (r) => {
        const i = Number(
          /preview-photo-(\d+)/.exec(r.request().url())?.[1] ?? 0,
        );
        return r.fulfill({
          contentType: "image/jpeg",
          body: readFileSync(`tests/fixtures/portrait-${i}.jpg`),
        });
      });
      for (const route of ["/", "/explore"]) {
        await page.goto(route);
        if (route === "/explore")
          await expect(page.getByText(names[0], { exact: true })).toBeVisible();
        else {
          await expect(page.getByRole("heading", { level: 1 })).toContainText(
            "وجه يلهمها",
          );
          await expect(page.getByRole("form")).toHaveCount(0);
        }
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            [...document.images].map((img) => img.decode().catch(() => {})),
          );
          const note = document.createElement("div");
          note.textContent =
            "معاينة تصميم · الصور والملفات تجريبية وليست مواهب منشورة";
          note.style.cssText =
            "font-family:Tajawal,sans-serif;font-size:13px;padding:6px;text-align:center;background:var(--accent-soft);color:var(--accent)";
          document.body.insertBefore(note, document.body.firstChild);
        });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page.screenshot({
          path: `../work/screenshots/v3-${route === "/" ? "home" : "gallery"}-${theme}-${width}.png`,
          fullPage: true,
        });
      }
      const themeControl = page.getByRole("button", {
        name: theme === "light" ? "تفعيل الوضع الداكن" : "تفعيل الوضع الفاتح",
      });
      expect((await themeControl.boundingBox())!.height).toBeGreaterThanOrEqual(
        44,
      );
      if (width === 360) {
        const brand = await page.locator("header .wordmark").boundingBox();
        const actions = await page.locator(".header-actions").boundingBox();
        expect(Math.abs(brand!.y - actions!.y)).toBeLessThanOrEqual(8);
      }
      await page.goto("/explore?gender=female&age=young");
      await page.getByText("فلاتر إضافية", { exact: true }).click();
      await expect(
        page.getByRole("combobox", { name: "المدينة", exact: true }),
      ).toBeVisible();
      expect(
        (await page.locator(".chips button").first().boundingBox())!.height,
      ).toBeGreaterThanOrEqual(44);
      await page.screenshot({
        path: `../work/screenshots/v3-filters-${theme}-${width}.png`,
        fullPage: true,
      });
      for (const count of [390, 1280].includes(width) ? [1, 2, 4] : [1]) {
        await page.route("**/api/talents/test-isolated", (r) =>
          r.fulfill({
            json: {
              ...talent,
              assets: Array.from({ length: count }, (_, i) => ({
                id: `preview-photo-${i}`,
                position: i,
              })),
            },
          }),
        );
        await page.goto("/talent/test-isolated");
        await expect(
          page.getByRole("heading", { name: talent.name }),
        ).toBeVisible();
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            [...document.images].map((img) => img.decode().catch(() => {})),
          );
        });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page.screenshot({
          path: `../work/screenshots/v3-profile-${theme}-${width}-${count}.png`,
          fullPage: true,
        });
      }
    });
