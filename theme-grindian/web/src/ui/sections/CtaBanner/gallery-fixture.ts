import type { ExtractSectionProps } from "@/types/sections";
import { CDN_BASE, imageFromUrl } from "@/ui/styleguide/sections-gallery/mock-image";

export const ctaBannerFixture = {
  _type: "cta-banner",
  _key: "gallery-fixture-cta-banner",
  content: [
    {
      _type: "block",
      _key: "heading",
      style: "section-heading-lg",
      children: [
        {
          _type: "span",
          _key: "heading-span",
          text: "See Greenward on ",
          marks: [],
        },
        {
          _type: "span",
          _key: "heading-span-em",
          text: "your own pipeline.",
          marks: ["em"],
        },
      ],
    },
    {
      _type: "block",
      _key: "body",
      style: "body-3",
      children: [
        {
          _type: "span",
          _key: "body-span",
          text: "Connect your CRM and get your first win/loss report in under 24 hours.",
          marks: [],
        },
      ],
    },
  ],
  ctas: [
    {
      variant: "primary",
      buttonIcon: null,
      link: {
        _type: "link",
        type: "external",
        external: "https://example.com",
        internalPath: null,
        internal: null,
        file: null,
        params: null,
        label: "Start free trial",
      },
    },
    {
      variant: "ghost",
      buttonIcon: null,
      link: {
        _type: "link",
        type: "external",
        external: "https://example.com",
        internalPath: null,
        internal: null,
        file: null,
        params: null,
        label: "Book free demo",
      },
    },
  ],
  backgroundImage: imageFromUrl(
    `${CDN_BASE}/0fea1c089425b17e5f151f1e79a9eb35944aa684-1600x893.jpg`,
    "",
  ),
  image: imageFromUrl(
    `${CDN_BASE}/cd2aaf1e0192515a8c5cdafea99e503b12f7ee3a-1120x800.png`,
    "Greenward revenue overview dashboard",
  ),
} satisfies ExtractSectionProps<"cta-banner">;
