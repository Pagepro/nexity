---
name: Greenward
description: Marketing site design system — Radix Colors Sage + Grass in OKLCH, Instrument Serif display + Plus Jakarta Sans UI + JetBrains Mono figures, hairline double frames, dark focal cards, sunlit green landscape imagery.
colors:
  background: "oklch(0.9942 0.0041 157.2)"
  foreground: "oklch(0.2396 0.0117 167.6)"
  card: "oklch(1 0 0)"
  card-muted: "oklch(0.9772 0.0075 151.9)"
  primary: "oklch(0.5203 0.127 147.6)"
  primary-hover: "oklch(0.4532 0.1096 147.6)"
  primary-foreground: "oklch(1 0 0)"
  secondary: "oklch(0.9587 0.0124 157)"
  secondary-foreground: "oklch(0.2981 0.0356 162.5)"
  muted: "oklch(0.9587 0.0124 157)"
  muted-foreground: "oklch(0.4397 0.0248 165.1)"
  accent: "oklch(0.9577 0.0241 151.2)"
  accent-vivid: "oklch(0.6512 0.1468 147.4)"
  accent-soft: "oklch(0.9577 0.0241 151.2)"
  accent-lime: "oklch(0.8346 0.1281 148.7)"
  border: "oklch(0.8934 0.0253 152.8)"
  border-strong: "oklch(0.793 0.0421 155.2)"
  input: "oklch(0.8934 0.0253 152.8)"
  ring: "oklch(0.6512 0.1468 147.4)"
  destructive: "oklch(0.577 0.245 27.325)"
  button-ghost-hover: "oklch(0.9436 0.0175 153.6)"
  accent-grass: "#46a758"
  accent-forest: "#297c3b"
  accent-mint: "#8be09a"
  dark-background: "oklch(0.2143 0.0177 170.1)"
  dark-foreground: "oklch(0.9655 0.0116 153.7)"
  dark-card: "oklch(0.2536 0.0224 166.2)"
  dark-card-muted: "oklch(0.2913 0.0269 163.9)"
  dark-primary: "oklch(0.6512 0.1468 147.4)"
  dark-primary-foreground: "oklch(0.1876 0.0191 164.4)"
  dark-muted: "oklch(0.3065 0.0277 165.3)"
  dark-muted-foreground: "oklch(0.7614 0.0356 162.9)"
  dark-border: "oklch(0.3514 0.0299 165.2)"
typography:
  display:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "2.75rem / 4rem"
    fontWeight: 400
    lineHeight: 1.04
    letterSpacing: "-0.022em"
  headline:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "2.25rem / 2.8125rem"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.022em"
  title:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem / 1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.02em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  xs: "0.25rem"
  sm: "0.45rem"
  md: "0.65rem"
  lg: "0.9rem"
  xl: "1.15rem"
  2xl: "1.375rem"
  3xl: "1.625rem"
  4xl: "1.875rem"
  full: "9999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
  2xl: "3rem"
  section: "6rem"
  gutter: "1.25rem"
  gutter-desktop: "3.75rem"
  container: "80rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.full}"
    padding: "0 1rem"
    height: "2.25rem"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.primary-foreground}"
  button-secondary-outline:
    backgroundColor: "transparent"
    textColor: "{colors.foreground}"
    rounded: "{rounded.full}"
    padding: "0 1rem"
    height: "2.25rem"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.foreground}"
    rounded: "{rounded.full}"
    padding: "0 1rem"
    height: "2.25rem"
  button-ghost-hover:
    backgroundColor: "{colors.button-ghost-hover}"
    textColor: "{colors.foreground}"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "1.5rem"
  card-muted:
    backgroundColor: "{colors.card-muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "1.5rem"
  icon-tile:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    size: "2.5rem"
  pretitle-pill:
    backgroundColor: "{colors.card}"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.full}"
    padding: "0.28rem 0.8rem"
---

# Design System: Greenward

This file is the visual contract for every section, page and component in `web/`.
Read it before building anything a visitor sees. The tokens above are normative and
live in `web/src/styles/app.css`; the prose below explains how to use them.

Companion rules live in `web/AGENTS.md` (Styling, Section Layout, Section Color
Inversion, Client Boundaries), `web/src/ui/RichText/block-styles.ts` (RichText
scale) and `docs/guides/product-mocks.md` (product imagery pipeline).

## Overview

**Creative North Star: "Sunlit Editorial Precision"**

Greenward pairs an airy, daylight-inspired Radix **Sage + Grass** palette with
sharp editorial typography (**Instrument Serif** headlines over crisp **Plus
Jakarta Sans** UI copy and **JetBrains Mono** figures). Light sections breathe on
whisper-sage paper (`#fbfefc`) and soft sage panels (`#f4f9f5`), punctuated by
high-contrast **deep forest** (`#111c18`) focal moments — the center featured
card in 3-up grids, the recommended pricing tier, the featured comparison column
header, and the closing CTA banner.

**Key characteristics:**

- Official Radix Colors **Sage** (light & dark neutrals) + **Grass** (`#297c3b`
  WCAG AA primary on light, `#46a758` vivid grass on dark, `#8be09a` mint highlight)
- Editorial serif pairing: **Instrument Serif** (`400`, tight `-0.022em` tracking,
  green italic `em` accents) for display/section headings + **Plus Jakarta Sans**
  for UI and copy + **JetBrains Mono** for numeric precision
- Sunlit green rolling-hills hero with **scroll-only 4-plane parallax** and
  deterministic clamped ridge framing (`--hero-hill-h`, `--hero-dash-tuck`) so
  dashboard KPIs remain legible from 375px phones to 2560px+ ultrawide screens
- Clean, **pinless** product screens on Home split rows; optional annotation pins
  only where a deep-dive page explicitly needs callouts
- Static product images stay completely still (never animate inside uploaded JPG/PNG
  screens); motion lives strictly in outer frames, scroll parallax, stat count-ups
  and tactile hover states

## Colors

Radix Colors **Sage** neutral scale paired with **Grass** green accents in OKLCH.

### Primary & Accent

- **Grass Primary (`primary`, `#297c3b` / `oklch(0.5203 0.127 147.6)`):** solid
  primary CTAs (5.1:1 WCAG AA contrast with white text), stat figures, active
  billing pills, checkmarks and italic heading emphasis on light surfaces.
- **Grass Hover (`primary-hover`, `#216630`):** hover fill for primary CTAs.
- **Grass Vivid (`accent-vivid`, `#46a758`):** pretitle dots, focus rings, active
  progress indicators and primary CTAs inside `.dark` sections.
- **Grass Soft (`accent-soft`, `#e6f6e9`):** icon tiles, avatar initial badges,
  comparison checkmark circles and split-row metric badges.
- **Mint Highlight (`accent-lime`, `#8be09a`):** italic heading emphasis and key
  data highlights on dark forest surfaces.
- **Eyebrow Markers (`accent-grass`, `accent-forest`, `accent-mint`):** 6px round
  eyebrow dots cycling across split rows and feature cards.

### Neutrals (Light & Dark)

- **Paper (`background`, `#fbfefc`):** default page canvas (Radix `sage1`).
- **Card (`card`, `#ffffff`):** elevated white card surfaces framed by `border`.
- **Tinted Panel (`card-muted`, `#f4f9f5`):** alternating bands, footer, insight
  callouts, testimonials and featured comparison columns (Radix `sage2`).
- **Muted / Secondary (`muted`, `secondary`, `#ebf4ee`):** soft pills and subtle
  fills (Radix `sage3`).
- **Ink (`foreground`, `#1a211e`):** headlines, titles and high-contrast text
  (Radix `sage12`).
- **Muted Text (`muted-foreground`, `#46574f`):** accessible body copy and metadata
  (Radix `sage11`).
- **Hairline Border (`border`, `#d0e1d4`) & Strong Border (`border-strong`,
  `#a7c4b0`):** 1px sage rules, dividers and secondary-outline button strokes.
- **Deep Forest (`.dark`, `#111c18` background / `#182620` card / `#2c4037` border
  / `#eef6f0` ink / `#9eb9ab` muted):** band-level dark surface, featured pricing
  and feature cards, featured comparison column header and CTA banner.

### Named Rules

- **The Raw-Token Rule.** Plain CSS in `app.css` reads `var(--foreground)`, never
  `var(--color-foreground)`, so `.dark` and `dark-palette` invert automatically.
- **The Semantic-Token Rule.** Never use raw Tailwind palette utilities (`bg-green-600`,
  `bg-neutral-200`) or arbitrary hex values (`bg-[#123456]`). Use semantic tokens.

## Typography

Loaded via `next/font/google` in `web/src/ui/fonts.ts` and exposed as `fontVariables`:

- **Display & Section Headings (`--font-heading`):** `Instrument Serif` (`400`,
  normal & italic). `heading-1` / `section-heading-xl` (`44px → 64px`, line-height
  `1.04`, tracking `-0.022em`), `section-heading-lg` (`36px → 45px`, line-height
  `1.08`), `heading-2` (`32px → 40px`), `heading-3` (`28px → 32px`). Italic spans
  (`<em>`) inside headings pick up `--heading-accent` (`#297c3b` light / `#8be09a`
  dark).
- **UI & Body (`--font-sans`):** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`).
  Card headings and `heading-4..6` / `section-heading-md..sm` use `font-semibold`.
  Default copy is `body-3` (`14px → 16px`, `leading-relaxed`).
- **Data & Code (`--font-mono`):** `JetBrains Mono` (`400`, `500`, `600`) with
  `tabular-nums` for aligned numeric labels and metadata.

Keep `web/src/ui/RichText/block-styles.ts` and
`studio/src/sanity/schemaTypes/objects/richText/editor.css` in sync whenever a
block style changes.

## Layout & Sections

- **Container:** Every band uses `<section>` with `py-12 md:py-24` and the
  `section` utility (`max-width: 80rem`, `20px` mobile gutters, `60px` at `≥1024px`).
- **Hero (`product-hero`):** Full-bleed sunlit sky backdrop with a soft luminous
  top contrast scrim, centered `Instrument Serif` display copy, framed dashboard
  image, clamped bottom hill ridge (`--hero-hill-h: clamp(13.5rem, 21.5vw, 19.5rem)`,
  `--hero-dash-tuck: clamp(4.25rem, 6.2vw, 6.5rem)`), and dark bottom forest fade
  for monochrome white logos when a bottom ridge image is present.
- **3-Up Feature Grid:** Equal-height 3-column grid without redundant filter tabs;
  when three cards are present, the center card uses `.dark` as the focal anchor.
- **Pricing Cards:** Subgrid-aligned 3-column tiers; the badged/popular plan renders
  in `.dark` deep forest with a `primary` grass badge and optically aligned
  checkmarks (`items-start` + `mt-0.5`).
- **Comparison Table:** Sticky header row (`top-(--header-height)`); the featured
  column uses `.dark` on its header cell and `bg-card-muted` down the body column,
  with centered/optically aligned checkmark badges (`bg-accent-soft text-primary`).
- **Stats:** Rounded `1px` border lattice (`rounded-lg bg-border gap-px`) with
  `Instrument Serif` figures in `text-primary` and gentle viewport count-up.
- **CTA Banner:** `.dark` deep forest surface over the dark woodland backdrop with
  a smooth left-to-right readability scrim and a full-height stretched right-edge
  product preview card (`items-stretch`, `lg:top-12 bottom-0`).
- **Pretitle Pill (`.pretitle`):** `inline-flex` bordered pill (`bg-card border-border`)
  with a leading `accent-vivid` grass dot.

## Motion & Interactivity

- **Scroll-Only Hero Parallax:** `HeroSection/client.tsx` (loaded via
  `client-lazy.tsx`) drives `--p` (`0..1`) strictly from vertical scroll via
  `requestAnimationFrame`. Never add mouse/pointer parallax.
- **Stat Count-Up:** `Stats/client.tsx` (loaded via `client-lazy.tsx`) animates
  numeric figures once when scrolled into view (`rootMargin: "0px 0px 40px 0px"`).
- **Card & Button Polish:** `.card-interactive` gives a subtle `-2px` lift and soft
  sage-tinted shadow on hover; arrows nudge `2px`; navbar transitions to translucent
  `bg-background/88 backdrop-blur-md` on scroll.
- **Static Product Screens:** Never animate elements inside uploaded product
  screenshots (Sanity serves static JPG/PNGs).
- **Reduced Motion:** All parallax, count-up, blur and transform transitions disable
  cleanly under `prefers-reduced-motion: reduce`.

## Product Imagery

Product screens are HTML mocks rendered in `tools/product-mocks/` on Radix `Sage +
Grass` product tokens (`#297c3b` primary, `#d0e1d4` borders, `#f4f9f5` sidebar) and
placed on three green landscape backdrops (`bg-meadow-light.jpg`, `bg-moss-ridge.jpg`,
`bg-deep-forest.jpg`). Home split screens render cleanly **without** numbered
annotation pins; deep-dive `/features` screens may enable pins when helpful. Sizes:
`1360×1020` for split rows, `2880×1605` for hero and CTA. Run `pnpm mocks:build` to
rebuild the local gallery.

## Do's and Don'ts

### Do:
- **Do** use semantic tokens from `web/src/styles/app.css` and keep light + `.dark`
  scopes balanced.
- **Do** preserve `Instrument Serif` (`font-heading`) for `h1`–`h3` / section
  headings and `Plus Jakarta Sans` (`font-sans`) for body copy and card UI.
- **Do** keep checkmarks optically aligned (`items-start` + `mt-0.5` / `mt-1`) on
  multi-line feature lists and comparison cells.
- **Do** gate every section client script behind `./client-lazy.tsx` and keep
  `pnpm check:client` green.

### Don't:
- **Don't** introduce arbitrary Tailwind values (`[23px]`, `bg-[#123456]`) or raw
  neutral/orange placeholder colors.
- **Don't** add cursor/mouse parallax to the hero or animations inside product
  screenshots.
- **Don't** put numbered annotation pins on Home split-section product mocks or add
  redundant filter pill bars above the 3-up feature cards.
- **Don't** bake outer borders or rounded corners into exported product PNGs.
