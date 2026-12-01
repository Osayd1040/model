---
name: "السيفي جروب"
description: "معرض مواهب عربي داكن وذهبي"
colors:
  ink: "#121411"
  surface: "#1c1f1a"
  gold: "#d6bd83"
  paper: "#f4f1e9"
  muted: "#bcbfb3"
  line: "#41453a"
  danger: "#ffb4a8"
  control: "#7b8171"
typography:
  display:
    fontFamily: 'Tahoma, "Segoe UI", Arial, sans-serif'
    fontSize: "clamp(2rem, 4.5vw, 4rem)"
    fontWeight: 500
    lineHeight: 1.35
  body:
    fontFamily: 'Tahoma, "Segoe UI", Arial, sans-serif'
    fontSize: "16px"
    lineHeight: 1.8
  label:
    fontSize: "0.875rem"
rounded:
  field: "3px"
  button: "4px"
spacing:
  xs: "4px"
  sm: "8px"
  label: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  section: "48px"
  hero: "64px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "0.6rem 1.2rem"
  button-primary-hover:
    backgroundColor: "{colors.paper}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.paper}"
    rounded: "{rounded.button}"
    padding: "0.6rem 1.2rem"
  input:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.field}"
    padding: "10px 12px"
  chip:
    textColor: "{colors.paper}"
    rounded: "{rounded.button}"
    padding: "4px 12px"
  filter-panel:
    backgroundColor: "{colors.surface}"
    padding: "24px"
  advanced-summary:
    textColor: "{colors.gold}"
    rounded: "{rounded.field}"
    padding: "8px 12px"
---

# Design System: السيفي جروب

## Overview

**Creative North Star: "معرض أعمال عربي هادئ"**

معرض أعمال عربي هادئ؛ الصور والبحث في أول شاشة، دون أقسام تسويقية طويلة. تطوير الهوية الداكنة والذهبية الحالية. الشعار معالجة نصية مؤقتة باسم «السيفي جروب».

الصور الحقيقية المنشورة تحمل المحتوى. الذهب يحدد الأفعال والحالة النشطة، وتبقى الأسطح هادئة والقراءة واضحة. لا تُنشأ مواهب أو صور بديلة لتعبئة حالة الفراغ.

**Key Characteristics:**
- Arabic RTL, visible keyboard focus and persistent navigation.
- Restrained gold, dark tonal surfaces and real portfolio photography.
- Compact search and progressively disclosed native filters.

## Colors

### Primary

Gold identifies primary actions, active navigation, emphasis and keyboard focus. Keep its use restrained against the gallery.

### Neutral

Ink is the page and field background. Surface (CSS `--stone`) separates filter panels and portrait wells. Paper carries primary text; muted (CSS `--gray`) carries secondary text. Line separates content; control identifies interactive boundaries. The reviewed control outline has contrast approximately 4.60 against ink and 4.14 against surface. Danger (CSS `--red`) identifies errors alongside explanatory text.

Semantic aliases map background→ink, foreground→paper, accent→gold, secondary→muted, border→line, button-bg→accent and card-bg→surface. In the final CSS cascade, input-border resolves to control.

**The Control Boundary Rule.** Quiet dividers separate content; stronger borders identify interactive fields and actions.

## Typography

The shared Arabic system stack is deliberate: Tahoma, Segoe UI, Arial, sans-serif. The initial implementation makes no external font request, reducing font-loading work; no custom or self-hosted typeface is shipped.

Frontmatter captures the desktop display, body and label roles. Section headings use 1.5rem/500; card names use 1.1rem bold. Body line height is generous, paragraphs are capped at 70ch and intro copy at 55ch. Profile/workspace headings use 2.5rem, becoming 2rem on mobile. The mobile home heading is 2.4rem, compact directory heading 1.75rem and card name 1rem. The temporary wordmark is bold text with a regular gold span.

## Layout

The public container is capped at 1440px with 5vw gutters; workspace at 1040px and account form at 560px. Intro and profile layouts use a 2:1 split on desktop; join and form areas use equal columns. Spacing follows the frontmatter scale, with supporting observed 20px gaps and 40/56px padding.

Talent grids have four columns, becoming two at max-width 767px; row/column gaps change from 32px/20px to 24px/12px. Portraits reserve 4:5 proportions. Captions stack on mobile. Profile, join and form layouts collapse to one column. Galleries remain two columns. Mobile navigation stays visible on a second header row.

The final filter panel is block layout, overriding earlier grid declarations, including the 1100px grid rule. Name search stays visible. Five advanced selects use native details/summary, closed by default; their grid changes from five columns to two at max-width 767px. Mobile panels use 16px padding and compact intros 24px/16px block padding. The reviewed mobile portrait began around y=590 with test content; this is an observation, not a fixed positioning token or production-content guarantee.

Use logical inline/block properties and Arabic DOM reading order. Verify widths 360, 390, 768 and 1280px. Buttons and navigation links target at least 44px; fields/selects are at least 48px high. Long names and metadata wrap.

## Elevation & Depth

No box shadows. Depth comes from tonal layering and quiet dividers. The image dialog uses an 85% black backdrop, capped at 94vw/94vh; its image is contained within 85vw/75vh.

Button backgrounds transition over 180ms ease-out; portrait hover scales to 1.02 over 250ms ease-out. Reduced-motion preference disables transitions and animations and uses automatic scrolling. No decorative entrance animation is implemented.

## Shapes

Fields and disclosure summaries use small corners; buttons and dialogs use slightly rounder corners, as recorded in frontmatter. Portrait wells remain rectangular and clip overflow. Controls use one-pixel strokes. Preserve the flat photograph-led composition.

## Components

### Buttons

Gold primary actions use bold dark text, changing to paper fill on hover. Outlined secondary actions use paper text and control borders, with a surface hover fill. Pending buttons are disabled with opacity 0.55 and wait cursor. Shared focus-visible is a 2px gold outline with 3px offset. No custom pressed transform is implemented.

### Inputs / Fields

Muted labels remain visible above dark fields. Placeholders retain full opacity and never replace labels. Keep native select semantics, control borders, gold caret and shared focus outline. Error messages use danger text and explain recovery. Textareas resize vertically with 140px minimum height.

### Navigation

Links are muted at rest, gold when active, and underlined on hover. Mobile navigation remains visible; the skip link appears on keyboard focus. Footer exactly: جميع الحقوق محفوظة © 2000 السيفي جروب

### Chips

Active filters use outlined removable buttons with accessible removal labels and wrapping layout. Clear-all is an underlined gold action. Filter changes reset pagination; name search uses 350ms debounce and URL query parameters preserve state.

### Cards / Containers

Flat linked talent cards contain a real 4:5 photograph, name, city and specialties. Photos cover the well; the first two directory images are eager, later images lazy, first image high priority. A real record without an image displays «لم تُضف صورة» rather than a fabricated portrait. Filter panels have surface fill and a quiet top border. Status notices use horizontal dividers.

### Advanced Filter Disclosure

Native details/summary preserves keyboard interaction and expanded/collapsed state. Summary has a control border, gold text and shared focus outline. Closed filters preserve compact first-screen photo emphasis.

### Image Dialog

The gallery calls native showModal. Its accessible label is «عرض الصورة مكبرة»; numbered triggers and talent-based image alt text identify content. Native modal behavior contains focus, Escape closes, and focus returns to the trigger. Visible close action: «إغلاق الصورة».

### Asynchronous States

Loading uses a status region, failures an alert and retry action. Empty results distinguish unpublished content from unmatched filters and offer a relevant next step. Result metadata uses a polite live region. No placeholder talent fills empty production states. Private contacts remain visible only to the owner and authorized administrators. Provider authentication remains unconfigured pending deployment setup; visual review does not establish production approval.

## Do's and Don'ts

### Do:
- Do preserve Arabic reading order, logical properties and visible keyboard focus.
- Do use real published photographs and honest loading, error and empty states.
- Do preserve the temporary text wordmark «السيفي جروب».
- Do keep the footer exactly: جميع الحقوق محفوظة © 2000 السيفي جروب
- Do use clear formal Arabic explaining failure and next action.

### Don't:
- Don't fabricate talent, assets, success claims or verification.
- Don't introduce a replacement logo, decorative marketing sections or a new color identity.
- Don't hide field labels or rely on color alone for controls and errors.
- Don't expose private contact information in public profiles.
