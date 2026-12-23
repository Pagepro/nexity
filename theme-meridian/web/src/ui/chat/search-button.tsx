"use client";

import { Search } from "lucide-react";

import { ICON_BUTTON_CLASS } from "./constants";
import { requestChatOpen } from "./open-request";

/** The header's search control when the chat is on: it opens the panel, where typing finds pages. */
export const ChatSearchButton = ({ className }: { className?: string }) => (
  <button
    type="button"
    onClick={requestChatOpen}
    aria-label="Search the site or ask a question"
    aria-keyshortcuts="Meta+K Control+K"
    className={className ?? ICON_BUTTON_CLASS}
  >
    <Search aria-hidden className="size-4" />
  </button>
);
