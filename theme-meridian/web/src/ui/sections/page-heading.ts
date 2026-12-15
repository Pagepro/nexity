import { stegaClean } from "@sanity/client/stega";

import { isHeadingBlock } from "@/ui/RichText/heading-blocks";

interface SectionLike {
  _type: string;
  content?: unknown;
  layout?: unknown;
  [field: string]: unknown;
}

type Sections = readonly (SectionLike | null | undefined)[] | null | undefined;

// A section renders nothing while one of these lists is empty, and these layouts leave the
// section's `content` out. A heading in it then never reaches the page, so such a section
// can't give the page its H1. Change it here when a section gets such a guard or layout.
const REQUIRED_LISTS: Record<string, readonly string[]> = {
  "bento-grid": ["cards"],
  "comparison-table": ["plans", "featureGroups"],
  faq: ["items"],
  "feature-grid": ["cards"],
  "integrations-grid": ["integrations"],
  pricing: ["plans"],
  stats: ["stats"],
  testimonials: ["testimonials"],
};

const LAYOUTS_WITHOUT_CONTENT: Record<string, string> = {
  stats: "band",
  testimonials: "featured",
};

const rendersContent = (section: SectionLike): boolean => {
  const hasRequiredLists = (REQUIRED_LISTS[section._type] ?? []).every((field) => {
    const list = section[field];

    return Array.isArray(list) && list.length > 0;
  });
  const layoutWithoutContent = LAYOUTS_WITHOUT_CONTENT[section._type];

  return (
    hasRequiredLists &&
    (!layoutWithoutContent || stegaClean(section.layout) !== layoutWithoutContent)
  );
};

/**
 * Position of the section whose first heading becomes the page H1: the first one that
 * shows a heading in its `content`. -1 when there is none, and the page then renders its
 * own H1. By position, not `_key`: a global section and a page section can share a key.
 */
export const findPageHeadingSectionIndex = (sections: Sections): number =>
  (sections ?? []).findIndex(
    (section) =>
      !!section &&
      Array.isArray(section.content) &&
      section.content.some(isHeadingBlock) &&
      rendersContent(section),
  );

export const hasPageHeadingSection = (sections: Sections): boolean =>
  findPageHeadingSectionIndex(sections) !== -1;
