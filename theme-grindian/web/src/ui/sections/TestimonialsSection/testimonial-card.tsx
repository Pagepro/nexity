import { toInitials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import Image from "@/ui/components/image";
import RichText from "@/ui/RichText";

import { Testimonial } from "./types";

interface TestimonialCardProps {
  testimonial: Testimonial;
  highlight?: boolean;
}

export const TestimonialCard = ({
  testimonial,
  highlight = false,
}: TestimonialCardProps) => {
  const { quote, author, role, company, avatar } = testimonial;
  const subtitle = [role, company].filter(Boolean).join(", ");

  return (
    <figure
      className={cn(
        "card-interactive flex h-full flex-col justify-between gap-6 overflow-hidden rounded-xl border border-border p-7",
        highlight ? "bg-card-muted" : "bg-card",
      )}
    >
      {quote && (
        <blockquote>
          <RichText
            value={quote}
            className="text-foreground [&>p]:text-15 [&>p]:leading-relaxed [&>p]:text-foreground md:[&>p]:text-16"
          />
        </blockquote>
      )}

      <figcaption className="flex items-center gap-3">
        {avatar?.image ? (
          <div className="relative size-10.5 shrink-0 overflow-hidden rounded-full border border-border bg-card-muted">
            <Image
              sanityImage={avatar}
              sizes="44px"
              className="object-cover object-[center_20%]"
              fill
            />
          </div>
        ) : (
          author && (
            <span
              aria-hidden
              className="flex size-10.5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-12 font-semibold text-primary"
            >
              {toInitials(author)}
            </span>
          )
        )}
        <div className="flex min-w-0 flex-col">
          {author && (
            <span className="truncate text-14 font-semibold text-foreground">
              {author}
            </span>
          )}
          {subtitle && (
            <span className="truncate text-12 text-muted-foreground">{subtitle}</span>
          )}
        </div>
      </figcaption>
    </figure>
  );
};
