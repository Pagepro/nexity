import type { ExtractSectionProps } from "@/types/sections";

// The rows are not here: the component reads the Benchmark records of the active quarter.
export const benchmarkTableFixture = {
  _type: "benchmark-table",
  _key: "gallery-fixture-benchmark-table",
  pretitle: "Benchmarks",
  content: [
    {
      _type: "block",
      _key: "heading",
      style: "section-heading-lg",
      children: [
        {
          _type: "span",
          _key: "heading-span",
          text: "Find the deals that look like yours",
          marks: [],
        },
      ],
    },
    {
      _type: "block",
      _key: "description",
      style: "body-3",
      children: [
        {
          _type: "span",
          _key: "description-span",
          text: "Filter by industry, size and region. Sort by any column.",
          marks: [],
        },
      ],
    },
  ],
  industries: null,
  perPage: 8,
} satisfies ExtractSectionProps<"benchmark-table">;
