// Raw strings, not cn(): tailwind-merge would drop the `text-NN` size next to `text-foreground`.
// Section titles use SECTION_HEADING_STYLES (section-heading-lg), not heading-2.
export const HEADING_STYLES = {
  "heading-1":
    "font-heading text-44 md:text-64 font-normal leading-[1.04] tracking-[-0.022em] text-foreground",
  "heading-2":
    "font-heading text-32 md:text-40 font-normal leading-[1.08] tracking-[-0.022em] text-foreground",
  "heading-3":
    "font-heading text-28 md:text-32 font-normal leading-[1.12] tracking-[-0.018em] text-foreground",
  "heading-4":
    "font-sans text-22 md:text-24 font-semibold leading-snug tracking-tight text-foreground",
  "heading-5":
    "font-sans text-18 md:text-20 font-semibold leading-snug tracking-tight text-foreground",
  "heading-6": "font-sans text-16 md:text-18 font-semibold leading-snug text-foreground",
} as const;

export const SECTION_HEADING_STYLES = {
  "section-heading-xl":
    "font-heading text-44 md:text-64 font-normal leading-[1.04] tracking-[-0.022em] text-foreground",
  "section-heading-lg":
    "font-heading text-36 md:text-45 font-normal leading-[1.08] tracking-[-0.022em] text-foreground",
  "section-heading-md":
    "font-sans text-22 md:text-24 font-semibold leading-snug tracking-tight text-foreground",
  "section-heading-sm":
    "font-sans text-18 md:text-20 font-semibold leading-snug tracking-tight text-foreground",
} as const;

export const BODY_STYLES = {
  "body-1": "text-16 md:text-18 leading-relaxed",
  "body-2": "text-16 leading-relaxed",
  "body-3": "text-14 md:text-16 leading-relaxed",
  "body-4": "text-12 md:text-14 leading-normal",
  "body-5": "text-12 leading-normal",
} as const;
