"use client";

import clsx from "clsx";
import { ArrowRight, MessageSquare, Sparkles, X } from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import type {
  ChatAssistantPublicConfig,
  ChatPromptItem,
} from "@/sanity/lib/queries/chat-assistant";

// Keep @ai-sdk/react + streaming drawer out of initial page JS until a visitor actually engages.
const ChatDrawer = dynamic(() => import("./chat-drawer").then((mod) => mod.ChatDrawer), {
  ssr: false,
});

const resolveRoutePrompts = (
  pathname: string,
  config: ChatAssistantPublicConfig,
): ChatPromptItem[] => {
  const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const exact = config.routePrompts.find((entry) => entry.path === cleanPath);
  if (exact?.prompts.length) return exact.prompts;

  const prefixMatch = config.routePrompts
    .filter((entry) => entry.path !== "/" && cleanPath.startsWith(entry.path))
    .sort((a, b) => b.path.length - a.path.length)[0];

  if (prefixMatch?.prompts.length) return prefixMatch.prompts;

  return config.defaultPrompts;
};

export const ChatConciergeClient = ({
  config,
}: {
  config: ChatAssistantPublicConfig;
}) => {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [hasMountedDrawer, setHasMountedDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [dockInput, setDockInput] = useState("");
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);

  const prompts = useMemo(
    () => resolveRoutePrompts(pathname, config),
    [pathname, config],
  );

  const openWithPrompt = useCallback((prompt?: string) => {
    setHasMountedDrawer(true);
    setOpen(true);
    if (prompt?.trim()) {
      setQueuedPrompt(prompt.trim());
    }
  }, []);

  const closeDrawer = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("chat-drawer-open", open);
    return () => {
      document.documentElement.classList.remove("chat-drawer-open");
    };
  }, [open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setHasMountedDrawer(true);
        setOpen((prev) => !prev);
      } else if (event.key === "Escape" && open) {
        setOpen(false);
      }
    };

    const onCustomOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ prompt?: string }>).detail;
      openWithPrompt(detail?.prompt);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("greenward:open-chat", onCustomOpen);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("greenward:open-chat", onCustomOpen);
    };
  }, [open, openWithPrompt]);

  const handleDockSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const text = dockInput.trim();
    setDockInput("");
    openWithPrompt(text || prompts[0]?.prompt);
  };

  return (
    <>
      <div
        className={clsx(
          "chat-dock-container fixed bottom-4 left-1/2 z-40 -translate-x-1/2 transition-all duration-250 ease-out sm:bottom-5",
          open
            ? "pointer-events-none translate-y-4 scale-[0.97] opacity-0"
            : "translate-y-0 scale-100 opacity-100",
          collapsed ? "w-auto" : "w-[min(45rem,calc(100vw-1.5rem))]",
        )}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={() => {
              setCollapsed(false);
              openWithPrompt();
            }}
            className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-foreground px-4 py-2.5 text-[13px] font-medium text-background shadow-lg transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
          >
            <Sparkles className="size-3.5 text-accent-lime" />
            <span>Ask {config.title.split(" ")[0]}</span>
            <kbd className="hidden rounded bg-white/12 px-1.5 py-0.5 font-mono text-10 text-white/80 sm:inline">
              ⌘K
            </kbd>
          </button>
        ) : (
          <div className="flex flex-col items-center gap-2">
            {prompts.length > 0 && (
              <div className="hidden max-w-full flex-wrap items-center justify-center gap-1.5 md:flex">
                {prompts.slice(0, 3).map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => openWithPrompt(item.prompt)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/92 px-3 py-1 text-12 font-medium text-foreground shadow-sm backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-primary hover:text-primary active:scale-[0.97]"
                  >
                    <Sparkles className="size-3 text-primary" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={handleDockSubmit}
              className="flex w-full items-center gap-2 rounded-full border border-border-strong bg-card/95 py-1.5 pr-1.5 pl-3.5 shadow-[0_20px_50px_-18px_rgba(17,28,24,0.34),0_0_0_4px_rgba(41,124,59,0.08)] backdrop-blur-xl transition-colors focus-within:border-primary"
            >
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-primary"
              >
                <Sparkles className="size-3.5" />
              </span>

              <input
                type="text"
                value={dockInput}
                onChange={(e) => setDockInput(e.target.value)}
                placeholder={config.dockPlaceholder}
                aria-label={config.dockPlaceholder}
                className="min-w-0 flex-1 bg-transparent text-14 text-foreground placeholder:text-muted-foreground focus:outline-none"
              />

              <kbd className="hidden shrink-0 rounded-md border border-border bg-card-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline-block">
                ⌘K
              </kbd>

              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:scale-[0.97]"
              >
                <span className="hidden sm:inline">Ask</span>
                <MessageSquare className="size-3.5 sm:hidden" />
                <ArrowRight className="hidden size-3.5 sm:inline" />
              </button>

              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Minimize chat bar"
                title="Minimize"
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>

      {hasMountedDrawer && (
        <ChatDrawer
          open={open}
          pathname={pathname}
          config={config}
          prompts={prompts}
          queuedPrompt={queuedPrompt}
          onConsumedQueuedPrompt={() => setQueuedPrompt(null)}
          onClose={closeDrawer}
        />
      )}
    </>
  );
};
