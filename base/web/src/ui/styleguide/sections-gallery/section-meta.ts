import type { SectionType } from "./fixtures-registry";

export const SECTION_GROUPS = [
  "Hero",
  "Content",
  "Social proof",
  "Conversion",
  "Listings",
  "Composite",
] as const;

export type SectionGroup = (typeof SECTION_GROUPS)[number];

export interface SectionMeta {
  title: string;
  description: string;
  accepts: string;
  group: SectionGroup;
}

export const SECTION_META: Record<SectionType, SectionMeta> = {
  hero: {
    title: "Hero",
    description:
      "Full-width opening section with headline, supporting copy and CTAs over a background or product image. Use as the first section of a page.",
    accepts: "layout, pretitle, content, ctas, logosTitle, logos, image, productImage",
    group: "Hero",
  },
  content: {
    title: "Content",
    description:
      "Flexible rich-text block with an optional image and CTAs. The general-purpose section for prose and mixed content.",
    accepts: "content, ctas, image, imageLayout",
    group: "Content",
  },
  "feature-block": {
    title: "Feature block",
    description:
      "A single highlighted feature: heading, copy and media side-by-side. Use to spotlight one capability.",
    accepts: "content, image, layout, ctas",
    group: "Content",
  },
  "bento-grid": {
    title: "Bento grid",
    description:
      "Capability overview on a 4-column grid: wide and regular cards, each with an icon, optional stat, title, one-line description and optional link. Use to summarise a product's feature set.",
    accepts:
      "cardStyle, linkStyle, pretitle, content, ctas, cards (size, icon, statLabel, statValue, title, description, link)",
    group: "Content",
  },
  form: {
    title: "Form",
    description:
      "Lead band: heading, copy and a checklist beside a form (name, work email, company, team size, message). Contact type emails sales; gated type also unlocks a Gated resource (thank-you copy and files) in place of the form.",
    accepts:
      "formType, resources (gated-resource ref), pretitle, content, bullets, field labels/placeholders, teamSizeField.choices, submitLabel, successMessage",
    group: "Conversion",
  },
  "trust-badges": {
    title: "Trust badges",
    description:
      "A thin, centred row of icon + label claims (compliance, security, uptime) separated by dividers. Use under a testimonial or near a closing CTA.",
    accepts: "badges (icon, label)",
    group: "Social proof",
  },
  "feature-grid": {
    title: "Feature grid",
    description:
      "Eyebrow, headline and image per item, as a 3-up grid of framed cards or as rows with the text beside the image. Each item is written by hand or picked from a Case study document (title, category, date and image pulled in; links to it). Use for capabilities or case-study highlights.",
    accepts: "layout, pretitle, content, cards[] (card | case-study reference)",
    group: "Content",
  },
  "split-sections": {
    title: "Split sections",
    description:
      "Alternating rows of text and media. Use to walk through a sequence of points with supporting visuals.",
    accepts:
      "rows[] (anchor, eyebrow, badge, content, comparison, bulletsTitle, bullets, insight, ctas, proof, image)",
    group: "Content",
  },
  stats: {
    title: "Stats",
    description:
      "A row of headline numbers with labels. Use to convey scale, results or social proof at a glance.",
    accepts: "layout (grid | band), textAlign, content, stats[] (value, label)",
    group: "Content",
  },
  "text-block": {
    title: "Text block",
    description:
      "A centered block of rich text without media. Use for short statements, intros or section dividers.",
    accepts: "textAlign, content, ctas",
    group: "Content",
  },
  faq: {
    title: "FAQ",
    description:
      "Question/answer pairs as a two-column list or an accordion. Use to address common objections near the bottom of a page.",
    accepts: "layout, pretitle, content, ctas, items[] (question, answer)",
    group: "Content",
  },
  testimonials: {
    title: "Testimonials",
    description:
      "A carousel/grid of customer quotes referenced from reusable testimonial documents. Use for social proof.",
    accepts:
      "layout (carousel | featured), mark, pretitle, content, testimonials[] (references)",
    group: "Social proof",
  },
  "logos-carousel": {
    title: "Logos carousel",
    description:
      "An auto-scrolling strip of customer/partner logos. Use to signal trust with a row of recognizable brands.",
    accepts: "pretitle, logos[] (images)",
    group: "Social proof",
  },
  "cta-banner": {
    title: "CTA banner",
    description:
      "A conversion banner with heading, copy, CTAs and an optional image, as a framed card or a full-width band. Use to drive a single action.",
    accepts: "layout, content, ctas, backgroundImage, image",
    group: "Conversion",
  },
  newsletter: {
    title: "Newsletter",
    description:
      "An email sign-up block with heading, copy and a subscribe form. Use to capture leads.",
    accepts:
      "layout (banner | centered), content, emailPlaceholder, submitLabel, successMessage, ctas, socialProof, backgroundImage",
    group: "Conversion",
  },
  pricing: {
    title: "Pricing",
    description:
      "Pricing tiers with features and CTAs. Use to present plans and drive plan selection.",
    accepts: "pretitle, content, tiers[]",
    group: "Conversion",
  },
  "comparison-table": {
    title: "Comparison table",
    description:
      "A feature-comparison matrix with a sticky plan-header row and grouped feature rows. Use alongside the Pricing cards to detail what each plan includes.",
    accepts:
      "pretitle, content, plans[] (name, logo, price?, cta), groups[] (title?, rows → cells)",
    group: "Conversion",
  },
  "blog-listing": {
    title: "Blog listing",
    description:
      "The interactive grid of blog posts (search + pagination). Pure grid — heading/intro live on the listing page document.",
    accepts: "—  (data-driven grid)",
    group: "Listings",
  },
  "case-studies-listing": {
    title: "Case studies listing",
    description:
      "The interactive grid of case studies with a category filter and featured item. Pure grid — content lives on the listing page document.",
    accepts: "—  (data-driven grid)",
    group: "Listings",
  },
  "shared-section-ref": {
    title: "Shared section",
    description:
      "References one or more reusable shared-section bundles; their inner sections render inline. Edits to a bundle propagate to every reference.",
    accepts: "sharedSections[] (references)",
    group: "Composite",
  },
};
