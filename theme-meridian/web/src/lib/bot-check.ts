import "server-only";
import { checkBotId } from "botid/server";

import { IS_BOT_PROTECTED } from "@/lib/bot-protection";

// Fails open: a BotID outage, or OIDC turned off in the Vercel project, must not cost a lead.
export const isBotRequest = async (): Promise<boolean> => {
  if (!IS_BOT_PROTECTED) return false;

  try {
    return (await checkBotId()).isBot;
  } catch (error) {
    console.error("BotID check failed:", error);
    return false;
  }
};
