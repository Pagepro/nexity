import { stegaClean } from "next-sanity";

import sectionProps from "@/lib/sectionProps";
import { cn } from "@/lib/utils";
import Image from "@/ui/components/image";

import { ButtonLink } from "../../components/button/button-link";
import RichText from "../../RichText";

import { CtaBannerProps } from "./types";

const CtaBannerCtas = ({
  ctas,
  onDark = false,
}: Pick<CtaBannerProps, "ctas"> & { onDark?: boolean }) =>
  ctas?.length ? (
    <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      {ctas.map((cta, index) => {
        if (!cta.link) return null;

        const cleanVariant = stegaClean(cta.variant);
        const isPrimary = cleanVariant === "primary" || (!cleanVariant && index === 0);

        return (
          <ButtonLink
            key={index}
            className="block"
            size="lg"
            buttonClassName={cn(
              onDark && (isPrimary ? "cta-on-dark-primary" : "cta-on-dark-secondary"),
            )}
            {...cta}
            variant={cta.variant || undefined}
            link={cta.link}
          >
            {typeof cta.link === "string" ? cta.link : cta.link.label}
          </ButtonLink>
        );
      })}
    </div>
  ) : null;

const CtaBanner = ({
  content,
  ctas,
  backgroundImage,
  image,
  ...props
}: CtaBannerProps) => {
  const hasBackground = !!backgroundImage?.image;
  const hasProductImage = !!image?.image;

  return (
    <section
      className="py-10 data-[last-module=true]:pb-16 md:py-14 md:data-[last-module=true]:pb-24"
      {...sectionProps(props)}
    >
      <div className="section">
        <div
          className={cn(
            "dark relative isolate flex min-h-[var(--cta-banner-min-height)] overflow-hidden rounded-2xl border border-border bg-background text-foreground shadow-focal",
          )}
        >
          {hasBackground && (
            <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden select-none">
              <Image
                sanityImage={backgroundImage}
                sizes="(max-width: 80rem) 100vw, 1280px"
                className="object-cover opacity-70"
                draggable={false}
                fill
              />
              <div
                className="absolute inset-0 bg-gradient-to-r from-background/94 via-background/80 to-background/45"
                aria-hidden
              />
            </div>
          )}

          <div className="grid w-full items-stretch gap-8 lg:grid-cols-12">
            <div
              data-reveal=""
              className={cn(
                "flex flex-col justify-center gap-6 px-8 py-12 lg:py-16 lg:ps-14 lg:pe-6",
                hasProductImage ? "lg:col-span-6" : "lg:col-span-9",
              )}
            >
              {content && (
                <div className="richtext cta-display-copy text-balance">
                  <RichText value={content} />
                </div>
              )}
              <CtaBannerCtas ctas={ctas} onDark />
            </div>

            {hasProductImage && (
              <div className="flex items-end ps-8 pt-2 lg:col-span-6 lg:ps-4 lg:pt-10">
                <div
                  data-reveal="peek"
                  data-reveal-delay="pair"
                  className="w-full overflow-hidden rounded-tl-xl border-t border-l border-white/25 bg-white shadow-[-14px_-10px_38px_rgba(0,0,0,0.3)]"
                >
                  <Image
                    sanityImage={image}
                    sizes="(max-width: 64rem) 100vw, 55vw"
                    quality={85}
                    className="block h-auto w-full"
                    draggable={false}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CtaBanner;
