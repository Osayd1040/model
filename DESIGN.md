---
name: "السيفي جروب"
description: "منصة مودلز عربية عنابية، فاتحة افتراضيًا مع وضع داكن متناسق"
colors:
  canvas: "#fbf8f9"
  foreground: "#30242a"
  surface: "#ffffff"
  surface-soft: "#f5eef1"
  accent: "#822d46"
  accent-hover: "#692138"
  accent-soft: "#f8eaf0"
  secondary: "#74616a"
  border: "#e9dce2"
  control: "#a18b95"
  danger: "#b83440"
  mint: "#e6f4ed"
  coral-soft: "#fff0ea"
  coral: "#bf5436"
  dark-canvas: "#1c1519"
  dark-foreground: "#f8edf2"
  dark-surface: "#2a2026"
  dark-surface-soft: "#352830"
  dark-accent: "#edaac1"
  dark-accent-hover: "#f8ccdc"
  dark-accent-soft: "#4b2b39"
  dark-secondary: "#cfb9c3"
  dark-border: "#57414b"
  dark-control: "#b198a4"
  dark-danger: "#ffb3b7"
  dark-mint: "#213b37"
  dark-coral-soft: "#412c2d"
  dark-coral: "#ffc4ad"
  action-dark-text: "#141d35"
  hero-ground: "#211b1c"
  hero-foreground: "#fff8fb"
  hero-emphasis: "#f2b9cc"
  hero-copy: "#eedce3"
  hero-action: "#f1b9cd"
  hero-action-text: "#492031"
  hero-action-hover: "#f8d3e0"
typography:
  display:
    fontFamily: '"Tajawal", "Segoe UI", sans-serif'
    fontSize: "clamp(46px, 5.8vw, 82px)"
    fontWeight: 700
    lineHeight: 1.28
    letterSpacing: "-0.025em"
  headline:
    fontSize: "1.65rem"
    fontWeight: 700
  title:
    fontSize: "1.1rem"
    fontWeight: 700
    lineHeight: 1.5
  body:
    fontFamily: '"Tajawal", "Segoe UI", sans-serif'
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontSize: "0.95rem"
    fontWeight: 500
rounded:
  badge: "6px"
  chip: "8px"
  field: "10px"
  button: "12px"
  compact-card: "14px"
  card: "18px"
  panel: "20px"
  studio: "22px"
  account: "24px"
  hero: "0px"
  hero-mobile: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  label: "12px"
  md: "16px"
  panel: "20px"
  lg: "24px"
  gutter: "28px"
  xl: "32px"
  account: "36px"
  hero: "44px"
  section: "48px"
  account-margin: "64px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.surface}"
    rounded: "{rounded.button}"
    padding: "10px 18px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-primary-dark:
    backgroundColor: "{colors.dark-accent}"
    textColor: "{colors.action-dark-text}"
    rounded: "{rounded.button}"
    padding: "10px 18px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent}"
    rounded: "{rounded.button}"
    padding: "10px 18px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.field}"
    padding: "10px 12px"
  chip:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    rounded: "{rounded.chip}"
    padding: "4px 12px"
  filter-panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "18px 20px"
  filter-toggle:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.button}"
    padding: "10px 18px"
  button-hero-light:
    backgroundColor: "{colors.hero-action}"
    textColor: "{colors.hero-action-text}"
    rounded: "{rounded.button}"
    padding: "14px 25px"
  button-hero-hover:
    backgroundColor: "{colors.hero-action-hover}"
  model-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
---

# Design System: السيفي جروب

## Overview

**Creative North Star: "Modern creative portfolio index"**

An approachable Arabic models platform: simple, elegant and photographic. Preserve the approved light-first Tajawal interface while using the user-requested burgundy and rose identity. Coordinated plum dark mode retains the same hierarchy and components. The earlier dark/gold identity and the subsequent blue accent are confirmed anti-references.

The Arabic text wordmark and camera interface icon are temporary treatments, not an official logo. Editorial camera photography introduces model portfolios and never represents a registered model.

**Key Characteristics:**
- Arabic RTL, locally bundled Tajawal and readable type.
- Warm pale surfaces, burgundy actions, rose emphasis and plum dark surfaces.
- A large camera introduction, separate model discovery, rounded photographic cards and accessible progressive filters.

## Colors

Frontmatter records actual light tokens and their dark-prefixed counterparts. CSS semantic properties remain the runtime source of truth: canvas maps to --background; mint to --mint-50; coral-soft to --coral-50. Other semantic names match CSS. Primary buttons use white text in light mode and action-dark-text in dark mode.

Burgundy signals primary actions, active routes and focus. Pale rose supports active states; the dark theme lifts the accent to soft rose against plum surfaces. The camera hero uses near-white text, rose headline emphasis and a light rose action on a dark photographic ground in both themes. Mint and coral remain available for existing secondary/status treatments, without implying verification. Danger accompanies explanatory text. Quiet borders separate surfaces; control borders identify fields and the filter disclosure.

## Typography

Tajawal Arabic weights 400, 500 and 700 are bundled through @fontsource/tajawal. No remote font stylesheet is required. The shared fallback is Segoe UI, sans-serif. Body uses 16px/1.65; labels 0.95rem/500; card titles 1.1rem/1.5/700. General paragraphs cap at 70ch. Camera hero copy uses clamp(18px, 1.8vw, 23px) with 1.85 line height.

Home display follows the frontmatter clamp, becoming 48px at 767px. Directory headings are 2.2rem desktop and 1.8rem mobile; profile/workspace headings 2.4rem and 1.9rem. Section headings use 1.65rem, then 1.45rem mobile. Explore's secondary gallery heading is quieter: 1.15rem/500, then 1rem mobile. Long names wrap naturally.

## Layout

Main is capped at 1256px including 28px inline gutters, yielding 1200px content. Workspace caps at 1000px; account card at 540px. Desktop header is 88px high. At 767px, inner-page gutters become 20px and header inline padding 16px; navigation wraps to a second row only when shown. The homepage main is unconstrained with zero gutters. Theme control remains 44px square.

Home uses an edge-to-edge camera-image hero directly between header and footer, with no outside margins or rounded corners. The existing photograph covers the region at object-position 50% 30%, with a neutral black photographic scrim. Desktop min-height is calc(100svh - 180px); a centered 1256px content container has 64px by 28px padding. Preserve the right-aligned headline and create-profile/visitor actions. A 440px maximum-width name search sits 28px beneath the actions, submits to /explore?q= and leaves directory results/filters on /explore. At 767px the hero is at least 700px high, image position is 50% 20%, content aligns to the lower edge with 38px 24px padding and an upward neutral scrim. General talent, acting and casting categories remain outside product scope.

Model grids have four columns, three at 1000px and two at 767px. Gaps are 24px desktop, 16px tablet and 16px by 12px mobile. Portrait wells reserve 4:5. Profile uses a 2:1 split, 1.6:1 tablet and one column mobile. Galleries normally have two columns; a single asset spans the whole gallery, uses contain sizing and caps at 800px high desktop, with no mobile height cap. Forms collapse from two columns to one on mobile.

Name search stays visible. Final CSS makes the filter panel block layout containing a toolbar grid. Mobile search occupies the full toolbar row; disclosure follows. Advanced filter grid has five columns, three at 1000px and two at 767px. Use logical properties, Arabic DOM order and at least 44px controls; fields are at least 48px. Verify 360, 390, 768 and 1280px widths.

## Elevation & Depth

Borders and tonal surfaces provide structure. Hovered cards use a soft ambient shadow: 0 12px 34px rgba(76, 30, 48, 0.06), becoming rgba(0, 0, 0, 0.12) in dark mode. City tags use 0 3px 12px rgba(20, 30, 50, 0.08). Modal backdrop is rgba(10, 17, 35, 0.8).

Buttons transition background, color and border over 180ms. Cards transition shadow and border over 200ms; portrait hover scales to 1.035 over 300ms ease-out. Reduced-motion disables transitions and animations and uses automatic scrolling.

## Shapes

Use the frontmatter vocabulary: 10px fields, 12px buttons, 18px cards/filter panels, 20px profile/status/dialog panels, 24px account cards. Mobile cards and filters use 14px; the full-width camera hero has square corners at every viewport. Borders are one pixel. Images clip within rounded containers; specialty badges use 6px corners.

## Components

### Buttons and focus

Primary actions use accent fill and 700-weight text. Secondary actions use accent text on surface. Generic buttons use foreground text, 500 weight and a quiet border; hover uses surface-soft and control border. Disabled buttons have opacity 0.5. Shared focus-visible is a 3px accent outline with 4px offset. Removable chips and mobile theme controls retain 44px targets.

### Fields and disclosure

Persistent labels sit above native fields. Search uses surface-soft, a control border and inline search icon. Other fields use surface fill. Placeholders retain full opacity. Textareas resize vertically with 140px minimum height. Errors explain recovery.

Advanced filters use a native **button** with aria-expanded and aria-controls="advanced-filters", controlling the grid's hidden attribute. Expanded state uses accent text/border and accent-soft fill. This is a button disclosure, not details/summary. Four native selects (city, gender, age group and tag) remain keyboard accessible. Name search debounces 350ms; URL parameters preserve filters and changes reset pagination. Result metadata uses a polite live region; active chips provide accessible removal text.

### Navigation and theme

Initial anonymous navigation is hidden; the header shows the temporary wordmark, theme and تسجيل دخول. Visitors browsing /explore or /talent see الرئيسية and دليل المودلز; their browsing preference persists per tab and never grants authorization. Authenticated users see دليل المودلز and حسابي without a redundant login button. A shared Better Auth client synchronizes header and account session changes. Active links retain accent text and a short underline. A keyboard-visible skip link targets main content. The theme button labels its destination in Arabic and optionally persists saifi-theme. Light is used unless a dark preference was saved. Self-hosted account forms inherit the active palette and Tajawal.

### Cards and image dialog

Cards link to real published model profiles and show photography, name, city and model metadata. First two directory images load eagerly, later images lazily; the first gets high fetch priority. Records without images show «لم تُضف صورة». Native showModal supplies modal focus behavior and Escape dismissal. Numbered triggers, model-based alt text and visible «إغلاق الصورة» identify the interaction. Zoom images contain within 85vw/75vh (82vw mobile); dialog caps at 94vw/94vh.

### States and truth

Loading uses status regions, failures alerts and retry actions. Empty states distinguish no published profiles from no matching results. Never invent models to populate production. Browser-review fixtures are visibly marked synthetic, isolated and excluded from shipping content. Shipping raster provenance sidecars live in public/images.

Private contacts remain available only to their owner and authorized administrators. Footer exactly: جميع الحقوق محفوظة © 2000 السيفي جروب. Account forms cover sign-in, sign-up, email confirmation resend and password recovery. Actual Retry-After values drive the retry countdown; a missing recovery token gets an explicit explanation and a new-link action. UI review never establishes production readiness: deployment resources and actual Gmail delivery require independent verification. The runtime is self-hosted on EasyPanel; no Clerk or Cloudflare account is part of this interface.

## Do's and Don'ts

- **Do** preserve Arabic RTL, Tajawal, visible focus and 44px controls.
- **Do** keep light default and update both semantic palettes together.
- **Do** keep real work, useful search, honest states and private-data boundaries central.
- **Do** preserve the exact footer and temporary wordmark treatment.
- **Don't** restore the rejected dark/gold world or present the camera icon as an official logo.
- **Don't** add general talent, acting or casting navigation to this models-only product.
- **Don't** fabricate profiles, success claims or production account readiness.
- **Don't** replace the accessible button disclosure with details/summary or hide labels.

## Model and administrator workspaces (2026-12-02)

Mode: Operate. Authenticated model home is an overview, not the marketing landing: greeting with saved professional name, private profile portrait, publication status, an owner-controlled availability switch and two real counts (profile views and portfolio photos). /account edits the saved profile; /dashboard redirects to personal home. An explicit account email in the session bar distinguishes accounts. The wordmark always goes to /, which resolves the authenticated role.

Role data comes from /api/private/me. Models see home/directory/account; administrators see directory/admin only. Model forms are blocked for administrators on the server; admin APIs are blocked for models. Published reviews show read-only images and unpublish, with no approval checkboxes or repeat publish. All statuses and audit labels are Arabic.

Availability uses a10px dot plus visible text: available #23734a (dark #78d8a6), busy uses danger. Existing profiles default to busy until the owner chooses availability. It is independent of publication and never resets approval. A128px circular portrait (112px mobile) uses an owner-selected portfolio asset. New photos use the existing private validated image pipeline and moderation. Public portraits require an approved asset and published profile.

Overview rhythm:32px between groups,28px between portrait and greeting,24px around availability and stats. Statistics use actual persisted data; views start at0 when this feature is enabled and deduplicate a browser per profile per UTC day. Owner/admin visits are excluded. Daily dedup hashes retain no IP/contact data and expire after two days; total counts persist. Private workspace CSS is lazy-loaded with accounts so the public entry keeps its existing performance budget.

Session disposal avoids aborting a fresh read during React effect replay. Private query clients remain bound to each session; final unmount/logout cancels and clears them. Fetch errors never render a blank new-profile form. Tests cover returning via wordmark, editor navigation and reload with saved values, role separation and publish-state transitions.

### Administrative overview and review cards

Administrators enter `/admin` from the wordmark, home, `/account` or `/dashboard`. Their navigation contains الرئيسية الإدارية and ملفات المودلز, with no model editor link. The home is a read-only snapshot of persisted database totals: four primary numbers, a contextual review link, three compact breakdowns, views and recent administrative actions. Totals and empty/error states must remain honest; new registrations exclude administrators and published availability excludes drafts. View counts are cumulative since activation, not weekly estimates. Approval rules remain unchanged.

`/admin/reviews` shows one model card per row with private thumbnail, name, city, photo count, Arabic status and actual last-update date. Status filtering preserves cursor pagination and changing status starts at the first page. Cards link to standalone `/admin/reviews/:id` details and existing moderation controls. Updates are not labelled submission dates. Quiet surface panels, burgundy actions, 28px group gaps, 24px panel padding and fixed 2rem main headings preserve the light and dark workspace vocabulary. Statistics rows use one label/value pair per row on every viewport. The overview refreshes on entry and supports explicit refresh without public caching.
