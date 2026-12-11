import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaPinterestP,
  FaTiktok,
  FaXTwitter,
} from "react-icons/fa6";

import { BaseLink } from "@/ui/components/Link/BaseLink";

import AccordionColumn from "./AccordionColumn";
import { FooterSocialProps } from "./types";

const ICON_MAP: Record<
  string,
  { Icon: React.FC<React.ComponentProps<"svg">>; name: string }
> = {
  "pinterest.com": { Icon: FaPinterestP, name: "Pinterest" },
  "instagram.com": { Icon: FaInstagram, name: "Instagram" },
  "linkedin.com": { Icon: FaLinkedinIn, name: "LinkedIn" },
  "facebook.com": { Icon: FaFacebookF, name: "Facebook" },
  "tiktok.com": { Icon: FaTiktok, name: "TikTok" },
  "twitter.com": { Icon: FaXTwitter, name: "X" },
  "x.com": { Icon: FaXTwitter, name: "X" },
};

const getIcon = (url: string) => {
  for (const [domain, Icon] of Object.entries(ICON_MAP)) {
    if (url.includes(domain)) return Icon;
  }

  return null;
};

const FooterSocial: React.FC<FooterSocialProps> = ({ social }) => {
  if (!social?.length) return null;

  return (
    <AccordionColumn title="Follow us">
      {social.map((item) => {
        if (item._type !== "link") return null;

        const socialNetwork = getIcon(item.external || "");

        if (!socialNetwork) return null;

        const label = item.label?.trim() || socialNetwork.name;

        return (
          <BaseLink
            key={item.label || item.external}
            link={item}
            aria-label={`Follow us on ${label}`}
            className="flex items-center gap-2 transition-colors hover:text-card-foreground"
          >
            <socialNetwork.Icon
              className="size-4 shrink-0 text-card-foreground"
              aria-hidden
            />
            <span>{label}</span>
          </BaseLink>
        );
      })}
    </AccordionColumn>
  );
};

export default FooterSocial;
