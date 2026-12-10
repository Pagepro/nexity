import Image from "@/ui/components/image";
import { BaseLink } from "@/ui/components/Link/BaseLink";

import { FeatureCardData } from "./types";

interface FeatureRowProps {
  card: FeatureCardData;
}

const ROW_CLASS_NAME = "grid items-center gap-6 py-8 md:grid-cols-3 md:gap-12";

export const FeatureRow = ({ card }: FeatureRowProps) => {
  const { label, title, image, link } = card;

  const content = (
    <>
      <div className="flex flex-col gap-3 md:col-span-2">
        {label && (
          <p className="text-10 font-medium tracking-wider text-muted-foreground uppercase">
            {label}
          </p>
        )}
        {title && (
          <p className="text-20 leading-snug font-medium text-balance text-foreground md:text-24">
            {title}
          </p>
        )}
      </div>

      {image?.image && (
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg">
          <Image
            sanityImage={image}
            // A third of the container minus the gaps: update with the row layout.
            sizes="(min-width: 80rem) 23rem, (min-width: 48rem) calc((100vw - 8rem) / 3 - 2rem), calc(100vw - 2.5rem)"
            className="object-cover"
            fill
          />
        </div>
      )}
    </>
  );

  // Divider stays on the wrapper: a link that resolves to nothing makes BaseLink render bare children.
  return (
    <li className="border-t border-border last:border-b">
      {link ? (
        <BaseLink link={link} className={ROW_CLASS_NAME}>
          {content}
        </BaseLink>
      ) : (
        <div className={ROW_CLASS_NAME}>{content}</div>
      )}
    </li>
  );
};
