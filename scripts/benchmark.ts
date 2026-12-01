// Synthetic isolated load data only; never run this against a live data volume.
import { fork } from "node:child_process";
import { once } from "node:events";
import {
  mkdtempSync,
  mkdirSync,
  linkSync,
  copyFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { resolve, join, dirname, basename } from "node:path";
import { cpus, totalmem } from "node:os";
import { SqlDatabase } from "../api/storage";
import { createAuth } from "../api/auth";

const scratch = resolve("../work");
const root = mkdtempSync(join(scratch, "saifi-http-bench-"));
const origin = "http://127.0.0.1:18787";
const database = new SqlDatabase(join(root, "saifi.sqlite"));
database.migrate();
const secret = "isolated-benchmark-key-never-used-for-real-accounts";
writeFileSync(join(root, "auth-secret"), secret);
const auth = createAuth(
  database.sqlite,
  { origin, secret, production: false },
  async () => {},
);
await auth.migrate();
const password = "BenchmarkIsolated789!";
const users = [];
for (let i = 0; i < 4; i++) {
  const result = await auth.auth.api.signUpEmail({
    body: { name: `اختبار ${i}`, email: `bench${i}@example.invalid`, password },
  });
  users.push(result.user.id);
}
database.sqlite.exec("UPDATE auth_user SET emailVerified=1");
const fixture = resolve("tests/fixtures/portrait-0.jpg");
database.sqlite.transaction(() => {
  const u = database.sqlite.prepare("INSERT INTO users VALUES(?,?)"),
    p = database.sqlite.prepare(
      "INSERT INTO talent_profiles(id,owner_id,name,search_name,bio,city_id,gender,status,created_at,updated_at,version) VALUES(?,?,?,?,?,?,?,?,?,?,1)",
    ),
    v = database.sqlite.prepare("INSERT INTO talent_private VALUES(?,?)"),
    sp = database.sqlite.prepare(
      "INSERT INTO talent_specialties VALUES(?,'model')",
    ),
    a = database.sqlite.prepare(
      "INSERT INTO portfolio_assets VALUES(?,?,?,?,1,?,?)",
    );
  for (let i = 0; i < 5000; i++) {
    const id = `bench-${String(i).padStart(5, "0")}`,
      owner = i < 4 ? users[i] : `owner-${i}`,
      name = `مودل اختبار ${i}`;
    u.run(owner, i + 1);
    p.run(
      id,
      owner,
      name,
      name,
      "ملف قياس معزول بصور اختبار",
      i % 2 ? "jeddah" : "riyadh",
      i % 2 ? "male" : "female",
      "draft",
      i + 1,
      i + 1,
    );
    v.run(id, `199${i % 10}-01-01`);
    sp.run(id);
    a.run(`image-${i}`, id, `${id}/image-${i}`, 0, 150000, i + 1);
    const dir = join(root, "media", id, `image-${i}`);
    mkdirSync(dir, { recursive: true });
    copyFileSync(fixture, join(dir, "card.jpg"));
    for (const variant of ["profile", "zoom"])
      linkSync(join(dir, "card.jpg"), join(dir, `${variant}.jpg`));
  }
  database.sqlite.exec(
    "UPDATE talent_profiles SET status='published'; UPDATE portfolio_assets SET approved=1;",
  );
})();
auth.close();
database.close();
const samples: {
  rss: number;
  cpu: { user: number; system: number };
  time: number;
}[] = [];
const child = fork(resolve("build/server.mjs"), [], {
  env: {
    ...process.env,
    NODE_ENV: "development",
    PORT: "18787",
    HOST: "127.0.0.1",
    APP_ORIGIN: origin,
    DATA_DIR: root,
  },
  stdio: ["ignore", "pipe", "pipe", "ipc"],
});
let childErrors = "";
child.stderr?.on("data", (chunk) => {
  childErrors += String(chunk);
});
child.on("message", (m) => samples.push(m as (typeof samples)[number]));
const started = Date.now();
try {
  while (true) {
    try {
      if ((await fetch(origin + "/api/health")).ok) break;
    } catch {
      /* startup */
    }
    if (Date.now() - started > 15000)
      throw new Error("Startup failed: " + childErrors);
    await new Promise((r) => setTimeout(r, 100));
  }
  await new Promise((r) => setTimeout(r, 500));
  const idleRss = samples.at(-1)?.rss;
  const cookies = [];
  const authTimings = [];
  for (let i = 0; i < 4; i++) {
    const stamp = performance.now(),
      response = await fetch(origin + "/api/auth/sign-in/email", {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({ email: `bench${i}@example.invalid`, password }),
      });
    if (!response.ok)
      throw new Error("Benchmark login failed: " + (await response.text()));
    cookies.push(
      response.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; "),
    );
    authTimings.push(performance.now() - stamp);
  }
  const runs = [];
  for (const concurrency of [1, 4, 8, 16]) {
    const times: number[] = [],
      statuses: Record<string, number> = {};
    let bytes = 0;
    const start = performance.now(),
      cpuStart = samples.at(-1)?.cpu;
    await Promise.all(
      Array.from({ length: concurrency }, async (_, worker) => {
        for (let i = 0; i < 30 || performance.now() - start < 8000; i++) {
          const choice = i % 10,
            id = (worker * 31 + i) % 5000;
          const path =
            choice < 6
              ? `/api/talents?limit=12&city=${i % 2 ? "jeddah" : "riyadh"}`
              : choice < 8
                ? `/api/talents/bench-${String(id).padStart(5, "0")}`
                : choice === 8
                  ? `/api/media/image-${id}/card`
                  : "/api/private/profile";
          const stamp = performance.now(),
            response = await fetch(origin + path, {
              headers: choice === 9 ? { Cookie: cookies[worker % 4] } : {},
            });
          bytes += (await response.arrayBuffer()).byteLength;
          times.push(performance.now() - stamp);
          statuses[response.status] = (statuses[response.status] ?? 0) + 1;
        }
      }),
    );
    times.sort((a, b) => a - b);
    runs.push({
      concurrency,
      requests: times.length,
      p50Ms: times[Math.floor(times.length * 0.5)],
      p95Ms: times[Math.floor(times.length * 0.95)],
      p99Ms: times[Math.floor(times.length * 0.99)],
      requestsPerSecond: times.length / ((performance.now() - start) / 1000),
      statuses,
      bytes,
      cpuStart,
      cpuEnd: samples.at(-1)?.cpu,
    });
  }
  // Concurrent independent profile edits exercise transactional writes and owner sessions.
  const writeTimes = [];
  for (let round = 0; round < 5; round++)
    await Promise.all(
      cookies.map(async (cookie, i) => {
        const existing = (await (
          await fetch(origin + "/api/private/profile", {
            headers: { Cookie: cookie },
          })
        ).json()) as { profile: { version: number } };
        const stamp = performance.now(),
          response = await fetch(origin + "/api/private/profile", {
            method: "PUT",
            headers: {
              Origin: origin,
              Cookie: cookie,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              name: `مودل قياس ${i}`,
              bio: "حفظ متزامن بملف قياس معزول",
              cityId: "jeddah",
              gender: "female",
              birthDate: "2000-01-01",
              heightCm: 170,
              weightKg: 60,
              specialties: ["model"],
              tags: [],
              version: existing.profile.version,
            }),
          });
        if (!response.ok)
          throw new Error("Write failed: " + (await response.text()));
        writeTimes.push(performance.now() - stamp);
      }),
    );
  writeTimes.sort((a, b) => a - b);
  await new Promise((r) => setTimeout(r, 200));
  const output = {
    measuredAt: new Date().toISOString(),
    environment: {
      node: process.version,
      platform: process.platform,
      cpu: cpus()[0].model,
      logicalCpus: cpus().length,
      hostMemoryGiB: totalmem() / 2 ** 30,
      transport:
        "real HTTP loopback; separate Node process; no WAN/reverse proxy/production CPU or memory cap",
      dataset:
        "5000 synthetic profiles, private DOB, model membership, one published image each, three filesystem JPEG variants (per-profile JPEG files; variants hard-linked within each upload); 4 real verified local test accounts",
    },
    idleRssMiB: (idleRss ?? 0) / 2 ** 20,
    peakSampledRssMiB: Math.max(...samples.map((s) => s.rss)) / 2 ** 20,
    loginMs: authTimings,
    mixedReadRuns: runs,
    concurrentWrites: {
      owners: 4,
      requests: writeTimes.length,
      p95Ms: writeTimes[Math.floor(writeTimes.length * 0.95)],
      errors: 0,
    },
    limitations: [
      "Not a capacity approval for the 2-core 4GB VPS",
      "Gmail delivery excluded",
      "No production seed or live user data",
      "Sign-in requests measured sequentially; mixed workload uses existing sessions",
    ],
  };
  writeFileSync(
    "docs/performance.selfhost.local.json",
    JSON.stringify(output, null, 2),
  );
  console.log(JSON.stringify(output, null, 2));
} finally {
  child.kill("SIGTERM");
  await Promise.race([
    once(child, "exit"),
    new Promise((r) => setTimeout(r, 3000)),
  ]);
  if (child.exitCode === null) child.kill("SIGKILL");
  // Cleanup only the exact mkdtemp-owned directory, after the child has closed it.
  if (
    dirname(root) === scratch &&
    basename(root).startsWith("saifi-http-bench-")
  )
    rmSync(root, { recursive: true, force: true });
}
