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
      description: "Short button label shown on the floating prompt dock.",
      validation: (Rule) => Rule.required().max(64),
    }),
    defineField({
      name: "prompt",
      title: "Full prompt sent to AI",
      type: "string",
      description: "Full question submitted when the visitor clicks this chip.",
      validation: (Rule) => Rule.required().max(240),
    }),
  ],
  preview: {
    select: { title: "label", subtitle: "prompt" },
  },
});

export default defineType({
  name: "chat-assistant",
  title: "AI Concierge",
  type: "document",
  icon: VscCommentDiscussion,
  groups: [
    { name: "general", title: "General & UI", default: true },
    { name: "prompts", title: "Prompts by Route" },
    { name: "knowledge", title: "Verified Facts & Guardrails" },
  ],
  fields: [
    defineField({
      name: "enabled",
      title: "Enable AI Concierge on site",
      type: "boolean",
      initialValue: true,
      group: "general",
    }),
    defineField({
      name: "title",
      title: "Assistant title",
      type: "string",
      initialValue: "Greenward Concierge",
      validation: (Rule) => Rule.required(),
      group: "general",
    }),
    defineField({
      name: "subtitle",
      title: "Assistant subtitle",
      type: "string",
      initialValue: "Instant answers on pricing, stack & ROI",
      group: "general",
    }),
    defineField({
      name: "dockPlaceholder",
      title: "Floating dock placeholder",
      type: "string",
      initialValue: "Ask Greenward about win/loss, pricing, or integrations...",
      group: "general",
    }),
    defineField({
      name: "welcomeMessage",
      title: "Welcome message",
      type: "text",
      rows: 3,
      initialValue:
        "Hi — ask me anything about Greenward's plans, integrations, security, or customer results. Pick a prompt below or ask about your team.",
      group: "general",
    }),
    defineField({
      name: "model",
      title: "AI Gateway model",
      type: "string",
      description:
        "Model ID routed through Vercel AI Gateway (overridable via AI_CHAT_MODEL env).",
      initialValue: "google/gemini-2.5-flash",
      options: {
        list: [
          {
            title: "Google Gemini 2.5 Flash (Fast, recommended)",
            value: "google/gemini-2.5-flash",
          },
          { title: "OpenAI GPT-4.1 Mini", value: "openai/gpt-4.1-mini" },
          { title: "Anthropic Claude Haiku 4.5", value: "anthropic/claude-haiku-4-5" },
          { title: "OpenAI GPT-4o Mini", value: "openai/gpt-4o-mini" },
        ],
      },
      group: "general",
    }),
    defineField({
      name: "defaultPrompts",
      title: "Default starter prompts",
      type: "array",
      of: [promptItemMember],
      description: "Shown when no route-specific prompt set matches the current URL.",
      group: "prompts",
    }),
    defineField({
      name: "routePrompts",
      title: "Route-specific starter prompts",
      type: "array",
      group: "prompts",
      description:
        "Tailor floating dock chips to high-intent pages like /, /pricing, /features, /enterprise.",
      of: [
        defineArrayMember({
          type: "object",
          name: "routePromptSet",
          fields: [
            defineField({
              name: "path",
              title: "Route path",
              type: "string",
              description:
                "Exact route or prefix, e.g. /, /pricing, /features, /enterprise.",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "prompts",
              title: "Starter prompts",
              type: "array",
              of: [promptItemMember],
              validation: (Rule) => Rule.min(1).max(4),
            }),
          ],
          preview: {
            select: { title: "path", prompts: "prompts" },
            prepare: ({ title, prompts }) => ({
              title: title || "Route",
              subtitle: `${Array.isArray(prompts) ? prompts.length : 0} prompts`,
            }),
          },
        }),
      ],
    }),
    defineField({
      name: "systemInstructions",
      title: "System tone & guardrails",
      type: "text",
      rows: 5,
      description:
        "Editorial voice and strict grounding rules injected into the system prompt.",
      group: "knowledge",
    }),
    defineField({
      name: "verifiedFacts",
      title: "Verified Canonical Facts (No-Hallucination Overrides)",
      type: "array",
      group: "knowledge",
      description:
        "Canonical pricing, security, compliance, and onboarding truths locked by editors. The AI cites these verbatim.",
      of: [
        defineArrayMember({
          type: "object",
          name: "verifiedFact",
          fields: [
            defineField({
              name: "topic",
              title: "Topic key",
              type: "string",
              description:
                "Short keyword, e.g. security, pricing, onboarding, compliance.",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "label",
              title: "Fact title",
              type: "string",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "summary",
              title: "Canonical statement",
              type: "text",
              rows: 3,
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "highlights",
              title: "Key badges / highlights",
              type: "array",
              of: [{ type: "string" }],
            }),
            defineField({
              name: "sourcePath",
              title: "Reference path",
              type: "string",
              description:
                "Optional internal route to cite, e.g. /enterprise or /pricing.",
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
      title: "Demo handoff card heading",
      type: "string",
      initialValue: "Book a tailored walkthrough",
      group: "knowledge",
    }),
    defineField({
      name: "demoHandoffDescription",
      title: "Demo handoff card description",
      type: "string",
      initialValue:
        "We'll attach this conversation summary so you never repeat your team size or CRM stack.",
      group: "knowledge",
    }),
  ],
  preview: {
    select: { title: "title", enabled: "enabled" },
    prepare: ({ title, enabled }) => ({
      title: title || "AI Concierge",
      subtitle: enabled === false ? "Disabled" : "Live on site",
    }),
  },
});
