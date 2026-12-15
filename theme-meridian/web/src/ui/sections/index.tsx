import { createDataAttribute, stegaClean } from "next-sanity";
import React from "react";

import { markPageHeading } from "@/ui/RichText/heading-blocks";

import { INNER_SECTION_MAP } from "./map";
import { findPageHeadingSectionIndex } from "./page-heading";
import { getSectionThemeClassName } from "./section-theme";
import SharedSection from "./SharedSection";
import { SectionMap, SectionsProps } from "./types";

const SECTION_MAP: SectionMap = {
  ...INNER_SECTION_MAP,
  "shared-section-ref": SharedSection,
};

const Sections: React.FC<SectionsProps> = ({
  sections,
  page,
  withDataFirstAttribute = true,
  promotePageHeading = true,
}) => {
  const visibleSections = (sections ?? []).filter(
    (module) => module && SECTION_MAP[module._type],
  );
  const pageHeadingSectionIndex = promotePageHeading
    ? findPageHeadingSectionIndex(visibleSections)
    : -1;

  return (
    <>
      {visibleSections.map((section, index) => {
        if (!section) {
          return null;
        }

        const Component: React.ElementType = SECTION_MAP[section._type];

        if (!Component) {
          return null;
        }

        const sectionOptions = (
          section as {
            options?: {
              withTopDivider?: boolean;
              withBottomDivider?: boolean;
              colorTheme?: string;
            };
          }
        ).options;
        const withTopDivider = stegaClean(sectionOptions?.withTopDivider);
        const withBottomDivider = stegaClean(sectionOptions?.withBottomDivider);
        const colorTheme = stegaClean(sectionOptions?.colorTheme);

        return (
          <React.Fragment key={section._key}>
            {withTopDivider && <hr className="section border-foreground/10" />}
            <div className={getSectionThemeClassName(colorTheme)}>
              <Component
                {...section}
                {...(index === pageHeadingSectionIndex &&
                  "content" in section &&
                  section.content && { content: markPageHeading(section.content) })}
                data-sanity={
                  !!page?._id &&
                  createDataAttribute({
                    id: page._id,
                    type: page?._type,
                    path: `page[_key == "${section._key}"]`,
                  }).toString()
                }
                data-first-module={withDataFirstAttribute && index === 0}
                data-last-module={index === visibleSections.length - 1}
              />
            </div>
            {withBottomDivider && <hr className="section border-foreground/10" />}
          </React.Fragment>
        );
      })}
    </>
  );
};

export default Sections;
