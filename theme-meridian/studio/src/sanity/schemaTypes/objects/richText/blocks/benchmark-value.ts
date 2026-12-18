import { VscGraph } from "react-icons/vsc";
import { defineArrayMember, defineField, defineType } from "sanity";

import { BENCHMARK_METRICS } from "@/consts/benchmarks";

export default defineType({
  name: "benchmarkValue",
  title: "Benchmark figure",
  icon: VscGraph,
  type: "object",
  fields: [
    defineField({
      name: "industries",
      title: "Industry",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "industry" }] })],
      validation: (Rule) =>
        Rule.required().length(1).error("Pick the one industry this figure is about."),
    }),
    defineField({
      name: "metric",
      title: "Figure",
      description: "The average for the active quarter, with its unit, e.g. “68 days”.",
      type: "string",
      options: { list: [...BENCHMARK_METRICS] },
      validation: (Rule) => Rule.required().error("Pick which figure to show."),
    }),
  ],
  preview: {
    select: { industry: "industries.0.metadata.title", metric: "metric" },
    prepare: ({ industry, metric }) => ({
      title: [
        industry || "Industry",
        BENCHMARK_METRICS.find(({ value }) => value === metric)?.title.toLowerCase(),
      ]
        .filter(Boolean)
        .join(": "),
    }),
  },
});
