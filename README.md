# السيفي جروب

Arabic RTL talent directory rebuilt from the original static platform. React/TypeScript/Vite frontend; Hono API on Workers; Drizzle/D1 schema; private R2 media. Clerk is integrated conditionally and is **not production configured or verified**.

The current design is light-first with locally bundled Tajawal, coordinated blue/mint/coral surfaces and a matching dark mode. Theme preference survives refresh without storing identity. See [current design and functional verification](docs/REDESIGN-VERIFICATION.md). The explicitly approved Easypanel project/service `saifi/web` exists but is not deployed; Cloudflare/account setup and source migration remain release gates.

## Local development

Use Node 22.22+ (local verification used 22.20.0). Install with `npm ci`. Copy `.env.example` to `.env.local`, and place Worker secrets in ignored `.dev.vars`. Never put a secret in `VITE_*`.

```sh
npm run db:local
npm run dev:api
npm run dev
```

Open `http://127.0.0.1:5173`. Without Clerk keys the public gallery works, and account routes clearly say setup is incomplete. Empty D1 shows a real empty state. No demo people are bundled. `legacy/` preserves original source for migration/reference and is excluded from production build; do not serve it directly.

```sh
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run api:check
```

Read [security](docs/SECURITY.md), [authentication](docs/AUTH.md), [migration](docs/MIGRATION.md), [deployment and rollback](docs/DEPLOY.md), [backup](docs/BACKUP.md), [costs](docs/COSTS.md) and [verification](docs/VERIFICATION.md) before deploying. Database IDs in `wrangler.jsonc` are placeholders for local development, not provisioned resources.

## Structure

`src/`: public app, route-loaded accounts, dashboard/admin, shared validation. `api/`: public DTO queries, official Clerk verification, authorization, D1 and R2 lifecycle. `migrations/`: generated Drizzle schema plus SQL constraints/triggers/catalogs. `scripts/`: offline conversion, image processing and reconciliation. `deploy/`: static container config. `.github/workflows/`: checks, built frontend artifact and manually dispatched image publication.

No paid plan, subscription, payment, chat or booking is implemented. The footer intentionally uses 2000.
