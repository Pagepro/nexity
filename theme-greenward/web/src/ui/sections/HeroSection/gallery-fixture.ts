import type { ExtractSectionProps } from "@/types/sections";
import { CDN_BASE, imageFromUrl } from "@/ui/styleguide/sections-gallery/mock-image";

export const heroFixture = {
  _type: "hero",
  _key: "gallery-fixture-hero",
  layout: "product-hero",
  pretitle: "Revenue intelligence · Trusted by 2,400+ revenue teams",
  logosTitle: "Trusted by 2,400+ revenue teams:",
  logos: [
    {
      _key: "logo1",
      ...imageFromUrl(
        `${CDN_BASE}/9c6ae20bfee3649f306d6efc7d601825d8458bd2-124x24.svg`,
        "Nanodea",
      ),
    },
    {
      _key: "logo2",
      ...imageFromUrl(
        `${CDN_BASE}/d40e7810f0cfcf49fbb16f8f9e4e3bd0aaa7cf6a-119x24.svg`,
        "Orionbo",
      ),
    },
    {
      _key: "logo3",
      ...imageFromUrl(
        `${CDN_BASE}/672a5f6ca8d7531983c80e503e7b63d2c7e114d7-83x26.svg`,
        "Revahub",
      ),
    },
    {
      _key: "logo4",
      ...imageFromUrl(
        `${CDN_BASE}/fc0cf370efdb788a7e44e278233b331e33130d5c-133x24.svg`,
        "Starlight",
      ),
    },
    {
      _key: "logo5",
      ...imageFromUrl(
        `${CDN_BASE}/5a030567c5179d94b39cbae265f8540e8a65bde5-114x26.svg`,
        "Buzzsnap",
      ),
    },
    {
      _key: "logo6",
      ...imageFromUrl(
        `${CDN_BASE}/2ffe9666142048add2ea7455e0af537fab43c943-119x23.svg`,
        "Dashstar",
      ),
    },
    {
      _key: "logo7",
      ...imageFromUrl(
        `${CDN_BASE}/c3052eb115240b6b741cbaaa14d91ca0fd9c4c73-79x24.svg`,
        "Editly",
      ),
    },
    {
      _key: "logo8",
      ...imageFromUrl(
        `${CDN_BASE}/edcb855c5bbc88f5e25d1a812b98f23fa961dcf8-90x24.svg`,
        "Geoaura",
      ),
    },
  ],
  content: [
    {
      _type: "block",
      _key: "heading",
      style: "section-heading-lg",
      children: [
        {
          _type: "span",
          _key: "heading-span",
          text: "Stop guessing why you lose deals",
          marks: [],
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
          text: "Greenward shows you which content moves pipeline and what's killing it so you can win more deals in the future.",
          marks: [],
        },
      ],
    },
  ],
  ctas: [
    {
      variant: "primary",
      buttonIcon: {
        _type: "buttonIcon",
        withIcon: true,
        icon: "utility-arrow-long",
        iconPlacement: "right",
      },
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
  image: {
    ...imageFromUrl(
      `${CDN_BASE}/89ed3722f05bb7a67817169872271f36f8a18b0b-1600x893.jpg`,
      "",
    ),
    lqip: null,
  },
  productImage: imageFromUrl(
    `${CDN_BASE}/b6636b763ef635501b76d0183a4d5fa7ae35910d-2560x1426.png`,
    "Product dashboard",
  ),
  bottomImage: imageFromUrl(
    `${CDN_BASE}/16f541266be8d70fcb89d44d38ea458f4bbbb936-1376x307.png`,
    "",
  ),
} satisfies ExtractSectionProps<"hero">;
