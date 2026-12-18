import { VscGraph } from "react-icons/vsc";
import { defineArrayMember, defineField, defineType } from "sanity";

import {
  BENCHMARK_REGIONS,
  COMPANY_SIZES,
  LOSS_REASONS,
  QUARTER_PATTERN,
} from "@/consts/benchmarks";

export default defineType({
  name: "benchmark",
  title: "Benchmark",
  icon: VscGraph,
  type: "document",
  fieldsets: [
    { name: "segment", title: "Segment", options: { columns: 2 } },
    { name: "figures", title: "Figures", options: { columns: 2 } },
  ],
  fields: [
    defineField({
      name: "industries",
      title: "Industry",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "industry" }] })],
      validation: (Rule) =>
        Rule.required()
          .length(1)
          .error(
            "A record belongs to exactly one industry, or it is left out of the averages.",
          ),
    }),
    defineField({
      name: "quarter",
      title: "Quarter",
      description:
        "Format 2026-Q3. The site shows only the quarter set in Benchmark edition and the ones before it.",
      type: "string",
      fieldset: "segment",
      validation: (Rule) =>
        Rule.required()
          .regex(QUARTER_PATTERN, { name: "quarter" })
          .error("Write the quarter as 2026-Q3."),
    }),
    defineField({
      name: "companySize",
      title: "Company size",
      description: "Number of employees.",
      type: "string",
      fieldset: "segment",
      options: { list: [...COMPANY_SIZES], layout: "radio" },
      validation: (Rule) =>
        Rule.required().error("The table filters by size, so every record needs one."),
    }),
    defineField({
      name: "region",
      title: "Region",
      type: "string",
      fieldset: "segment",
      options: { list: [...BENCHMARK_REGIONS] },
      validation: (Rule) =>
        Rule.required().error("The table filters by region, so every record needs one."),
    }),
    defineField({
      name: "winRate",
      title: "Win rate (%)",
      type: "number",
      fieldset: "figures",
      validation: (Rule) =>
        Rule.required().min(0).max(100).error("Win rate is a percentage from 0 to 100."),
    }),
    defineField({
      name: "cycleDays",
      title: "Sales cycle (days)",
      description: "Average number of days from first meeting to signature.",
      type: "number",
      fieldset: "figures",
      validation: (Rule) =>
        Rule.required()
          .integer()
          .positive()
          .error("Give the cycle as a whole number of days."),
    }),
    defineField({
      name: "dealValue",
      title: "Average deal value (USD)",
      type: "number",
      fieldset: "figures",
      validation: (Rule) =>
        Rule.required()
          .integer()
          .positive()
          .error("Give the deal value in whole dollars."),
    }),
    defineField({
      name: "stakeholders",
      title: "Decision makers per deal",
      type: "number",
      fieldset: "figures",
      validation: (Rule) =>
        Rule.required().positive().error("Give the average number of decision makers."),
    }),
    defineField({
      name: "lossReason",
      title: "Top loss reason",
      type: "string",
      fieldset: "figures",
      options: { list: [...LOSS_REASONS] },
      validation: (Rule) => Rule.required().error("The table shows the top loss reason."),
    }),
    defineField({
      name: "sampleSize",
      title: "Deals in the sample",
      description: "Industry averages are weighted by this number.",
      type: "number",
      fieldset: "figures",
      validation: (Rule) =>
        Rule.required()
          .integer()
          .positive()
          .error("Without a sample size the record has no weight in the averages."),
    }),
  ],
  orderings: [
    {
      title: "Quarter, newest first",
      name: "quarterDesc",
      by: [{ field: "quarter", direction: "desc" }],
    },
  ],
  preview: {
    select: {
      industry: "industries.0.metadata.title",
      quarter: "quarter",
      companySize: "companySize",
      region: "region",
      cycleDays: "cycleDays",
      winRate: "winRate",
    },
    prepare: ({ industry, quarter, companySize, region, cycleDays, winRate }) => ({
      title: [industry || "No industry", quarter].filter(Boolean).join(", "),
      subtitle: [
        companySize,
        BENCHMARK_REGIONS.find(({ value }) => value === region)?.title,
        cycleDays && `${cycleDays} days`,
        winRate && `${winRate}% won`,
      ]
        .filter(Boolean)
        .join(" · "),
    }),
  },
});
