import Link from "next/link";

import { formatListingMeta } from "@/ui/listing/listing-utils";

import Image from "../../components/image";

import { CaseStudy } from "./types";

const CaseStudyCard = ({ caseStudy }: { caseStudy: CaseStudy }) => {
  const meta = formatListingMeta(
    caseStudy.category ?? caseStudy.eyebrow,
    caseStudy.publishedAt,
  );
  const href = caseStudy.slug ? `/case-studies/${caseStudy.slug}` : "#";

  return (
    <Link
      href={href}
      className="card-interactive group flex h-full flex-col gap-6 overflow-hidden rounded-xl border border-border bg-card p-6"
    >
      <div className="flex flex-col gap-3">
        {meta && (
          <p className="text-10 font-medium tracking-wider text-muted-foreground uppercase">
            {meta}
          </p>
        )}
        <h3 className="font-heading text-24 leading-[1.14] font-normal tracking-[-0.015em] text-balance text-foreground transition-colors group-hover:text-primary md:text-28">
          {caseStudy.title}
        </h3>
      </div>

      {caseStudy.image?.image?.asset && (
        <div className="relative mt-auto aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted">
          <Image
            sanityImage={caseStudy.image}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="card-media-zoom object-cover"
          />
        </div>
      )}
    </Link>
  );
};

export default CaseStudyCard;
