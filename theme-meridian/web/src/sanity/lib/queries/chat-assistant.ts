import { defineQuery } from "groq";

import { DEFAULT_CHAT_CONFIG } from "@/lib/chat/default-config";
import { isChatConfigured } from "@/lib/chat/is-configured";
import type {
  ChatAssistantPublicConfig,
  ChatAssistantServerConfig,
  ChatPromptItem,
} from "@/lib/chat/types";
import type { ChatAssistantQueryResult } from "@/types/sanity.types";

import { fetchPublished } from "../fetch-published";
import { SANITY_TAGS } from "../tags";

export const ChatAssistantQuery = defineQuery(`
*[_type == "chat-assistant" && _id == "chatAssistant"][0] {
  status,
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

const text = (value: string | null | undefined) => value?.trim() ?? "";

const cleanPrompts = (
  items: { label: string | null; prompt: string | null }[] | null | undefined,
): ChatPromptItem[] =>
  (items ?? [])
    .map((item) => ({ label: text(item.label), prompt: text(item.prompt) }))
    .filter((item) => item.label && item.prompt);

// The chat is an extra on every page: a failed read must not take the layout down. It
// switches the chat off, because the editor's "disabled" could not be read. Only a
// missing document (nothing filled in yet) gets the defaults with the chat on.
export const getChatAssistantServerConfig =
  async (): Promise<ChatAssistantServerConfig> => {
    let raw: ChatAssistantQueryResult = null;

    try {
      raw = await fetchPublished<ChatAssistantQueryResult>({
        query: ChatAssistantQuery,
        tags: [SANITY_TAGS["chat-assistant"]],
      });
    } catch (error) {
      console.error("Chat assistant config read failed:", error);

      return { ...DEFAULT_CHAT_CONFIG, isEnabled: false };
    }

    if (!raw) return DEFAULT_CHAT_CONFIG;

    const defaultPrompts = cleanPrompts(raw.defaultPrompts);
    const routePrompts = (raw.routePrompts ?? [])
      .map((entry) => ({ path: text(entry.path), prompts: cleanPrompts(entry.prompts) }))
      .filter((entry) => entry.path && entry.prompts.length > 0);
    const verifiedFacts = (raw.verifiedFacts ?? [])
      .map((fact) => ({
        topic: text(fact.topic),
        label: text(fact.label),
        summary: text(fact.summary),
        highlights: (fact.highlights ?? []).map(text).filter(Boolean),
        sourcePath: text(fact.sourcePath) || null,
      }))
      .filter((fact) => fact.topic && fact.label && fact.summary);

    return {
      isEnabled: raw.status !== "disabled",
      title: text(raw.title) || DEFAULT_CHAT_CONFIG.title,
      subtitle: text(raw.subtitle) || DEFAULT_CHAT_CONFIG.subtitle,
      dockPlaceholder: text(raw.dockPlaceholder) || DEFAULT_CHAT_CONFIG.dockPlaceholder,
      welcomeMessage: text(raw.welcomeMessage) || DEFAULT_CHAT_CONFIG.welcomeMessage,
      model: text(raw.model) || DEFAULT_CHAT_CONFIG.model,
      systemInstructions:
        text(raw.systemInstructions) || DEFAULT_CHAT_CONFIG.systemInstructions,
      defaultPrompts: defaultPrompts.length
        ? defaultPrompts
        : DEFAULT_CHAT_CONFIG.defaultPrompts,
      routePrompts: routePrompts.length ? routePrompts : DEFAULT_CHAT_CONFIG.routePrompts,
      verifiedFacts: verifiedFacts.length
        ? verifiedFacts
        : DEFAULT_CHAT_CONFIG.verifiedFacts,
      demoHandoffHeading:
        text(raw.demoHandoffHeading) || DEFAULT_CHAT_CONFIG.demoHandoffHeading,
      demoHandoffDescription:
        text(raw.demoHandoffDescription) || DEFAULT_CHAT_CONFIG.demoHandoffDescription,
    };
  };

export const getChatAssistantPublicConfig =
  async (): Promise<ChatAssistantPublicConfig> => {
    const config = await getChatAssistantServerConfig();

    return {
      isEnabled: config.isEnabled,
      title: config.title,
      subtitle: config.subtitle,
      dockPlaceholder: config.dockPlaceholder,
      welcomeMessage: config.welcomeMessage,
      defaultPrompts: config.defaultPrompts,
      routePrompts: config.routePrompts,
    };
  };

/** The key is set and the Studio switch is on: the chat bar renders on this build. */
export const isChatLive = async (): Promise<boolean> =>
  isChatConfigured() && (await getChatAssistantServerConfig()).isEnabled;
