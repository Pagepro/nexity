import { stegaClean } from "next-sanity";

import sectionProps from "@/lib/sectionProps";
import { cn } from "@/lib/utils";
import Image from "@/ui/components/image";

import { ButtonLink } from "../../components/button/button-link";
import RichText from "../../RichText";

import { HeroParallax } from "./client-lazy";
import { HeroProps } from "./types";

const HeroCtas = ({
  ctas,
  buttonClassName,
  elevateSecondary = false,
}: Pick<HeroProps, "ctas"> & {
  buttonClassName?: string;
  elevateSecondary?: boolean;
}) =>
  ctas?.length ? (
    <>
      {ctas.map((cta, index) => {
        if (!cta.link) return null;

        const cleanVariant = stegaClean(cta.variant);
        const isSecondaryOverSky =
          elevateSecondary &&
          (!cleanVariant ||
            cleanVariant === "ghost" ||
            cleanVariant === "secondary-outline");

        return (
          <ButtonLink
            key={index}
            className="block"
            size="lg"
            buttonClassName={cn(
              buttonClassName,
              isSecondaryOverSky && "hero-secondary-cta",
            )}
            {...cta}
            variant={cta.variant || undefined}
            link={cta.link}
          >
            {typeof cta.link === "string" ? cta.link : cta.link.label}
          </ButtonLink>
        );
      })}
    </>
  ) : null;

const HeroBottomImage = ({
  bottomImage,
  parallax = false,
}: Pick<HeroProps, "bottomImage"> & { parallax?: boolean }) =>
  bottomImage?.image ? (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 z-20 overflow-hidden select-none",
        parallax && "hero-parallax-ridge",
      )}
    >
      <Image
        sanityImage={bottomImage}
        sizes="100vw"
        quality={85}
        placeholder="empty"
        className={cn(
          "block w-full object-cover",
          parallax
            ? "hero-parallax-ridge-media absolute top-0 left-0 object-top"
            : "h-36 object-center md:h-auto",
        )}
        draggable={false}
      />
    </div>
  ) : null;

const HeroPretitle = ({ pretitle }: { pretitle?: string | null }) => {
  if (!pretitle) return null;

  const separator = pretitle.includes(" · ")
    ? " · "
    : pretitle.includes(" | ")
      ? " | "
      : null;

  if (separator) {
    const index = pretitle.indexOf(separator);
    const chip = pretitle.slice(0, index).trim();
    const label = pretitle.slice(index + separator.length).trim();

    if (chip && label) {
      return (
        <p className="hero-pill-badge">
          <span className="hero-badge-chip">{chip}</span>
          <span>{label}</span>
        </p>
      );
    }
  }

  return <p className="pretitle">{pretitle}</p>;
};

const HeroLogos = ({
  logosTitle,
  logos,
  onDarkRidge = false,
}: Pick<HeroProps, "logosTitle" | "logos"> & { onDarkRidge?: boolean }) =>
  logos?.length ? (
    <div className="flex flex-col items-center gap-4">
      {logosTitle && (
        <p
          className={cn(
            onDarkRidge
              ? "text-[0.8125rem] font-medium tracking-[0.01em] text-white/92"
              : "pretitle",
          )}
        >
          {logosTitle}
        </p>
      )}
      <ul
        className={cn(
          "flex flex-wrap items-center justify-center gap-y-4",
          onDarkRidge ? "gap-x-7 md:gap-x-9" : "gap-x-10",
        )}
      >
        {logos.map((logo) =>
          logo.image ? (
            <li key={logo._key}>
              <Image
                sanityImage={logo}
                sizes="192px"
                className={cn(
                  "w-auto object-contain",
                  onDarkRidge
                    ? "h-5 opacity-95 brightness-0 invert"
                    : "h-6 opacity-75 grayscale",
                )}
              />
            </li>
          ) : null,
        )}
      </ul>
    </div>
  ) : null;

const HeroSection = ({
  layout,
  pretitle,
  content,
  ctas,
  image,
  productImage,
  bottomImage,
  logosTitle,
  logos,
  textAlign: rawTextAlign = "center",
  alignItems: rawAlignItems,
  ...props
}: HeroProps) => {
  const hasImage = !!image?.image;
  // Set by the `Sections` renderer on the page's first section only.
  const isFirstModule =
    (props as { "data-first-module"?: boolean })["data-first-module"] === true;

  if (stegaClean(layout) === "product-hero") {
    const hasProductImage = !!productImage?.image;
    const hasBottomImage = !!bottomImage?.image;
    const overlayLogosOnRidge = hasBottomImage && !!logos?.length;

    return (
      <section
        className={cn(
          "relative isolate overflow-hidden",
          // Full-bleed edge-to-edge under the transparent fixed header across every viewport.
          "[&[data-first-module=true]]:-mt-[var(--header-height)]",
        )}
        data-header-overlay="always"
        {...sectionProps(props)}
      >
        <HeroParallax
          className={cn(
            "relative isolate overflow-hidden",
            isFirstModule && "hero-entrance",
            hasBottomImage ? "pt-16 pb-0 md:pt-24" : "pt-16 pb-16 md:pt-24 md:pb-24",
            "[[data-first-module=true]_&]:pt-[calc(var(--header-height)+2.5rem)] md:[[data-first-module=true]_&]:pt-[calc(var(--header-height)+2.75rem)]",
          )}
        >
          {hasImage && (
            <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden select-none">
              <div className="hero-parallax-sky absolute -top-[14%] left-0 h-[126%] w-full">
                <Image
                  sanityImage={image}
                  // 150vw oversamples: the exact-fit 1920w variant looks soft on a DPR-1 monitor.
                  sizes="(min-width: 64rem) 150vw, 100vw"
                  quality={85}
                  className="object-cover object-[center_42%]"
                  draggable={false}
                  fill
                  lqip={image.lqip}
                  // Mobile LCP element: preload only on the first module.
                  preload={isFirstModule || undefined}
                  fetchPriority={isFirstModule ? "high" : undefined}
                />
              </div>
              <div className="hero-sky-scrim absolute inset-0" aria-hidden />
            </div>
          )}

          <div className="section flex flex-col items-center text-center">
            <div className="hero-parallax-copy relative z-25 flex max-w-[39rem] flex-col items-center gap-5">
              {pretitle && (
                <div className="hero-enter-badge">
                  <HeroPretitle pretitle={pretitle} />
                </div>
              )}

              {content && (
                <div className="richtext hero-display-copy flex flex-col items-center text-balance">
                  <RichText value={content} />
                </div>
              )}

              {ctas?.length ? (
                <div className="hero-enter-ctas mt-1 flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
                  <HeroCtas
                    ctas={ctas}
                    elevateSecondary={hasImage}
                    buttonClassName="[&_.icon-container]:!text-12 [&_.icon-container]:opacity-85"
                  />
                </div>
              ) : null}
            </div>

            {logos?.length && !overlayLogosOnRidge ? (
              <div className="hero-enter-logos relative z-25 mt-12">
                <HeroLogos logosTitle={logosTitle} logos={logos} />
              </div>
            ) : null}

            {hasProductImage && (
              <div
                className={cn(
                  "hero-enter-stage relative w-full",
                  hasBottomImage ? "hero-parallax-stage mt-9 md:mt-11" : "mt-12",
                )}
              >
                <div
                  className={cn(
                    "hero-parallax-product relative z-10 mx-auto w-full max-w-[61rem] overflow-hidden rounded-t-2xl border border-foreground/15 bg-card shadow-focal ring-6 ring-white/50",
                    !hasBottomImage && "rounded-2xl",
                  )}
                >
                  <Image
                    sanityImage={productImage}
                    // 2048px oversamples the ~1024px frame so DPR-1 monitors look as sharp as retina.
                    sizes="(max-width: 64rem) 100vw, 2048px"
                    quality={85}
                    className="block h-auto w-full"
                    draggable={false}
                    loading={isFirstModule ? "eager" : undefined}
                  />
                </div>
              </div>
            )}
          </div>

          <HeroBottomImage bottomImage={bottomImage} parallax={hasProductImage} />

          {overlayLogosOnRidge && (
            <div className="hero-parallax-logos absolute inset-x-0 bottom-0 z-30 px-5 pt-14 pb-8 text-center md:pt-15 md:pb-9">
              <div className="hero-enter-logos section">
                <HeroLogos logosTitle={logosTitle} logos={logos} onDarkRidge />
              </div>
            </div>
          )}
        </HeroParallax>
      </section>
    );
  }

  const textAlign = stegaClean(rawTextAlign);
  const alignItems = stegaClean(rawAlignItems);

  return (
    <section
      className={cn(
        "relative overflow-hidden",
        hasImage && "grid size-full overflow-hidden text-white",
        hasImage &&
          "h-[var(--hero-height)] sm:h-[var(--hero-height-sm)] md:h-[var(--hero-height-md)] lg:h-[var(--hero-height-lg)]",
        "pt-5 lg:pt-10 [&[data-first-module=true]]:-mt-[var(--header-height)] [&[data-first-module=true]]:pt-[calc(var(--header-height)+1.25rem)] md:[&[data-first-module=true]]:pt-[calc(var(--header-height)+1.25rem)]",
        "pb-5 lg:pb-10",
      )}
      data-header-overlay="always"
      {...sectionProps(props)}
    >
      {hasImage && (
        <>
          <Image
            sanityImage={image}
            // 150vw oversamples on desktop (see the product-hero backdrop).
            sizes="(min-width: 64rem) 150vw, 100vw"
            quality={90}
            className="object-cover"
            draggable={false}
            fill
            lqip={image.lqip}
            preload={isFirstModule || undefined}
            fetchPriority={isFirstModule ? "high" : undefined}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        </>
      )}

      {content && (
        <div className="section flex flex-col text-balance">
          <div
            className={cn(
              "richtext relative isolate max-w-xl",
              isFirstModule && "hero-entrance",
              hasImage && "text-shadow",
              {
                "mb-8": alignItems === "start",
                "my-auto": alignItems === "center",
                "mt-auto": alignItems === "end",
                "me-auto": ["left", "start"].includes(textAlign),
                "mx-auto": textAlign === "center",
                "ms-auto": ["right", "end"].includes(textAlign),
                "text-left": textAlign === "left",
                "text-center": textAlign === "center",
                "text-right": textAlign === "right",
                "text-justify": textAlign === "justify",
              },
            )}
          >
            {pretitle && (
              <p className="pretitle hero-enter-badge text-white/80">{pretitle}</p>
            )}

            <RichText
              value={content}
              className="hero-bg-copy text-white [&_:is(h1,h2,h3)_em]:text-accent-lime [&_strong]:text-white"
            />
            <div
              className={cn(
                "hero-enter-ctas flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-[.5em] md:gap-4",
                "!mt-4",
                {
                  "items-start sm:justify-start": textAlign === "left",
                  "items-center sm:justify-center": textAlign === "center",
                  "items-end sm:justify-end": textAlign === "right",
                },
              )}
            >
              <HeroCtas ctas={ctas} />
            </div>
          </div>
        </div>
      )}

      <HeroBottomImage bottomImage={bottomImage} />
    </section>
  );
};

export default HeroSection;
