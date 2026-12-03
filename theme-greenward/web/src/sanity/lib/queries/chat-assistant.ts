import { defineQuery } from "groq";
import { stegaClean } from "next-sanity";

import { fetchSanity } from "../fetch";
import { SANITY_TAGS } from "../tags";

export interface ChatPromptItem {
  label: string;
  prompt: string;
}

export interface RoutePromptSet {
  path: string;
  prompts: ChatPromptItem[];
}

export interface VerifiedFactItem {
  topic: string;
  label: string;
  summary: string;
  highlights: string[];
  sourcePath?: string | null;
}

export interface ChatAssistantPublicConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  dockPlaceholder: string;
  welcomeMessage: string;
  defaultPrompts: ChatPromptItem[];
  routePrompts: RoutePromptSet[];
  demoHandoffHeading: string;
  demoHandoffDescription: string;
}

export interface ChatAssistantServerConfig extends ChatAssistantPublicConfig {
  model: string;
  systemInstructions: string;
  verifiedFacts: VerifiedFactItem[];
}

const DEFAULT_CONFIG: ChatAssistantServerConfig = {
  enabled: true,
  title: "Greenward Concierge",
  subtitle: "Instant answers on pricing, stack & ROI",
  dockPlaceholder: "Ask Greenward about win/loss, pricing, or integrations...",
  welcomeMessage:
    "Hi — ask me anything about Greenward's plans, integrations, security, or customer results. Pick a prompt below or ask about your team.",
  model: "google/gemini-2.5-flash",
  systemInstructions:
    "You are Greenward Concierge, an editorial, concise, high-trust B2B revenue intelligence specialist. Write clearly like a sharp RevOps lead: short paragraphs, zero fluff, zero marketing buzzwords. Always ground product, pricing, case study, and integration answers in your tools before responding. Never invent prices, seat limits, integrations, or certifications, and never mention internal tools or CMS names like Sanity or GROQ to visitors.",
  defaultPrompts: [
    {
      label: "Recommend a plan for 8 seats",
      prompt:
        "Which Greenward pricing plan fits an 8-seat revenue team and how much does it cost?",
    },
    {
      label: "Show a SaaS case study",
      prompt: "Show me a real SaaS customer case study with win-rate ROI",
    },
    {
      label: "Check Salesforce + Gong + Slack",
      prompt: "Does Greenward integrate with Salesforce, HubSpot, Gong, and Slack?",
    },
  ],
  routePrompts: [
    {
      path: "/pricing",
      prompts: [
        {
          label: "Recommend a plan for 8 seats",
          prompt:
            "Which pricing plan fits an 8-seat revenue team and what is the monthly cost?",
        },
        {
          label: "Need 40 seats & SAML SSO",
          prompt:
            "Which plan fits a 40-seat enterprise team that needs SAML SSO and EU data residency?",
        },
        {
          label: "Compare Starter vs Growth",
          prompt:
            "Compare Starter, Growth, and Enterprise pricing plans and annual billing savings",
        },
      ],
    },
    {
      path: "/features",
      prompts: [
        {
          label: "Check Salesforce + Gong + Slack",
          prompt: "Does Greenward integrate with Salesforce, HubSpot, Gong, and Slack?",
        },
        {
          label: "How fast is onboarding?",
          prompt: "How long does initial CRM setup and onboarding take?",
        },
        {
          label: "Book a tailored demo",
          prompt: "I'd like to book a tailored demo for our RevOps team",
        },
      ],
    },
    {
      path: "/enterprise",
      prompts: [
        {
          label: "SOC 2 Type II & SAML SSO",
          prompt: "What enterprise security, SOC 2, and SSO controls do you provide?",
        },
        {
          label: "Warehouse & BI exports",
          prompt: "Does Greenward integrate with Snowflake, BigQuery, and Looker?",
        },
        {
          label: "Talk to Enterprise team",
          prompt: "I'd like to book an enterprise walkthrough with your solutions team",
        },
      ],
    },
  ],
  verifiedFacts: [
    {
      topic: "security",
      label: "Enterprise Security & Compliance",
      summary:
        "Greenward is SOC 2 Type II certified, GDPR compliant with DPA support, encrypts data with AES-256 at rest and TLS 1.3 in transit, and never trains foundation models on customer data. Enterprise plans include SAML SSO and custom retention.",
      highlights: [
        "SOC 2 Type II",
        "GDPR + DPA Ready",
        "Zero AI Training on Customer Data",
        "SAML SSO (Enterprise)",
      ],
      sourcePath: "/enterprise",
    },
    {
      topic: "onboarding",
      label: "Fast CRM & Call Onboarding",
      summary:
        "Teams connect Salesforce or HubSpot via OAuth in under 15 minutes with zero CRM schema changes and receive their first historical win/loss and content attribution report in under 24 hours.",
      highlights: [
        "<15 min OAuth Connect",
        "First Report in <24h",
        "Zero CRM Schema Changes",
      ],
      sourcePath: "/features",
    },
  ],
  demoHandoffHeading: "Book a tailored walkthrough",
  demoHandoffDescription:
    "We'll attach this conversation summary so you never repeat your team size or CRM stack.",
};

const ChatAssistantQuery = defineQuery(`
*[_type == "chat-assistant" && _id == "chatAssistant"][0] {
  enabled,
  title,
  subtitle,
  dockPlaceholder,
  welcomeMessage,
  model,
  systemInstructions,
  defaultPrompts[] { label, prompt },
  routePrompts[] {
    path,
    prompts[] { label, prompt }
  },
  verifiedFacts[] {
    topic,
    label,
    summary,
    highlights,
    sourcePath
  },
  demoHandoffHeading,
  demoHandoffDescription
}
`);

type RawChatAssistant = Partial<ChatAssistantServerConfig> | null;

const cleanPrompts = (
  items: Array<{ label?: string | null; prompt?: string | null }> | null | undefined,
): ChatPromptItem[] =>
  (items ?? [])
    .map((item) => ({
      label: stegaClean(item?.label)?.trim() ?? "",
      prompt: stegaClean(item?.prompt)?.trim() ?? "",
    }))
    .filter((item) => item.label && item.prompt);

export const getChatAssistantServerConfig =
  async (): Promise<ChatAssistantServerConfig> => {
    try {
      const raw = await fetchSanity<RawChatAssistant>({
        query: ChatAssistantQuery,
        tags: [SANITY_TAGS["chat-assistant"]],
      });

      if (!raw) return DEFAULT_CONFIG;

      const defaultPrompts = cleanPrompts(raw.defaultPrompts);
      const routePrompts = (raw.routePrompts ?? [])
        .map((entry) => ({
          path: stegaClean(entry?.path)?.trim() ?? "",
          prompts: cleanPrompts(entry?.prompts),
        }))
        .filter((entry) => entry.path && entry.prompts.length > 0);

      const verifiedFacts = (raw.verifiedFacts ?? [])
        .map((fact) => ({
          topic: stegaClean(fact?.topic)?.trim() ?? "",
          label: stegaClean(fact?.label)?.trim() ?? "",
          summary: stegaClean(fact?.summary)?.trim() ?? "",
          highlights: (fact?.highlights ?? [])
            .map((h) => stegaClean(h)?.trim() ?? "")
            .filter(Boolean),
          sourcePath: stegaClean(fact?.sourcePath)?.trim() || null,
        }))
        .filter((fact) => fact.topic && fact.label && fact.summary);

      return {
        enabled: raw.enabled ?? DEFAULT_CONFIG.enabled,
        title: stegaClean(raw.title)?.trim() || DEFAULT_CONFIG.title,
        subtitle: stegaClean(raw.subtitle)?.trim() || DEFAULT_CONFIG.subtitle,
        dockPlaceholder:
          stegaClean(raw.dockPlaceholder)?.trim() || DEFAULT_CONFIG.dockPlaceholder,
        welcomeMessage:
          stegaClean(raw.welcomeMessage)?.trim() || DEFAULT_CONFIG.welcomeMessage,
        model: stegaClean(raw.model)?.trim() || DEFAULT_CONFIG.model,
        systemInstructions:
          stegaClean(raw.systemInstructions)?.trim() || DEFAULT_CONFIG.systemInstructions,
        defaultPrompts: defaultPrompts.length
          ? defaultPrompts
          : DEFAULT_CONFIG.defaultPrompts,
        routePrompts: routePrompts.length ? routePrompts : DEFAULT_CONFIG.routePrompts,
        verifiedFacts: verifiedFacts.length
          ? verifiedFacts
          : DEFAULT_CONFIG.verifiedFacts,
        demoHandoffHeading:
          stegaClean(raw.demoHandoffHeading)?.trim() || DEFAULT_CONFIG.demoHandoffHeading,
        demoHandoffDescription:
          stegaClean(raw.demoHandoffDescription)?.trim() ||
          DEFAULT_CONFIG.demoHandoffDescription,
      };
    } catch {
      return DEFAULT_CONFIG;
    }
  };

export const getChatAssistantPublicConfig =
  async (): Promise<ChatAssistantPublicConfig> => {
    const full = await getChatAssistantServerConfig();

    return {
      enabled: full.enabled,
      title: full.title,
      subtitle: full.subtitle,
      dockPlaceholder: full.dockPlaceholder,
      welcomeMessage: full.welcomeMessage,
      defaultPrompts: full.defaultPrompts,
      routePrompts: full.routePrompts,
      demoHandoffHeading: full.demoHandoffHeading,
      demoHandoffDescription: full.demoHandoffDescription,
    };
  };
