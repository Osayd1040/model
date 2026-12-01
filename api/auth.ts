import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { createTransport } from "nodemailer";
import type Database from "better-sqlite3";

export type AuthConfig = {
  origin: string;
  secret: string;
  production: boolean;
  smtp?: {
    host: string;
    port: number;
    user: string;
    pass: string;
    from: string;
  };
};
export function createAuth(
  database: Database.Database,
  config: AuthConfig,
  deliver?: (to: string, subject: string, url: string) => Promise<void>,
) {
  if (config.secret.length < 32)
    throw new Error("AUTH_SECRET must contain at least 32 characters");
  if (config.production && !config.origin.startsWith("https://"))
    throw new Error("Production requires HTTPS APP_ORIGIN");
  const smtp = config.smtp;
  const transport =
    smtp &&
    createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      requireTLS: true,
      auth: { user: smtp.user, pass: smtp.pass },
      pool: true,
      maxConnections: 1,
      maxMessages: 50,
      connectionTimeout: 10_000,
      socketTimeout: 20_000,
    });
  const send =
    deliver ??
    (async (to: string, subject: string, url: string) => {
      if (!transport || !smtp) throw new Error("SMTP_NOT_CONFIGURED");
      try {
        await transport.sendMail({
          from: smtp.from,
          to,
          subject,
          text: `السيفي جروب\n${subject}\n${url}\nإذا لم تطلب هذه الرسالة يمكنك تجاهلها.`,
        });
      } catch {
        throw new Error("EMAIL_DELIVERY_FAILED");
      }
    });
  const auth = betterAuth({
    appName: "السيفي جروب",
    baseURL: config.origin,
    secret: config.secret,
    database,
    trustedOrigins: [config.origin],
    user: { modelName: "auth_user" },
    session: {
      modelName: "auth_session",
      expiresIn: 7 * 86400,
      updateAge: 86400,
      cookieCache: { enabled: false },
    },
    account: { modelName: "auth_account" },
    verification: { modelName: "auth_verification" },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) =>
        send(user.email, "استعادة كلمة المرور", url),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
      sendVerificationEmail: async ({ user, url }) =>
        send(user.email, "تأكيد البريد الإلكتروني", url),
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 3600, max: 5 },
        "/send-verification-email": { window: 60, max: 1 },
        "/request-password-reset": { window: 60, max: 1 },
      },
    },
    advanced: {
      useSecureCookies: config.production,
      ipAddress: { ipAddressHeaders: ["x-saifi-client-ip"] },
    },
  });
  return {
    auth,
    migrate: async () => {
      const plan = await getMigrations(auth.options);
      await plan.runMigrations();
    },
    close: () => transport?.close(),
    emailReady: !!(transport || deliver),
    verifyEmail: async () => {
      if (deliver) return true;
      if (!transport) return false;
      try {
        await transport.verify();
        return true;
      } catch {
        return false;
      }
    },
  };
}
export type LocalAuth = ReturnType<typeof createAuth>["auth"];
