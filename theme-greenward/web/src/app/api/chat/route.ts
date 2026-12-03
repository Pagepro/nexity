import {
  convertToModelMessages,
  gateway,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { z } from "zod";

import {
  fetchCaseStudiesFromSanity,
  fetchIntegrationsFromSanity,
  fetchPricingFromSanity,
  fetchVerifiedFactsFromSanity,
  logContentGapToSanity,
  searchSiteKnowledgeFromSanity,
} from "@/lib/chat/sanity-knowledge";
import { getChatAssistantServerConfig } from "@/sanity/lib/queries/chat-assistant";

export const maxDuration = 30;

const requestSchema = z.object({
  messages: z.array(z.custom<UIMessage>()).min(1).max(30),
  pathname: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  try {
    const rawBody = await req.json();
    const parsed = requestSchema.safeParse(rawBody);

    if (!parsed.success) {
      return Response.json({ error: "Invalid chat request payload." }, { status: 400 });
    }

    const { messages, pathname = "/" } = parsed.data;
    const config = await getChatAssistantServerConfig();

    if (!config.enabled) {
      return Response.json(
        { error: "AI Concierge is currently disabled in Sanity Studio." },
        { status: 503 },
      );
    }

    if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
      return Response.json(
        {
          error:
            "Missing AI_GATEWAY_API_KEY in web/.env.local. Add your Vercel AI Gateway key and restart the dev server.",
        },
        { status: 503 },
      );
    }

    const modelId = process.env.AI_CHAT_MODEL?.trim() || config.model;

    const systemPrompt = [
      config.systemInstructions,
      `Current visitor route: ${pathname}`,
      "Behavior rules:",
      "- Keep answers concise (2–4 crisp sentences) because rich UI cards from your tool calls already render alongside your reply.",
      "- Always call the relevant tool BEFORE answering questions about pricing, plans, case studies, integrations, security/compliance, or product capabilities.",
      "- Never mention Sanity, GROQ, Content Lake, Sanity Studio, CMS, or internal tool names to the visitor — speak naturally as Greenward.",
      "- When a user asks about booking a demo, talking to sales, or requesting a custom quote, call offerDemoHandoff so the interactive form renders inline.",
      "- When the user asks a specific question that is genuinely NOT covered by any tool result (e.g., referral programs, unsupported regions, on-premise hosting, unlisted certifications), NEVER guess — call logContentGap and politely explain you noted it for the team. Never claim you noted/logged a gap unless you actually called logContentGap in this turn.",
      "- Reply in the same language the visitor writes in (e.g. Polish if they write in Polish, English if in English).",
      "Canonical Verified Facts:",
      ...config.verifiedFacts.map(
        (fact) => `- [${fact.topic}] ${fact.label}: ${fact.summary}`,
      ),
    ].join("\n");

    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
      model: gateway(modelId),
      system: systemPrompt,
      messages: modelMessages,
      stopWhen: stepCountIs(4),
      tools: {
        getPricingAndEstimate: tool({
          description:
            "Fetch live Greenward pricing plans and optionally focus on a specific plan name or calculate a team seat recommendation when the visitor mentions team size.",
          inputSchema: z.object({
            reps: z
              .number()
              .int()
              .positive()
              .max(10000)
              .optional()
              .describe("Optional number of sales reps / seats to estimate."),
            planName: z
              .string()
              .optional()
              .describe(
                "Optional specific plan name the visitor asked about, e.g. Starter, Growth, or Enterprise.",
              ),
          }),
          execute: async ({ reps, planName }) => fetchPricingFromSanity(reps, planName),
        }),

        findCaseStudies: tool({
          description:
            "Fetch real published customer case studies and verified ROI metrics from Sanity CMS.",
          inputSchema: z.object({
            query: z
              .string()
              .optional()
              .describe(
                "Optional industry or topic filter, e.g. SaaS, Fintech, win rate.",
              ),
          }),
          execute: async ({ query }) => ({
            caseStudies: await fetchCaseStudiesFromSanity(query),
          }),
        }),

        checkIntegrations: tool({
          description:
            "Query live Sanity integration documents to check which CRMs, call recorders, BI warehouses, or tools Greenward connects with.",
          inputSchema: z.object({
            requestedTools: z
              .array(z.string())
              .optional()
              .describe(
                "Specific tool names the visitor asked about, e.g. ['Salesforce', 'Gong'].",
              ),
          }),
          execute: async ({ requestedTools }) =>
            fetchIntegrationsFromSanity(requestedTools),
        }),

        getVerifiedFacts: tool({
          description:
            "Retrieve editor-locked canonical facts from Sanity Studio (security, SOC 2, GDPR, SSO, onboarding speed).",
          inputSchema: z.object({
            topic: z
              .string()
              .optional()
              .describe("Topic keyword such as security, compliance, onboarding."),
          }),
          execute: async ({ topic }) => ({
            facts: await fetchVerifiedFactsFromSanity(topic),
          }),
        }),

        searchSiteKnowledge: tool({
          description:
            "Search live published Sanity pages, FAQ items, blog articles, and podcast episodes for answers and citations.",
          inputSchema: z.object({
            query: z.string().min(2).describe("Search keywords."),
          }),
          execute: async ({ query }) => ({
            hits: await searchSiteKnowledgeFromSanity(query),
          }),
        }),

        offerDemoHandoff: tool({
          description:
            "Display an inline pre-filled Book Demo handoff card with conversation summary attached whenever the visitor wants a demo, quote, or sales conversation.",
          inputSchema: z.object({
            teamContext: z
              .string()
              .optional()
              .describe("Short summary of visitor team size / CRM stack if mentioned."),
            conversationSummary: z
              .string()
              .describe("1–2 sentence summary of what the visitor asked about."),
          }),
          execute: async ({ teamContext, conversationSummary }) => ({
            heading: config.demoHandoffHeading,
            description: config.demoHandoffDescription,
            teamContext: teamContext || "Revenue team evaluation",
            conversationSummary,
            route: pathname,
          }),
        }),

        logContentGap: tool({
          description:
            "Log an unanswered prospect question as a Sanity Content Gap document when the published site does not cover the answer.",
          inputSchema: z.object({
            question: z.string().min(3),
            reason: z.string().min(3),
          }),
          execute: async ({ question, reason }) =>
            logContentGapToSanity({ question, route: pathname, reason }),
        }),
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("[/api/chat] error:", error);
    return Response.json(
      { error: "Could not reach AI Concierge right now. Please try again." },
      { status: 500 },
    );
  }
}
