# Safe migration and cutover

The original source is preserved in `legacy/` and Git history. No source database account or private export was available. No real Supabase data or media has been deleted, moved or claimed migrated. The new runtime has no Supabase dependency or source image URLs. Original keys in legacy source are historical publishable configuration, not new Worker credentials; audit old database policies before leaving the old site online.

## Export and identity

An authorized source operator must export `profiles`, `model_details`, `portfolio_images`, related metadata, storage objects and an identity reference manifest into encrypted access-controlled storage. Keep raw exports in ignored `private-exports/` or another protected location, never Git. Validate counts, hashes and source snapshot time. A public anonymous key is not authority to export private contacts or auth data.

Adapt the operator export into the canonical JSON accepted by `scripts/migrate.ts`: legacy ID/owner ID, full_name, bio, city, explicit gender and birth_date, numeric height/weight, canonical specialty/tag IDs, private contacts object, and images with id/localPath/sha256. Missing age or gender requires owner completion, not inference. Unknown cities stop conversion. Normalization maps Jeddah/جدة and Riyadh/الرياض deliberately; it does not guess arbitrary cities.

Create a private ownership map keyed by legacy owner ID with `{clerkUserId, verified:true, evidenceRef}` after independent proof (verified legacy email/account challenge and owner confirmation). Never join by name. Do not invent or extract plaintext passwords. Old users reverify, create/reset their provider account as supported, then claim the old profile through the operator process. Unverified profiles stay outside the new public directory.

```sh
# Dry run: counts only, no database/cloud writes
node --experimental-strip-types scripts/migrate.ts private-exports/canonical.json private-exports/ownership.json
# Produce private staging SQL and image manifest, still no writes to DB/cloud
node --experimental-strip-types scripts/migrate.ts private-exports/canonical.json private-exports/ownership.json private-exports/import.sql
node scripts/prepare-media.mjs private-exports/import.sql.media.json private-exports/media
node scripts/upload-media.mjs private-exports/media/upload-manifest.json saifi-private-media
```

Review conversion rejects and unverified counts. Validate specialty/tag references before SQL import. Rehearse into a NEW isolated D1 database with matching migrations. SQL uses unique legacy IDs and ON CONFLICT DO NOTHING so retries preserve existing edits. Do not treat rerun as update synchronization; changed source rows need an explicit reviewed delta. `profile.html?id=legacy-id` redirects and API resolves legacy_id only if published; missing IDs return 404.

## Media migration

Image preparation verifies SHA256, restricts input formats/pixels, rotates orientation and creates metadata-free JPEG variants. Original downloads require source credentials and an operator allowlist; tools do not fetch arbitrary export URLs or leave Supabase links in production.

`upload-media.mjs ... --apply` uploads prepared variants to the specified R2 bucket using local Wrangler auth. It is intentionally not executed before cloud access exists. It overwrites only manifest keys, safely rerunnable with an immutable manifest. List/HEAD the actual R2 objects through an authorized S3 client and verify checksums against the upload manifest. Export verified object keys into private JSON, then run:

```sh
node scripts/reconcile-media.mjs private-exports/media/asset-records.json private-exports/r2-verified-object-keys.json private-exports/assets.sql
```

This creates idempotent private asset inserts only after every expected variant is present. Import the staged profile and asset SQL using Wrangler on the isolated destination. Compare source eligible profiles, target profiles, contacts, specialty/tag relationships, assets and all three object variants. Run import twice and confirm identical counts. Review every image/text/consent before publishing.

## Cutover

Freeze source edits briefly, take a final encrypted snapshot, apply reviewed delta, reconcile again, test roles/owners/public DTO and rollback. Keep the old system private/read-only through a documented retention window. Retain legacy ID mappings and recovery evidence. Never declare account or media migration complete solely because the frontend loads.

## Portability

D1 uses SQLite types, explicit integer timestamps, text IDs, foreign keys, triggers and D1 atomic batches; R2 is a separate object store. PostgreSQL migration requires new types/schema, sequence/constraint/trigger adaptations, transaction and conflict behavior review, query/date-expression changes, data validation and an object manifest. It is not a connection-string swap.
