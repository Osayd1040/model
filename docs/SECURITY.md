# Authorization and privacy

Public `GET /api/talents`, `/api/talents/:id` and `/api/media/:asset/:variant` require no account. SQL selects explicit public columns only. DTO construction is an allowlist. Contacts and birth dates never enter the directory DTO or initial HTML. Age is computed from private birth date using UTC calendar boundaries. Initial age bands: <13, 13–17, 18–34, 35–59, 60–120; these are product defaults, not immutable categories.

All `/api/private/*` routes use the official Clerk Backend SDK `authenticateRequest`, allowed frontend origin, and a fresh D1 admin role lookup. Roles never come from browser metadata. Owner operations derive profile ID from the authenticated subject; users cannot choose another owner. Admin private views and publication decisions write redacted audit records, without contact values. Session JWTs may remain valid for the provider token lifetime after remote revocation; confirm production settings and test expiry/revocation before release.

## Initial administrator

No automatic admin exists. An operator must verify a specific Clerk subject and receive explicit authorization for that subject. After the user has logged in once (creating the D1 user row), use a protected console/parameterized query to insert `admin_roles(user_id,granted_at)`. Keep the grant evidence in private operations records. Never accept role changes through API payloads. Revocation is `DELETE FROM admin_roles WHERE user_id=?`; the next private request rechecks this table.

## Content review

Public text rejects links, handles, email, digit sequences, some obfuscation and HTML markers. This is a conservative aid, not an exhaustive detection guarantee. Administration must review all public text and every photograph, including written contacts, faces/consent and guardian approval for minors. New/edited profiles are drafts. New/deleted images also return the profile to draft; publishing requires explicit review of all assets and optimistic version matching. Never bulk-publish migrated records.

## Images

Only raster JPEG/PNG/WebP enters the browser decoder. Browser creates 480/1280/2000px JPEG variants, removing original metadata; Worker checks byte signatures, dimensions, APP1/APP13/comments and sizes, not filenames. This structural JPEG check is not a complete sandboxed decoder or malware scanner. All stored images stay in a private R2 bucket; disable public bucket access and r2.dev. Worker verifies publication on every public media request. Private image blobs use authenticated fetch, are not shared-cached and have object URLs revoked on unmount.

Maximum 12 images/profile, 1.5MB/variant, 4.5MB upload request. An atomic DB trigger enforces count even under concurrent uploads. Image deduplication uses profile ID and content digest; concurrent writes use distinct object prefixes and clean unused variants. Failed DB insertion compensates R2 writes. A bounded scheduled orphan collector scans 50 objects at a time and removes unreferenced objects older than 24h. Cursor lives in D1. Referenced objects are never deleted by cleanup.

## Cache and account isolation

All sensitive and public mutable responses use `Cache-Control: no-store` initially. This deliberately favors immediate publication revocation. Public query cache has zero retention after unmount; lookups alone have a one-hour frontend cache. Hash-named static JS/CSS is immutable. Do not add a CDN media cache without an access gate before cache lookup and tested invalidation.

Each authenticated subject+session gets a separate QueryClient and keyed form tree. Logout aborts private requests before SDK sign-out and clears caches. Query/asset fetches consume abort signals. No identity, role, contacts or drafts are stored in localStorage. Mutations never retry automatically. A request already committed on the server cannot be undone by abort; idempotent saves and ownership constraints cover retry safety.

Production gate: provision edge abuse controls and monitor per-user upload volume. Record limits/quotas are not a substitute for provider/edge rate limiting. No authentication bypass or test identity path exists in the production Worker. Mock Clerk identities exist only in Vitest files and are excluded by the Worker build.
