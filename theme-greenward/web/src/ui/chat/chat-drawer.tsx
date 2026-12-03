"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart } from "ai";
import clsx from "clsx";
import { ArrowUp, RotateCcw, Sparkles, Square, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type {
  ChatAssistantPublicConfig,
  ChatPromptItem,
} from "@/sanity/lib/queries/chat-assistant";

import { ChatToolCard } from "./tool-cards";

const TOOL_LOADING_LABELS: Record<string, string> = {
  getPricingAndEstimate: "Checking plans & pricing…",
  findCaseStudies: "Finding customer stories…",
  checkIntegrations: "Checking integrations…",
  getVerifiedFacts: "Checking details…",
  searchSiteKnowledge: "Searching Greenward…",
  offerDemoHandoff: "Preparing your walkthrough request…",
  logContentGap: "Noting your question for our team…",
};

const ROUTE_LABELS: Record<string, string> = {
  "/": "Home",
  "/pricing": "Pricing",
  "/features": "Features",
  "/solutions": "Solutions",
  "/enterprise": "Enterprise",
  "/case-studies": "Case Studies",
  "/blog": "Blog",
  "/podcast": "Podcast",
  "/contact-us": "Contact",
};

const formatRouteLabel = (pathname: string): string => {
  const clean = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  if (ROUTE_LABELS[clean]) return ROUTE_LABELS[clean];
  const segment = clean.split("/").filter(Boolean)[0];
  if (!segment) return "Home";
  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

const renderFormattedText = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph, pIdx) => {
      const segments = paragraph.split(/(\*\*[^*]+\*\*)/g);
      return (
        <p key={pIdx} className={pIdx > 0 ? "mt-2" : undefined}>
          {segments.map((seg, sIdx) =>
            seg.startsWith("**") && seg.endsWith("**") ? (
              <strong key={sIdx} className="font-semibold text-foreground">
                {seg.slice(2, -2)}
              </strong>
            ) : (
              <span key={sIdx}>{seg}</span>
            ),
          )}
        </p>
      );
    });

export const ChatDrawer = ({
  open,
  pathname,
  config,
  prompts,
  queuedPrompt,
  onConsumedQueuedPrompt,
  onClose,
}: {
  open: boolean;
  pathname: string;
  config: ChatAssistantPublicConfig;
  prompts: ChatPromptItem[];
  queuedPrompt: string | null;
  onConsumedQueuedPrompt: () => void;
  onClose: () => void;
}) => {
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
      }),
    [],
  );

  const { messages, sendMessage, status, stop, error, setMessages, clearError } = useChat(
    { transport },
  );

  const isBusy = status === "submitted" || status === "streaming";

  const submitQuestion = useCallback(
    (question: string) => {
      const trimmed = question.trim();
      if (!trimmed || isBusy) return;
      clearError();
      void sendMessage({ text: trimmed }, { body: { pathname } });
    },
    [isBusy, sendMessage, clearError, pathname],
  );

  useEffect(() => {
    if (open && queuedPrompt && !isBusy) {
      const next = queuedPrompt;
      onConsumedQueuedPrompt();
      submitQuestion(next);
    }
  }, [open, queuedPrompt, isBusy, onConsumedQueuedPrompt, submitQuestion]);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 220);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, status]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!input.trim() || isBusy) return;
    const text = input;
    setInput("");
    submitQuestion(text);
  };

  return (
    <>
      <div
        aria-hidden
        onClick={onClose}
        className={clsx(
          "fixed inset-0 z-60 bg-foreground/20 backdrop-blur-[2px] transition-opacity duration-250 lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <aside
        aria-label={config.title}
        aria-hidden={!open}
        className={clsx(
          "chat-split-drawer fixed top-0 right-0 bottom-0 z-60 flex w-full max-w-[27.5rem] flex-col border-l border-border bg-background shadow-[-20px_0_48px_-24px_rgba(17,28,24,0.28)]",
          open ? "translate-x-0" : "pointer-events-none translate-x-full",
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-full bg-accent-soft text-primary">
              <Sparkles className="size-4" />
            </span>
            <div>
              <h2 className="font-heading text-22 leading-none text-foreground">
                {config.title}
              </h2>
              <p className="mt-0.5 text-12 text-muted-foreground">{config.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  stop();
                  clearError();
                  setMessages([]);
                }}
                title="Start new conversation"
                aria-label="Start new conversation"
                className="flex size-8 items-center justify-center rounded-full border border-border bg-card-muted text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
              >
                <RotateCcw className="size-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              title="Minimize to floating bar (Esc)"
              aria-label="Close AI Concierge"
              className="flex size-8 items-center justify-center rounded-full border border-border bg-card-muted text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="border-b border-border/60 bg-card-muted/60 px-5 py-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-accent-vivid" />
            <span>
              Viewing{" "}
              <strong className="font-medium text-foreground">
                {formatRouteLabel(pathname)}
              </strong>{" "}
              · Ask anything about Greenward
            </span>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex flex-col gap-2">
            <div className="rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3 text-[13.5px] leading-relaxed text-foreground shadow-xs">
              {config.welcomeMessage}
            </div>
            {messages.length === 0 && prompts.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {prompts.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => submitQuestion(item.prompt)}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-12 font-medium text-foreground transition-colors hover:border-primary hover:bg-accent-soft hover:text-primary active:scale-[0.97]"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {messages.map((message) => {
            const isUser = message.role === "user";
            const textParts = message.parts.filter((part) => part.type === "text");
            const toolParts = message.parts.filter((part) => isToolUIPart(part));

            if (isUser) {
              const userText = textParts.map((p) => p.text).join("");
              return (
                <div key={message.id} className="chat-msg-enter flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-foreground px-3.5 py-2.5 text-[13.5px] leading-snug text-background">
                    {userText}
                  </div>
                </div>
              );
            }

            const assistantText = textParts.map((p) => p.text).join("");
            const pendingToolParts = toolParts.filter(
              (part) =>
                part.state === "input-streaming" || part.state === "input-available",
            );

            return (
              <div key={message.id} className="chat-msg-enter flex flex-col gap-2">
                {pendingToolParts.length > 0 && !assistantText && (
                  <div className="flex flex-wrap gap-1.5">
                    {pendingToolParts.map((part, idx) => {
                      const name = getToolName(part);
                      return (
                        <span
                          key={`${name}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-primary"
                        >
                          <span className="size-1.5 animate-pulse rounded-full bg-accent-vivid" />
                          <span>{TOOL_LOADING_LABELS[name] || "Looking that up…"}</span>
                        </span>
                      );
                    })}
                  </div>
                )}

                {(assistantText ||
                  toolParts.some((p) => p.state === "output-available")) && (
                  <div className="rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3 text-[13.5px] leading-relaxed text-foreground shadow-xs">
                    {assistantText ? (
                      <div>{renderFormattedText(assistantText)}</div>
                    ) : (
                      <div className="flex items-center gap-1.5 py-1">
                        <span className="size-1.5 animate-bounce rounded-full bg-accent-vivid [animation-delay:-0.2s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-accent-vivid [animation-delay:-0.1s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-accent-vivid" />
                      </div>
                    )}

                    {toolParts.map((part, idx) =>
                      part.state === "output-available" ? (
                        <ChatToolCard
                          key={`${getToolName(part)}-card-${idx}`}
                          toolName={getToolName(part)}
                          output={part.output}
                          onAskFollowup={submitQuestion}
                        />
                      ) : null,
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {status === "submitted" && (
            <div className="chat-msg-enter flex flex-col gap-1.5">
              <div className="inline-flex w-fit items-center gap-2 rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3 text-12 text-muted-foreground">
                <div className="flex items-center gap-1">
                  <span className="size-1.5 animate-bounce rounded-full bg-accent-vivid [animation-delay:-0.2s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-accent-vivid [animation-delay:-0.1s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-accent-vivid" />
                </div>
                <span>Finding the best answer…</span>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-[13px] text-destructive">
              {error.message || "Something went wrong. Please try again."}
            </div>
          )}
        </div>

        <div className="border-t border-border bg-card px-4 py-3">
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 rounded-full border border-border-strong bg-background py-1.5 pr-1.5 pl-4 focus-within:border-primary"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a follow-up question..."
              aria-label="Ask a follow-up question"
              disabled={isBusy}
              className="min-w-0 flex-1 bg-transparent text-14 text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-60"
            />
            {isBusy ? (
              <button
                type="button"
                onClick={stop}
                aria-label="Stop generating"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-transform active:scale-95"
              >
                <Square className="size-3 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary-hover active:scale-95 disabled:opacity-45"
              >
                <ArrowUp className="size-4" />
              </button>
            )}
          </form>
        </div>
      </aside>
    </>
  );
};
