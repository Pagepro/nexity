// Shared by the Studio, the site and `web/scripts/import-benchmarks.mjs`. A value is stored in
// every record: changing one means re-importing the data.
export const COMPANY_SIZES = [
  { title: "1–50", value: "1-50" },
  { title: "51–200", value: "51-200" },
  { title: "201–1,000", value: "201-1000" },
  { title: "1,000+", value: "1000-plus" },
] as const;

export const BENCHMARK_REGIONS = [
  { title: "North America", value: "north-america" },
  { title: "UK and Ireland", value: "uk-ireland" },
  { title: "DACH", value: "dach" },
  { title: "Nordics", value: "nordics" },
  { title: "Southern Europe", value: "southern-europe" },
] as const;

export const LOSS_REASONS = [
  { title: "No decision", value: "no-decision" },
  { title: "Price", value: "price" },
  { title: "Competitor", value: "competitor" },
  { title: "Missing feature", value: "missing-feature" },
  { title: "Lost champion", value: "lost-champion" },
] as const;

export const BENCHMARK_METRICS = [
  { title: "Sales cycle", value: "cycleDays" },
  { title: "Win rate", value: "winRate" },
  { title: "Average deal value", value: "dealValue" },
  { title: "Decision makers per deal", value: "stakeholders" },
  { title: "Deals in the sample", value: "sampleSize" },
] as const;

export type BenchmarkMetric = (typeof BENCHMARK_METRICS)[number]["value"];

export const QUARTER_PATTERN = /^\d{4}-Q[1-4]$/;
