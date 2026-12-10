import clsx from "clsx";
import { Search } from "lucide-react";
import { FC } from "react";

import { ChatSearchButton } from "@/ui/chat/search-button";
import { BaseLink } from "@/ui/components/Link/BaseLink";
import { hasLinkTarget } from "@/ui/components/Link/BaseLink/utils";

import { SearchActionProps } from "./types";

const ICON_CLASS =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-foreground transition-colors duration-250 hover:bg-button-ghost-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

/**
 * With the chat on, search opens its panel: typing there finds pages and asks questions.
 * Without it, the icon is the search link an editor set on the Header document.
 */
const SearchAction: FC<SearchActionProps> = ({ searchLink, isChatLive, className }) => {
  if (isChatLive) return <ChatSearchButton className={clsx(ICON_CLASS, className)} />;
  if (!searchLink || !hasLinkTarget(searchLink)) return null;

  return (
    <BaseLink
      link={searchLink}
      aria-label={searchLink.label || "Search"}
      className={clsx(ICON_CLASS, className)}
    >
      <Search aria-hidden className="size-4" />
    </BaseLink>
  );
};

export default SearchAction;
