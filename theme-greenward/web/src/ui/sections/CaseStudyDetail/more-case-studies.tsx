import { FeatureCard } from "@/ui/sections/FeatureGrid/feature-card";
import { CaseStudyCardData } from "@/ui/sections/FeatureGrid/types";
import { caseStudyToCard } from "@/ui/sections/FeatureGrid/utils";

interface MoreCaseStudiesProps {
  items: CaseStudyCardData[];
}

export const MoreCaseStudies = ({ items }: MoreCaseStudiesProps) => {
  if (!items.length) return null;

  return (
    <section className="section py-12 md:py-24">
      <div className="flex flex-col items-center gap-12">
        <div data-reveal="" className="flex flex-col items-center gap-4">
          <p className="pretitle">Read more</p>
          <h2 className="max-w-xl text-center font-heading text-36 leading-[1.08] font-normal tracking-tight text-balance text-foreground md:text-45">
            More case studies
          </h2>
        </div>

        <div className="grid w-full gap-8 md:grid-cols-3">
          {items.map((item, index) => (
            <div
              key={item._id}
              data-reveal="card"
              data-reveal-delay={index > 0 ? String(Math.min(index, 4)) : undefined}
              className="h-full"
            >
              <FeatureCard card={caseStudyToCard(item)} index={index} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
