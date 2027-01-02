"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, PhoneCall, X } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";
import { useLocale } from "./locale-provider";

const LOGIN_OPTIONS = [
  {
    href: "/login?callbackUrl=%2Fbroker",
    label: "Agent / Broker Sign In",
    hint: "Travel partner booking desk",
  },
  {
    href: "/login?callbackUrl=%2Fadmin",
    label: "Operations Admin Sign In",
    hint: "Fleet, KYC & schedule console",
  },
  {
    href: "/broker/register",
    label: "Apply as a Broker",
    hint: "Register new travel agency",
  },
] as const;

const NAV_LINKS = [
  { href: "/", label: "HOME" },
  { href: "/about", label: "ABOUT" },
  { href: "/manage-booking", label: "MANAGE BOOKING" },
  { href: "/cancellation-policy", label: "CANCELLATION POLICY" },
  { href: "/contact", label: "CONTACT US" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const { locale } = useLocale();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = React.useState(false);

  const loginMenuRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setMobileOpen(false);
    setLoginMenuOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!loginMenuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (loginMenuRef.current && !loginMenuRef.current.contains(target)) {
        setLoginMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLoginMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [loginMenuOpen]);

  if (
    pathname?.startsWith("/admin") ||
    (pathname?.startsWith("/broker") && pathname !== "/broker/register") ||
    pathname?.startsWith("/dev/admin-preview") ||
    pathname?.startsWith("/dev/broker-preview")
  ) {
    return null;
  }

  function isNavActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
  }

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      {/* Level 1: Pure white brand bar showcasing the official Ajinkya Tours logo */}
      <div className="border-b border-zinc-200 bg-white text-zinc-900">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-4 sm:py-3">
          <BrandLogo locale={locale} />

          <div className="flex items-center gap-2 sm:gap-3 lg:gap-0">
            <div className="hidden items-center lg:flex">
              <div className="border-l border-zinc-200 px-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  MUMBAI YATRA INQUIRY
                </p>
                <a
                  href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                  className="mt-0.5 block text-sm font-bold tabular-nums text-zinc-900 no-underline transition-colors hover:text-[#9A0606]"
                >
                  {SITE_CONFIG.supportPhone}
                </a>
              </div>

              <div className="border-l border-zinc-200 px-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  BOOKING &amp; SUPPORT DESK
                </p>
                <a
                  href={`tel:${SITE_CONFIG.emergencyPhone.replace(/\s+/g, "")}`}
                  className="mt-0.5 block text-sm font-bold tabular-nums text-zinc-900 no-underline transition-colors hover:text-[#9A0606]"
                >
                  {SITE_CONFIG.emergencyPhone}
                </a>
              </div>
            </div>

            {/* LOGIN dropdown button */}
            <div
              ref={loginMenuRef}
              className="relative lg:border-l lg:border-zinc-200 lg:pl-5"
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={loginMenuOpen}
                onClick={() => setLoginMenuOpen((prev) => !prev)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm bg-[#9A0606] px-3 text-[11px] font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-[#7D0505] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A0606]/40 sm:h-10 sm:gap-2 sm:px-4 sm:text-xs"
              >
                <span>LOGIN</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-150",
                    loginMenuOpen && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>

              {loginMenuOpen ? (
                <div
                  role="menu"
                  aria-label="Portal sign-in options"
                  className="menu-pop absolute right-0 z-50 mt-2 w-[min(16rem,calc(100vw-1.5rem))] rounded-md border border-zinc-200 bg-white py-1.5 text-zinc-900 shadow-lg"
                >
                  {LOGIN_OPTIONS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setLoginMenuOpen(false)}
                      className="block px-4 py-2.5 no-underline transition-colors hover:bg-zinc-50"
                    >
                      <span className="block text-xs font-semibold text-zinc-900">
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-zinc-500">
                        {item.hint}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Mobile toggle button */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-zinc-200 bg-white text-zinc-800 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A0606]/40 sm:h-10 sm:w-10 md:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Level 2: Brand-crimson centered navigation bar matching the official wordmark */}
      <nav
        aria-label="Primary"
        className="hidden bg-[#9A0606] text-white md:block"
      >
        <div className="mx-auto flex max-w-[1200px] items-center justify-center gap-8 px-4 lg:gap-12">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isNavActive(item.href) ? "page" : undefined}
              className={cn(
                "inline-flex h-10 items-center border-b-2 px-1 text-xs font-semibold uppercase tracking-wider whitespace-nowrap no-underline transition-colors focus-visible:outline-none focus-visible:text-[#FFE899]",
                isNavActive(item.href)
                  ? "border-[#FFD23F] text-[#FFE899]"
                  : "border-transparent text-white/95 hover:border-white/60 hover:text-white",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Mobile stacked menu */}
      {mobileOpen ? (
        <div className="border-t border-zinc-200 bg-[#9A0606] px-4 py-3 text-white md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isNavActive(item.href) ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[40px] items-center rounded-sm px-3 text-xs font-semibold uppercase tracking-wider no-underline transition-colors",
                  isNavActive(item.href)
                    ? "bg-white/20 text-[#FFE899]"
                    : "text-white hover:bg-white/15 hover:text-white",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-3 grid grid-cols-1 gap-2 border-t border-white/20 pt-3 text-xs sm:grid-cols-2">
            <a
              href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
              className="flex items-center gap-2 text-white no-underline"
            >
              <PhoneCall className="h-3.5 w-3.5 text-[#FFE899]" aria-hidden="true" />
              <span>Inquiry: {SITE_CONFIG.supportPhone}</span>
            </a>
            <a
              href={`tel:${SITE_CONFIG.emergencyPhone.replace(/\s+/g, "")}`}
              className="flex items-center gap-2 text-white no-underline"
            >
              <PhoneCall className="h-3.5 w-3.5 text-[#FFE899]" aria-hidden="true" />
              <span>Support: {SITE_CONFIG.emergencyPhone}</span>
            </a>
          </div>
        </div>
      ) : null}
    </header>
  );
}
