import { stegaClean } from "next-sanity";

import sectionProps from "@/lib/sectionProps";
import { cn } from "@/lib/utils";
import RichText from "@/ui/RichText";

import { FeaturedTestimonial } from "./featured-testimonial";
import { TestimonialCard } from "./testimonial-card";
import { TestimonialsProps } from "./types";

const bentoSpanClass = (index: number, count: number): string => {
  if (count === 1) return "mx-auto w-full max-w-2xl md:col-span-2 lg:col-span-6";
  if (count === 2 || count === 4) return "lg:col-span-3";

  const isOddLastOnTablet = count % 2 === 1 && index === count - 1;
  const tabletSpan = isOddLastOnTablet ? "md:col-span-2" : "";

  if (count % 3 === 2 && index >= count - 2) {
    return cn(tabletSpan, "lg:col-span-3");
  }
  if (count % 3 === 1 && index >= count - 4) {
    return cn(tabletSpan, "lg:col-span-3");
  }

  return cn(tabletSpan, "lg:col-span-2");
};

const TestimonialsSection = ({
  layout,
  mark,
  pretitle,
  content,
  testimonials,
  ...props
}: TestimonialsProps) => {
  if (!testimonials?.length) {
    return null;
  }

  const featured = testimonials.find(Boolean);
  if (stegaClean(layout) === "featured" && featured) {
    return (
      <section className="py-12 md:py-24" {...sectionProps(props)}>
        <div data-reveal="" className="section flex justify-center">
          <FeaturedTestimonial testimonial={featured} mark={mark} />
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 md:py-24" {...sectionProps(props)}>
      <div className="section flex flex-col items-center gap-8 md:gap-12">
        {(pretitle || content) && (
          <div
            data-reveal=""
            className="flex max-w-xl flex-col items-center gap-4 text-center text-balance"
          >
            {pretitle && <p className="pretitle">{pretitle}</p>}
            {content && <RichText value={content} />}
          </div>
        )}

        <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-6">
          {testimonials.map((testimonial, index) => (
            <div
              key={testimonial._id}
              data-reveal="card"
              data-reveal-delay={index > 0 ? String(Math.min(index, 4)) : undefined}
              className={bentoSpanClass(index, testimonials.length)}
            >
              <TestimonialCard testimonial={testimonial} highlight={index === 1} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
