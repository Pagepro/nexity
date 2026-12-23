import { VscCommentDiscussion } from "react-icons/vsc";
import { defineArrayMember, defineField, defineType } from "sanity";

const promptItemMember = defineArrayMember({
  type: "object",
  name: "chatPromptItem",
  fields: [
    defineField({
      name: "label",
      title: "Chip label",
      type: "string",
      description: "Short label on the chip above the chat bar.",
      validation: (rule) =>
        rule.required().max(64).error("A chip needs a label the visitor can read."),
    }),
    defineField({
      name: "prompt",
      title: "Question sent to the assistant",
      type: "string",
      description: "The full question asked when the visitor clicks the chip.",
      validation: (rule) =>
        rule.required().max(240).error("A chip without a question sends nothing."),
    }),
  ],
  preview: {
    select: { title: "label", subtitle: "prompt" },
  },
});

export default defineType({
  name: "chat-assistant",
  title: "Chat assistant",
  type: "document",
  icon: VscCommentDiscussion,
  groups: [
    { name: "general", title: "General", default: true },
    { name: "prompts", title: "Starter questions" },
    { name: "knowledge", title: "Facts and guardrails" },
    { name: "handoff", title: "Demo handoff" },
  ],
  fields: [
    defineField({
      name: "status",
      type: "string",
      description:
        "The chat also needs AI_GATEWAY_API_KEY on the web app. Without the key it stays hidden.",
      initialValue: "enabled",
      options: {
        list: [
          { title: "Shown on the site", value: "enabled" },
          { title: "Hidden", value: "disabled" },
        ],
        layout: "radio",
      },
      group: "general",
    }),
    defineField({
      name: "title",
      type: "string",
      description: "Name shown in the chat panel and on the minimised button.",
      initialValue: "Ask Meridian",
      validation: (rule) => rule.required().error("The chat panel needs a name."),
      group: "general",
    }),
    defineField({
      name: "subtitle",
      type: "string",
      initialValue: "Answers on plans, integrations and results",
      group: "general",
    }),
    defineField({
      name: "dockPlaceholder",
      title: "Chat bar placeholder",
      type: "string",
      initialValue: "Ask about win/loss, pricing or integrations",
      group: "general",
    }),
    defineField({
      name: "welcomeMessage",
      type: "text",
      rows: 3,
      initialValue:
        "Ask about Meridian's plans, integrations, security or customer results. Pick a question below or describe your team.",
      group: "general",
    }),
    defineField({
      name: "model",
      title: "AI Gateway model",
      type: "string",
      description:
        "Model ID on Vercel AI Gateway. The AI_CHAT_MODEL environment variable overrides it.",
      initialValue: "google/gemini-2.5-flash",
      options: {
        list: [
          { title: "Google Gemini 2.5 Flash", value: "google/gemini-2.5-flash" },
          { title: "Anthropic Claude Haiku 5.5", value: "anthropic/claude-haiku-5.5" },
          { title: "OpenAI GPT-5.4 mini", value: "openai/gpt-5.4-mini" },
        ],
        layout: "radio",
      },
      group: "general",
    }),
    defineField({
      name: "defaultPrompts",
      title: "Default starter questions",
      type: "array",
      of: [promptItemMember],
      description: "Shown on every page that has no set of its own below.",
      validation: (rule) => rule.max(4),
      group: "prompts",
    }),
    defineField({
      name: "routePrompts",
      title: "Starter questions by page",
      type: "array",
      group: "prompts",
      description:
        "A set for a page and everything under it, for example /pricing or /enterprise.",
      of: [
        defineArrayMember({
          type: "object",
          name: "routePromptSet",
          fields: [
            defineField({
              name: "path",
              type: "string",
              description: "A path that starts with a slash, for example /pricing.",
              validation: (rule) =>
                rule
                  .required()
                  .regex(/^\//, { name: "path" })
                  .error("Start the path with a slash, for example /pricing."),
            }),
            defineField({
              name: "prompts",
              title: "Starter questions",
              type: "array",
              of: [promptItemMember],
              validation: (rule) => rule.min(1).max(4),
            }),
          ],
          preview: {
            select: { title: "path", prompts: "prompts" },
            prepare: ({ title, prompts }) => ({
              title: title || "Page",
              subtitle: `${Array.isArray(prompts) ? prompts.length : 0} questions`,
            }),
          },
        }),
      ],
    }),
    defineField({
      name: "systemInstructions",
      title: "Voice and guardrails",
      type: "text",
      rows: 5,
      description:
        "Added to the assistant's instructions: who it is, how it writes, what it must not claim.",
      group: "knowledge",
    }),
    defineField({
      name: "verifiedFacts",
      type: "array",
      group: "knowledge",
      description:
        "Facts the assistant states as written: pricing terms, security, compliance, onboarding. Keep them the same as on the pages.",
      of: [
        defineArrayMember({
          type: "object",
          name: "verifiedFact",
          fields: [
            defineField({
              name: "topic",
              type: "string",
              description: "One keyword: security, trial, onboarding.",
              validation: (rule) =>
                rule.required().error("The assistant finds a fact by its topic."),
            }),
            defineField({
              name: "label",
              title: "Fact title",
              type: "string",
              validation: (rule) =>
                rule.required().error("The title heads the card in the chat."),
            }),
            defineField({
              name: "summary",
              title: "Statement",
              type: "text",
              rows: 3,
              validation: (rule) =>
                rule.required().error("The statement is what the assistant repeats."),
            }),
            defineField({
              name: "highlights",
              type: "array",
              description: "Short badges shown on the card.",
              of: [defineArrayMember({ type: "string" })],
            }),
            defineField({
              name: "sourcePath",
              title: "Page to link",
              type: "string",
              description: "Optional path the card links to, for example /enterprise.",
            }),
          ],
          preview: {
            select: { title: "label", subtitle: "topic" },
          },
        }),
      ],
    }),
    defineField({
      name: "demoHandoffHeading",
      title: "Heading",
      type: "string",
      initialValue: "Book a walkthrough for your team",
      group: "handoff",
    }),
    defineField({
      name: "demoHandoffDescription",
      title: "Description",
      type: "string",
      initialValue:
        "We send a short summary of this chat with your request, so you don't repeat your team size or stack.",
      group: "handoff",
    }),
  ],
  preview: {
    select: { title: "title", status: "status" },
    prepare: ({ title, status }) => ({
      title: title || "Chat assistant",
      subtitle: status === "disabled" ? "Hidden" : "Shown on the site",
    }),
  },
});
