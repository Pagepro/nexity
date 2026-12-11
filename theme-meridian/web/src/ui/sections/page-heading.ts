import { isHeadingBlock } from "@/ui/RichText/heading-blocks";

interface SectionLike {
  _type: string;
  content?: unknown;
}

/**
 * Position of the Hero whose first heading becomes the page H1: the first Hero that
 * has a heading at all. -1 when there is none, and the page then renders its own H1.
 * By position, not `_key`: a global Hero and a page Hero can share a key.
 */
export const findPageHeadingHeroIndex = (
  sections: readonly (SectionLike | null | undefined)[] | null | undefined,
): number =>
  (sections ?? []).findIndex(
    (section) =>
      section?._type === "hero" &&
      Array.isArray(section.content) &&
      section.content.some(isHeadingBlock),
  );

export const hasPageHeadingHero = (
  sections: readonly (SectionLike | null | undefined)[] | null | undefined,
): boolean => findPageHeadingHeroIndex(sections) !== -1;
