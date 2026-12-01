# Verification — 2026-12-01

Historical first-rebuild report. For the current light-first/dark-mode implementation,40 Vitest/16 Playwright checks and later authorized Easypanel preparation, see [REDESIGN-VERIFICATION.md](REDESIGN-VERIFICATION.md).

This is an implemented rebuild with local verification and deployment gates still open. It is **not a launched production replacement**. No live Clerk signup/email test, real source migration, cloud resource creation, image publication, Docker engine run or Easypanel deployment has been completed.

## Source inspection

The cloned default branch was commit `544a62f377a6945f5d8c16508583a86b3f7c3fc0`; a clean checkout was moved to `rebuild/saifi-cloudflare`. Original source was copied verbatim to `legacy/` before replacing the entrypoint. Found unaudited full-profile selects, localStorage identity, innerHTML rendering and invalid-ID fallback in legacy code; new runtime replaces those paths. Old live deployment redirected to Vercel login; Easypanel showed login, with no authenticated session.

## Type checking, lint and build

TypeScript and ESLint pass. Vite production build succeeds. Latest measured frontend output: entry JS ~308.4kB raw / 97.3kB gzip; CSS ~16.9kB raw / 4.6kB gzip. Route-loaded accounts ~25.3kB gzip, dashboard with shared validation ~28.7kB, admin ~1.9kB. Vite warns because entry raw bytes exceed the generic 250kB warning; compressed entry meets the explicit 110KiB budget. No external font or icon library is requested by the public gallery.

Wrangler production dry-run bundles the Worker successfully (~254KiB gzip); no deploy was executed. DB bindings in config are placeholders. Migrations 0000/0001 were applied to local Wrangler D1; all migrations, including maintenance, run in isolated test databases.

## Functional and security integration

Vitest: 36 local tests across four files. Real local Miniflare D1/R2, with **Clerk identity SDK mocked in test files only**. Includes five separate subjects, repeated profile save and measurements, contact save/read/save, unauthorized admin access, unknown profile 404, public DTO privacy even for admin callers, cursor pagination, optimistic conflicts, owner-only image access/deletion/order, reviewed publication, image revocation after edits, image deduplication, EXIF/fake bytes rejection, no-store headers, redacted DB failure, 429/Retry-After parsing without mutation retry, abort handling, age boundaries, public text validation and strict role-injection rejection.

This suite establishes app-side access control for supplied test identities. It does not establish real provider signup, SMTP/email delivery, password reset, verification resend UI, session revocation or A→B→C browser account switching. Those remain required in AUTH.md.

## Browser and accessibility

Playwright: 7 tests pass, covering 360/390/768/1280px; RTL navigation, long text, no horizontal overflow, URL filters/search, profile gallery zoom, Escape, focus restoration, database/network error versus empty state, bad legacy ID and literal rendering of hostile HTML strings. Browser fixtures use synthetic labeled media and stub public responses; no production talent was used. The account-not-configured screen is tested; signed-in dashboard/admin browser flows require configured Clerk and remain open.

Independent visual review inspected all eight directory/profile captures. It found and then accepted corrections for mobile image visibility, unnamed dialog and control borders. First portrait now starts near y590 in 900px mobile captures. Control outline contrast is approximately 4.60:1 against ink and 4.14:1 against surface. This is targeted acceptance of those fixes, not a full assistive-technology or production audit. Mechanical Impeccable detector returned no findings. No actual screen-reader session was performed.

## API performance and bounded load

See `performance.local.json` for exact local results. Windows workstation: Intel i9-13900H, 20 logical CPUs, ~15.6GiB RAM, Node22.20.0, Miniflare4 test runtime with compatibility date2026-08-06. Transport: Node Hono dispatch to local emulated D1 over loopback, no WAN latency/throttling. Public responses use no-store. Production Wrangler uses its bundled runtime separately.

Synthetic datasets: 100 and 5,000 profiles; 60 requests each alternating directory, combined city+gender+age+specialty filters and indexed name prefix search. Additional read-only load ramps concurrency1→4→8 (6/24/48 requests at each stage). No external auth traffic or production load. Each nonempty page uses 4 SQL statements, independent of returned card count. Responses average ~2.3kB. `EXPLAIN QUERY PLAN` confirms indexed prefix search using `profiles_search`; representative unfiltered listing reads12 rows and writes0. Representative SQL duration rounds to0ms in emulation; not an edge latency claim and not total rows read for every filter.

In the recorded run, sequential gallery p50≈15.6–19.5ms, p95≈21.0–24.7ms, ~50–62requests/sec, zero errors. At concurrency8, p95≈140–144ms and ~69–73requests/sec for the tiny local sample. Emulated D1/host transport overhead grows with concurrency; no production bottleneck or customer capacity is inferred. A later rerun may differ; JSON is the authoritative snapshot.

LCP/CLS/INP, real-photo transfer sizes, cold WAN startup, image-load throughput, production Worker CPU, edge/D1 geography and server RSS were not measured validly. No Lighthouse score, field Core Web Vitals or capacity claim is supplied. These are release gates, not passing numbers invented from empty local pages.

## Migration rehearsal

Offline CLI dry-run on a synthetic canonical record succeeded: source1/ready1/unverified0/images0. Tests reject missing ownership proof, duplicate owner mapping, guessed age/gender and public contacts. Generated conversion SQL was imported twice into an isolated D1; exactly one draft record remained. No real source export or image migration occurred. Image preparation/upload/reconciliation scripts exist; actual source object counts/checksums and production reconciliation remain open.

## Dependencies, container and CI

Exact dependency versions and npm lockfile are saved. npm audit reports0 known vulnerabilities after transitive overrides for esbuild/undici/sharp. Re-run audit at release; this is a point-in-time result. Local Docker client exists but engine is unavailable, so Nginx container build/run is unverified locally. CI defines all checks plus a container build and optional manual image publication; a configured workflow is not evidence of a successful remote run. Follow actual branch/PR checks before deployment.

## Open acceptance gates

Owned domain/DNS or an approved alternative provider; authorized Cloudflare/Clerk/Easypanel access; exact first-admin subject; real provider tests on five approved test accounts; real export and verified ownership; real media migration/reconciliation; staging signed-in browser flows, rate/abuse controls, real-photo performance and complete production smoke tests; container health/SPA/cache validation; server services/resources before/after deployment. No paid plan or existing automation service was modified.
