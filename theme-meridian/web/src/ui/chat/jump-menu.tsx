import clsx from "clsx";
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CornerDownLeft,
  FileText,
  Mic,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  SEARCH_KIND_LABELS,
  type SearchIndexItem,
  type SearchItemKind,
} from "@/lib/search/search-index";

import { JUMP_MENU_ID } from "./constants";

const KIND_ICONS: Record<SearchItemKind, LucideIcon> = {
  page: FileText,
  "case-study": TrendingUp,
  post: BookOpen,
  podcast: Mic,
  benchmark: BarChart3,
};

const OPTION_CLASS =
  "flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors duration-250";

export const jumpOptionId = (index: number) => `${JUMP_MENU_ID}-option-${index}`;

/**
 * What the visitor can do with what they typed: ask it (option 0), or go straight to a
 * page whose title matches. The text field owns the keyboard; this only draws the options.
 */
export const JumpMenu = ({
  query,
  askLabel,
  results,
  activeIndex,
  onActiveChange,
  onAsk,
  onJump,
}: {
  query: string;
  askLabel: string;
  results: SearchIndexItem[];
  activeIndex: number;
  onActiveChange: (index: number) => void;
  onAsk: () => void;
  onJump: (path: string) => void;
}) => (
  <div
    id={JUMP_MENU_ID}
    role="listbox"
    aria-label="Ask or jump to a page"
    className="absolute inset-x-(--section-padding-inline) bottom-full mb-2 flex animate-in flex-col gap-0.5 rounded-lg border border-border bg-background p-1 shadow-header duration-250 fade-in slide-in-from-bottom-1 motion-reduce:animate-none sm:inset-x-4"
  >
    <button
      type="button"
      id={jumpOptionId(0)}
      role="option"
      aria-selected={activeIndex === 0}
      onPointerEnter={() => onActiveChange(0)}
      onClick={onAsk}
      className={clsx(OPTION_CLASS, activeIndex === 0 && "bg-button-ghost-hover")}
    >
      <Sparkles aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate text-14 font-medium text-foreground">
        {askLabel}: “{query}”
      </span>
      <CornerDownLeft aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
    </button>

    <span className="border-t border-border px-2 pt-2 pb-1 text-10 font-medium tracking-wider text-muted-foreground uppercase">
      Jump to
    </span>

    {results.map((item, resultIndex) => {
      const index = resultIndex + 1;
      const Icon = KIND_ICONS[item.kind];

      return (
        <button
          key={item.id}
          type="button"
          id={jumpOptionId(index)}
          role="option"
          aria-selected={activeIndex === index}
          onPointerEnter={() => onActiveChange(index)}
          onClick={() => onJump(item.path)}
          className={clsx(OPTION_CLASS, activeIndex === index && "bg-button-ghost-hover")}
        >
          <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-14 font-medium text-foreground">
              {item.title}
            </span>
            <span className="truncate text-12 text-muted-foreground">
              {[SEARCH_KIND_LABELS[item.kind], item.badge].filter(Boolean).join(" · ")}
            </span>
          </span>
          <ArrowUpRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      );
    })}
  </div>
);
