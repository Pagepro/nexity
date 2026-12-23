import type { PricingEstimate, PricingPlan, YearlyCost } from "./types";

interface RawPlan {
  name: string;
  monthlyPrice: string;
  yearlyPrice: string | null;
  priceSuffix: string | null;
  badge: string | null;
  features: string[] | null;
}

interface Price {
  symbol: string;
  amount: number;
}

const PRICE_PATTERN = /([$€£])\s*(\d+(?:\.\d+)?)/;
const PER_SEAT_PATTERN = /seat|user/i;
const MONTHS = 12;

export const parsePrice = (price: string | null | undefined): Price | null => {
  const match = price?.replace(/,/g, "").match(PRICE_PATTERN);

  return match ? { symbol: match[1], amount: Number(match[2]) } : null;
};

export const formatMoney = (symbol: string, amount: number): string =>
  `${symbol}${Math.round(amount).toLocaleString("en-US")}`;

/** Read from the plan's own feature list ("10 team seats"), so it can't drift from /pricing. */
export const seatLimitOf = (features: string[]): PricingPlan["seatLimit"] => {
  for (const feature of features) {
    if (/unlimited\s+(?:team\s+)?seats/i.test(feature)) return "unlimited";

    const match = feature.match(/(\d+)\s+(?:team\s+)?seats/i);
    if (match) return Number(match[1]);
  }

  return null;
};

export const toPricingPlan = (plan: RawPlan): PricingPlan => {
  const features = plan.features ?? [];

  return {
    name: plan.name,
    monthlyPrice: plan.monthlyPrice,
    yearlyPrice: plan.yearlyPrice,
    priceSuffix: plan.priceSuffix,
    badge: plan.badge,
    features,
    monthlyRate: parsePrice(plan.monthlyPrice)?.amount ?? null,
    seatLimit: seatLimitOf(features),
  };
};

/** A year on the plan under each billing period. Null when either price is not a number. */
export const yearlyCostOf = (plan: PricingPlan, seats: number): YearlyCost | null => {
  const monthly = parsePrice(plan.monthlyPrice);
  const annual = parsePrice(plan.yearlyPrice);
  if (!monthly || !annual || annual.amount >= monthly.amount) return null;

  const multiplier = PER_SEAT_PATTERN.test(plan.priceSuffix ?? "") ? seats : 1;
  const monthlyTotal = monthly.amount * MONTHS * multiplier;
  const annualTotal = annual.amount * MONTHS * multiplier;

  return {
    monthlyBilling: formatMoney(monthly.symbol, monthlyTotal),
    annualBilling: formatMoney(monthly.symbol, annualTotal),
    saving: formatMoney(monthly.symbol, monthlyTotal - annualTotal),
    savingPercent: Math.round((1 - annualTotal / monthlyTotal) * 100),
    annualShare: annualTotal / monthlyTotal,
  };
};

const seatCapacityOf = (plan: PricingPlan): number =>
  plan.seatLimit === "unlimited" ? Number.POSITIVE_INFINITY : (plan.seatLimit ?? 0);

/** The smallest plan whose seat limit holds the team, whatever order the cards are in. */
export const estimateFor = (
  plans: PricingPlan[],
  seats: number,
): PricingEstimate | null => {
  const plan = plans
    .filter(
      (candidate) => candidate.seatLimit !== null && seats <= seatCapacityOf(candidate),
    )
    .sort((first, second) => seatCapacityOf(first) - seatCapacityOf(second))[0];
  if (!plan) return null;

  const suffix = plan.priceSuffix ?? "";
  const base = { seats, recommendedPlan: plan.name, seatLimit: plan.seatLimit };

  if (plan.monthlyRate === null) {
    return {
      ...base,
      monthlyEstimate: plan.monthlyPrice,
      billingNote: "Priced per contract",
      yearlyCost: null,
    };
  }

  return {
    ...base,
    monthlyEstimate: `${plan.monthlyPrice}${suffix}`,
    billingNote: parsePrice(plan.yearlyPrice)
      ? `${plan.yearlyPrice}${suffix} when billed annually`
      : "Billed monthly",
    yearlyCost: yearlyCostOf(plan, seats),
  };
};
