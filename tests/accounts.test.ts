import { it, expect } from "vitest";
import {
  mkdtempSync,
  rmSync,
  writeFileSync,
  mkdirSync,
  readFileSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { SqlDatabase, FileMedia } from "../api/storage";
import { createAuth } from "../api/auth";
import { app, type Bindings } from "../api/index";

it("uses real password hashing, email proof, cookies, CSRF checks, reset and session revocation", async () => {
  const directory = mkdtempSync(join(tmpdir(), "saifi-auth-"));
  const database = new SqlDatabase(join(directory, "saifi.sqlite"));
  database.migrate();
  const messages: { to: string; subject: string; url: string }[] = [];
  const auth = createAuth(
    database.sqlite,
    {
      origin: "https://app.example",
      production: true,
      secret: "isolated-auth-test-secret-with-48-characters-only",
    },
    async (to, subject, url) => {
      messages.push({ to, subject, url });
    },
  );
  await auth.migrate();
  const env: Bindings = {
    DB: database,
    MEDIA: new FileMedia(join(directory, "media")),
    APP_ORIGIN: "https://app.example",
    AUTH: auth.auth,
    EMAIL_READY: true,
  };
  const call = (
    path: string,
    body?: unknown,
    cookie?: string,
    origin = "https://app.example",
  ) =>
    app.request(
      `https://app.example/api${path}`,
      {
        method: body ? "POST" : "GET",
        headers: {
          Origin: origin,
          "x-saifi-client-ip": "192.0.2.1",
          ...(cookie ? { Cookie: cookie } : {}),
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      },
      env,
    );
  const credentials = {
    email: "isolated@example.invalid",
    password: "IsolatedPassword789!",
    name: "حساب اختبار معزول",
  };
  try {
    expect((await call("/auth/sign-up/email", credentials)).status).toBe(200);
    expect(messages).toHaveLength(1);
    expect((await call("/auth/sign-in/email", credentials)).status).toBe(403);
    expect((await call("/private/profile")).status).toBe(401);
    const stored = database.sqlite
      .prepare("SELECT password FROM auth_account")
      .get() as { password: string };
    expect(stored.password).not.toContain(credentials.password);
    expect(stored.password.length).toBeGreaterThan(64);
    const verify = new URL(messages[0].url);
    const verified = await app.request(verify.href, {}, env);
    expect([200, 302]).toContain(verified.status);
    const login = await call("/auth/sign-in/email", credentials);
    expect(login.status).toBe(200);
    expect(login.headers.get("set-cookie")).toMatch(/HttpOnly/i);
    expect(login.headers.get("set-cookie")).toMatch(/Secure/i);
    const cookie = login.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    expect((await call("/private/profile", undefined, cookie)).status).toBe(
      200,
    );
    expect(
      (await call("/private/admin/profiles", undefined, cookie)).status,
    ).toBe(403);
    expect(
      (await call("/private/submit", {}, cookie, "https://evil.example"))
        .status,
    ).toBe(403);
    expect(
      (
        await call("/auth/request-password-reset", {
          email: credentials.email,
          redirectTo: "https://app.example/account/reset-password",
        })
      ).status,
    ).toBe(200);
    expect(messages).toHaveLength(2);
    const token = new URL(messages[1].url).pathname.split("/").at(-1);
    const reset = await call("/auth/reset-password", {
      token,
      newPassword: "NewIsolatedPassword789!",
    });
    expect(reset.status, await reset.clone().text()).toBe(200);
    expect((await call("/private/profile", undefined, cookie)).status).toBe(
      401,
    );
    expect(
      (
        await call("/auth/sign-in/email", {
          ...credentials,
          password: "NewIsolatedPassword789!",
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await call(
          "/auth/sign-up/email",
          { ...credentials, email: "other@example.invalid" },
          undefined,
          "https://evil.example",
        )
      ).status,
    ).toBe(403);
  } finally {
    auth.close();
    database.close();
    rmSync(directory, { recursive: true, force: true });
  }
}, 30000);

it("restores hashed accounts, IDs, roles, private details, media and signing key without replacing live data", async () => {
  const { backup } = await import("../scripts/backup.mjs");
  const { restore } = await import("../scripts/restore.mjs");
  const directory = mkdtempSync(join(tmpdir(), "saifi-restore-"));
  const source = join(directory, "live");
  mkdirSync(source);
  const database = new SqlDatabase(join(source, "saifi.sqlite"));
  database.migrate();
  const auth = createAuth(
    database.sqlite,
    {
      origin: "https://app.example",
      production: true,
      secret: "isolated-backup-secret-at-least-32-characters",
    },
    async () => {},
  );
  await auth.migrate();
  try {
    await auth.auth.api.signUpEmail({
      body: {
        name: "اختبار",
        email: "restore@example.invalid",
        password: "RestorePassword789!",
      },
    });
    database.sqlite
      .exec(`INSERT INTO users VALUES('fixed-owner',1); INSERT INTO admin_roles VALUES('fixed-owner',1);
      INSERT INTO talent_profiles(id,owner_id,name,search_name,bio,city_id,gender,status,created_at,updated_at,version) VALUES('fixed-profile','fixed-owner','اختبار','اختبار','','jeddah','female','draft',1,1,1);
      INSERT INTO talent_private VALUES('fixed-profile','2000-01-01');
      INSERT INTO portfolio_assets VALUES('fixed-image','fixed-profile','fixed-profile/fixed-image',0,0,3,1);`);
    mkdirSync(join(source, "media/fixed-profile/fixed-image"), {
      recursive: true,
    });
    for (const v of ["card", "profile", "zoom"])
      writeFileSync(
        join(source, `media/fixed-profile/fixed-image/${v}.jpg`),
        "fixture",
      );
    writeFileSync(join(source, "auth-secret"), "isolated-persisted-key");
    const snapshot = join(directory, "backup"),
      restored = join(directory, "restored");
    await backup(source, snapshot);
    await restore(snapshot, restored);
    expect(readFileSync(join(restored, "auth-secret"), "utf8")).toBe(
      "isolated-persisted-key",
    );
    const copy = new SqlDatabase(join(restored, "saifi.sqlite"));
    try {
      expect(copy.sqlite.prepare("SELECT * FROM auth_account").all()).toEqual(
        database.sqlite.prepare("SELECT * FROM auth_account").all(),
      );
      expect(copy.sqlite.prepare("SELECT * FROM admin_roles").all()).toEqual(
        database.sqlite.prepare("SELECT * FROM admin_roles").all(),
      );
      expect(copy.sqlite.prepare("SELECT * FROM talent_private").all()).toEqual(
        database.sqlite.prepare("SELECT * FROM talent_private").all(),
      );
    } finally {
      copy.close();
    }
    await expect(restore(snapshot, source)).rejects.toThrow("must not exist");
    writeFileSync(join(snapshot, "auth-secret"), "tampered");
    await expect(restore(snapshot, join(directory, "bad"))).rejects.toThrow(
      "Checksum mismatch",
    );
  } finally {
    auth.close();
    database.close();
    rmSync(directory, { recursive: true, force: true });
  }
}, 30000);
