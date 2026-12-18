import { VscGraphLine } from "react-icons/vsc";
import { defineField, defineType } from "sanity";

import sections from "../fragments/sections";
import {
  STRUCTURED_DATA_GROUP,
  structuredDataFields,
} from "../partials/structuredDataFields";

export default defineType({
  name: "benchmarks-listing-page",
  title: "Benchmarks Page",
  type: "document",
  icon: VscGraphLine,
  groups: [
    { name: "content", default: true },
    { name: "metadata" },
    STRUCTURED_DATA_GROUP,
  ],
  fields: [
    defineField({
      name: "title",
      type: "string",
      group: "content",
      validation: (Rule) => Rule.required().error("The title is the page's H1."),
    }),
    defineField({
      name: "content",
      title: "Content",
      description: "Intro under the title. The industry cards follow it automatically.",
      type: "simpleRichText",
      group: "content",
    }),
    defineField({
      ...sections,
      group: "content",
    }),
    defineField({
      name: "metadata",
      type: "metadata",
      group: "metadata",
      initialValue: { slug: { _type: "slug", current: "benchmarks" } },
    }),
    ...structuredDataFields,
  ],
  preview: {
    select: { title: "title" },
    prepare: ({ title }) => ({ title: title || "Benchmarks", subtitle: "/benchmarks" }),
  },
});
