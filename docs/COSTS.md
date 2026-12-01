# Quotas and operating cost — checked 2026-12-01

No paid service, domain, upgrade or billing commitment was purchased. Actual account availability and R2 activation requirements remain unverified.

| Component | Published free allowance relevant here | Application impact |
|---|---|---|
| Workers | 100,000 requests/day, 10ms CPU/invocation | API and every served image consume requests; local wall-time results are not Worker CPU measurements |
| D1 | 5M rows read/day, 100k rows written/day, 5GB total, 500MB/database free | A directory page uses one indexed query plus 3 relationship batches; media serving does one indexed publication lookup |
| R2 Standard | 10GB-month storage, 1M Class A/month, 10M Class B/month | 3 variants per upload; 3 writes, plus metadata row; views use R2 GET and Worker quota |
| Clerk Hobby | 50,000 monthly retained users per app | Separate signup/sign-in/mail/API limits still apply; confirm actual instance settings |
| Existing server | Existing cost, no new database | One small static container; actual CPU/RAM not yet measured |

Published paid unit rates are references, not authorization to incur charges. R2 Standard lists $0.015/GB-month, $4.50/million Class A and $0.36/million Class B above allowances; billing rounds units. R2 free tier does not apply to Infrequent Access. Workers Paid starts at $5/month; no upgrade is configured here. D1 rows include scanned rows and index writes, not just returned items.

## Budget and monitoring

Initial frontend budget: <=110KiB gzip entry JavaScript (measured build must be recorded), <=8KiB gzip CSS, no external font/icon/CDN scripts in gallery, card target <=100KiB where achievable. Upload limits are safety caps, not image-weight targets: 1.5MB each max and three variants, so worst-case 4.5MB/image. Real-photo sampling and WAN LCP are release gates.

Example arithmetic only: 1,000 gallery visits/day with 12 card images each can create roughly 13,000 Worker requests/day before profile pages or repeat image views. This is not a tested capacity claim. No public media cache is enabled because immediate unpublication is required. Monitor this design before increasing traffic; a future gated cache must enforce publication before cache lookup, version assets and pass revocation tests.

Measure Worker request/CPU/error counts, D1 rows_read/rows_written/storage/SQL duration, R2 ops/storage, Clerk 429/mail delivery and Easypanel RSS/CPU/restarts. Set notifications before quota thresholds; do not auto-upgrade. Free quotas can be shared with other projects in the same account.

Sources: [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [R2 pricing](https://developers.cloudflare.com/r2/pricing/), [R2 public-domain restrictions](https://developers.cloudflare.com/r2/buckets/public-buckets/), [Clerk pricing](https://clerk.com/pricing).
