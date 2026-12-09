import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  estimateFor,
  parsePrice,
  seatLimitOf,
  toPricingPlan,
  yearlyCostOf,
} from "./pricing";

const plan = (
  name: string,
  monthlyPrice: string,
  yearlyPrice: string | null,
  features: string[],
  priceSuffix = "/mo",
) =>
  toPricingPlan({ name, monthlyPrice, yearlyPrice, priceSuffix, badge: null, features });

const PLANS = [
  plan("Starter", "$49", "$39", ["3 team seats"]),
  plan("Growth", "$249", "$199", ["10 team seats"]),
  plan("Enterprise", "Custom", null, ["Unlimited seats"]),
];

describe("parsePrice", () => {
  it("reads the symbol and the amount, ignoring thousands separators", () => {
    assert.deepEqual(parsePrice("$1,299"), { symbol: "$", amount: 1299 });
    assert.deepEqual(parsePrice("€ 49.50"), { symbol: "€", amount: 49.5 });
  });

  it("returns null for a price that is not a number", () => {
    assert.equal(parsePrice("Custom"), null);
    assert.equal(parsePrice(null), null);
  });
});

describe("seatLimitOf", () => {
  it("reads a number or 'unlimited' from the feature list", () => {
    assert.equal(seatLimitOf(["Win/loss reports", "10 team seats"]), 10);
    assert.equal(seatLimitOf(["Unlimited seats"]), "unlimited");
    assert.equal(seatLimitOf(["Win/loss reports"]), null);
  });
});

describe("yearlyCostOf", () => {
  it("compares a year under monthly and annual billing", () => {
    assert.deepEqual(yearlyCostOf(PLANS[1], 8), {
      monthlyBilling: "$2,988",
      annualBilling: "$2,388",
      saving: "$600",
      savingPercent: 20,
      annualShare: 2388 / 2988,
    });
  });

  it("multiplies a per-seat price by the team size", () => {
    const perSeat = plan("Team", "$20", "$16", ["Unlimited seats"], "/seat/mo");

    assert.equal(yearlyCostOf(perSeat, 5)?.saving, "$240");
  });

  it("returns null without two numeric prices or without a saving", () => {
    assert.equal(yearlyCostOf(PLANS[2], 40), null);
    assert.equal(yearlyCostOf(plan("Flat", "$10", "$10", []), 1), null);
  });
});

describe("estimateFor", () => {
  it("recommends the smallest plan that holds the team", () => {
    const estimate = estimateFor(PLANS, 8);

    assert.equal(estimate?.recommendedPlan, "Growth");
    assert.equal(estimate?.seatLimit, 10);
    assert.equal(estimate?.monthlyEstimate, "$249/mo");
    assert.equal(estimate?.billingNote, "$199/mo when billed annually");
    assert.equal(estimate?.yearlyCost?.saving, "$600");
  });

  it("ignores the order of the cards", () => {
    const estimate = estimateFor([...PLANS].reverse(), 8);

    assert.equal(estimate?.recommendedPlan, "Growth");
    assert.equal(estimateFor([...PLANS].reverse(), 2)?.recommendedPlan, PLANS[0].name);
  });

  it("falls through to a contract-priced plan", () => {
    const estimate = estimateFor(PLANS, 40);

    assert.equal(estimate?.recommendedPlan, "Enterprise");
    assert.equal(estimate?.billingNote, "Priced per contract");
    assert.equal(estimate?.yearlyCost, null);
  });

  it("returns null when no plan states a seat limit", () => {
    assert.equal(estimateFor([plan("Solo", "$9", null, [])], 2), null);
  });
});
