"use client";

import clsx from "clsx";
import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** Exit leg of the price crossfade — matches the `duration-[120ms]` exit class. */
const EXIT_MS = 120;

type SwapPhase = "idle" | "exiting" | "entering";

interface BillingState {
  shownYearly: boolean;
  phase: SwapPhase;
  direction: 1 | -1;
}

const BillingContext = createContext<BillingState>({
  shownYearly: false,
  phase: "idle",
  direction: 1,
});

interface PricingPlansProps {
  hasYearlyPricing: boolean;
  monthlyLabel: string | null;
  yearlyLabel: string | null;
  // Cards are rendered by the server and passed in, so ButtonLink, icons and
  // feature lists never ship to the browser.
  children: ReactNode;
}

export const PricingPlans = ({
  hasYearlyPricing,
  monthlyLabel,
  yearlyLabel,
  children,
}: PricingPlansProps) => {
  const [isYearly, setIsYearly] = useState(false);
  const [shownYearly, setShownYearly] = useState(false);
  const [phase, setPhase] = useState<SwapPhase>("idle");
  const [direction, setDirection] = useState<1 | -1>(1);
  const swapTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const enterFrameA = useRef<number>(0);
  const enterFrameB = useRef<number>(0);

  const tablistRef = useRef<HTMLDivElement>(null);
  const monthlyRef = useRef<HTMLButtonElement>(null);
  const yearlyRef = useRef<HTMLButtonElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const hasMeasuredRef = useRef(false);

  const clearPendingSwap = () => {
    clearTimeout(swapTimeout.current);
    if (enterFrameA.current) window.cancelAnimationFrame(enterFrameA.current);
    if (enterFrameB.current) window.cancelAnimationFrame(enterFrameB.current);
  };

  useEffect(() => clearPendingSwap, []);

  // Measure the active tab before first paint so the sliding indicator never jumps on mount.
  useIsomorphicLayoutEffect(() => {
    const tablist = tablistRef.current;
    const indicator = indicatorRef.current;
    const activeTab = isYearly ? yearlyRef.current : monthlyRef.current;

    if (!tablist || !indicator || !activeTab) return;

    const positionIndicator = (instant: boolean) => {
      if (instant) {
        indicator.style.transition = "none";
      }

      indicator.style.width = `${activeTab.offsetWidth}px`;
      indicator.style.transform = `translate3d(${activeTab.offsetLeft}px, 0, 0)`;

      if (instant) {
        void indicator.offsetWidth;
        indicator.style.transition = "";
      }
    };

    const firstMeasure = !hasMeasuredRef.current;
    positionIndicator(firstMeasure);

    if (firstMeasure) {
      hasMeasuredRef.current = true;
      tablist.dataset.indicatorReady = "true";
    }

    const observer = new ResizeObserver(() => positionIndicator(true));
    observer.observe(tablist);

    return () => observer.disconnect();
  }, [isYearly, monthlyLabel, yearlyLabel]);

  const handleSelect = (yearly: boolean) => {
    if (yearly === isYearly) {
      return;
    }

    const nextDirection: 1 | -1 = yearly ? 1 : -1;

    setIsYearly(yearly);
    setDirection(nextDirection);
    setPhase("exiting");

    clearPendingSwap();
    swapTimeout.current = setTimeout(() => {
      setShownYearly(yearly);
      setPhase("entering");
      enterFrameA.current = window.requestAnimationFrame(() => {
        enterFrameB.current = window.requestAnimationFrame(() => {
          setPhase("idle");
        });
      });
    }, EXIT_MS);
  };

  return (
    <BillingContext.Provider value={{ shownYearly, phase, direction }}>
      <div className="flex w-full flex-col items-center gap-8">
        {hasYearlyPricing && (
          <div
            ref={tablistRef}
            role="tablist"
            aria-label="Billing period"
            className="pricing-tablist relative inline-flex items-center rounded-full border border-border bg-card-muted p-1 text-14"
          >
            <span
              ref={indicatorRef}
              aria-hidden
              className="pricing-tab-indicator pointer-events-none absolute top-1 bottom-1 left-0 rounded-full border border-border bg-card shadow-[0_2px_8px_-2px_rgba(10,30,18,0.14)]"
            />
            <BillingTab
              buttonRef={monthlyRef}
              label={monthlyLabel || "Monthly"}
              active={!isYearly}
              onClick={() => handleSelect(false)}
            />
            <BillingTab
              buttonRef={yearlyRef}
              label={yearlyLabel || "Yearly"}
              active={isYearly}
              onClick={() => handleSelect(true)}
            />
          </div>
        )}

        {children}
      </div>
    </BillingContext.Provider>
  );
};

interface PlanPriceProps {
  monthlyPrice: string | null;
  yearlyPrice: string | null;
  priceSuffix: string | null;
}

export const PlanPrice = ({ monthlyPrice, yearlyPrice, priceSuffix }: PlanPriceProps) => {
  const { shownYearly, phase, direction } = useContext(BillingContext);
  const price = shownYearly && yearlyPrice ? yearlyPrice : monthlyPrice;

  return (
    <div
      className={clsx(
        "flex items-end gap-0.5 motion-reduce:translate-y-0 motion-reduce:blur-none",
        phase === "entering"
          ? "transition-none"
          : "transition-[transform,opacity,filter] ease-[var(--ease-out)]",
        phase === "exiting" && "duration-[120ms]",
        phase === "idle" && "duration-200",
        phase === "exiting" &&
          (direction > 0
            ? "-translate-y-1.5 opacity-0 blur-[2px]"
            : "translate-y-1.5 opacity-0 blur-[2px]"),
        phase === "entering" &&
          (direction > 0
            ? "translate-y-1.5 opacity-0 blur-[2px]"
            : "-translate-y-1.5 opacity-0 blur-[2px]"),
        phase === "idle" && "blur-0 translate-y-0 opacity-100",
      )}
    >
      <p className="font-heading text-44 leading-none font-normal text-foreground tabular-nums md:text-60">
        {price}
      </p>
      {priceSuffix && (
        <p className="pb-1.5 text-14 leading-none text-muted-foreground">{priceSuffix}</p>
      )}
    </div>
  );
};

// Splits labels like "Annual (Save 20%)" into main text + green discount pill,
// keeping any trailing Sanity Stega bytes attached to the badge span.
const splitTabLabel = (label: string): { text: string; badge: string | null } => {
  const match = label.match(/^(.+?)\s*\(([^)]+)\)(.*)$/);

  if (!match) {
    return { text: label, badge: null };
  }

  const text = match[1].trim();
  const badge = `${match[2].trim()}${match[3]}`;

  return text && badge ? { text, badge } : { text: label, badge: null };
};

interface BillingTabProps {
  buttonRef: RefObject<HTMLButtonElement | null>;
  label: string;
  active: boolean;
  onClick: () => void;
}

const BillingTab = ({ buttonRef, label, active, onClick }: BillingTabProps) => {
  const { text, badge } = splitTabLabel(label);

  return (
    <button
      ref={buttonRef}
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={clsx(
        "pricing-tab relative z-10 inline-flex items-center justify-center gap-2 rounded-full border px-4 py-1.5 font-medium whitespace-nowrap transition-[color,transform] duration-[180ms] ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:active:scale-100",
        active
          ? "text-foreground"
          : "cursor-pointer border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      <span>{text}</span>
      {badge && (
        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.7rem] leading-tight font-semibold text-primary">
          {badge}
        </span>
      )}
    </button>
  );
};
