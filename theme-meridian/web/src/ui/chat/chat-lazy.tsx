"use client";

import dynamic from "next/dynamic";

import { DeferUntilInteraction } from "@/ui/providers/defer-until-interaction";

import type { ChatProps } from "./types";

// The bar is not in the server HTML and its JS is not in the page's initial load:
// it arrives after the first interaction or idle (see InteractionProvider).
const ChatDock = dynamic(() => import("./chat-dock").then((module) => module.ChatDock), {
  ssr: false,
});

export const ChatLazy = (props: ChatProps) => (
  <DeferUntilInteraction>
    <ChatDock {...props} />
  </DeferUntilInteraction>
);
