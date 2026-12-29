import { getHeader } from "@/sanity/lib/queries/header";
import { getSite } from "@/sanity/lib/queries/site";

import HeaderContent from "./HeaderContent";

const Header = async () => {
  const [site, header] = await Promise.all([getSite(), getHeader()]);

  const { logo, title } = site;
  const { menu, ctas, searchLink } = header;

  return (
    <>
      {/* React moves these to `<head>`; the Studio badge reads them. */}
      <meta name="sanity-rev-site" content={site._rev} />
      <meta name="sanity-rev-header" content={header._rev} />
      <HeaderContent {...{ menu, ctas, title, logo, searchLink }} />
    </>
  );
};

export default Header;
