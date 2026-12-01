---
name: "السيفي جروب"
description: "دليل مواهب عربي عصري، فاتح افتراضيًا مع وضع داكن متناسق"
colors:
  canvas: "#f7f8fc"
  foreground: "#20263d"
  surface: "#ffffff"
  surface-soft: "#f1f3f9"
  accent: "#4054cc"
  accent-hover: "#3042ac"
  accent-soft: "#edf1ff"
  secondary: "#626b80"
  border: "#e0e4ef"
  control: "#858fa6"
  danger: "#b83440"
  mint: "#e6f4ed"
  coral-soft: "#fff0ea"
  coral: "#bf5436"
  dark-canvas: "#111827"
  dark-foreground: "#edf1fa"
  dark-surface: "#1b2435"
  dark-surface-soft: "#222e43"
  dark-accent: "#a4b4ff"
  dark-accent-hover: "#c5d0ff"
  dark-accent-soft: "#263351"
  dark-secondary: "#b7c1d5"
  dark-border: "#35435b"
  dark-control: "#8393af"
  dark-danger: "#ffb3b7"
  dark-mint: "#213b37"
  dark-coral-soft: "#412c2d"
  dark-coral: "#ffc4ad"
  action-dark-text: "#141d35"
typography:
  display:
    fontFamily: '"Tajawal", "Segoe UI", sans-serif'
    fontSize: "clamp(2.5rem, 3.8vw, 3.4rem)"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.03em"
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
  hero: "28px"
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
  talent-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
---

# Design System: السيفي جروب

## Overview

**Creative North Star: "Modern creative portfolio index"**

An approachable Arabic talent directory: simple, elegant and cheerful, with photography and useful search visible early. This user-authorized redesign replaces the rejected dark/gold identity. Light is default; coordinated slate and periwinkle dark mode retains the hierarchy and components.

The Arabic text wordmark and camera interface icon are temporary treatments, not an official logo. Editorial camera photography describes the creative discipline and never represents a registered talent.

**Key Characteristics:**
- Arabic RTL, locally bundled Tajawal and readable type.
- Cool-white surfaces, cobalt actions, mint and coral specialty cues.
- Rounded photographic cards, compact search and accessible progressive filters.

## Colors

Frontmatter records actual light tokens and their dark-prefixed counterparts. CSS semantic properties remain the runtime source of truth: canvas maps to --background; mint to --mint-50; coral-soft to --coral-50. Other semantic names match CSS. Primary buttons use white text in light mode and action-dark-text in dark mode.

Cobalt signals primary actions, active routes, selected specialties and focus. Soft periwinkle supports the hero and active states; mint and coral tint unselected specialty controls, and mint supports the join panel. These are navigation cues, never verification or publication badges. Danger accompanies explanatory text. Quiet borders separate surfaces; control borders identify fields and the filter disclosure.

## Typography

Tajawal Arabic weights 400, 500 and 700 are bundled through @fontsource/tajawal. No remote font stylesheet is required. The shared fallback is Segoe UI, sans-serif. Body uses 16px/1.65; labels 0.95rem/500; card titles 1.1rem/1.5/700. Paragraphs cap at 70ch, hero copy at 46ch with 1.9 line height.

Home display follows the frontmatter clamp, becoming 2.35rem at 767px. Directory headings are 2.2rem desktop and 1.8rem mobile; profile/workspace headings 2.4rem and 1.9rem. Section headings use 1.65rem, then 1.45rem mobile. Explore's secondary gallery heading is quieter: 1.15rem/500, then 1rem mobile. Long names wrap naturally.

## Layout

Main is capped at 1256px including 28px inline gutters, yielding 1200px content. Workspace caps at 1000px; account card at 540px. Desktop header is 88px high. At 767px, main gutters become 20px and header inline padding 16px; persistent navigation wraps to a second row. Theme control remains 44px square.

Home uses a short two-column pale-blue studio panel with camera imagery. Mobile hides the camera image and uses one column. Explore uses a compact transparent intro. Specialty controls scroll horizontally with a mobile scroll hint.

Talent grids have four columns, three at 1000px and two at 767px. Gaps are 24px desktop, 16px tablet and 16px by 12px mobile. Portrait wells reserve 4:5. Profile uses a 2:1 split, 1.6:1 tablet and one column mobile. Galleries normally have two columns; a single asset spans the whole gallery, uses contain sizing and caps at 800px high desktop, with no mobile height cap. Forms collapse from two columns to one on mobile.

Name search stays visible. Final CSS makes the filter panel block layout containing a toolbar grid. Mobile search occupies the full toolbar row; disclosure follows. Advanced filter grid has five columns, three at 1000px and two at 767px. Use logical properties, Arabic DOM order and at least 44px controls; fields are at least 48px. Verify 360, 390, 768 and 1280px widths.

## Elevation & Depth

Borders and tonal surfaces provide structure. Hovered cards and the camera caption use a soft ambient shadow: 0 12px 34px rgba(35, 48, 93, 0.06), becoming rgba(0, 0, 0, 0.12) in dark mode. City tags use 0 3px 12px rgba(20, 30, 50, 0.08). Modal backdrop is rgba(10, 17, 35, 0.8).

Buttons transition background, color and border over 180ms. Cards transition shadow and border over 200ms; portrait hover scales to 1.035 over 300ms ease-out. Reduced-motion disables transitions and animations and uses automatic scrolling.

## Shapes

Use the frontmatter vocabulary: 10px fields, 12px buttons, 18px cards/filter panels, 20px profile/status/dialog panels, 24px account cards and 28px home hero. Mobile cards and filters use 14px; hero uses 22px. Borders are one pixel. Images clip within rounded containers; specialty badges use 6px corners.

## Components

### Buttons and focus

Primary actions use accent fill and 700-weight text. Secondary actions use accent text on surface. Generic buttons use foreground text, 500 weight and a quiet border; hover uses surface-soft and control border. Disabled buttons have opacity 0.5. Shared focus-visible is a 3px accent outline with 4px offset. Removable chips and mobile theme controls retain 44px targets.

### Fields and disclosure

Persistent labels sit above native fields. Search uses surface-soft, a control border and inline search icon. Other fields use surface fill. Placeholders retain full opacity. Textareas resize vertically with 140px minimum height. Errors explain recovery.

Advanced filters use a native **button** with aria-expanded and aria-controls="advanced-filters", controlling the grid's hidden attribute. Expanded state uses accent text/border and accent-soft fill. This is a button disclosure, not details/summary. Five native selects remain keyboard accessible. Name search debounces 350ms; URL parameters preserve filters and changes reset pagination. Result metadata uses a polite live region; active chips provide accessible removal text.

### Navigation and theme

Navigation remains visible, with accent text and a short active underline. A keyboard-visible skip link targets main content. The theme button labels its destination in Arabic and optionally persists saifi-theme. Light is used unless a dark preference was saved. Configured account-provider appearance follows the active palette and Tajawal.

### Cards and image dialog

Cards link to real published profiles and show photography, name, city and specialties. First two directory images load eagerly, later images lazily; the first gets high fetch priority. Records without images show «لم تُضف صورة». Native showModal supplies modal focus behavior and Escape dismissal. Numbered triggers, talent-based alt text and visible «إغلاق الصورة» identify the interaction. Zoom images contain within 85vw/75vh (82vw mobile); dialog caps at 94vw/94vh.

### States and truth

Loading uses status regions, failures alerts and retry actions. Empty states distinguish no published profiles from no matching results. Never invent talent to populate production. Browser-review fixtures are visibly marked synthetic, isolated and excluded from shipping content. Shipping raster provenance sidecars live in public/images.

Private contacts remain available only to their owner and authorized administrators. Footer exactly: جميع الحقوق محفوظة © 2000 السيفي جروب. The targeted final interface review disposition is SHIP after all six findings were resolved and recaptured. This concerns the interface; account/provider readiness is separate. The user has no owned production domain or Cloudflare account. Provider signup/email production tests remain incomplete. Public local API/D1 connectivity was verified; that does not establish production readiness.

## Do's and Don'ts

- **Do** preserve Arabic RTL, Tajawal, visible focus and 44px controls.
- **Do** keep light default and update both semantic palettes together.
- **Do** keep real work, useful search, honest states and private-data boundaries central.
- **Do** preserve the exact footer and temporary wordmark treatment.
- **Don't** restore the rejected dark/gold world or present the camera icon as an official logo.
- **Don't** turn specialty colors into verification claims.
- **Don't** fabricate profiles, success claims or production account readiness.
- **Don't** replace the accessible button disclosure with details/summary or hide labels.
