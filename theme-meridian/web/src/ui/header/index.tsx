import { isChatLive as getIsChatLive } from "@/sanity/lib/queries/chat-assistant";
import { getHeader } from "@/sanity/lib/queries/header";
import { getSite } from "@/sanity/lib/queries/site";

import HeaderContent from "./HeaderContent";

const Header = async () => {
  const [{ logo, title }, { menu, ctas, searchLink }, isChatLive] = await Promise.all([
    getSite(),
    getHeader(),
    getIsChatLive(),
  ]);

  return <HeaderContent {...{ menu, ctas, title, logo, searchLink, isChatLive }} />;
};

export default Header;
