# Backup and restore

No real export or backup was performed without source/cloud access. Run this plan before cutover and rehearse restore using an isolated database.

1. Keep source export, identity mapping and original media in encrypted private storage with access limited to authorized operators. Store a manifest with snapshot timestamp, row counts, relationship counts and SHA256 hashes. Do not commit exports, contacts, DOB or Clerk secrets.
2. Export the new D1 with `wrangler d1 export saifi --remote --output private-exports/saifi-<timestamp>.sql`; encrypt the output immediately, transfer to approved backup storage, verify checksum. Avoid printing its contents in CI logs.
3. Back up referenced R2 objects through an authorized S3 client using a private bucket and encrypted manifests. R2 object storage is not a backup by itself. Preserve all three image variants, keys, byte counts/checksums and the source-to-target mapping. Separate credentials from backup data.
4. Export provider-supported identity metadata/subject mapping without passwords, sessions or tokens. Identity backup is provider-specific; do not assume D1 restores Clerk accounts. Verify vendor recovery/export policy.
5. Suggested retention for owner approval: daily encrypted snapshots for 7 days, weekly for 4 weeks, and a pre-release snapshot. This is a proposal, not a scheduled automation or purchased storage. Define the lawful retention for private contacts/children's data before launch.

D1 free Time Travel currently provides a seven-day recovery window; confirm limits in the actual account. It complements independent exports, not a replacement for them.

Restore into a NEW isolated D1, preserving the original. Import SQL, verify tables/constraints/roles and row counts, restore R2 variants, compare checksums, configure a staging Worker with the correct origin, and run private/public/ownership/image-revocation checks. Disable emails/production webhooks in staging. Document measured recovery time and data-loss window. Switch bindings only after verification and keep prior bindings/version for rollback.

Sources: [D1 import/export](https://developers.cloudflare.com/d1/best-practices/import-export-data/), [D1 limits and recovery](https://developers.cloudflare.com/d1/platform/limits/).
