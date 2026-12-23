import { VscQuestion } from "react-icons/vsc";
import { defineField, defineType } from "sanity";

export default defineType({
  name: "chat-gap",
  title: "Unanswered question",
  description:
    "A visitor question the site could not answer. Kept as a draft (Publish is off), so an anonymous API query can never read it.",
  type: "document",
  icon: VscQuestion,
  fields: [
    defineField({
      name: "question",
      title: "Visitor question",
      type: "string",
      description: "Emails, phone numbers and tokens are removed before it is saved.",
      validation: (rule) => rule.required().error("The question is the whole record."),
    }),
    defineField({
      name: "route",
      title: "Page it was asked on",
      type: "string",
    }),
    defineField({
      name: "reason",
      title: "Why the assistant could not answer",
      type: "text",
      rows: 2,
    }),
    defineField({
      name: "status",
      type: "string",
      initialValue: "new",
      options: {
        list: [
          { title: "New", value: "new" },
          { title: "Content in progress", value: "in-review" },
          { title: "Covered on the site", value: "resolved" },
        ],
        layout: "radio",
      },
    }),
    defineField({
      name: "askedAt",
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
