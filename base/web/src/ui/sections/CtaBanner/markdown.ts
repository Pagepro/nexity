import { imageHint, joinBlocks } from "@/lib/markdown/blocks";
import { cleanText } from "@/lib/markdown/escape";
import { ctaList } from "@/lib/markdown/links";
import { portableTextToMarkdown } from "@/lib/markdown/portable-text";
import type { SectionData, SectionMarkdownSerializer } from "@/lib/markdown/sections";

export const ctaBannerToMarkdown: SectionMarkdownSerializer<SectionData<"cta-banner">> = (
  section,
  context,
) =>
  joinBlocks([
    portableTextToMarkdown(section.content, context),
    // The band layout has no product image, so its alt text is not on the page.
    cleanText(section.layout) === "band" ? "" : imageHint(section.image),
    ctaList(section.ctas, context),
  ]);
