import type { ChatToolName } from "@/lib/chat/types";

export const TOOL_LOADING_LABELS: Record<ChatToolName, string> = {
  getPricingAndEstimate: "Checking plans and prices",
  findCaseStudies: "Finding customer results",
  checkIntegrations: "Checking integrations",
  getIndustryBenchmarks: "Checking the benchmarks",
  getVerifiedFacts: "Checking the details",
  searchSiteKnowledge: "Searching the site",
  offerDemoHandoff: "Preparing your request",
  logContentGap: "Noting your question",
  suggestFollowUps: "",
  summariseForTeam: "Writing the summary",
};

/** Called alongside an answer: its result shows as chips under the conversation, not as a card. */
export const FOLLOW_UPS_TOOL: ChatToolName = "suggestFollowUps";
export const SUMMARY_TOOL: ChatToolName = "summariseForTeam";
export const PRICING_TOOL: ChatToolName = "getPricingAndEstimate";

export const SUMMARY_PROMPT =
  "Summarise this conversation so I can share it with my team.";
export const EXPLAIN_PROMPT = "Explain this.";

export const MIN_QUOTE_LENGTH = 12;
export const MAX_QUOTE_LENGTH = 400;
// A summary is worth offering once the visitor has two answers to put in it.
export const MIN_ANSWERS_FOR_SUMMARY = 2;

export const FALLBACK_LOADING_LABEL = "Looking that up";

export const CHAT_ENDPOINT = "/api/chat";
export const CHAT_LEAD_ENDPOINT = "/api/chat/lead";
export const SEARCH_INDEX_ENDPOINT = "/api/search-index";

/** Fired on `window` to open the panel from outside the chat (see open-request.ts). */
export const OPEN_CHAT_EVENT = "chat:open";

export const JUMP_MENU_ID = "chat-jump-menu";
export const MAX_JUMP_RESULTS = 4;
export const MIN_JUMP_QUERY_LENGTH = 2;

// Shared by the bar, the panel and the cards, so the same control looks the same in each.
export const ICON_BUTTON_CLASS =
  "flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-250 hover:bg-button-ghost-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

export const PRIMARY_PILL_CLASS =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-14 font-medium text-primary-foreground transition-colors duration-250 hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50";

// The chat's own entry button. Light on purpose: the dark filled pill is the site's
// primary call to action, and the chat must not compete with it.
export const SECONDARY_PILL_CLASS =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-background text-14 font-medium text-foreground transition-colors duration-250 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

export const CHIP_CLASS =
  "rounded-md border border-border bg-secondary px-2 py-1 text-left text-12 font-medium text-foreground transition-colors duration-250 hover:bg-button-ghost-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

export const TEXT_FIELD_CLASS =
  "min-w-0 flex-1 bg-transparent text-16 text-foreground placeholder:text-muted-foreground focus:outline-none md:text-14";

export const PILL_FIELD_CLASS =
  "flex items-center gap-2 rounded-full border border-border bg-background py-1.5 pr-1.5 pl-4 transition-colors duration-250 focus-within:border-ring";

export const ACTION_LINK_CLASS =
  "inline-flex items-center gap-1 text-12 font-medium text-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none";
