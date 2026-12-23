import type { ChatAssistantServerConfig } from "./types";

// Used until an editor fills the "Chat assistant" document, and for any field left
// empty there. Every fact is the canon in BRAND.md: change it there first.
export const DEFAULT_CHAT_CONFIG: ChatAssistantServerConfig = {
  isEnabled: true,
  title: "Ask Meridian",
  subtitle: "Answers on plans, integrations and results",
  dockPlaceholder: "Ask about win/loss, pricing or integrations",
  welcomeMessage:
    "Ask about Meridian's plans, integrations, security or customer results. Pick a question below or describe your team.",
  model: "google/gemini-2.5-flash",
  systemInstructions:
    "You answer questions about Meridian, a revenue intelligence platform for B2B SaaS revenue teams, on Meridian's own website. Write like a sharp RevOps lead: direct, specific, calm. Lead with the answer. Numbers over adjectives. No hype words (seamless, powerful, unlock, game-changing), no exclamation marks, no emoji. Never invent a price, a seat limit, an integration, a certification, a customer or a result: state only what your tools return or what the verified facts say.",
  defaultPrompts: [
    {
      label: "Which plan fits 8 seats?",
      prompt: "Which Meridian plan fits a revenue team of 8, and what does it cost?",
    },
    {
      label: "Show a customer result",
      prompt: "Show me a customer case study with the numbers.",
    },
    {
      label: "Salesforce, Gong and Slack?",
      prompt: "Does Meridian connect to Salesforce, Gong and Slack?",
    },
  ],
  routePrompts: [
    {
      path: "/pricing",
      prompts: [
        {
          label: "Which plan fits 8 seats?",
          prompt: "Which plan fits a revenue team of 8, and what does it cost per month?",
        },
        {
          label: "40 seats with SSO",
          prompt:
            "Which plan fits a team of 40 that needs SAML SSO and EU data residency?",
        },
        {
          label: "Starter or Growth?",
          prompt: "What do I get on Growth that Starter does not have?",
        },
      ],
    },
    {
      path: "/features",
      prompts: [
        {
          label: "Salesforce, Gong and Slack?",
          prompt: "Does Meridian connect to Salesforce, Gong and Slack?",
        },
        {
          label: "How long is setup?",
          prompt: "How long does it take to connect our CRM and see a first report?",
        },
        {
          label: "Book a demo",
          prompt: "I'd like to book a demo for our RevOps team.",
        },
      ],
    },
    {
      path: "/enterprise",
      prompts: [
        {
          label: "Security and SSO",
          prompt: "What security, compliance and SSO controls does Meridian have?",
        },
        {
          label: "Warehouse and BI",
          prompt: "Does Meridian connect to Snowflake, BigQuery and Looker?",
        },
        {
          label: "Talk to the Enterprise team",
          prompt: "I'd like a walkthrough with your Enterprise team.",
        },
      ],
    },
  ],
  verifiedFacts: [
    {
      topic: "security",
      label: "Security and compliance",
      summary:
        "Meridian is SOC 2 Type II certified on every plan and GDPR ready. The Enterprise plan adds SSO/SAML and SCIM, US or EU data residency and a 99.9% uptime SLA.",
      highlights: [
        "SOC 2 Type II certified",
        "GDPR ready",
        "SSO/SAML and SCIM (Enterprise)",
        "US or EU data residency (Enterprise)",
        "99.9% uptime SLA (Enterprise)",
      ],
      sourcePath: "/enterprise",
    },
    {
      topic: "onboarding",
      label: "Time to first report",
      summary:
        "Connecting the CRM takes under 30 minutes. The first win/loss report arrives within 24 hours. Full onboarding, with call and content sources connected, takes a few days.",
      highlights: [
        "CRM connected in under 30 minutes",
        "First win/loss report within 24 hours",
        "Full onboarding in a few days",
      ],
      sourcePath: "/features",
    },
    {
      topic: "trial",
      label: "Free trial",
      summary:
        "Starter and Growth have a 14-day free trial with no credit card. Enterprise gets a tailored proof of concept. Annual billing saves 20%.",
      highlights: [
        "14-day free trial",
        "No credit card",
        "Proof of concept for Enterprise",
      ],
      sourcePath: "/pricing",
    },
  ],
  demoHandoffHeading: "Book a walkthrough for your team",
  demoHandoffDescription:
    "We send a short summary of this chat with your request, so you don't repeat your team size or stack.",
};
