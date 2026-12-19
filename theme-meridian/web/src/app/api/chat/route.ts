import {
  convertToModelMessages,
  gateway,
  isToolUIPart,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { z } from "zod";

import { passwordChallenge } from "@/lib/authentication";
import { isBotRequest } from "@/lib/bot-check";
import { isChatConfigured } from "@/lib/chat/is-configured";
import {
  filterVerifiedFacts,
  getCaseStudies,
  getIndustryBenchmarks,
  getIntegrations,
  getPricing,
  logContentGap,
  searchSite,
} from "@/lib/chat/knowledge";
import { CHAT_LIMITS } from "@/lib/chat/limits";
import { collectSourcePaths } from "@/lib/chat/sources";
import type { ChatToolName } from "@/lib/chat/types";
import { BASE_URL } from "@/lib/env";
import { loadMarkdown } from "@/lib/markdown/load-markdown";
import { getChatAssistantServerConfig } from "@/sanity/lib/queries/chat-assistant";

export const maxDuration = 30;

const requestSchema = z.object({
  messages: z.array(z.custom<UIMessage>()).min(1).max(CHAT_LIMITS.messages),
  pathname: z.string().startsWith("/").max(CHAT_LIMITS.pathname).optional(),
  // The heading of the section in the middle of the visitor's screen.
  section: z.string().max(CHAT_LIMITS.section).optional(),
});

const FOLLOW_UPS_TOOL: ChatToolName = "suggestFollowUps";

const BEHAVIOR_RULES = [
  "Rules:",
  "- Answer in two to four short sentences. A card with the details renders next to your reply for every tool you call, so do not repeat its list.",
  "- Plain text only: no headings, no lists, no links, no tables. Bold with **two asterisks** at most once per reply.",
  "- Call the matching tool BEFORE you answer anything about pricing, plans, seats, customers, results, integrations, industry benchmarks, security, compliance or what the product does.",
  "- Never mention a CMS, a database, a query language or a tool name. You speak as Meridian.",
  "- When the visitor wants a demo, a quote or a sales conversation, call offerDemoHandoff. It only shows a form: nothing is sent until the visitor submits it. Ask them to enter their work email in the form below. Never say a request was sent, and do not describe what happens after the form is submitted: no invite, no call, no response time.",
  "- When no tool result and no verified fact answers the question, do not guess. Call logContentGap and say plainly that the site does not cover it. Never say a question was passed on unless you called logContentGap in this turn.",
  "- A message that starts with a line beginning with '>' quotes text the visitor selected on the page. Explain that text in the context of the page; do not repeat the quote.",
  "- You may answer what a section of the current page says from the page content below. Prices, plans, integrations, customers, benchmarks and security still go through their tool.",
  "- When the visitor asks for a summary, a recap or something to forward to their team, call summariseForTeam and reply with one sentence.",
  "- With every answer, call suggestFollowUps in the same step as your text. Skip it after offerDemoHandoff and summariseForTeam.",
  "- Reply in the language the visitor writes in.",
];

// The loop ends once the answer is written and the follow-up questions are the only call
// left in the step: another round would only repeat the answer.
const hasAnswerWithFollowUps = ({
  steps,
}: {
  steps: readonly { text: string; toolCalls: readonly { toolName: string }[] }[];
}) => {
  const calls = steps.at(-1)?.toolCalls ?? [];

  return (
    calls.length > 0 &&
    calls.every((call) => call.toolName === FOLLOW_UPS_TOOL) &&
    steps.some((step) => step.text.trim().length > 0)
  );
};

const pageContentFor = async (pathname: string): Promise<string> => {
  try {
    const page = await loadMarkdown(pathname);

    return page?.markdown.slice(0, CHAT_LIMITS.pageCharacters) ?? "";
  } catch (error) {
    console.error("Chat page content read failed:", error);

    return "";
  }
};

const toolOutputsOf = (messages: UIMessage[]): unknown[] =>
  messages.flatMap((message) =>
    message.parts
      .filter((part) => isToolUIPart(part))
      .filter((part) => part.state === "output-available")
      .map((part) => part.output),
  );

const errorResponse = (error: string, status: number) =>
  Response.json({ error }, { status });

export async function POST(request: Request) {
  const challenge = passwordChallenge(request);
  if (challenge) return challenge;

  if (!isChatConfigured()) return errorResponse("The chat is not set up.", 503);

  const body = await request.text();
  if (body.length > CHAT_LIMITS.requestCharacters) {
    return errorResponse("This conversation is too long. Start a new one.", 413);
  }

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return errorResponse("Invalid chat request.", 400);
  }

  const parsed = requestSchema.safeParse(json);
  if (!parsed.success) return errorResponse("Invalid chat request.", 400);

  if (await isBotRequest()) return errorResponse("Request blocked.", 403);

  const { messages, pathname = "/", section } = parsed.data;
  const config = await getChatAssistantServerConfig();

  if (!config.isEnabled) return errorResponse("The chat is switched off.", 503);

  const pageContent = await pageContentFor(pathname);

  try {
    const result = streamText({
      model: gateway(process.env.AI_CHAT_MODEL?.trim() || config.model),
      system: [
        config.systemInstructions,
        `The visitor is on this page of the site: ${pathname}`,
        section ? `The section on their screen is titled: ${section}` : "",
        ...BEHAVIOR_RULES,
        "Verified facts:",
        ...config.verifiedFacts.map(
          (fact) => `- [${fact.topic}] ${fact.label}: ${fact.summary}`,
        ),
        pageContent ? `Content of the page the visitor is on:\n${pageContent}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      messages: await convertToModelMessages(messages),
      stopWhen: [stepCountIs(CHAT_LIMITS.steps), hasAnswerWithFollowUps],
      tools: {
        getPricingAndEstimate: tool({
          description:
            "Get the current plans and prices. Call it once per answer: it always returns every plan. Pass the team size to get the plan that fits it, or a plan name to focus on one plan. Pass neither to compare the plans.",
          inputSchema: z.object({
            seats: z
              .number()
              .int()
              .positive()
              .max(CHAT_LIMITS.seats)
              .optional()
              .describe("Team size in seats, when the visitor gave one."),
            planName: z
              .string()
              .optional()
              .describe("A plan the visitor named: Starter, Growth or Enterprise."),
          }),
          execute: async ({ seats, planName }) => getPricing(seats, planName),
        }),

        findCaseStudies: tool({
          description:
            "Get published customer case studies with their result metrics, best match first. The card shows the first one: describe that one.",
          inputSchema: z.object({
            query: z
              .string()
              .optional()
              .describe("Industry or topic to prefer: SaaS, fintech, win rate."),
          }),
          execute: async ({ query }) => ({ caseStudies: await getCaseStudies(query) }),
        }),

        checkIntegrations: tool({
          description:
            "Check which tools Meridian connects to: CRMs, call recorders, messaging, BI and warehouses.",
          inputSchema: z.object({
            requestedTools: z
              .array(z.string())
              .optional()
              .describe(
                "Tool names the visitor asked about, e.g. ['Salesforce', 'Gong'].",
              ),
          }),
          execute: async ({ requestedTools }) => getIntegrations(requestedTools),
        }),

        getIndustryBenchmarks: tool({
          description:
            "Get the sales benchmarks by industry for the current quarter: days to close a deal, win rate, deal value and stakeholders, with the change in a year. Pass the industry the visitor named to focus on it. Pass none to compare all industries.",
          inputSchema: z.object({
            industry: z
              .string()
              .optional()
              .describe("An industry the visitor named: fintech, education, SaaS."),
          }),
          execute: async ({ industry }) => getIndustryBenchmarks(industry),
        }),

        getVerifiedFacts: tool({
          description:
            "Get the verified facts on security, compliance, the free trial and onboarding time.",
          inputSchema: z.object({
            topic: z
              .string()
              .optional()
              .describe("One keyword: security, compliance, trial, onboarding."),
          }),
          execute: async ({ topic }) => ({
            facts: filterVerifiedFacts(config.verifiedFacts, topic),
          }),
        }),

        searchSiteKnowledge: tool({
          description:
            "Search the published pages, FAQ, blog posts and podcast episodes. Use it for product questions the other tools do not cover.",
          inputSchema: z.object({
            query: z.string().min(2).describe("Keywords, in English."),
          }),
          execute: async ({ query }) => ({ hits: await searchSite(query) }),
        }),

        offerDemoHandoff: tool({
          description:
            "Show the demo request form with a summary of this conversation attached. Nothing is sent until the visitor submits the form.",
          inputSchema: z.object({
            teamContext: z
              .string()
              .optional()
              .describe("Team size and stack, if the visitor mentioned them."),
            conversationSummary: z
              .string()
              .describe("One or two sentences on what the visitor asked about."),
          }),
          execute: async ({ teamContext, conversationSummary }) => ({
            heading: config.demoHandoffHeading,
            description: config.demoHandoffDescription,
            teamContext: teamContext?.trim() || "",
            conversationSummary,
            route: pathname,
          }),
        }),

        logContentGap: tool({
          description:
            "Record a question the published site does not answer, so the team can cover it.",
          inputSchema: z.object({
            question: z.string().min(3),
            reason: z.string().min(3),
          }),
          execute: async ({ question, reason }) =>
            logContentGap({ question, route: pathname, reason }),
        }),

        suggestFollowUps: tool({
          description:
            "Offer up to three questions the visitor is likely to ask next. Each must be about plans, prices, integrations, security, onboarding, a customer result or the current page, and not yet answered in this conversation, written as the visitor would ask it, in the visitor's language, under 60 characters.",
          inputSchema: z.object({
            questions: z
              .array(z.string().min(3).max(CHAT_LIMITS.followUpCharacters))
              .min(1)
              .max(CHAT_LIMITS.followUps),
          }),
          execute: async ({ questions }) => ({ questions }),
        }),

        summariseForTeam: tool({
          description:
            "Build a summary of this conversation that the visitor can forward to their team. Use only what your tools returned earlier in this conversation and the verified facts. Include what does not fit as well: a tool that does not connect, a limit the team would hit. Leave out anything that was not discussed.",
          inputSchema: z.object({
            title: z
              .string()
              .max(CHAT_LIMITS.section)
              .describe("E.g. 'Meridian for an 8-seat RevOps team'."),
            points: z
              .array(
                z.object({
                  label: z.string().max(40).describe("E.g. Plan, Price, Integrations."),
                  value: z.string().max(CHAT_LIMITS.summaryValue),
                }),
              )
              .min(2)
              .max(CHAT_LIMITS.summaryPoints),
            openQuestions: z
              .array(z.string().max(CHAT_LIMITS.summaryValue))
              .max(4)
              .describe(
                "Questions the site could not answer. Empty when there are none.",
              ),
            nextStep: z
              .string()
              .max(CHAT_LIMITS.summaryValue)
              .optional()
              .describe("What the team should do next, e.g. start the 14-day trial."),
          }),
          execute: async ({ title, points, openQuestions, nextStep }) => ({
            title,
            points,
            openQuestions,
            nextStep: nextStep?.trim() || "",
            sourcePaths: collectSourcePaths(toolOutputsOf(messages)),
            siteUrl: BASE_URL,
            createdOn: new Date().toISOString().slice(0, 10),
          }),
        }),
      } satisfies Record<ChatToolName, unknown>,
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("Chat request failed:", error);

    return errorResponse("The chat is not available right now. Try again.", 500);
  }
}
