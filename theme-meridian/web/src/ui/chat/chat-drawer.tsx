"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart } from "ai";
import clsx from "clsx";
import { ArrowUp, FileText, RotateCcw, Square, TextQuote, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { ChatPromptItem, ChatToolName, FollowUpsOutput } from "@/lib/chat/types";
import { filterSearchIndex } from "@/lib/search/search-index";
import { protectFormSubmits } from "@/ui/sections/FormSection/bot-protection";

import {
  CHAT_ENDPOINT,
  CHIP_CLASS,
  EXPLAIN_PROMPT,
  FALLBACK_LOADING_LABEL,
  FOLLOW_UPS_TOOL,
  ICON_BUTTON_CLASS,
  JUMP_MENU_ID,
  MAX_JUMP_RESULTS,
  MIN_ANSWERS_FOR_SUMMARY,
  MIN_JUMP_QUERY_LENGTH,
  PILL_FIELD_CLASS,
  PRIMARY_PILL_CLASS,
  SUMMARY_PROMPT,
  SUMMARY_TOOL,
  TEXT_FIELD_CLASS,
  TOOL_LOADING_LABELS,
} from "./constants";
import { JumpMenu, jumpOptionId } from "./jump-menu";
import { MessageText } from "./message-text";
import { currentSectionHeading } from "./page-context";
import { ChatToolCard } from "./tool-cards";
import type { ChatProps } from "./types";
import { useSearchIndex } from "./use-search-index";
import { formatRouteLabel, mergeToolResults, splitQuote, withQuote } from "./utils";

interface ChatDrawerProps extends ChatProps {
  isOpen: boolean;
  pathname: string;
  /** The heading of the page section on screen when the chat was opened. */
  section: string;
  /** Page text the visitor selected, attached to their next question. */
  quote: string | null;
  onQuoteClear: () => void;
  prompts: ChatPromptItem[];
  queuedQuestion: string | null;
  onQueuedQuestionSent: () => void;
  onClose: () => void;
}

const FOCUS_DELAY_MS = 300;
const ASSISTANT_BUBBLE_CLASS =
  "rounded-lg border border-border bg-card px-4 py-3 text-14 text-foreground";
const MESSAGE_ENTER_CLASS =
  "animate-in duration-250 fade-in slide-in-from-bottom-1 motion-reduce:animate-none";

const PendingLabel = ({ label }: { label: string }) => (
  <p className="flex items-center gap-2 text-12 text-muted-foreground">
    <span aria-hidden className="size-1.5 animate-pulse bg-muted-foreground" />
    {label}
  </p>
);

export const ChatDrawer = ({
  isOpen,
  pathname,
  section,
  quote,
  onQuoteClear,
  config,
  isBotProtected,
  prompts,
  queuedQuestion,
  onQueuedQuestionSent,
  onClose,
}: ChatDrawerProps) => {
  const router = useRouter();
  const [input, setInput] = useState("");
  // 0 is "ask this"; 1 and up are the pages in the "Jump to" list.
  const [activeOption, setActiveOption] = useState(0);
  const searchIndex = useSearchIndex(isOpen);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [transport] = useState(() => new DefaultChatTransport({ api: CHAT_ENDPOINT }));

  const { messages, sendMessage, status, stop, error, setMessages, clearError } = useChat(
    { transport },
  );
  const isBusy = status === "submitted" || status === "streaming";

  const ask = useCallback(
    (question: string) => {
      const text = question.trim();
      if (!text || isBusy) return;

      clearError();
      void sendMessage(
        { text: withQuote(quote, text) },
        // Read at send time: the visitor may have scrolled since the chat opened.
        { body: { pathname, section: currentSectionHeading() } },
      );
      if (quote) onQuoteClear();
    },
    [isBusy, clearError, sendMessage, pathname, quote, onQuoteClear],
  );

  const query = input.trim();
  const jumpResults = useMemo(
    () =>
      query.length >= MIN_JUMP_QUERY_LENGTH
        ? filterSearchIndex(searchIndex, query, MAX_JUMP_RESULTS)
        : [],
    [searchIndex, query],
  );
  const hasJumpMenu = !isBusy && jumpResults.length > 0;

  const jumpTo = (path: string) => {
    setInput("");
    setActiveOption(0);
    onClose();
    router.push(path);
  };

  const lastMessage = messages.at(-1);
  const lastToolParts =
    lastMessage?.role === "assistant"
      ? lastMessage.parts.filter((part) => isToolUIPart(part))
      : [];
  const isSettled = !isBusy && !error && lastMessage?.role === "assistant";
  const followUpsPart = lastToolParts.findLast(
    (part) => getToolName(part) === FOLLOW_UPS_TOOL && part.state === "output-available",
  );
  const followUps = isSettled
    ? ((followUpsPart?.output as FollowUpsOutput | undefined)?.questions ?? [])
    : [];
  const canSummarise =
    isSettled &&
    messages.filter((message) => message.role === "assistant").length >=
      MIN_ANSWERS_FOR_SUMMARY &&
    !lastToolParts.some((part) => getToolName(part) === SUMMARY_TOOL);

  useEffect(() => {
    if (isBotProtected) protectFormSubmits();
  }, [isBotProtected]);

  useEffect(() => {
    if (!isOpen || !queuedQuestion || isBusy) return;

    onQueuedQuestionSent();
    ask(queuedQuestion);
  }, [isOpen, queuedQuestion, isBusy, onQueuedQuestionSent, ask]);

  useEffect(() => {
    if (!isOpen) return;

    // After the slide-in: focusing a panel that is still off-screen scrolls the page sideways.
    const timer = window.setTimeout(() => inputRef.current?.focus(), FOCUS_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, status]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isBusy) return;

    const target = hasJumpMenu ? jumpResults[activeOption - 1] : undefined;
    if (target) return jumpTo(target.path);

    ask(query || (quote ? EXPLAIN_PROMPT : ""));
    setInput("");
    setActiveOption(0);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && input) {
      // First Escape clears the field; the next one closes the panel.
      event.stopPropagation();
      setInput("");
      setActiveOption(0);
    } else if (hasJumpMenu && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const optionCount = jumpResults.length + 1;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveOption((current) => (current + step + optionCount) % optionCount);
    }
  };

  const handleNavigate = () => {
    // Below `lg` the panel covers the page the link leads to.
    if (window.matchMedia("(width < 64rem)").matches) onClose();
  };

  const handleReset = () => {
    void stop();
    clearError();
    setMessages([]);
  };

  return (
    <>
      <div
        aria-hidden
        onClick={onClose}
        className={clsx(
          "fixed inset-0 z-60 bg-foreground/20 transition-opacity duration-250 motion-reduce:transition-none lg:hidden",
          isOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <aside
        aria-label={config.title}
        inert={!isOpen}
        className={clsx(
          "fixed inset-y-0 right-0 z-60 flex w-full max-w-md flex-col border-l border-border bg-background transition-[translate,box-shadow] duration-300 ease-out motion-reduce:transition-none",
          isOpen ? "translate-x-0 shadow-header" : "translate-x-full",
        )}
      >
        {/* As tall as the site header and, on a phone, with the page's gutter: the two
            hairlines meet and this close button lands where the menu toggle sits. */}
        <header className="flex h-(--header-height) shrink-0 items-center justify-between gap-3 border-b border-border px-(--section-padding-inline) sm:px-4">
          <div className="min-w-0">
            <h2 className="truncate text-16 font-medium text-foreground">
              {config.title}
            </h2>
            <p className="truncate text-12 text-muted-foreground">{config.subtitle}</p>
          </div>

          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                aria-label="Start a new conversation"
                className={ICON_BUTTON_CLASS}
              >
                <RotateCcw aria-hidden className="size-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close the chat"
              // Outlined like the header's menu toggle, the site's other close control.
              className={clsx(ICON_BUTTON_CLASS, "border border-border text-foreground")}
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        </header>

        <div
          ref={scrollRef}
          role="log"
          aria-label="Conversation"
          className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-(--section-padding-inline) py-4 sm:px-4"
        >
          <p className="flex items-center gap-2 text-10 font-medium tracking-wider text-muted-foreground uppercase">
            <span aria-hidden className="size-1.5 shrink-0 bg-accent-sage" />
            <span className="shrink-0">You are on: {formatRouteLabel(pathname)}</span>
            {section && <span className="truncate">· {section}</span>}
          </p>

          <div className={ASSISTANT_BUBBLE_CLASS}>{config.welcomeMessage}</div>

          {messages.length === 0 && prompts.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {prompts.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => ask(item.prompt)}
                    className={CHIP_CLASS}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {messages.map((message) => {
            const text = message.parts
              .filter((part) => part.type === "text")
              .map((part) => part.text)
              .join("");

            if (message.role === "user") {
              const { quote: quoted, question } = splitQuote(text);

              return (
                <div
                  key={message.id}
                  className={clsx(MESSAGE_ENTER_CLASS, "flex justify-end")}
                >
                  <div className="flex max-w-xs flex-col gap-1.5 rounded-lg bg-primary px-3 py-2 text-14 text-primary-foreground">
                    {quoted && (
                      <p className="line-clamp-3 border-l border-primary-foreground/40 pl-2 text-12 text-primary-foreground/80">
                        {quoted}
                      </p>
                    )}
                    <p className="whitespace-pre-line">{question}</p>
                  </div>
                </div>
              );
            }

            const toolParts = message.parts
              .filter((part) => isToolUIPart(part))
              .filter((part) => getToolName(part) !== FOLLOW_UPS_TOOL);
            const finishedTools = mergeToolResults(
              toolParts
                .filter((part) => part.state === "output-available")
                .map((part) => ({ toolName: getToolName(part), output: part.output })),
            );
            const pendingTools = toolParts.filter(
              (part) =>
                part.state === "input-streaming" || part.state === "input-available",
            );

            return (
              <div
                key={message.id}
                className={clsx(MESSAGE_ENTER_CLASS, "flex flex-col gap-2")}
              >
                {(text || finishedTools.length > 0) && (
                  <div className={ASSISTANT_BUBBLE_CLASS}>
                    {text && <MessageText text={text} />}
                    {finishedTools.map((result) => (
                      <ChatToolCard
                        key={result.toolName}
                        toolName={result.toolName}
                        output={result.output}
                        onAsk={ask}
                        onNavigate={handleNavigate}
                      />
                    ))}
                  </div>
                )}
                {pendingTools.map((part) => (
                  <PendingLabel
                    key={part.toolCallId}
                    label={
                      TOOL_LOADING_LABELS[getToolName(part) as ChatToolName] ??
                      FALLBACK_LOADING_LABEL
                    }
                  />
                ))}
              </div>
            );
          })}

          {status === "submitted" && <PendingLabel label="Finding the answer" />}

          {(followUps.length > 0 || canSummarise) && (
            <ul
              aria-label="Suggested next questions"
              className={clsx(MESSAGE_ENTER_CLASS, "flex flex-wrap gap-1.5")}
            >
              {followUps.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    onClick={() => ask(question)}
                    className={CHIP_CLASS}
                  >
                    {question}
                  </button>
                </li>
              ))}
              {canSummarise && (
                <li>
                  <button
                    type="button"
                    onClick={() => ask(SUMMARY_PROMPT)}
                    className={clsx(CHIP_CLASS, "inline-flex items-center gap-1.5")}
                  >
                    <FileText aria-hidden className="size-3.5" />
                    Summarise for my team
                  </button>
                </li>
              )}
            </ul>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 px-4 py-3 text-14 text-destructive"
            >
              The chat could not answer. Try again in a moment.
            </p>
          )}
        </div>

        <div className="relative border-t border-border px-(--section-padding-inline) py-3 sm:px-4">
          {hasJumpMenu && (
            <JumpMenu
              query={query}
              askLabel={config.title}
              results={jumpResults}
              activeIndex={activeOption}
              onActiveChange={setActiveOption}
              onAsk={() => {
                ask(query);
                setInput("");
                setActiveOption(0);
              }}
              onJump={jumpTo}
            />
          )}
          {quote && (
            <div className="mb-2 flex items-start gap-2 rounded-md border border-border bg-card-muted p-2">
              <TextQuote
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                <p className="line-clamp-2 text-12 text-muted-foreground">{quote}</p>
                <button
                  type="button"
                  onClick={() => ask(EXPLAIN_PROMPT)}
                  className={CHIP_CLASS}
                >
                  Explain this
                </button>
              </div>
              <button
                type="button"
                onClick={onQuoteClear}
                aria-label="Remove the selected text"
                className={ICON_BUTTON_CLASS}
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
          )}
          <form onSubmit={handleSubmit} className={PILL_FIELD_CLASS}>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                setActiveOption(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder={
                quote ? "Ask about the selected text" : "Search or ask a question"
              }
              aria-label="Search the site or ask a question"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={hasJumpMenu}
              aria-controls={JUMP_MENU_ID}
              aria-activedescendant={hasJumpMenu ? jumpOptionId(activeOption) : undefined}
              autoComplete="off"
              className={TEXT_FIELD_CLASS}
            />
            {isBusy ? (
              <button
                type="button"
                onClick={() => void stop()}
                aria-label="Stop the answer"
                className={clsx(PRIMARY_PILL_CLASS, "size-8")}
              >
                <Square aria-hidden className="size-3 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() && !quote}
                aria-label="Send"
                className={clsx(PRIMARY_PILL_CLASS, "size-8")}
              >
                <ArrowUp aria-hidden className="size-4" />
              </button>
            )}
          </form>
          <p className="mt-2 text-center text-12 text-balance text-muted-foreground">
            Answers come from this site. Check anything you will rely on.
          </p>
        </div>
      </aside>
    </>
  );
};
