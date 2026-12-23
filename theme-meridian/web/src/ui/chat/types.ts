import type { ChatAssistantPublicConfig } from "@/lib/chat/types";

export interface ChatProps {
  config: ChatAssistantPublicConfig;
  isBotProtected: boolean;
}
