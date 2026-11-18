import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";

export function BrandLogo({ locale = "en" }: { locale?: "en" | "mr" }) {
  const title =
    locale === "mr"
      ? SITE_CONFIG.brandNameMr
      : SITE_CONFIG.brandName.toUpperCase();
  const tagline =
    locale === "mr"
      ? "सुरक्षित अष्टविनायक यात्रा, प्रत्येक प्रस्थानात"
      : "Ashtavinayak Yatra, Safe & On Time";

  return (
    <Link
      href="/"
      className="group inline-flex min-h-[44px] items-center gap-3 rounded-sm no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
    >
      {/* Circular emblem badge matching traditional coach operator crest */}
      <span
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white/90 bg-[#CC3810] shadow-xs transition-transform group-hover:scale-105"
      >
        <svg
          viewBox="0 0 36 36"
          className="h-7 w-7 text-white"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="18" cy="18" r="14" strokeOpacity="0.5" />
          <path d="M10.5 22.5V13.5C10.5 11.8 11.9 10.5 13.6 10.5H22.4C24.1 10.5 25.5 11.8 25.5 13.5V22.5" />
          <path d="M10.5 17.5H25.5" />
          <circle cx="13.8" cy="23.2" r="1.4" fill="#FFD23F" stroke="none" />
          <circle cx="22.2" cy="23.2" r="1.4" fill="#FFD23F" stroke="none" />
          <path d="M13.5 26H22.5" stroke="#FFD23F" strokeWidth="1.6" />
        </svg>
      </span>

      <span className="flex flex-col">
        <span className="font-serif text-base font-bold tracking-wide text-white sm:text-xl">
          {title}
        </span>
        <span className="text-[11px] italic font-medium tracking-wide text-[#FFE899] sm:text-xs">
          {tagline}
        </span>
      </span>
    </Link>
  );
}
