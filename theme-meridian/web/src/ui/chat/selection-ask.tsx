"use client";

import clsx from "clsx";
import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { MAX_QUOTE_LENGTH, MIN_QUOTE_LENGTH, PRIMARY_PILL_CLASS } from "./constants";
import { cleanQuote } from "./utils";

interface SelectionTarget {
  quote: string;
  top: number;
  left: number;
}

const SETTLE_DELAY_MS = 250;
const GAP = 8;
const BUTTON_HEIGHT = 36;
const EDGE_MARGIN = 88;

const readSelection = (): SelectionTarget | null => {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;

  const anchor = selection.anchorNode;
  const element = anchor instanceof Element ? anchor : anchor?.parentElement;
  // Page content only: not the header, the footer, the chat or a form field.
  if (!element?.closest("#main-content")) return null;
  if (element.closest("input, textarea, [contenteditable='true']")) return null;

  const quote = cleanQuote(selection.toString(), MAX_QUOTE_LENGTH);
  if (quote.length < MIN_QUOTE_LENGTH) return null;

  const rect = selection.getRangeAt(0).getBoundingClientRect();
  const below = rect.bottom + GAP;
  const fitsBelow = below + BUTTON_HEIGHT < window.innerHeight;

  return {
    quote,
    top: fitsBelow ? below : Math.max(rect.top - GAP - BUTTON_HEIGHT, GAP),
    left: Math.min(
      Math.max(rect.left + rect.width / 2, EDGE_MARGIN),
      window.innerWidth - EDGE_MARGIN,
    ),
  };
};

/** A button next to text the visitor selects on the page: it opens the chat with that text. */
export const SelectionAsk = ({ onAsk }: { onAsk: (quote: string) => void }) => {
  const [target, setTarget] = useState<SelectionTarget | null>(null);

  useEffect(() => {
    let timer = 0;

    // Wait for the selection to settle: it changes on every character while dragging.
    const handleSelectionChange = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setTarget(readSelection()), SETTLE_DELAY_MS);
    };
    // The button is placed in viewport coordinates, so it goes stale as the page moves.
    const handleScroll = () => setTarget(null);

    document.addEventListener("selectionchange", handleSelectionChange);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("selectionchange", handleSelectionChange);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  if (!target) return null;

  return (
    <button
      type="button"
      // Keep the selection: a plain press would clear it before the click lands.
      onPointerDown={(event) => event.preventDefault()}
      onClick={() => {
        onAsk(target.quote);
        window.getSelection()?.removeAllRanges();
        setTarget(null);
      }}
      // The only inline style in the chat: the position follows the visitor's selection.
      style={{ top: target.top, left: target.left }}
      className={clsx(
        PRIMARY_PILL_CLASS,
        "fixed z-50 h-9 -translate-x-1/2 animate-in px-3 shadow-header duration-250 fade-in motion-reduce:animate-none",
      )}
    >
      <Sparkles aria-hidden className="size-4" />
      Ask about this
    </button>
  );
};
