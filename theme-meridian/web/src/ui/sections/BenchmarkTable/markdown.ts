import {
  companySizeLabel,
  formatCount,
  formatDays,
  formatMoney,
  formatPercent,
  formatQuarter,
  formatStakeholders,
  formatTrend,
  lossReasonLabel,
  regionLabel,
} from "@/lib/benchmarks/format";
import { joinBlocks, paragraph, presenceHint, table } from "@/lib/markdown/blocks";
import { markdownText } from "@/lib/markdown/escape";
import { portableTextToMarkdown } from "@/lib/markdown/portable-text";
import {
  pretitleLine,
  type SectionData,
  type SectionMarkdownSerializer,
} from "@/lib/markdown/sections";

import { COLUMNS, DEFAULT_SORT } from "./constants";
import type { SortKey, TableRow } from "./types";
import { onlyIndustries, sortRows } from "./utils";

const CELLS: Record<SortKey, (row: TableRow) => string> = {
  industry: (row) => row.industry,
  companySize: (row) => companySizeLabel(row.companySize),
  region: (row) => regionLabel(row.region),
  winRate: (row) => formatPercent(row.winRate),
  cycleDays: (row) => formatDays(row.cycleDays),
  cycleChange: (row) => formatTrend(row),
  dealValue: (row) => formatMoney(row.dealValue),
  stakeholders: (row) => formatStakeholders(row.stakeholders),
  lossReason: (row) => lossReasonLabel(row.lossReason),
  sampleSize: (row) => formatCount(row.sampleSize),
};

export const benchmarkTableToMarkdown: SectionMarkdownSerializer<
  SectionData<"benchmark-table">
> = (section, context) => {
  const { benchmarks } = context;
  const rows = sortRows(
    onlyIndustries(benchmarks?.rows ?? [], section.industries),
    DEFAULT_SORT,
  );

  return joinBlocks([
    pretitleLine(section.pretitle),
    portableTextToMarkdown(section.content, context),
    rows.length
      ? table(
          COLUMNS.map(({ label }) => label),
          rows.map((row) => COLUMNS.map(({ key }) => markdownText(CELLS[key](row)))),
        )
      : presenceHint("Sortable table of sales benchmarks"),
    benchmarks &&
      paragraph(`${formatQuarter(benchmarks.quarter)}. ${benchmarks.note ?? ""}`),
  ]);
};
