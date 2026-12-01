# Deployment and rollback

## Current state

No Cloudflare resources have been provisioned. No production URL exists for this rebuild. Local repo branch: `rebuild/saifi-cloudflare`. A later connected browser exposed an authorized Easypanel session. With explicit owner approval, project `saifi` and App service `web` were created; the service remains at source initialization, with no image/source uploaded and no deployment or running frontend container. Existing automation services were not changed. The server address and administrative credentials intentionally do not appear in this public documentation. The owner confirms no owned domain or Cloudflare account is available yet.

## Prerequisites

- Authorized Cloudflare account on the free plan with available D1/Workers/R2 quotas. R2 activation may request billing details; stop for owner approval before any billing commitment.
- Owned frontend/auth hostname and DNS access for Clerk production, verified sender setup, production key pair, explicit first-admin identity.
- Easypanel authenticated access and registry access for the built image. Do not use the existing automation project/database.
- Fresh source backup and tested migration/ownership reconciliation. A preview without data does not fulfill acceptance.

## Cloudflare

Create new D1 `saifi` and private R2 `saifi-private-media`. Replace the zero D1 ID with the actual new database ID. Set exact `APP_ORIGIN` and restricted CORS. Keep bucket public access and r2.dev disabled. Set Worker secrets using interactive Wrangler secret entry or dashboard, never chat or Git. Configure an API hostname and enable a staged test route deliberately; `workers_dev` is disabled by default. Apply migrations to the correct isolated destination, rehearse, then production after backup. Deploy Worker only with required secrets/bindings present. Scheduled cleanup runs at 03:00 UTC and scans one bounded batch per day; increase cadence only after measuring quota and backlog.

`VITE_API_URL` and Clerk **publishable** key are build-time public configuration. Changing them needs a new frontend build; Easypanel runtime variables cannot alter an existing static JS bundle. API secret keys and DB/R2 credentials never enter Vite.

## Build outside the server

Run the quality workflow. It validates types/lint/tests/browser behavior, creates `dist`, verifies a container build and uploads a frontend artifact. Manual workflow dispatch can publish `ghcr.io/osayd1040/model:<commit-sha>` after checks. The image contains only prebuilt `dist/` plus unprivileged Nginx; no Vite, npm build, legacy source or database process runs on the server. Pin the tested image **digest** in Easypanel. No image has been pushed by the local session unless recorded in VERIFICATION.md.

Local equivalent:

```sh
npm ci
npm run build
docker build -t saifi:reviewed .
docker run --rm -p 8080:8080 --memory=96m --cpus=0.25 saifi:reviewed
```

Check `/healthz`, `/`, `/explore`, `/talent/nonexistent`, `/profile.html?id=nonexistent`, and hash-named `/assets/*` headers. `dist/index.html` is no-store; versioned JS/CSS is immutable; SPA fallback covers old links. API hostname stays separate; `/api` same-origin proxy is local-development-only.

## Easypanel

Before changes, record current service health, memory, CPU and restarts through authorized panel access. Create an independent project such as `saifi` and App service `web`, source = prebuilt image, port 8080. Initial **unmeasured** resource proposal: 96MiB memory / 0.25 CPU, one replica, no persistent volume. Verify limits supported by the installed Easypanel version and measure actual usage; do not reserve extra memory on assumptions. Configure a service domain if automatic domains are enabled, HTTPS, `/healthz` healthcheck and correct upstream port. Domain availability is not guaranteed and is not invented here.

Deploy and verify existing n8n/runner/database/waha services still have their prior health and resource behavior. Never change their ports, environment, domains or volumes. Stop the new service if it degrades existing workloads. Do not build Node assets on the small server.

## Release acceptance

Complete live auth matrix in AUTH.md, roles/IDOR/DTO tests against staging, real media upload/revocation, source reconciliation, all routes/mobile/keyboard states, production-origin CORS/JWT parties, HTTPS and error logs. Measure WAN API percentiles and SQL rows/latency; compare main gallery/profile/auth journeys rather than homepage alone. Configure alerts at approximately 70%/90% of quotas. Never run stress tests against production or the identity provider.

## Rollback

Record prior frontend image digest, Worker version ID, D1 snapshot/Time Travel timestamp and media manifest before each release. Redeploy the prior image digest and Worker version; keep D1/R2 intact when schema is backward compatible. All first migrations are additive; future destructive migrations require a separately rehearsed restore. For incompatible data changes, stop writes, restore a new D1 from snapshot, point a matching Worker version at it, verify ownership/counts/media before reopening. Never roll back by deleting source Supabase or touching automation services.

Sources: [Easypanel App service](https://easypanel.io/docs/services/app), [Hono Workers](https://hono.dev/docs/getting-started/cloudflare-workers), [Drizzle D1](https://orm.drizzle.team/docs/sqlite/connect-cloudflare-d1).
