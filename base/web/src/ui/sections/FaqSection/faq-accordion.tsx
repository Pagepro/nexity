import { FaqItem } from "./types";

interface FaqAccordionProps {
  items: FaqItem[];
  groupName: string;
}

// No client code: `<details>` sharing one `name` close each other in the browser.
export const FaqAccordion = ({ items, groupName }: FaqAccordionProps) => (
  <div className="w-full max-w-3xl border-b border-border">
    {items.map((item) => (
      <details key={item._key} name={groupName} className="group border-t border-border">
        {/* Safari draws its own disclosure triangle unless the WebKit marker is hidden. */}
        <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-16 leading-8 font-medium text-foreground focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
          {item.question}
          <span
            aria-hidden="true"
            className="text-24 leading-none font-normal text-muted-foreground transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none"
          >
            +
          </span>
        </summary>
        <p className="pb-6 text-16 leading-7 text-muted-foreground md:pe-12">
          {item.answer}
        </p>
      </details>
    ))}
  </div>
);
