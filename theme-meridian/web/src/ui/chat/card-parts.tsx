import clsx from "clsx";
import { ArrowUpRight, Check, Sparkles } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ACTION_LINK_CLASS, PRIMARY_PILL_CLASS, SECONDARY_PILL_CLASS } from "./constants";

/** The "insight callout" from DESIGN.md: a tinted panel with an uppercase label. */
export const CardShell = ({
  label,
  aside,
  isInsight = false,
  children,
}: {
  label: string;
  aside?: ReactNode;
  /** A card that reports a number: its label carries the sparkles glyph. */
  isInsight?: boolean;
  children: ReactNode;
}) => (
  <div className="mt-3 flex flex-col gap-3 rounded-lg border border-border bg-card-muted p-4">
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-1.5 text-10 font-medium tracking-wider text-muted-foreground uppercase">
        {isInsight && <Sparkles aria-hidden className="size-3.5" />}
        {label}
      </span>
      {aside && <span className="text-12 text-muted-foreground">{aside}</span>}
    </div>
    {children}
  </div>
);

export const CardTitle = ({ children }: { children: ReactNode }) => (
  <p className="text-16 font-medium text-balance text-foreground">{children}</p>
);

export const StatCell = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col-reverse gap-1 rounded-md border border-border bg-card p-2">
    <span className="text-12 text-muted-foreground">{label}</span>
    <span className="text-16 font-medium tracking-tight text-foreground tabular-nums">
      {value}
    </span>
  </div>
);

export const CheckBadge = ({ children }: { children: ReactNode }) => (
  <li className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-12 font-medium text-foreground">
    <Check aria-hidden className="size-3" />
    {children}
  </li>
);

export const CardLink = ({
  href,
  onNavigate,
  children,
}: {
  href: string;
  onNavigate: () => void;
  children: ReactNode;
}) => (
  <Link href={href} onClick={onNavigate} className={ACTION_LINK_CLASS}>
    {children}
    <ArrowUpRight aria-hidden className="size-3.5" />
  </Link>
);

/** A card's own action as a real button: `primary` for the step that converts. */
export const CardAction = ({
  onClick,
  variant = "secondary",
  children,
}: {
  onClick: () => void;
  variant?: "primary" | "secondary";
  children: ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={clsx(
      variant === "primary" ? PRIMARY_PILL_CLASS : SECONDARY_PILL_CLASS,
      "h-9 px-4",
    )}
  >
    {children}
  </button>
);
