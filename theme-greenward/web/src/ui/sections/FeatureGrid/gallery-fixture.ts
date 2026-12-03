import type { ExtractSectionProps } from "@/types/sections";
import { CDN_BASE, imageFromUrl } from "@/ui/styleguide/sections-gallery/mock-image";

export const featureGridFixture = {
  _type: "feature-grid",
  _key: "gallery-fixture-feature-grid",
  pretitle: "Features",
  content: [
    {
      _type: "block",
      _key: "title",
      style: "section-heading-lg",
      children: [
        {
          _type: "span",
          _key: "titleSpan",
          text: "Why teams choose ",
          marks: [],
        },
        {
          _type: "span",
          _key: "titleSpanEm",
          text: "Greenward",
          marks: ["em"],
        },
      ],
    },
  ],
  cards: [
    {
      _key: "card1",
      _type: "card",
      eyebrow: "Win/loss intelligence",
      title: "Know the real reason deals close or stall — not what reps report",
      image: imageFromUrl(
        `${CDN_BASE}/c495adf1482fd579ccfb8a29741ecb1aa436d849-1024x768.png`,
        "Intelligence feed showing deal activity",
      ),
      link: null,
    },
    {
      _key: "card2",
      _type: "card",
      eyebrow: "Content attribution",
      title: "See which assets influence pipeline, by stage, persona, and deal size",
      image: imageFromUrl(
        `${CDN_BASE}/4a783488a8b3afdcd06ee424334ef9f5851f7597-1024x768.png`,
        "Content attribution table",
      ),
      link: null,
    },
    {
      _key: "card3",
      _type: "card",
      eyebrow: "Deal risk signals",
      title: "Catch at-risk opportunities before they go quiet.",
      image: imageFromUrl(
        `${CDN_BASE}/028cbdfea09d6b899cefc767a55d392db4bae56b-1024x768.png`,
        "At-risk deals list",
      ),
      link: null,
    },
  ],
} satisfies ExtractSectionProps<"feature-grid">;
