"use client";

import { useEffect, useRef, useState } from "react";

interface StatValueProps {
  value: string | null;
}

const NUMBER_PATTERN = /^([^0-9-]*)(-?\d+(?:,\d{3})*(?:\.\d+)?)(.*)$/;

const formatAnimatedValue = (
  targetNumber: number,
  decimals: number,
  hasComma: boolean,
  progress: number,
) => {
  const eased = 1 - Math.pow(1 - progress, 3);
  const current = targetNumber * eased;

  if (decimals > 0) {
    const fixed = current.toFixed(decimals);
    return hasComma ? fixed.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : fixed;
  }

  const rounded = Math.round(current);
  return hasComma ? rounded.toLocaleString("en-US") : String(rounded);
};

export const StatValue = ({ value }: StatValueProps) => {
  const raw = value ?? "";
  const [display, setDisplay] = useState(raw);
  const elementRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    const parsed = raw.match(NUMBER_PATTERN);

    if (!element || !parsed) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (motionQuery.matches) return;

    const [, prefix, numericToken, suffix] = parsed;
    const targetNumber = Number(numericToken.replace(/,/g, ""));

    if (!Number.isFinite(targetNumber)) return;

    const decimalIndex = numericToken.indexOf(".");
    const decimals = decimalIndex >= 0 ? numericToken.length - decimalIndex - 1 : 0;
    const hasComma = numericToken.includes(",");
    const durationMs = 780;

    let frameId = 0;
    let hasStarted = false;

    const observer = new IntersectionObserver(
      (entries) => {
        if (hasStarted || !entries.some((entry) => entry.isIntersecting)) return;

        hasStarted = true;
        observer.disconnect();
        const startTime = performance.now();

        const step = (timestamp: number) => {
          const progress = Math.min(1, (timestamp - startTime) / durationMs);

          if (progress >= 1) {
            setDisplay(raw);
            return;
          }

          setDisplay(
            `${prefix}${formatAnimatedValue(targetNumber, decimals, hasComma, progress)}${suffix}`,
          );
          frameId = window.requestAnimationFrame(step);
        };

        frameId = window.requestAnimationFrame(step);
      },
      { rootMargin: "0px 0px 40px 0px", threshold: 0.1 },
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [raw]);

  return <span ref={elementRef}>{display}</span>;
};
