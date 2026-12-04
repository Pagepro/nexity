"use client";

import clsx from "clsx";
import { Search } from "lucide-react";

import type { SearchActionProps } from "./types";

const openSearchConcierge = () => {
  window.dispatchEvent(
    new CustomEvent("greenward:open-chat", { detail: { mode: "search" } }),
  );
};

const SearchAction = ({ className }: SearchActionProps) => (
  <button
    type="button"
    onClick={openSearchConcierge}
    title="Search or ask (⌘K)"
    aria-label="Search site or ask Greenward (Command K)"
    className={clsx(
      "inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-border text-foreground transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] hover:bg-button-ghost-hover active:scale-[0.95] lg:size-9 lg:border-transparent lg:text-foreground/80 lg:hover:text-foreground",
      className,
    )}
  >
    <Search className="size-4 lg:size-[17px]" strokeWidth={1.9} />
  </button>
);

export default SearchAction;
