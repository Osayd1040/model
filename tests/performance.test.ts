import { it, expect } from "vitest";
import { Miniflare } from "miniflare";
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { cpus, totalmem } from "node:os";
import { app, type Bindings } from "../api/index";
it("measures bounded gallery reads against isolated 100 and 5000 row datasets", async () => {
  const mf = new Miniflare({
    modules: true,
    script: 'export default {fetch(){return new Response("ok")}}',
    compatibilityDate: "2026-08-06",
    d1Databases: ["DB"],
    r2Buckets: ["MEDIA"],
  });
  try {
    const env = {
      DB: (await mf.getD1Database("DB")) as unknown as D1Database,
      MEDIA: (await mf.getR2Bucket("MEDIA")) as unknown as R2Bucket,
      APP_ORIGIN: "https://test.invalid",
      CLERK_SECRET_KEY: "",
    } satisfies Bindings;
    for (const file of readdirSync("migrations")
      .filter((x) => x.endsWith(".sql"))
      .sort())
      for (const q of readFileSync(`migrations/${file}`, "utf8")
        .replace(/--> statement-breakpoint/g, "")
        .split(/;\s*(?=(?:CREATE|INSERT|$))/i)
        .filter((x) => x.trim()))
        await env.DB.prepare(q).run();
    const output = [];
    for (const size of [100, 5000]) {
      const start = size === 100 ? 0 : 100;
      for (let base = start; base < size; base += 50) {
        const statements = [];
        for (let i = base; i < Math.min(size, base + 50); i++) {
          statements.push(
            env.DB.prepare("INSERT INTO users(id,created_at) VALUES(?,?)").bind(
              `u${i}`,
              i,
            ),
            env.DB.prepare(
              "INSERT INTO talent_profiles(id,owner_id,name,search_name,bio,city_id,gender,status,created_at,updated_at) VALUES(?,?,?,?,?,'jeddah',?,'published',?,?)",
            ).bind(
              `p${i}`,
              `u${i}`,
              `اختبار ${i}`,
              `test-${String(i).padStart(5, "0")}`,
              "synthetic benchmark",
              i % 2 ? "male" : "female",
              i,
              i,
            ),
            env.DB.prepare(
              "INSERT INTO talent_private(profile_id,birth_date) VALUES(?,?)",
            ).bind(`p${i}`, i % 3 ? "2000-01-01" : "2017-01-01"),
            env.DB.prepare(
              "INSERT INTO talent_specialties(profile_id,specialty_id) VALUES(?,'acting')",
            ).bind(`p${i}`),
          );
        }
        await env.DB.batch(statements);
      }
      const plan = await env.DB.prepare(
        "EXPLAIN QUERY PLAN SELECT id FROM talent_profiles WHERE status='published' AND search_name>=? AND search_name<?",
      )
        .bind("test-000", "test-000\uffff")
        .all();
      const timings = [];
      let errors = 0,
        bytes = 0;
      const clock = performance.now();
      for (let i = 0; i < 60; i++) {
        const stamp = performance.now();
        const r = await app.request(
          `https://test.invalid/api/talents?limit=12${i % 3 === 0 ? "&city=jeddah&gender=male&age=young&specialty=acting" : i % 3 === 1 ? "&q=test-000" : ""}`,
          {},
          env,
        );
        const body = await r.text();
        bytes += Buffer.byteLength(body);
        if (r.status !== 200) errors++;
        timings.push(performance.now() - stamp);
      }
      timings.sort((a, b) => a - b);
      const stats = await env.DB.prepare(
        "SELECT id FROM talent_profiles WHERE status='published' ORDER BY created_at DESC,id DESC LIMIT 12",
      ).all();
      const sequentialElapsed = performance.now() - clock;
      const load = [];
      for (const concurrency of [1, 4, 8]) {
        const durations: number[] = [];
        let failed = 0;
        const started = performance.now();
        await Promise.all(
          Array.from({ length: concurrency }, async () => {
            for (let i = 0; i < 6; i++) {
              const stamp = performance.now();
              const r = await app.request(
                "https://test.invalid/api/talents?limit=12",
                {},
                env,
              );
              await r.text();
              if (r.status !== 200) failed++;
              durations.push(performance.now() - stamp);
            }
          }),
        );
        durations.sort((a, b) => a - b);
        load.push({
          concurrency,
          requests: durations.length,
          p50Ms: durations[Math.floor(durations.length * 0.5)],
          p95Ms: durations[Math.floor(durations.length * 0.95)],
          throughput: durations.length / ((performance.now() - started) / 1000),
          errors: failed,
        });
        expect(failed).toBe(0);
      }
      output.push({
        records: size,
        requests: 60,
        concurrency: 1,
        p50Ms: timings[30],
        p95Ms: timings[57],
        throughput: 60 / (sequentialElapsed / 1000),
        errors,
        averageResponseBytes: bytes / 60,
        queriesPerNonemptyPage: 4,
        representativeD1Meta: stats.meta,
        searchPlan: plan.results,
        progressiveReadLoad: load,
      });
      expect(errors).toBe(0);
    }
    mkdirSync("../work", { recursive: true });
    writeFileSync(
      "../work/performance.json",
      JSON.stringify(
        {
          environment: {
            cpu: cpus()[0].model,
            logicalCpus: cpus().length,
            memoryGiB: totalmem() / 2 ** 30,
            node: process.version,
            network:
              "loopback Miniflare; Node Hono dispatch; no WAN, no provider authentication",
            cache: "no-store",
            measuredAt: new Date().toISOString(),
          },
          results: output,
        },
        null,
        2,
      ),
    );
  } finally {
    await mf.dispose();
  }
}, 120000);
