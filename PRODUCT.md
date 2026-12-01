# السيفي جروب
<!-- impeccable:product-schema 1 -->
## Platform
web
## Stack
React / TypeScript / Vite / Router / Tailwind / TanStack Query. One portable Node/Hono container; Better Auth email/password; SQLite WAL + Drizzle; filesystem private media; persistent /data. No Clerk/Cloudflare runtime dependency.
## Users
Arabic-speaking visitors discovering models, models managing portfolios, explicitly authorized administrators reviewing profiles and private contacts.
## Product Purpose
Models only. An introductory camera-image homepage offers create-profile and visitor-browse actions. The separate /explore directory filters models by name, city, gender and age.
## Capabilities and Constraints
Public discovery without login. Contacts and birth dates private to owner/admin. No payment, booking, chat or SMS. Never invent public models. Preserve actual source data and proof of ownership. Independent saifi/web EasyPanel project; never modify automations. Existing server 4GB RAM, observed 81.3% usage; measure before deployment. Docker + persistent volume + backup/restore; migrate accounts, hashes, roles and media unchanged to client VPS.
## Brand Commitments
Tajawal, light-first burgundy/plum dark mode. Preserve the approved contemporary layout. Large existing camera photograph on homepage, no homepage filters/gallery, no acting or casting categories. Footer exactly: جميع الحقوق محفوظة © 2000 السيفي جروب.
## Accessibility & Inclusion
Arabic RTL, keyboard navigation, visible focus, reduced motion, 44px touch targets, tested 360/390/768/1280.
## Product Principles
Correct authorization and fresh publication state; measured speed; no new paid subscription; isolate existing services; do not compensate for insufficient server resources by degrading user experience.
## Open decisions
Gmail exists; SMTP app-password must be entered securely on the server and real mail must be verified. Existing source database export/ownership proof is unavailable. Production resource validation and release status must be reported from actual deployment evidence.
