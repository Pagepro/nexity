import { VscTable } from "react-icons/vsc";
import { defineArrayMember, defineField, defineType } from "sanity";

import { getPlainText } from "@/sanity/lib/utils";

export default defineType({
  name: "benchmark-table",
  title: "Benchmark table",
  icon: VscTable,
  type: "object",
  groups: [{ name: "content", default: true }, { name: "options" }],
  fields: [
    defineField({
      name: "options",
      title: "Section options",
      type: "section-options",
      group: "options",
    }),
    defineField({
      name: "pretitle",
      title: "Tagline",
      description: "Small uppercase label above the heading (e.g. “Benchmarks”).",
      type: "string",
      group: "content",
    }),
    defineField({
      name: "content",
      title: "Content",
      description:
        "Section heading and supporting copy. Use the section-heading-lg block style for the heading.",
      type: "simpleRichText",
      group: "content",
    }),
    defineField({
      name: "industries",
      title: "Industries",
      description:
        "Leave empty to show every industry. The rows come from the Benchmark records of the active quarter.",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "industry" }] })],
      validation: (Rule) => Rule.unique(),
      group: "content",
    }),
    defineField({
      name: "perPage",
      title: "Rows shown first",
      description: "The rest open with “Show more”. Default 15.",
      type: "number",
      initialValue: 15,
      validation: (Rule) => Rule.min(5).max(60).integer(),
      group: "options",
    }),
  ],
  preview: {
    select: { content: "content", industries: "industries" },
    prepare: ({ content, industries }) => ({
      title: getPlainText(content) || "Benchmark table",
      subtitle: industries?.length
        ? `Benchmark table, ${industries.length} selected`
        : "Benchmark table, all industries",
    }),
  },
});
