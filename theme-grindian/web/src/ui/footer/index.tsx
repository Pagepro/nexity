import NextImage from "next/image";

import { getFooter } from "@/sanity/lib/queries/footer";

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
      </div>

      <div aria-hidden className="mt-10 w-full overflow-hidden select-none md:mt-16">
        <NextImage
          src="/images/footer-landscape.webp"
          alt=""
          width={1376}
          height={502}
          sizes="100vw"
          quality={85}
          className="pointer-events-none block h-[clamp(11.5rem,28vw,27rem)] w-full object-cover object-top"
        />
      </div>
    </footer>
  );
};

export default Footer;
