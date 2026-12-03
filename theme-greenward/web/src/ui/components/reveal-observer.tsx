"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const REVEAL_SETTLE_MS = 650;

const parseDelayMs = (value: string): number => {
  const first = value.split(",")[0]?.trim() ?? "";

  if (!first) return 0;

  const numeric = Number.parseFloat(first);

  if (!Number.isFinite(numeric)) return 0;

  return first.endsWith("ms") ? numeric : numeric * 1000;
};

/**
 * Progressive-enhancement scroll reveals for marketing sections.
 * Elements stay visible by default in SSR HTML; only nodes currently below the
 * viewport are queued as `pending` and revealed once on intersection.
 */
export const RevealObserver = () => {
  const pathname = usePathname();

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));

    if (!nodes.length) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      for (const node of nodes) {
        node.dataset.revealState = "done";
      }
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    const reveal = (target: HTMLElement) => {
      if (target.dataset.revealState !== "pending") return;

      target.dataset.revealState = "entering";

      const delayMs = parseDelayMs(window.getComputedStyle(target).transitionDelay);
      const timer = setTimeout(() => {
        if (target.dataset.revealState === "entering") {
          target.dataset.revealState = "done";
        }
      }, delayMs + REVEAL_SETTLE_MS);

      timers.push(timer);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            const target = entry.target as HTMLElement;
            reveal(target);
            observer.unobserve(target);
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.01 },
    );

    const foldLine = window.innerHeight * 0.94;

    for (const node of nodes) {
      if (
        node.dataset.revealState === "done" ||
        node.dataset.revealState === "entering"
      ) {
        continue;
      }

      const rect = node.getBoundingClientRect();

      if (rect.top < foldLine) {
        node.dataset.revealState = "done";
      } else {
        node.dataset.revealState = "pending";
        observer.observe(node);
      }
    }

    return () => {
      observer.disconnect();
      for (const timer of timers) {
        clearTimeout(timer);
      }
    };
  }, [pathname]);

  return null;
};
