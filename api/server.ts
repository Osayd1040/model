import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { compress } from "hono/compress";
import { Hono } from "hono";
import { resolve } from "node:path";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { app, type Bindings } from "./index";
import { SqlDatabase, FileMedia } from "./storage";
import { createAuth } from "./auth";
import { cleanup } from "./cleanup";

const production = process.env.NODE_ENV === "production";
const origin =
  process.env.APP_ORIGIN ?? (production ? "" : "http://127.0.0.1:5173");
if (!origin || new URL(origin).origin !== origin)
  throw new Error("APP_ORIGIN must be one exact origin without trailing slash");
const root = resolve(process.env.DATA_DIR ?? "../work/local-data");
const DB = new SqlDatabase(resolve(root, "saifi.sqlite"));
DB.migrate();
const secretFile = resolve(root, "auth-secret");
// A persisted deployment key survives restarts and moves with the volume.
if (!existsSync(secretFile))
  writeFileSync(secretFile, randomBytes(48).toString("base64url"), {
    mode: 0o600,
    flag: "wx",
  });
const AUTH = createAuth(DB.sqlite, {
  origin,
  secret: process.env.AUTH_SECRET ?? readFileSync(secretFile, "utf8").trim(),
  production,
  smtp:
    process.env.SMTP_USER && process.env.SMTP_PASS
      ? {
          host: process.env.SMTP_HOST ?? "smtp.gmail.com",
          port: Number(process.env.SMTP_PORT ?? 465),
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
          from: process.env.SMTP_FROM ?? process.env.SMTP_USER,
        }
      : undefined,
});
await AUTH.migrate();
const bindings: Bindings = {
  DB,
  MEDIA: new FileMedia(resolve(root, "media")),
  APP_ORIGIN: origin,
  AUTH: AUTH.auth,
  EMAIL_READY: await AUTH.verifyEmail(),
  REVISION: process.env.APP_REVISION,
};
const rootApp = new Hono();
rootApp.use("*", async (c, next) => {
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (production) c.header("Strict-Transport-Security", "max-age=31536000");
  await next();
});
rootApp.all("/api/*", (c) => app.fetch(c.req.raw, bindings));
rootApp.use("*", compress());
rootApp.use("/assets/*", async (c, next) => {
  c.header("Cache-Control", "public, max-age=31536000, immutable");
  await next();
});
rootApp.use("*", serveStatic({ root: "./dist", precompressed: true }));
rootApp.get("/assets/*", (c) => c.notFound());
rootApp.get("/images/*", (c) => c.notFound());
rootApp.get(
  "*",
  serveStatic({
    path: "./dist/index.html",
    onFound: (_path, c) => {
      c.header("Cache-Control", "no-cache");
    },
  }),
);
const server = serve({
  port: Number(process.env.PORT ?? 8787),
  hostname: process.env.HOST ?? "0.0.0.0",
  fetch: (request, node) => {
    const headers = new Headers(request.headers);
    // No directly published container port. EasyPanel's proxy must append the actual client as the final XFF entry.
    // Ignore user-supplied leftmost entries; direct local mode uses the socket address.
    const client =
      process.env.TRUST_PROXY === "1"
        ? headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()
        : node.incoming.socket.remoteAddress;
    headers.set("x-saifi-client-ip", client ?? "unknown");
    return rootApp.fetch(new Request(request, { headers }));
  },
});
const timer = setInterval(() => {
  if (!existsSync(resolve(root, ".backup-lock")))
    void cleanup(bindings).catch(() =>
      console.error("Media maintenance failed"),
    );
}, 3600_000);
timer.unref();
// Test harness IPC only. No HTTP diagnostics route or public process information.
if (process.send) {
  const sample = setInterval(
    () =>
      process.send?.({
        rss: process.memoryUsage().rss,
        cpu: process.cpuUsage(),
        time: Date.now(),
      }),
    100,
  );
  sample.unref();
}
for (const signal of ["SIGTERM", "SIGINT"] as const)
  process.on(signal, () => {
    clearInterval(timer);
    server.close(() => {
      AUTH.close();
      DB.close();
      process.exit(0);
    });
  });
console.log(
  JSON.stringify({
    event: "ready",
    port: Number(process.env.PORT ?? 8787),
    emailReady: bindings.EMAIL_READY,
  }),
);
