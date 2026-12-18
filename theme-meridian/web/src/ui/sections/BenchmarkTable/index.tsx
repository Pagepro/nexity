import { formatQuarter } from "@/lib/benchmarks/format";
import sectionProps from "@/lib/sectionProps";
import { getBenchmarks } from "@/sanity/lib/queries/benchmarks";
import RichText from "@/ui/RichText";

import { BenchmarkTableClient } from "./client-lazy";
import { DEFAULT_PER_PAGE, EMPTY_MESSAGE } from "./constants";
import { BenchmarkTableProps } from "./types";
import { onlyIndustries } from "./utils";

const BenchmarkTable = async ({
  pretitle,
  content,
  industries,
  perPage,
  ...props
}: BenchmarkTableProps) => {
  const benchmarks = await getBenchmarks();
  const rows = onlyIndustries(benchmarks?.rows ?? [], industries);

  const hasRows = Boolean(benchmarks && rows.length);
  // The page takes its H1 from this heading, so it stays when there is nothing to list yet.
  if (!hasRows && !pretitle && !content) {
    return null;
  }

  const quarter = benchmarks ? formatQuarter(benchmarks.quarter) : "";

  return (
    <section className="py-12 md:py-24" {...sectionProps(props)}>
      <div className="section flex flex-col items-center gap-8 md:gap-12">
        {(pretitle || content) && (
          <div className="flex max-w-xl flex-col items-center gap-4 text-center text-balance">
            {pretitle && <p className="pretitle">{pretitle}</p>}
            {content && <RichText value={content} />}
          </div>
        )}

        {benchmarks && hasRows ? (
          <>
            <BenchmarkTableClient
              // A new edition replaces every row, so filters and "show more" start over.
              key={benchmarks.quarter}
              rows={rows}
              perPage={perPage || DEFAULT_PER_PAGE}
              caption={`Sales benchmarks by segment, ${quarter}`}
            />

            <p className="w-full text-14 text-muted-foreground">
              {quarter}. {benchmarks.note}
            </p>
          </>
        ) : (
          <p className="text-14 text-muted-foreground">{EMPTY_MESSAGE}</p>
        )}
      </div>
    </section>
  );
};

export default BenchmarkTable;
