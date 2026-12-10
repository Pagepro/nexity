import { PortableText, type PortableTextProps } from "@portabletext/react";
import clsx from "clsx";
import React, { useMemo } from "react";

import { BODY_STYLES, HEADING_STYLES, SECTION_HEADING_STYLES } from "./block-styles";
import RichTextCallout from "./RichTextCallout";
import RichTextChecklist from "./RichTextChecklist";
import RichTextCode from "./RichTextCode";
import RichTextImage from "./RichTextImage";
import RichTextLink from "./RichTextLink";
import RichTextPullquote from "./RichTextPullquote";
import RichTextTable from "./RichTextTable";
import RichTextVideo from "./RichTextVideo";
import { MyPortableTextProps } from "./types";
import { hasMultilineItems, isTitledItem } from "./utils";

const HEADING_BLOCK_STYLES = new Set([
  "heading-1",
  "heading-2",
  "heading-3",
  "heading-4",
  "heading-5",
  "heading-6",
  "alt-heading-1",
  "alt-heading-2",
  "alt-heading-3",
  "alt-heading-4",
  "alt-heading-5",
  "alt-heading-6",
  "section-heading-xl",
  "section-heading-lg",
  "section-heading-md",
  "section-heading-sm",
]);

const RichText: React.FC<MyPortableTextProps> = ({
  value: propsValue,
  className,
  firstHeadingAs,
}) => {
  const firstHeadingKey = useMemo(() => {
    if (firstHeadingAs !== "h1") return undefined;

    return propsValue.find(
      (block) => typeof block.style === "string" && HEADING_BLOCK_STYLES.has(block.style),
    )?._key;
  }, [firstHeadingAs, propsValue]);

  const components: PortableTextProps["components"] = useMemo(() => {
    const heading =
      (defaultTag: "h2" | "h3" | "h4" | "h5" | "h6", headingClassName: string) =>
      ({ children, value }: { children?: React.ReactNode; value: { _key?: string } }) => {
        const Tag = firstHeadingKey && firstHeadingKey === value._key ? "h1" : defaultTag;

        return <Tag className={headingClassName}>{children}</Tag>;
      };

    return {
      marks: {
        link: ({ children, value }) => (
          <RichTextLink value={value}>{children}</RichTextLink>
        ),
        sub: ({ children }) => <sub>{children}</sub>,
        sup: ({ children }) => <sup>{children}</sup>,
        simplerColor: ({ value, children }) => (
          <span style={{ color: (value as { value: string }).value }}>{children}</span>
        ),
        left: ({ children }) => <span className="block text-left">{children}</span>,
        center: ({ children }) => <span className="block text-center">{children}</span>,
        right: ({ children }) => <span className="block text-right">{children}</span>,
        strong: ({ children }) => <strong className="font-bold">{children}</strong>,
        medium: ({ children }) => <span className="font-medium">{children}</span>,
        light: ({ children }) => <span className="font-light">{children}</span>,
      },
      list: {
        bullet: ({ children, value }) => (
          <ul
            className={clsx(
              "ml-5 list-disc text-14 leading-relaxed marker:text-muted-foreground md:text-16",
              hasMultilineItems(value) ? "space-y-4" : "space-y-2.5",
            )}
          >
            {children}
          </ul>
        ),
        number: ({ children, value }) => (
          <ol
            className={clsx(
              "ml-5 list-decimal text-14 leading-relaxed marker:text-muted-foreground md:text-16",
              hasMultilineItems(value) ? "space-y-4" : "space-y-2.5",
            )}
          >
            {children}
          </ol>
        ),
        checkmarks: ({ children }) => (
          <ol className={clsx("m-auto list-none text-sm")}>{children}</ol>
        ),
      },
      listItem: {
        bullet: ({ children, value }) => (
          <li className={clsx("pl-1", isTitledItem(value) && "richtext-titled-item")}>
            {children}
          </li>
        ),
        number: ({ children, value }) => (
          <li className={clsx("pl-1", isTitledItem(value) && "richtext-titled-item")}>
            {children}
          </li>
        ),
      },
      block: {
        // Block-style keys are stored in content: never rename them.
        normal: ({ children }) => <p className={BODY_STYLES["body-2"]}>{children}</p>,
        "body-1": ({ children }) => <p className={BODY_STYLES["body-1"]}>{children}</p>,
        "body-2": ({ children }) => <p className={BODY_STYLES["body-2"]}>{children}</p>,
        "body-3": ({ children }) => <p className={BODY_STYLES["body-3"]}>{children}</p>,
        "body-4": ({ children }) => <p className={BODY_STYLES["body-4"]}>{children}</p>,
        "body-5": ({ children }) => <p className={BODY_STYLES["body-5"]}>{children}</p>,
        "alt-body-1": ({ children }) => (
          <p className={BODY_STYLES["body-1"]}>{children}</p>
        ),
        "alt-body-2": ({ children }) => (
          <p className={BODY_STYLES["body-2"]}>{children}</p>
        ),
        "alt-body-3": ({ children }) => (
          <p className={BODY_STYLES["body-3"]}>{children}</p>
        ),
        "alt-body-4": ({ children }) => (
          <p className={BODY_STYLES["body-4"]}>{children}</p>
        ),
        "alt-body-5": ({ children }) => (
          <p className={BODY_STYLES["body-5"]}>{children}</p>
        ),
        "alt-body-6": ({ children }) => (
          <p className={BODY_STYLES["body-5"]}>{children}</p>
        ),
        "heading-1": heading("h2", HEADING_STYLES["heading-1"]),
        "heading-2": heading("h2", HEADING_STYLES["heading-2"]),
        "heading-3": heading("h3", HEADING_STYLES["heading-3"]),
        "heading-4": heading("h4", HEADING_STYLES["heading-4"]),
        "heading-5": heading("h5", HEADING_STYLES["heading-5"]),
        "heading-6": heading("h6", HEADING_STYLES["heading-6"]),
        "alt-heading-1": heading("h2", HEADING_STYLES["heading-1"]),
        "alt-heading-2": heading("h2", HEADING_STYLES["heading-2"]),
        "alt-heading-3": heading("h3", HEADING_STYLES["heading-3"]),
        "alt-heading-4": heading("h4", HEADING_STYLES["heading-4"]),
        "alt-heading-5": heading("h5", HEADING_STYLES["heading-5"]),
        "alt-heading-6": heading("h6", HEADING_STYLES["heading-6"]),
        "section-heading-xl": heading("h2", SECTION_HEADING_STYLES["section-heading-xl"]),
        "section-heading-lg": heading("h2", SECTION_HEADING_STYLES["section-heading-lg"]),
        "section-heading-md": heading("h3", SECTION_HEADING_STYLES["section-heading-md"]),
        "section-heading-sm": heading("h4", SECTION_HEADING_STYLES["section-heading-sm"]),
        strong: ({ children }) => <strong className="font-medium">{children}</strong>,
      },
      types: {
        img: RichTextImage,
        pullquote: RichTextPullquote,
        callout: RichTextCallout,
        code: RichTextCode,
        table: RichTextTable,
        // Wrapped so PortableText's non-serializable `renderNode` never reaches a Client Component.
        videoEmbed: ({ value }) => <RichTextVideo value={value} />,
        checklist: RichTextChecklist,
      },
    };
  }, [firstHeadingKey]);

  if (!propsValue) {
    return null;
  }

  return (
    <div className={clsx("richtext richtext-flow", className)}>
      <PortableText value={propsValue} components={components} />
    </div>
  );
};

export default RichText;
