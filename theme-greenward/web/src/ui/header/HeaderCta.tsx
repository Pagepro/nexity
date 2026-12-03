import clsx from "clsx";
import { ArrowRight } from "lucide-react";
import { stegaClean } from "next-sanity";
import { FC } from "react";

import { BaseLink } from "@/ui/components/Link/BaseLink";
import { hasLinkTarget } from "@/ui/components/Link/BaseLink/utils";

import { HeaderCtaProps } from "./types";

const HeaderCta: FC<HeaderCtaProps> = ({ cta, block = false }) => {
  if (!cta?.link || !hasLinkTarget(cta.link)) return null;

  const { link, variant } = cta;
  const cleanVariant = stegaClean(variant);

  if (cleanVariant === "primary") {
    return (
      <BaseLink
        link={link}
        className={clsx(
          "header-cta-primary group inline-flex items-center justify-center gap-1.5 rounded-full border text-14 font-medium",
          block ? "h-10 w-full px-4" : "h-9 px-4",
        )}
      >
        <span>{link.label || "Label"}</span>
        <ArrowRight className="btn-icon-trailing size-3.5" aria-hidden />
      </BaseLink>
    );
  }

  return (
    <BaseLink
      link={link}
      className={clsx(
        "header-cta-surface inline-flex items-center justify-center rounded-full border text-14 font-medium",
        block ? "h-10 w-full px-4" : "h-9 px-3.5",
      )}
    >
      {link.label || "Label"}
    </BaseLink>
  );
};

export default HeaderCta;
