import { VscQuestion } from "react-icons/vsc";
import { defineField, defineType } from "sanity";

export default defineType({
  name: "chat-gap",
  title: "Content Gap",
  description:
    "Stored strictly as private drafts (Publish is disabled) so visitor questions are never readable through anonymous API queries.",
  type: "document",
  icon: VscQuestion,
  fields: [
    defineField({
      name: "question",
      title: "Visitor question",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "route",
      title: "Page route",
      type: "string",
    }),
    defineField({
      name: "reason",
      title: "Why it was flagged",
      type: "text",
      rows: 2,
    }),
    defineField({
      name: "status",
      title: "Editorial status",
      type: "string",
      initialValue: "new",
      options: {
        list: [
          { title: "New gap", value: "new" },
          { title: "Drafting content", value: "in-review" },
          { title: "Covered on site", value: "resolved" },
        ],
      },
    }),
    defineField({
      name: "askedAt",
      title: "Asked at",
      type: "datetime",
    }),
  ],
  orderings: [
    {
      title: "Newest first",
      name: "askedAtDesc",
      by: [{ field: "askedAt", direction: "desc" }],
    },
  ],
  preview: {
    select: { title: "question", route: "route", status: "status" },
    prepare: ({ title, route, status }) => ({
      title: title || "Unanswered question",
      subtitle: `${status || "new"} · ${route || "/"}`,
    }),
  },
});
