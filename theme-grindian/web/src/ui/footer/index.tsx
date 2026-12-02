import { getFooter } from "@/sanity/lib/queries/footer";

import BrandLockup from "./BrandLockup";
import FooterSocial from "./FooterSocial";
import Navigation from "./Navigation";
import SubscribeBand from "./SubscribeBand";

const Footer = async () => {
  const { subscribeHeading, subscribeCtas, social, navigation } = await getFooter();

  return (
    <footer className="relative isolate overflow-hidden border-t border-border bg-card-muted pt-16 text-card-foreground md:pt-24">
      <div className="section flex flex-col gap-12 md:gap-16">
        <div className="border-b border-border pb-12">
          <SubscribeBand heading={subscribeHeading} ctas={subscribeCtas} />
        </div>

        <div className="flex flex-col lg:grid lg:grid-cols-5 lg:gap-8">
          <Navigation menus={navigation} />
          <FooterSocial social={social} />
        </div>

        <BrandLockup className="-mb-3 md:-mb-5" />
      </div>
    </footer>
  );
};

export default Footer;
