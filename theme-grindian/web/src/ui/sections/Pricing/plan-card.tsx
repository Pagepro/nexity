import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import { ButtonLink } from "@/ui/components/button/button-link";
import { hasLinkTarget } from "@/ui/components/Link/BaseLink/utils";

import { PlanPrice } from "./client-lazy";
import { Plan } from "./types";

interface PlanCardProps {
  plan: Plan;
  index?: number;
}

export const PlanCard = ({ plan, index = 0 }: PlanCardProps) => {
  const {
    name,
    description,
    monthlyPrice,
    yearlyPrice,
    priceSuffix,
    badge,
    cta,
    featuresTitle,
    features,
  } = plan;
  const isFeatured = Boolean(badge);

  return (
    // On lg the card is a subgrid over the parent's 4 row tracks so regions line up
    // across cards; every region is always rendered so an empty one keeps its track.
    <div
      data-reveal="card"
      data-reveal-delay={index > 0 ? String(Math.min(index, 4)) : undefined}
      className={cn(
        "card-interactive flex h-full flex-col gap-6 overflow-hidden rounded-xl border p-7 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:gap-6",
        isFeatured
          ? "dark border-border bg-background text-foreground shadow-focal"
          : "border-border bg-card text-foreground",
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <p className="text-20 font-semibold tracking-tight text-foreground">{name}</p>
          {badge && (
            <span className="inline-flex shrink-0 items-center rounded-full bg-primary px-3 py-1 text-12 font-semibold text-primary-foreground">
              {badge}
            </span>
          )}
        </div>
        {description && (
          <p className="text-14 leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>

      <PlanPrice
        monthlyPrice={monthlyPrice}
        yearlyPrice={yearlyPrice}
        priceSuffix={priceSuffix}
      />

      <div>
        {cta?.link && hasLinkTarget(cta.link) && (
          <ButtonLink
            className="block w-full"
            size="lg"
            buttonClassName={cn(
              "w-full",
              isFeatured ? "cta-on-dark-primary" : "cta-on-light-primary",
            )}
            {...cta}
            variant={cta.variant || undefined}
            link={cta.link}
          >
            {typeof cta.link === "string" ? cta.link : cta.link.label}
          </ButtonLink>
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-5">
        {features?.length ? (
          <>
            {featuresTitle && (
              <p className="text-12 font-semibold tracking-wide text-muted-foreground uppercase">
                {featuresTitle}
              </p>
            )}
            <ul className="flex flex-col gap-3">
              {features.map((feature, featureIndex) => (
                <li key={featureIndex} className="flex items-start gap-2.5">
                  <Check
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      isFeatured ? "text-accent-lime" : "text-primary",
                    )}
                    strokeWidth={2.4}
                    aria-hidden
                  />
                  <span className="text-14 leading-snug text-foreground">{feature}</span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </div>
  );
};
