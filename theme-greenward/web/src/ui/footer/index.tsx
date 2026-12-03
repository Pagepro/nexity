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

      <div
        aria-hidden
        className="relative mt-4 w-full overflow-hidden select-none md:mt-8"
      >
        <div className="footer-clouds-stage pointer-events-none absolute inset-x-0 top-0 z-0 h-[76%] overflow-hidden">
          <div className="footer-clouds-far flex h-full w-[200%] min-w-[110rem] opacity-90">
            <NextImage
              src="/images/footer-clouds-wisps.webp"
              alt=""
              width={1200}
              height={340}
              sizes="100vw"
              quality={80}
              className="block h-full w-1/2 shrink-0"
            />
            <NextImage
              src="/images/footer-clouds-wisps.webp"
              alt=""
              width={1200}
              height={340}
              sizes="100vw"
              quality={80}
              className="block h-full w-1/2 shrink-0"
            />
          </div>

          <div className="absolute inset-x-0 top-[14%] bottom-0 -scale-x-100 overflow-hidden opacity-65">
            <div className="footer-clouds-near flex h-full w-[200%] min-w-[110rem]">
              <NextImage
                src="/images/footer-clouds-wisps.webp"
                alt=""
                width={1200}
                height={340}
                sizes="100vw"
                quality={80}
                className="block h-full w-1/2 shrink-0"
              />
              <NextImage
                src="/images/footer-clouds-wisps.webp"
                alt=""
                width={1200}
                height={340}
                sizes="100vw"
                quality={80}
                className="block h-full w-1/2 shrink-0"
              />
            </div>
          </div>
        </div>

        <div className="relative z-10 w-full pt-10 sm:pt-14 md:pt-20">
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
      </div>
    </footer>
  );
};

export default Footer;
