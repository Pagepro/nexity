// oxlint-disable no-console
// Writes invented benchmark data to seed/benchmarks.csv: 12 industries × 4 company sizes ×
// 5 regions × 8 quarters = 1,920 records. Seeded, so the same run gives the same file.
//
// Usage (from web/): node scripts/generate-benchmarks.mjs

import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUTPUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../seed/benchmarks.csv",
);

const QUARTERS = [
  "2024-Q4",
  "2025-Q1",
  "2025-Q2",
  "2025-Q3",
  "2025-Q4",
  "2026-Q1",
  "2026-Q2",
  "2026-Q3",
];

// `drift` is the yearly change of the sales cycle.
const INDUSTRIES = {
  ecommerce: { cycle: 34, win: 27, deal: 18_000, people: 3.4, deals: 310, drift: -0.06 },
  education: { cycle: 96, win: 22, deal: 26_000, people: 5.6, deals: 120, drift: 0.03 },
  energy: { cycle: 128, win: 18, deal: 92_000, people: 7.1, deals: 80, drift: 0.15 },
  fintech: { cycle: 61, win: 23, deal: 48_000, people: 5.2, deals: 280, drift: 0.16 },
  healthcare: { cycle: 112, win: 19, deal: 64_000, people: 6.8, deals: 170, drift: 0.05 },
  insurance: { cycle: 104, win: 20, deal: 71_000, people: 6.3, deals: 130, drift: 0.12 },
  logistics: { cycle: 58, win: 25, deal: 37_000, people: 4.3, deals: 190, drift: -0.13 },
  manufacturing: {
    cycle: 88,
    win: 21,
    deal: 55_000,
    people: 5.4,
    deals: 210,
    drift: 0.02,
  },
  media: { cycle: 41, win: 26, deal: 22_000, people: 3.8, deals: 150, drift: -0.04 },
  "professional-services": {
    cycle: 47,
    win: 29,
    deal: 31_000,
    people: 3.9,
    deals: 240,
    drift: -0.12,
  },
  "real-estate": {
    cycle: 66,
    win: 22,
    deal: 34_000,
    people: 4.1,
    deals: 110,
    drift: 0.18,
  },
  saas: { cycle: 45, win: 24, deal: 29_000, people: 4.6, deals: 420, drift: 0.07 },
};

const SIZES = {
  "1-50": { cycle: 0.62, win: 1.18, deal: 0.35, people: 0.6, deals: 1.2 },
  "51-200": { cycle: 0.86, win: 1.07, deal: 0.75, people: 0.85, deals: 1.3 },
  "201-1000": { cycle: 1.18, win: 0.94, deal: 1.5, people: 1.15, deals: 0.9 },
  "1000-plus": { cycle: 1.62, win: 0.8, deal: 3.2, people: 1.5, deals: 0.5 },
};

const REGIONS = {
  "north-america": { cycle: 0.93, win: 1.05, deals: 1.8 },
  "uk-ireland": { cycle: 0.98, win: 1.02, deals: 1.1 },
  dach: { cycle: 1.14, win: 0.96, deals: 0.9 },
  nordics: { cycle: 1.0, win: 1.03, deals: 0.5 },
  "southern-europe": { cycle: 1.09, win: 0.93, deals: 0.6 },
};

const LOSS_REASONS = [
  "no-decision",
  "price",
  "competitor",
  "missing-feature",
  "lost-champion",
];

let state = 20_261_216;
const random = () => {
  state = (state + 0x6d2b79f5) | 0;
  let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;

  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
};
const around = (value, spread) => value * (1 + (random() * 2 - 1) * spread);

const rows = [
  "industry,quarter,companySize,region,winRate,cycleDays,dealValue,stakeholders,lossReason,sampleSize",
];

for (const [industry, base] of Object.entries(INDUSTRIES)) {
  for (const [companySize, size] of Object.entries(SIZES)) {
    for (const [region, place] of Object.entries(REGIONS)) {
      const usualReason = LOSS_REASONS[Math.floor(random() * 3)];

      QUARTERS.forEach((quarter, index) => {
        const growth = (1 + base.drift) ** (index / 4);
        const reason =
          random() < 0.75
            ? usualReason
            : LOSS_REASONS[Math.floor(random() * LOSS_REASONS.length)];

        rows.push(
          [
            industry,
            quarter,
            companySize,
            region,
            around((base.win * size.win * place.win) / growth ** 0.5, 0.05).toFixed(1),
            Math.round(around(base.cycle * size.cycle * place.cycle * growth, 0.04)),
            Math.round(around(base.deal * size.deal, 0.07) / 100) * 100,
            around(base.people * size.people, 0.05).toFixed(1),
            reason,
            Math.max(
              8,
              Math.round(around(base.deals * size.deals * place.deals * 0.25, 0.15)),
            ),
          ].join(","),
        );
      });
    }
  }
}

writeFileSync(OUTPUT, `${rows.join("\n")}\n`);
console.log(`Wrote ${rows.length - 1} records to ${OUTPUT}`);
