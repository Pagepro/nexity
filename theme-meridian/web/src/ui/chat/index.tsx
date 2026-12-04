import { IS_BOT_PROTECTED } from "@/lib/bot-protection";
import { isChatConfigured } from "@/lib/chat/is-configured";
import { getChatAssistantPublicConfig } from "@/sanity/lib/queries/chat-assistant";

import { ChatLazy } from "./chat-lazy";

/** Renders nothing until `AI_GATEWAY_API_KEY` is set and the Studio switch is on. */
export const Chat = async () => {
  if (!isChatConfigured()) return null;

  const config = await getChatAssistantPublicConfig();
  if (!config.isEnabled) return null;

  return <ChatLazy config={config} isBotProtected={IS_BOT_PROTECTED} />;
};
