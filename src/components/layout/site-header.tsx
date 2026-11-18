"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bus,
  Car,
  ChevronDown,
  LayoutGrid,
  MapPin,
  Menu,
  PhoneCall,
  X,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";
import { useLocale } from "./locale-provider";

const QUICK_BOOKING_SERVICES = [
  {
    href: "/search?city=PUNE&vehicleType=ALL",
    label: "All Coaches & Cars",
    description: "Compare every available bus and private car",
    icon: LayoutGrid,
  },
  {
    href: "/search?city=PUNE&vehicleType=LUXURY_BUS&acType=AC",
    label: "Luxury AC Volvo & Sleeper Buses",
    description: "Pushback 2x2 seater & AC overnight sleeper",
    icon: Bus,
  },
  {
    href: "/search?city=PUNE&vehicleType=LUXURY_BUS&acType=NON_AC",
    label: "Non-AC Pilgrim Express Buses",
    description: "Budget fixed-bay Ashtavinayak coach departures",
    icon: Bus,
  },
  {
    href: "/search?city=PUNE&vehicleType=PRIVATE_CAR",
    label: "Private Family Cars (Innova & Ertiga)",
    description: "Full vehicle 4–6 pax package with hotel rooms",
    icon: Car,
  },
] as const;

const QUICK_BOOKING_CITIES = [
  { href: "/search?city=PUNE", label: "Pune Departures" },
  { href: "/search?city=MUMBAI", label: "Mumbai Departures" },
  { href: "/search?city=NASHIK", label: "Nashik Departures" },
] as const;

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

export function SiteHeader() {
  const pathname = usePathname();
  const { locale } = useLocale();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = React.useState(false);
  const [quickBookOpen, setQuickBookOpen] = React.useState(false);
  const [mobileQuickOpen, setMobileQuickOpen] = React.useState(false);

  const loginMenuRef = React.useRef<HTMLDivElement | null>(null);
  const quickBookRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setMobileOpen(false);
    setLoginMenuOpen(false);
    setQuickBookOpen(false);
    setMobileQuickOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!loginMenuOpen && !quickBookOpen) return;

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (loginMenuRef.current && !loginMenuRef.current.contains(target)) {
        setLoginMenuOpen(false);
      }
      if (quickBookRef.current && !quickBookRef.current.contains(target)) {
        setQuickBookOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLoginMenuOpen(false);
        setQuickBookOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [loginMenuOpen, quickBookOpen]);

  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/dev/admin-preview")
  ) {
    return null;
  }

  function isNavActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    if (href === "/search") return pathname === "/search";
    if (href.includes("#")) return false;
    return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
  }

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      {/* Level 1: Brand crest, inquiry helplines, and golden-saffron Login dropdown */}
      <div className="bg-[#E84C1C] text-white">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-2.5 sm:py-3">
          <BrandLogo locale={locale} />

          <div className="flex items-center gap-4 lg:gap-0">
            {/* Inquiry numbers separated by hairline dividers */}
            <div className="hidden items-center lg:flex">
              <div className="border-l border-white/30 px-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/90">
                  ROUTE RELATED INQUIRY
                </p>
                <a
                  href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                  className="mt-0.5 block text-sm font-bold tabular-nums text-white no-underline transition-colors hover:text-[#FFE899]"
                >
                  {SITE_CONFIG.supportPhone}
                </a>
              </div>

              <div className="border-l border-white/30 px-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/90">
                  PAYMENT &amp; CANCELLATION ISSUE
                </p>
                <a
                  href={`tel:${SITE_CONFIG.emergencyPhone.replace(/\s+/g, "")}`}
                  className="mt-0.5 block text-sm font-bold tabular-nums text-white no-underline transition-colors hover:text-[#FFE899]"
                >
                  {SITE_CONFIG.emergencyPhone}
                </a>
              </div>
            </div>

            {/* LOGIN dropdown button */}
            <div
              ref={loginMenuRef}
              className="relative lg:border-l lg:border-white/30 lg:pl-5"
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={loginMenuOpen}
                onClick={() => {
                  setQuickBookOpen(false);
                  setLoginMenuOpen((prev) => !prev);
                }}
                className="btn-shimmer inline-flex h-10 cursor-pointer items-center gap-2 rounded-sm bg-[#FFD23F] px-4 text-xs font-bold uppercase tracking-wider text-[#1C1917] shadow-xs hover:bg-[#FFE066] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
                  className="menu-pop absolute right-0 z-50 mt-2 w-64 rounded-md border border-zinc-200 bg-white py-1.5 text-zinc-900 shadow-lg"
                >
                  {LOGIN_OPTIONS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setLoginMenuOpen(false)}
                      className="block px-4 py-2.5 no-underline transition-colors hover:bg-[#FFF5EC]"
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
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-sm border border-white/35 bg-[#CC3810] text-white transition-colors hover:bg-[#B52F0C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:hidden"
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

      {/* Level 2: Centered uppercase links bar with interactive Quick Booking services list */}
      <nav
        aria-label="Primary"
        className="hidden border-t border-white/20 bg-[#CC3810] text-white md:block"
      >
        <div className="mx-auto flex max-w-[1200px] items-center justify-center gap-6 px-4 lg:gap-10">
          <Link
            href="/"
            aria-current={isNavActive("/") ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center border-b-2 px-1 text-xs font-semibold uppercase tracking-wider whitespace-nowrap no-underline transition-colors focus-visible:outline-none focus-visible:text-[#FFE899]",
              isNavActive("/")
                ? "border-[#FFE066] text-[#FFE899]"
                : "border-transparent text-white/95 hover:border-white/60 hover:text-white",
            )}
          >
            HOME
          </Link>

          {/* QUICK BOOKING Dropdown with Cars, Buses, and Cities */}
          <div ref={quickBookRef} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={quickBookOpen}
              onClick={() => {
                setLoginMenuOpen(false);
                setQuickBookOpen((prev) => !prev);
              }}
              className={cn(
                "inline-flex h-10 cursor-pointer items-center gap-1.5 border-b-2 px-1 text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:text-[#FFE899]",
                isNavActive("/search") || quickBookOpen
                  ? "border-[#FFE066] text-[#FFE899]"
                  : "border-transparent text-white/95 hover:border-white/60 hover:text-white",
              )}
            >
              <span>QUICK BOOKING</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-150",
                  quickBookOpen && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>

            {quickBookOpen ? (
              <div
                role="menu"
                aria-label="Quick booking coaches and cars"
                className="menu-pop absolute top-full left-1/2 z-50 mt-1.5 w-[340px] -translate-x-1/2 rounded-xl border border-zinc-200 bg-white p-2 text-zinc-900 shadow-xl"
              >
                <p className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Coaches &amp; Private Cars
                </p>
                <div className="space-y-0.5">
                  {QUICK_BOOKING_SERVICES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setQuickBookOpen(false)}
                        className="flex items-start gap-3 rounded-lg px-3 py-2.5 no-underline transition-colors hover:bg-[#FFF5EC]"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#FFF2E6] text-[#E84C1C]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-zinc-950">
                            {item.label}
                          </span>
                          <span className="block text-[11px] text-zinc-500">
                            {item.description}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>

                <div className="mt-2 border-t border-zinc-100 pt-2">
                  <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    By Departure City
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 px-2 pb-1">
                    {QUICK_BOOKING_CITIES.map((cityItem) => (
                      <Link
                        key={cityItem.href}
                        href={cityItem.href}
                        role="menuitem"
                        onClick={() => setQuickBookOpen(false)}
                        className="inline-flex items-center justify-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-[11px] font-semibold text-zinc-800 no-underline transition-colors hover:border-[#E84C1C]/40 hover:bg-[#FFF5EC] hover:text-[#B83214]"
                      >
                        <MapPin className="h-3 w-3 text-[#E84C1C]" aria-hidden="true" />
                        <span>{cityItem.label.replace(" Departures", "")}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <Link
            href="/routes"
            aria-current={isNavActive("/routes") ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center border-b-2 px-1 text-xs font-semibold uppercase tracking-wider whitespace-nowrap no-underline transition-colors focus-visible:outline-none focus-visible:text-[#FFE899]",
              isNavActive("/routes")
                ? "border-[#FFE066] text-[#FFE899]"
                : "border-transparent text-white/95 hover:border-white/60 hover:text-white",
            )}
          >
            ROUTES
          </Link>

          <Link
            href="/about"
            aria-current={isNavActive("/about") ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center border-b-2 px-1 text-xs font-semibold uppercase tracking-wider whitespace-nowrap no-underline transition-colors focus-visible:outline-none focus-visible:text-[#FFE899]",
              isNavActive("/about")
                ? "border-[#FFE066] text-[#FFE899]"
                : "border-transparent text-white/95 hover:border-white/60 hover:text-white",
            )}
          >
            ABOUT
          </Link>

          <Link
            href="/track#cancellation"
            aria-current={isNavActive("/track") ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center border-b-2 px-1 text-xs font-semibold uppercase tracking-wider whitespace-nowrap no-underline transition-colors focus-visible:outline-none focus-visible:text-[#FFE899]",
              isNavActive("/track")
                ? "border-[#FFE066] text-[#FFE899]"
                : "border-transparent text-white/95 hover:border-white/60 hover:text-white",
            )}
          >
            CANCELLATION
          </Link>

          <Link
            href="/contact"
            aria-current={isNavActive("/contact") ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center border-b-2 px-1 text-xs font-semibold uppercase tracking-wider whitespace-nowrap no-underline transition-colors focus-visible:outline-none focus-visible:text-[#FFE899]",
              isNavActive("/contact")
                ? "border-[#FFE066] text-[#FFE899]"
                : "border-transparent text-white/95 hover:border-white/60 hover:text-white",
            )}
          >
            CONTACT US
          </Link>
        </div>
      </nav>

      {/* Mobile stacked menu */}
      {mobileOpen ? (
        <div className="border-t border-white/20 bg-[#CC3810] px-4 py-3 text-white md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              aria-current={isNavActive("/") ? "page" : undefined}
              className={cn(
                "inline-flex min-h-[40px] items-center rounded-sm px-3 text-xs font-semibold uppercase tracking-wider no-underline transition-colors",
                isNavActive("/")
                  ? "bg-white/20 text-[#FFE899]"
                  : "text-white hover:bg-white/15 hover:text-white",
              )}
            >
              HOME
            </Link>

            <div>
              <button
                type="button"
                aria-expanded={mobileQuickOpen}
                onClick={() => setMobileQuickOpen((prev) => !prev)}
                className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-sm px-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/15"
              >
                <span>QUICK BOOKING</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform",
                    mobileQuickOpen && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>
              {mobileQuickOpen ? (
                <div className="mt-1 space-y-1 rounded-md bg-black/15 p-2">
                  {QUICK_BOOKING_SERVICES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-2 rounded-sm px-2.5 py-2 text-xs font-medium text-white/95 no-underline hover:bg-white/10"
                      >
                        <Icon className="h-3.5 w-3.5 text-[#FFE899]" aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <Link
              href="/routes"
              onClick={() => setMobileOpen(false)}
              aria-current={isNavActive("/routes") ? "page" : undefined}
              className={cn(
                "inline-flex min-h-[40px] items-center rounded-sm px-3 text-xs font-semibold uppercase tracking-wider no-underline transition-colors",
                isNavActive("/routes")
                  ? "bg-white/20 text-[#FFE899]"
                  : "text-white hover:bg-white/15 hover:text-white",
              )}
            >
              ROUTES
            </Link>

            <Link
              href="/about"
              onClick={() => setMobileOpen(false)}
              aria-current={isNavActive("/about") ? "page" : undefined}
              className={cn(
                "inline-flex min-h-[40px] items-center rounded-sm px-3 text-xs font-semibold uppercase tracking-wider no-underline transition-colors",
                isNavActive("/about")
                  ? "bg-white/20 text-[#FFE899]"
                  : "text-white hover:bg-white/15 hover:text-white",
              )}
            >
              ABOUT
            </Link>

            <Link
              href="/track#cancellation"
              onClick={() => setMobileOpen(false)}
              aria-current={isNavActive("/track") ? "page" : undefined}
              className={cn(
                "inline-flex min-h-[40px] items-center rounded-sm px-3 text-xs font-semibold uppercase tracking-wider no-underline transition-colors",
                isNavActive("/track")
                  ? "bg-white/20 text-[#FFE899]"
                  : "text-white hover:bg-white/15 hover:text-white",
              )}
            >
              CANCELLATION
            </Link>

            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              aria-current={isNavActive("/contact") ? "page" : undefined}
              className={cn(
                "inline-flex min-h-[40px] items-center rounded-sm px-3 text-xs font-semibold uppercase tracking-wider no-underline transition-colors",
                isNavActive("/contact")
                  ? "bg-white/20 text-[#FFE899]"
                  : "text-white hover:bg-white/15 hover:text-white",
              )}
            >
              CONTACT US
            </Link>
          </nav>

          <div className="mt-3 grid grid-cols-1 gap-2 border-t border-white/20 pt-3 text-xs sm:grid-cols-2">
            <a
              href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
              className="flex items-center gap-2 text-white no-underline"
            >
              <PhoneCall className="h-3.5 w-3.5 text-[#FFE899]" aria-hidden="true" />
              <span>Route Inquiry: {SITE_CONFIG.supportPhone}</span>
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
