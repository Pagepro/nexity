import { VscOrganization } from "react-icons/vsc";
import { defineField, defineType } from "sanity";

import {
  STRUCTURED_DATA_GROUP,
  structuredDataFields,
} from "../partials/structuredDataFields";

export default defineType({
  name: "industry",
  title: "Industry",
  icon: VscOrganization,
  type: "document",
  groups: [
    { name: "content", title: "Content", default: true },
    { name: "metadata", title: "Metadata" },
    STRUCTURED_DATA_GROUP,
  ],
  fields: [
    defineField({
      name: "summary",
      title: "Summary",
      description:
        "One or two sentences under the page title. Leave figures out: they come from the benchmarks.",
      type: "text",
      rows: 3,
      group: "content",
      validation: (Rule) => Rule.max(200).warning("Keep summaries concise."),
    }),
    defineField({
      name: "body",
      title: "Body",
      description:
        "Commentary under the figures. Insert a Benchmark figure where a sentence needs a number, so it updates with the data.",
      type: "pageRichText",
      group: "content",
    }),
    defineField({
      name: "metadata",
      type: "metadata",
      group: "metadata",
      // A warning, not required(): the title stays optional in the generated types.
      validation: (Rule) =>
        Rule.custom((metadata: { title?: string } | undefined) =>
          metadata?.title
            ? true
            : "Without a title the benchmarks show this industry under its slug.",
        ).warning(),
    }),
    ...structuredDataFields,
  ],
  preview: {
    select: { title: "metadata.title", slug: "metadata.slug.current" },
    prepare: ({ title, slug }) => ({
      title: title || "Industry",
      subtitle: slug ? `/benchmarks/${slug}` : "No slug",
    }),
  },
});
