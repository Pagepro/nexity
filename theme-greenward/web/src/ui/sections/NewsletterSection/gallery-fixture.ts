import type { ExtractSectionProps } from "@/types/sections";
import { CDN_BASE, imageFromUrl } from "@/ui/styleguide/sections-gallery/mock-image";

export const newsletterFixture = {
  _type: "newsletter",
  layout: "banner",
  successMessage: null,
  ctas: null,
  _key: "gallery-fixture-newsletter",
  content: [
    {
      _type: "block",
      _key: "heading",
      style: "section-heading-lg",
      markDefs: [
        {
          _type: "simplerColor",
          _key: "muted-color",
          label: "Custom",
          value: "#46574f",
        },
      ],
      children: [
        {
          _type: "span",
          _key: "heading-span",
          text: "Revenue intelligence. ",
          marks: [],
        },
        {
          _type: "span",
          _key: "heading-span-muted",
          text: "Once a week.",
          marks: ["muted-color"],
        },
      ],
    },
    {
      _type: "block",
      _key: "body",
      style: "normal",
      markDefs: [],
      children: [
        {
          _type: "span",
          _key: "body-span",
          text: "The Greenward newsletter. Practical insights on win/loss, content strategy, and pipeline — every Thursday. No fluff.",
          marks: [],
        },
      ],
    },
  ],
  emailPlaceholder: "your@email.com",
  submitLabel: "Start free trial",
  socialProof: [
    {
      _type: "block",
      _key: "social-proof",
      style: "body-5",
      markDefs: [],
      children: [
        {
          _type: "span",
          _key: "social-proof-span",
          text: "Read by 4,200+ sales and marketing leaders.\nYou can unsubscribe anytime.",
          marks: [],
        },
      ],
    },
  ],
  backgroundImage: imageFromUrl(
    `${CDN_BASE}/2e66c3c91d348255c38c5ba42613bee9b2ffc7e3-1600x1194.jpg`,
    "",
  ),
} satisfies ExtractSectionProps<"newsletter">;
