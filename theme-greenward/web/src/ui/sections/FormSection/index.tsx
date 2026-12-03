import { Check } from "lucide-react";

import { IS_BOT_PROTECTED } from "@/lib/bot-protection";
import sectionProps from "@/lib/sectionProps";
import RichText from "@/ui/RichText";

import { FormSectionClient } from "./client-lazy";
import { FormSectionProps } from "./types";

const FormSection = ({
  formType,
  resourceId,
  pretitle,
  content,
  bullets,
  nameField,
  emailField,
  companyField,
  teamSizeField,
  messageField,
  submitLabel,
  successMessage,
  ...props
}: FormSectionProps) => (
  <section className="bg-section-surface py-12 md:py-24" {...sectionProps(props)}>
    <div className="section grid gap-10 md:grid-cols-2 md:gap-16">
      <div data-reveal="" className="flex flex-col gap-6">
        {(pretitle || content) && (
          <div className="richtext text-balance">
            {pretitle && <p className="pretitle">{pretitle}</p>}
            {content && <RichText value={content} />}
          </div>
        )}
        {bullets?.length ? (
          <ul className="flex flex-col gap-3 text-14 md:text-16">
            {bullets.map((bullet, index) => (
              <li
                key={`${index}-${bullet}`}
                className="flex items-center gap-3 text-foreground"
              >
                <Check className="size-4 shrink-0 text-primary" aria-hidden />
                {bullet}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div
        data-reveal="card"
        data-reveal-delay="pair"
        className="overflow-hidden rounded-xl border border-border bg-card p-6 shadow-stage md:p-8"
      >
        <FormSectionClient
          formType={formType}
          resourceId={resourceId}
          nameField={nameField}
          emailField={emailField}
          companyField={companyField}
          teamSizeField={teamSizeField}
          messageField={messageField}
          submitLabel={submitLabel}
          successMessage={successMessage}
          isBotProtected={IS_BOT_PROTECTED}
        />
      </div>
    </div>
  </section>
);

export default FormSection;
