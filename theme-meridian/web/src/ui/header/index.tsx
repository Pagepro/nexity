import { isChatLive as getIsChatLive } from "@/sanity/lib/queries/chat-assistant";
import { getHeader } from "@/sanity/lib/queries/header";
import { getSite } from "@/sanity/lib/queries/site";

import HeaderContent from "./HeaderContent";

const Header = async () => {
  const [site, header, isChatLive] = await Promise.all([
    getSite(),
    getHeader(),
    getIsChatLive(),
  ]);

  const { logo, title } = site;
  const { menu, ctas, searchLink } = header;

  return (
    <>
      {/* React moves these to `<head>`; the Studio badge reads them. */}
      <meta name="sanity-rev-site" content={site._rev} />
      <meta name="sanity-rev-header" content={header._rev} />
      <HeaderContent {...{ menu, ctas, title, logo, searchLink, isChatLive }} />
    </>
  );
};

export default Header;
