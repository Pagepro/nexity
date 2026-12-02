import { cn } from "@/lib/utils";

import { BrandLockupProps } from "./types";

const BrandLockup: React.FC<BrandLockupProps> = ({ className }) => (
  <div
    aria-hidden
    className={cn(
      "footer-wordmark flex items-baseline justify-center gap-4 overflow-hidden pt-2 text-center font-heading select-none md:gap-8",
      className,
    )}
  >
    <svg
      className="h-[0.58em] w-auto shrink-0 self-center"
      viewBox="0 0 36 28"
      fill="none"
      aria-hidden
    >
      <path
        d="M2.5 22.5C6 14 9.6 6 13.6 6C17.6 6 18.8 21.5 22.6 21.5C26.4 21.5 28.6 10 33.5 10"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 22.5C10.5 16.2 13.6 11.2 17 11.2C20.4 11.2 21.8 21.5 25.6 21.5C28.4 21.5 31 16.8 33.5 14.8"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.6"
      />
    </svg>
    <span>Grindian</span>
  </div>
);

export default BrandLockup;
