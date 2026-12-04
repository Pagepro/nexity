"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart } from "ai";
import clsx from "clsx";
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  FileText,
  Mic,
  Plug,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  TrendingUp,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  filterSearchIndex,
  SEARCH_KIND_LABELS,
  type SearchIndexItem,
  type SearchItemKind,
} from "@/lib/chat/search-index";
import type {
  ChatAssistantPublicConfig,
  ChatPromptItem,
} from "@/sanity/lib/queries/chat-assistant";

import { ChatToolCard } from "./tool-cards";

let cachedSearchIndex: SearchIndexItem[] | null = null;

const QUICK_JUMP_LINKS = [
  { label: "Pricing", path: "/pricing" },
  { label: "Features", path: "/features" },
  { label: "Case Studies", path: "/case-studies" },
  { label: "Enterprise", path: "/enterprise" },
] as const;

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

const SearchKindIcon = ({ kind }: { kind: SearchItemKind }) => {
  switch (kind) {
    case "case-study":
      return <TrendingUp className="size-3.5 text-primary" />;
    case "post":
      return <BookOpen className="size-3.5 text-primary" />;
    case "podcast":
      return <Mic className="size-3.5 text-primary" />;
    case "integration":
      return <Plug className="size-3.5 text-primary" />;
    default:
      return <FileText className="size-3.5 text-primary" />;
  }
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
  const router = useRouter();
  const [input, setInput] = useState("");
  const [searchIndex, setSearchIndex] = useState<SearchIndexItem[]>(
    () => cachedSearchIndex ?? [],
  );
  const [activeSuggestion, setActiveSuggestion] = useState(0);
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

  const instantResults = useMemo(
    () => filterSearchIndex(searchIndex, input, 4),
    [searchIndex, input],
  );
  const showInstantMenu =
    !isBusy && input.trim().length >= 2 && instantResults.length > 0;
  const totalMenuOptions = 1 + instantResults.length;

  useEffect(() => {
    if (!open || cachedSearchIndex !== null) return;
    let active = true;

    fetch("/api/search/index")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: SearchIndexItem[] }) => {
        const items = Array.isArray(data.items) ? data.items : [];
        cachedSearchIndex = items;
        if (active) setSearchIndex(items);
      })
      .catch(() => {
        // Keep instant search optional; AI chat continues working normally.
      });

    return () => {
      active = false;
    };
  }, [open]);

  const submitQuestion = useCallback(
    (question: string) => {
      const trimmed = question.trim();
      if (!trimmed || isBusy) return;
      clearError();
      void sendMessage({ text: trimmed }, { body: { pathname } });
    },
    [isBusy, sendMessage, clearError, pathname],
  );

  const navigateToResult = useCallback(
    (path: string) => {
      setInput("");
      setActiveSuggestion(0);
      onClose();
      router.push(path);
    },
    [onClose, router],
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

    if (showInstantMenu && activeSuggestion > 0) {
      const target = instantResults[activeSuggestion - 1];
      if (target) {
        navigateToResult(target.path);
        return;
      }
    }

    const text = input;
    setInput("");
    setActiveSuggestion(0);
    submitQuestion(text);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && input.trim()) {
      event.preventDefault();
      event.stopPropagation();
      setInput("");
      setActiveSuggestion(0);
      return;
    }

    if (!showInstantMenu) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestion((prev) => (prev + 1) % totalMenuOptions);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestion((prev) => (prev - 1 + totalMenuOptions) % totalMenuOptions);
    }
  };

  const visibleQuickLinks = QUICK_JUMP_LINKS.filter(
    (item) => item.path !== (pathname === "/" ? "/" : pathname.replace(/\/+$/, "")),
  );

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
              · Search or ask anything
            </span>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex flex-col gap-2">
            <div className="rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3 text-[13.5px] leading-relaxed text-foreground shadow-xs">
              {config.welcomeMessage}
            </div>
            {messages.length === 0 && (
              <div className="space-y-3 pt-1">
                {prompts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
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

                {visibleQuickLinks.length > 0 && (
                  <div className="border-t border-border/60 pt-2.5">
                    <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                      Quick jump
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {visibleQuickLinks.map((item) => (
                        <Link
                          key={item.path}
                          href={item.path}
                          onClick={onClose}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-card-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                        >
                          <span>{item.label}</span>
                          <ArrowUpRight className="size-3" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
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

        <div className="relative border-t border-border bg-card px-4 py-3">
          {showInstantMenu && (
            <div className="chat-msg-enter absolute right-3 bottom-full left-3 mb-2 overflow-hidden rounded-2xl border border-border-strong bg-card/98 p-1.5 shadow-xl backdrop-blur-xl">
              <button
                type="button"
                onMouseEnter={() => setActiveSuggestion(0)}
                onClick={() => {
                  const text = input;
                  setInput("");
                  submitQuestion(text);
                }}
                className={clsx(
                  "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors",
                  activeSuggestion === 0
                    ? "bg-accent-soft text-primary"
                    : "text-foreground hover:bg-card-muted",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Sparkles className="size-3.5 shrink-0 text-primary" />
                  <span className="truncate font-medium">
                    Ask Greenward: “{input.trim()}”
                  </span>
                </span>
                <kbd className="shrink-0 rounded border border-border bg-card px-1.5 py-0.5 font-mono text-10 text-muted-foreground">
                  ↵
                </kbd>
              </button>

              <div className="my-1 border-t border-border/70" />
              <div className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                Jump to
              </div>

              <div className="space-y-0.5">
                {instantResults.map((item, idx) => {
                  const optionIndex = idx + 1;
                  const isActive = activeSuggestion === optionIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveSuggestion(optionIndex)}
                      onClick={() => navigateToResult(item.path)}
                      className={clsx(
                        "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors",
                        isActive ? "bg-card-muted" : "hover:bg-card-muted/70",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
                          <SearchKindIcon kind={item.kind} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-foreground">
                            {item.title}
                          </span>
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {SEARCH_KIND_LABELS[item.kind]}
                            {item.badge ? ` · ${item.badge}` : ""}
                          </span>
                        </span>
                      </span>
                      <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 rounded-full border border-border-strong bg-background py-1.5 pr-1.5 pl-3.5 focus-within:border-primary"
          >
            <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setActiveSuggestion(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder={
                messages.length === 0
                  ? "Search pages, case studies, or ask anything..."
                  : "Search site or ask a follow-up..."
              }
              aria-label="Search site or ask Greenward"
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
