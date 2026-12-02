import { cn } from "@/lib/utils";
import Image from "@/ui/components/image";
import { BaseLink } from "@/ui/components/Link/BaseLink";

import { ACCENT_MARKER_CLASSES } from "./constants";
import { FeatureCardData } from "./types";

interface FeatureCardProps {
  card: FeatureCardData;
  index: number;
}

export const FeatureCard = ({ card, index }: FeatureCardProps) => {
  const { label, title, image, link } = card;
  const markerClass = ACCENT_MARKER_CLASSES[index % ACCENT_MARKER_CLASSES.length];

  const content = (
    <>
      <div className="flex flex-col gap-3">
        {label && (
          <div className="flex items-center gap-2">
            <span
              className={cn("size-1.5 shrink-0 rounded-full", markerClass)}
              aria-hidden
            />
            <p className="text-12 font-medium tracking-wide text-muted-foreground uppercase">
              {label}
            </p>
          </div>
        )}
        {title && (
          <p className="font-heading text-24 leading-[1.14] font-normal tracking-[-0.015em] text-balance text-foreground md:text-28">
            {title}
          </p>
        )}
      </div>

      {image?.image && (
        <div className="relative mt-auto aspect-[4/3] w-full overflow-hidden rounded-lg border border-border/80">
          <Image
            sanityImage={image}
            sizes="(min-width: 80rem) 22rem, (min-width: 48rem) calc((100vw - 8rem) / 3 - 3rem), calc(100vw - 5rem)"
            className="object-cover"
            fill
          />
        </div>
      )}
    </>
  );

  // Frame stays on the wrapper: a link that resolves to nothing makes BaseLink render bare children.
  return (
    <div className="card-interactive flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card text-foreground">
      {link ? (
        <BaseLink link={link} className="flex flex-1 flex-col gap-6 p-7">
          {content}
        </BaseLink>
      ) : (
        <div className="flex flex-1 flex-col gap-6 p-7">{content}</div>
      )}
    </div>
  );
};
