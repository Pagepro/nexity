import { VscCalendar } from "react-icons/vsc";
import { defineField, defineType } from "sanity";

import { QUARTER_PATTERN } from "@/consts/benchmarks";

export default defineType({
  name: "benchmark-edition",
  title: "Benchmark edition",
  icon: VscCalendar,
  type: "document",
  fields: [
    defineField({
      name: "activeQuarter",
      title: "Active quarter",
      description:
        "The quarter the whole site shows, e.g. 2026-Q3. Publishing a new value switches every table, industry page and inline figure at once. Newer quarters already imported stay off the site until then.",
      type: "string",
      validation: (Rule) => [
        Rule.required()
          .regex(QUARTER_PATTERN, { name: "quarter" })
          .error("Write the quarter as 2026-Q3."),
        Rule.custom(async (quarter, context) => {
          if (!quarter) return true;

          const count = await context
            .getClient({ apiVersion: "2026-01-01" })
            .fetch<number>(
              `count(*[_type == "benchmark" && quarter == $quarter && !(_id in path("drafts.**"))])`,
              { quarter },
            );

          return (
            count > 0 ||
            `There are no published benchmarks for ${quarter}, so the tables would be empty.`
          );
        }),
      ],
    }),
    defineField({
      name: "note",
      title: "Note under the tables",
      description: "Where the numbers come from. Shown under every benchmark table.",
      type: "text",
      rows: 2,
      validation: (Rule) =>
        Rule.max(240).warning("Keep the note to one or two sentences."),
    }),
  ],
  preview: {
    select: { activeQuarter: "activeQuarter" },
    prepare: ({ activeQuarter }) => ({
      title: "Benchmark edition",
      subtitle: activeQuarter ? `Site shows ${activeQuarter}` : "No quarter set",
    }),
  },
});
