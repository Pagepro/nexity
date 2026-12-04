"use client";

import clsx from "clsx";
import { ArrowRight, MessageCircle, X } from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import {
  CHIP_CLASS,
  OPEN_CHAT_EVENT,
  PILL_FIELD_CLASS,
  PRIMARY_PILL_CLASS,
  SECONDARY_PILL_CLASS,
  TEXT_FIELD_CLASS,
} from "./constants";
import { clearPendingChatOpen, hasPendingChatOpen } from "./open-request";
import { currentSectionHeading } from "./page-context";
import { SelectionAsk } from "./selection-ask";
import type { ChatProps } from "./types";
import { isMacLike, resolveRoutePrompts } from "./utils";

// The AI SDK and the conversation UI load on the first question, not with the bar.
const ChatDrawer = dynamic(
  () => import("./chat-drawer").then((module) => module.ChatDrawer),
  { ssr: false },
);

const MAX_DOCK_PROMPTS = 3;

export const ChatDock = ({ config, isBotProtected }: ChatProps) => {
  const pathname = usePathname() || "/";
  // A press on the header's search button may be what loaded this bar: start open then.
  const [isOpen, setIsOpen] = useState(hasPendingChatOpen);
  const [hasOpened, setHasOpened] = useState(hasPendingChatOpen);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [question, setQuestion] = useState("");
  const [queuedQuestion, setQueuedQuestion] = useState<string | null>(null);
  const [quote, setQuote] = useState<string | null>(null);
  const [section, setSection] = useState("");
  const [shortcutLabel] = useState(() => (isMacLike() ? "⌘K" : "Ctrl K"));

  const prompts = resolveRoutePrompts(
    pathname,
    config.routePrompts,
    config.defaultPrompts,
  );

  const openChat = (nextQuestion?: string) => {
    setSection(currentSectionHeading());
    setHasOpened(true);
    setIsOpen(true);
    if (nextQuestion?.trim()) setQueuedQuestion(nextQuestion.trim());
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSection(currentSectionHeading());
        setHasOpened(true);
        setIsOpen((wasOpen) => !wasOpen);
      } else if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    const handleOpenRequest = () => {
      clearPendingChatOpen();
      setSection(currentSectionHeading());
      setHasOpened(true);
      setIsOpen(true);
    };

    clearPendingChatOpen();
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener(OPEN_CHAT_EVENT, handleOpenRequest);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener(OPEN_CHAT_EVENT, handleOpenRequest);
    };
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    openChat(question);
    setQuestion("");
  };

  return (
    <>
      <div
        inert={isOpen}
        className={clsx(
          "chat-dock pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 transition-[opacity,translate] duration-250 motion-reduce:transition-none",
          isOpen ? "translate-y-2 opacity-0" : "opacity-100",
        )}
      >
        {/* Below `md` the bar is this button: the panel it opens is where the visitor types. */}
        <button
          type="button"
          onClick={() => {
            setIsCollapsed(false);
            openChat();
          }}
          className={clsx(
            SECONDARY_PILL_CLASS,
            "pointer-events-auto h-10 pr-5 pl-4 shadow-header",
            !isCollapsed && "md:hidden",
          )}
        >
          <MessageCircle aria-hidden className="size-4" />
          {config.title}
        </button>

        {!isCollapsed && (
          <div className="pointer-events-auto hidden w-full max-w-2xl flex-col items-center gap-2 md:flex">
            {prompts.length > 0 && (
              <ul className="flex flex-wrap justify-center gap-1.5">
                {prompts.slice(0, MAX_DOCK_PROMPTS).map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => openChat(item.prompt)}
                      className={CHIP_CLASS}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="group relative w-full">
              <form
                onSubmit={handleSubmit}
                className={clsx(PILL_FIELD_CLASS, "w-full shadow-header")}
              >
                <input
                  type="text"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder={config.dockPlaceholder}
                  aria-label={config.title}
                  className={TEXT_FIELD_CLASS}
                />
                <kbd className="shrink-0 rounded-md border border-border px-1.5 py-0.5 font-sans text-12 text-muted-foreground">
                  {shortcutLabel}
                </kbd>
                <button type="submit" className={clsx(PRIMARY_PILL_CLASS, "h-8 px-3")}>
                  Ask
                  <ArrowRight aria-hidden className="size-4" />
                </button>
              </form>
              {/* Shown on hover and on keyboard focus; always on a touch screen. */}
              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                aria-label="Minimise the chat bar"
                className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full border border-border bg-background text-muted-foreground opacity-0 transition-[opacity,color] duration-250 group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:opacity-100"
              >
                <X aria-hidden className="size-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      <SelectionAsk
        onAsk={(selectedText) => {
          setQuote(selectedText);
          openChat();
        }}
      />

      {hasOpened && (
        <ChatDrawer
          isOpen={isOpen}
          pathname={pathname}
          section={section}
          quote={quote}
          onQuoteClear={() => setQuote(null)}
          config={config}
          isBotProtected={isBotProtected}
          prompts={prompts}
          queuedQuestion={queuedQuestion}
          onQueuedQuestionSent={() => setQueuedQuestion(null)}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
};
