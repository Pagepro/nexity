const HEADING_BLOCK_STYLES = new Set([
  "heading-1",
  "heading-2",
  "heading-3",
  "heading-4",
  "heading-5",
  "heading-6",
  "alt-heading-1",
  "alt-heading-2",
  "alt-heading-3",
  "alt-heading-4",
  "alt-heading-5",
  "alt-heading-6",
  "section-heading-xl",
  "section-heading-lg",
  "section-heading-md",
  "section-heading-sm",
]);

/** A block whose style renders a heading tag. Pure: pages use it on the server. */
export const isHeadingBlock = (block: unknown): boolean => {
  if (typeof block !== "object" || block === null || !("style" in block)) return false;

  return typeof block.style === "string" && HEADING_BLOCK_STYLES.has(block.style);
};

/**
 * Flags the first heading block, which `RichText` then renders as the page `<h1>` in
 * that heading's own style. Content without a heading comes back unchanged.
 */
export const markPageHeading = <Blocks extends readonly object[]>(
  blocks: Blocks,
): Blocks => {
  const headingIndex = blocks.findIndex(isHeadingBlock);

  if (headingIndex === -1) return blocks;

  // Cast: the flag is an extra field on one block, the content type stays as it was.
  return blocks.map((block, index) =>
    index === headingIndex ? { ...block, isPageHeading: true } : block,
  ) as unknown as Blocks;
};
