import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";

export function BrandLogo({ locale = "en" }: { locale?: "en" | "mr" }) {
  const ariaLabel =
    locale === "mr"
      ? `${SITE_CONFIG.brandNameMr} — मुख्यपृष्ठ`
      : `${SITE_CONFIG.brandName} — Home`;

  return (
    <Link
      href="/"
      aria-label={ariaLabel}
      className="group inline-flex min-h-[44px] items-center rounded-sm py-0.5 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A0606]/40"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/ajinkya-logo.png"
        alt={SITE_CONFIG.brandName}
        width={936}
        height={182}
        className="h-7 max-w-[168px] w-auto object-contain transition-opacity duration-150 group-hover:opacity-90 sm:h-10 sm:max-w-none"
      />
    </Link>
  );
}
