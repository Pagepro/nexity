import { getChatAssistantPublicConfig } from "@/sanity/lib/queries/chat-assistant";

import { ChatConciergeClient } from "./chat-concierge";

export const ChatConcierge = async () => {
  const config = await getChatAssistantPublicConfig();

  if (!config.enabled) return null;

  return <ChatConciergeClient config={config} />;
};
