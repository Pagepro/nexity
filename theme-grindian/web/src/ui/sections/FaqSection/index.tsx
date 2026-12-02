import { Plus } from "lucide-react";

import sectionProps from "@/lib/sectionProps";

import { ButtonLink } from "../../components/button/button-link";
import RichText from "../../RichText";

import { FaqProps } from "./types";

const FaqCtas = ({ ctas }: Pick<FaqProps, "ctas">) =>
  ctas?.length ? (
    <div className="mt-2 flex flex-wrap items-center gap-3">
      {ctas.map((cta, index) =>
        cta.link ? (
          <ButtonLink
            key={index}
            className="block"
            {...cta}
            variant={cta.variant || undefined}
            link={cta.link}
          >
            {typeof cta.link === "string" ? cta.link : cta.link.label}
          </ButtonLink>
        ) : null,
      )}
    </div>
  ) : null;

const FaqSection = ({ pretitle, content, ctas, items, ...props }: FaqProps) => {
  if (!items?.length) {
    return null;
  }

  return (
    <section className="py-16 md:py-24" {...sectionProps(props)}>
      <div className="section">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-16">
          {(pretitle || content || ctas?.length) && (
            <div
              data-reveal=""
              className="flex flex-col items-start gap-4 text-balance lg:col-span-5"
            >
              {pretitle && <p className="pretitle">{pretitle}</p>}
              {content && (
                <div className="richtext">
                  <RichText value={content} />
                </div>
              )}
              <FaqCtas ctas={ctas} />
            </div>
          )}

          <div
            data-reveal=""
            data-reveal-delay="pair"
            className="flex flex-col border-t border-border lg:col-span-7"
          >
            {items.map((item, index) => (
              <details
                key={item._key}
                open={index === 0}
                className="faq-item border-b border-border"
              >
                <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 text-16 font-semibold text-foreground select-none">
                  <span>{item.question}</span>
                  <span
                    className="faq-plus inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground"
                    aria-hidden
                  >
                    <Plus className="size-3.5" />
                  </span>
                </summary>
                <p className="max-w-2xl pb-6 text-15 leading-relaxed text-muted-foreground">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default FaqSection;
